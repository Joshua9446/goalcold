/**
 * Apply district fixes from a fixCourtDistricts dry-run log.
 *
 * Reads UPDATE lines from the dry-run log, then writes ONLY the `district`
 * field for each matched court. Sanity-checks every row against the truncated
 * name + previous district stored in the log before touching the DB.
 *
 * Usage:
 *   npx tsx scripts/applyDistrictFixesFromLog.ts /tmp/geo_engineer_dryrun.log
 *   npx tsx scripts/applyDistrictFixesFromLog.ts /tmp/geo_engineer_dryrun.log --apply
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const APPLY = process.argv.includes("--apply");
const logPath = process.argv.find((a) => a.endsWith(".log") || a.endsWith(".txt"));
if (!logPath) {
  console.error("Usage: tsx scripts/applyDistrictFixesFromLog.ts <log-path> [--apply]");
  process.exit(1);
}

type Court = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  district: string | null;
};

type LogUpdate = {
  index: number;          // 1-based row index in the sorted-by-id court list
  nameSnippet: string;    // first 42 chars of the court name (per the log format)
  storedDistrict: string;
  finalDistrict: string;
};

// Two line formats we parse:
//
//   UPDATE (inside Madrid municipio, distrito needs correction):
//        8/786  UPDATE  Campo de Fútbol Parque Lineal del Manzanar  "Usera" → "Puente de Vallecas"  (src=suburb, raw="Puente de Vallecas")
//
//   FLAG (outside Madrid municipio — the "real" district is the municipio name):
//      269/786  FLAG    Cancha Fútbol Centro deportivo La Cantera   [outside Madrid municipio (city="Leganés")]  stored="Villaverde"
//
const UPDATE_RE = /^\s*(\d+)\/\d+\s+UPDATE\s+(.+?)\s+"([^"]*)"\s+→\s+"([^"]+)"/u;
const FLAG_OUTSIDE_RE =
  /^\s*(\d+)\/\d+\s+FLAG\s+(.+?)\s+\[outside Madrid municipio \(city="([^"]+)"\)\]\s+stored="([^"]*)"/u;

const INCLUDE_FLAGGED = process.argv.includes("--include-flagged");

function parseLog(p: string): LogUpdate[] {
  const text = fs.readFileSync(p, "utf8");
  const out: LogUpdate[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(UPDATE_RE);
    if (m) {
      out.push({
        index: parseInt(m[1], 10),
        nameSnippet: m[2].trim(),
        storedDistrict: m[3],
        finalDistrict: m[4],
      });
      continue;
    }
    if (INCLUDE_FLAGGED) {
      const f = line.match(FLAG_OUTSIDE_RE);
      if (f) {
        out.push({
          index: parseInt(f[1], 10),
          nameSnippet: f[2].trim(),
          storedDistrict: f[4],
          finalDistrict: f[3], // municipality name (e.g., "Leganés")
        });
      }
    }
  }
  return out;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRole) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  }
  const supabase = createClient(supabaseUrl, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const updates = parseLog(logPath!);
  console.log(`Parsed ${updates.length} UPDATE entries from ${logPath}`);
  console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}`);
  console.log("");

  console.log("Reading courts from Supabase (same order as dry-run: id asc)...");
  const all: Court[] = [];
  let from = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from("courts")
      .select("id,name,latitude,longitude,district")
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as Court[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }
  console.log(`  ${all.length} courts loaded`);
  console.log("");

  const validated: Array<{ court: Court; finalDistrict: string }> = [];
  const mismatches: Array<{ u: LogUpdate; reason: string; got?: Court }> = [];

  for (const u of updates) {
    const court = all[u.index - 1];
    if (!court) {
      mismatches.push({ u, reason: "row index out of range" });
      continue;
    }
    // The log format truncates the name to 42 chars + padded — check that the
    // beginning of the live name matches what the dry-run saw.
    const liveSnippet = court.name.slice(0, u.nameSnippet.length).trim();
    const expSnippet = u.nameSnippet.trim();
    if (liveSnippet !== expSnippet) {
      mismatches.push({
        u,
        reason: `name mismatch (live="${court.name}", log="${u.nameSnippet}")`,
        got: court,
      });
      continue;
    }
    // Stored district must still match — if someone already changed it, skip.
    const liveStored = (court.district ?? "").trim();
    if (liveStored !== u.storedDistrict) {
      mismatches.push({
        u,
        reason: `stored district changed (live="${liveStored}", log="${u.storedDistrict}")`,
        got: court,
      });
      continue;
    }
    validated.push({ court, finalDistrict: u.finalDistrict });
  }

  console.log(`Validated: ${validated.length} / ${updates.length}`);
  if (mismatches.length > 0) {
    console.log(`Mismatches: ${mismatches.length}`);
    for (const m of mismatches.slice(0, 20)) {
      console.log(`  row ${m.u.index}: ${m.reason}`);
    }
    if (validated.length === 0) {
      console.log("\nNo valid rows. Aborting.");
      return;
    }
  }
  console.log("");

  if (!APPLY) {
    console.log("Sample of changes that would be applied (first 10):");
    for (const v of validated.slice(0, 10)) {
      console.log(`  ${v.court.id.padEnd(28)}  "${v.court.district}" → "${v.finalDistrict}"  [${v.court.name}]`);
    }
    console.log("");
    console.log("DRY-RUN. Re-run with --apply to write.");
    return;
  }

  console.log(`Updating ${validated.length} courts in Supabase (district only)...`);
  // Update one-by-one to avoid touching any other field. Each update affects 1 row.
  // (Supabase JS client doesn't support batch UPDATE with per-row values without
  // an upsert; we want strict district-only writes, so we loop.)
  let done = 0;
  let failed = 0;
  for (const v of validated) {
    const { error } = await supabase
      .from("courts")
      .update({ district: v.finalDistrict })
      .eq("id", v.court.id);
    if (error) {
      failed++;
      console.log(`  FAIL ${v.court.id}: ${error.message}`);
    } else {
      done++;
    }
    if (done % 25 === 0) console.log(`  ${done}/${validated.length}`);
  }

  console.log("");
  console.log("=== Done ===");
  console.log(`  Updated: ${done}`);
  console.log(`  Failed:  ${failed}`);
  console.log(`  Skipped (mismatch): ${mismatches.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
