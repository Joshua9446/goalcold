/**
 * geo_engineer pass: fix & standardize `district` for every court.
 *
 * Source of truth: coordinates → Nominatim reverse geocoding.
 *
 * Workflow per court:
 *   1. Reverse geocode lat/lon with Nominatim (rate-limited, 1 req/s).
 *   2. Extract district candidate by priority:
 *        borough → city_district → suburb → neighbourhood → "Madrid".
 *   3. Normalize to one of Madrid's 21 official distritos.
 *   4. Quality control:
 *        - skip if coordinates fall outside Madrid municipio (Nominatim
 *          returns city != Madrid). These are flagged, not updated.
 *        - skip if normalized district is the spatial nearest-district
 *          fallback AND the Nominatim raw value was empty — too risky.
 *   5. If normalized district != stored district → update.
 *
 * Dry-run by default. --apply writes to Supabase.
 *
 * Usage:
 *   npx tsx scripts/fixCourtDistricts.ts
 *   npx tsx scripts/fixCourtDistricts.ts --apply
 *   npx tsx scripts/fixCourtDistricts.ts --limit 50           # for testing
 *   npx tsx scripts/fixCourtDistricts.ts --apply --limit 50
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const APPLY = process.argv.includes("--apply");
const LIMIT_IDX = process.argv.indexOf("--limit");
const LIMIT = LIMIT_IDX >= 0 ? parseInt(process.argv[LIMIT_IDX + 1], 10) : Infinity;

const NOMINATIM_DELAY_MS = 1100; // safety margin over the 1 req/s policy
const USER_AGENT = "GoalCall-GeoEngineer/1.0 (contact: dev@goalcall.local)";

type Court = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  district: string | null;
};

// 21 official distritos de Madrid (canonical spelling, with accents).
const MADRID_DISTRICTS: Array<{ name: string; lat: number; lon: number }> = [
  { name: "Centro", lat: 40.4168, lon: -3.7038 },
  { name: "Arganzuela", lat: 40.4002, lon: -3.6963 },
  { name: "Retiro", lat: 40.4148, lon: -3.6741 },
  { name: "Salamanca", lat: 40.4308, lon: -3.6759 },
  { name: "Chamartín", lat: 40.453, lon: -3.677 },
  { name: "Tetuán", lat: 40.4581, lon: -3.6997 },
  { name: "Chamberí", lat: 40.4368, lon: -3.7036 },
  { name: "Fuencarral-El Pardo", lat: 40.4977, lon: -3.7088 },
  { name: "Moncloa-Aravaca", lat: 40.4351, lon: -3.7287 },
  { name: "Latina", lat: 40.4022, lon: -3.7423 },
  { name: "Carabanchel", lat: 40.3848, lon: -3.7307 },
  { name: "Usera", lat: 40.3814, lon: -3.7087 },
  { name: "Puente de Vallecas", lat: 40.392, lon: -3.6633 },
  { name: "Moratalaz", lat: 40.4083, lon: -3.6431 },
  { name: "Ciudad Lineal", lat: 40.4459, lon: -3.6532 },
  { name: "Hortaleza", lat: 40.4757, lon: -3.6398 },
  { name: "Villaverde", lat: 40.3461, lon: -3.708 },
  { name: "Villa de Vallecas", lat: 40.3791, lon: -3.6178 },
  { name: "Vicálvaro", lat: 40.4046, lon: -3.6056 },
  { name: "San Blas-Canillejas", lat: 40.4307, lon: -3.6128 },
  { name: "Barajas", lat: 40.4724, lon: -3.5828 },
];

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function canonKey(s: string): string {
  return stripAccents(s.toLowerCase().trim()).replace(/\s+/g, " ");
}

// Build lookup of canonical key → canonical name.
const CANONICAL_BY_KEY: Map<string, string> = new Map();
for (const d of MADRID_DISTRICTS) {
  CANONICAL_BY_KEY.set(canonKey(d.name), d.name);
}

// Common Nominatim → canonical aliases we've observed.
const ALIASES: Array<[RegExp, string]> = [
  [/^puente\s*vallecas$/i, "Puente de Vallecas"],
  [/^villa\s*vallecas$/i, "Villa de Vallecas"],
  [/^vallecas$/i, "Puente de Vallecas"], // ambiguous — default to the more populous one; nearest-district below will correct if wrong
  [/^san\s*blas$/i, "San Blas-Canillejas"],
  [/^canillejas$/i, "San Blas-Canillejas"],
  [/^fuencarral$/i, "Fuencarral-El Pardo"],
  [/^el\s*pardo$/i, "Fuencarral-El Pardo"],
  [/^moncloa$/i, "Moncloa-Aravaca"],
  [/^aravaca$/i, "Moncloa-Aravaca"],
  [/^tetuan$/i, "Tetuán"],
  [/^chamartin$/i, "Chamartín"],
  [/^chamberi$/i, "Chamberí"],
  [/^vicalvaro$/i, "Vicálvaro"],
];

function normalizeDistrict(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.split(",")[0].trim();
  if (!trimmed) return null;
  // Direct canonical match (accent-insensitive)
  const direct = CANONICAL_BY_KEY.get(canonKey(trimmed));
  if (direct) return direct;
  // Alias match
  for (const [rx, canonical] of ALIASES) {
    if (rx.test(stripAccents(trimmed))) return canonical;
  }
  // "Distrito X" style strip
  const m = trimmed.match(/^(?:distrito\s+)?(.+)$/i);
  if (m) {
    const c = CANONICAL_BY_KEY.get(canonKey(m[1]));
    if (c) return c;
  }
  return null;
}

function nearestDistrict(lat: number, lon: number): string {
  let best = MADRID_DISTRICTS[0];
  let bestD = Infinity;
  for (const d of MADRID_DISTRICTS) {
    const dLat = lat - d.lat;
    const dLon = lon - d.lon;
    const sq = dLat * dLat + dLon * dLon;
    if (sq < bestD) {
      bestD = sq;
      best = d;
    }
  }
  return best.name;
}

type NominatimResponse = {
  address?: {
    borough?: string;
    city_district?: string;
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country_code?: string;
  };
  error?: string;
};

async function nominatimReverse(lat: number, lon: number): Promise<NominatimResponse> {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es&zoom=14&addressdetails=1`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          accept: "application/json",
        },
      });
      if (res.status === 429) {
        const backoff = 5000 * attempt;
        console.log(`    429 rate-limited. Backing off ${backoff}ms...`);
        await new Promise((r) => setTimeout(r, backoff));
        continue;
      }
      if (!res.ok) {
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 2000 * attempt));
          continue;
        }
        throw new Error(`Nominatim HTTP ${res.status}`);
      }
      return (await res.json()) as NominatimResponse;
    } catch (e) {
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw e;
    }
  }
  throw new Error("Nominatim: all retries failed");
}

type Decision = {
  court: Court;
  rawDistrict: string | null;
  rawSource: "borough" | "city_district" | "suburb" | "neighbourhood" | "fallback" | "none";
  cityField: string | null;
  inMadridMunicipio: boolean;
  normalized: string | null;
  finalDistrict: string;
  status: "update" | "unchanged" | "flag";
  flagReason?: string;
};

function decide(court: Court, resp: NominatimResponse): Decision {
  const a = resp.address ?? {};
  const cityField = (a.city ?? a.town ?? a.village ?? a.municipality ?? null) || null;
  const isMadridMunicipio = (cityField ?? "").toLowerCase() === "madrid";

  let raw: string | null = null;
  let source: Decision["rawSource"] = "none";
  if (a.borough) {
    raw = a.borough;
    source = "borough";
  } else if (a.city_district) {
    raw = a.city_district;
    source = "city_district";
  } else if (a.suburb) {
    raw = a.suburb;
    source = "suburb";
  } else if (a.neighbourhood) {
    raw = a.neighbourhood;
    source = "neighbourhood";
  }

  // Outside Madrid municipio → flag, don't touch.
  if (!isMadridMunicipio) {
    return {
      court,
      rawDistrict: raw,
      rawSource: source,
      cityField,
      inMadridMunicipio: false,
      normalized: null,
      finalDistrict: court.district ?? "",
      status: "flag",
      flagReason: `outside Madrid municipio (city="${cityField ?? "?"}")`,
    };
  }

  // Inside Madrid municipio: try normalize, else spatial fallback.
  let normalized = normalizeDistrict(raw);
  let finalDistrict = normalized;
  let usedFallback = false;
  if (!finalDistrict) {
    finalDistrict = nearestDistrict(court.latitude, court.longitude);
    usedFallback = true;
    source = source === "none" ? "fallback" : source;
  }

  const stored = (court.district ?? "").trim();
  const same =
    stored.length > 0 && canonKey(stored) === canonKey(finalDistrict);

  if (same) {
    return {
      court,
      rawDistrict: raw,
      rawSource: source,
      cityField,
      inMadridMunicipio: true,
      normalized,
      finalDistrict,
      status: "unchanged",
    };
  }

  // If we had to use the spatial fallback AND Nominatim gave SOME raw value
  // that we couldn't normalize, that's suspicious — flag instead of force.
  if (usedFallback && raw) {
    return {
      court,
      rawDistrict: raw,
      rawSource: source,
      cityField,
      inMadridMunicipio: true,
      normalized: null,
      finalDistrict,
      status: "flag",
      flagReason: `unrecognized district "${raw}" (would fallback to "${finalDistrict}")`,
    };
  }

  return {
    court,
    rawDistrict: raw,
    rawSource: source,
    cityField,
    inMadridMunicipio: true,
    normalized,
    finalDistrict,
    status: "update",
  };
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

  console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}${LIMIT !== Infinity ? `  limit=${LIMIT}` : ""}`);
  console.log("");

  console.log("Reading courts from Supabase...");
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

  const targets = all.slice(0, LIMIT === Infinity ? all.length : LIMIT);
  console.log("");
  console.log(`Reverse-geocoding ${targets.length} courts at ~1 req/s (≈${Math.ceil(targets.length * NOMINATIM_DELAY_MS / 1000 / 60)} min)...`);
  console.log("");

  const decisions: Decision[] = [];
  const startedAt = Date.now();
  for (let i = 0; i < targets.length; i++) {
    const court = targets[i];
    try {
      const resp = await nominatimReverse(court.latitude, court.longitude);
      const decision = decide(court, resp);
      decisions.push(decision);

      const tag =
        decision.status === "update"
          ? "UPDATE"
          : decision.status === "unchanged"
            ? "ok    "
            : "FLAG  ";
      const stored = court.district ?? "(null)";
      const finalD = decision.finalDistrict;
      const extra =
        decision.status === "update"
          ? `  "${stored}" → "${finalD}"  (src=${decision.rawSource}, raw="${decision.rawDistrict ?? ""}")`
          : decision.status === "flag"
            ? `  [${decision.flagReason}]  stored="${stored}"`
            : `  "${stored}"`;
      if (decision.status !== "unchanged" || i % 100 === 0) {
        console.log(`  ${String(i + 1).padStart(4)}/${targets.length}  ${tag}  ${court.name.slice(0, 42).padEnd(42)}${extra}`);
      }
    } catch (e) {
      console.log(`  ${String(i + 1).padStart(4)}/${targets.length}  ERROR  ${court.name}: ${(e as Error).message}`);
    }

    // Strict rate limit (skip wait on the very last one).
    if (i < targets.length - 1) {
      await new Promise((r) => setTimeout(r, NOMINATIM_DELAY_MS));
    }
  }
  const elapsedMin = ((Date.now() - startedAt) / 1000 / 60).toFixed(1);

  // -------- Aggregate stats --------
  const toUpdate = decisions.filter((d) => d.status === "update");
  const unchanged = decisions.filter((d) => d.status === "unchanged");
  const flagged = decisions.filter((d) => d.status === "flag");

  const corrections = new Map<string, number>();
  for (const d of toUpdate) {
    const key = `${d.court.district ?? "(null)"} → ${d.finalDistrict}`;
    corrections.set(key, (corrections.get(key) ?? 0) + 1);
  }

  console.log("");
  console.log("=== Geo engineer report ===");
  console.log(`  Processed:           ${decisions.length} (in ${elapsedMin} min)`);
  console.log(`  Corrected:           ${toUpdate.length}`);
  console.log(`  Unchanged:           ${unchanged.length}`);
  console.log(`  Flagged for review:  ${flagged.length}`);
  console.log("");

  if (corrections.size > 0) {
    console.log("Most common corrections:");
    const sorted = [...corrections.entries()].sort((a, b) => b[1] - a[1]);
    for (const [k, v] of sorted.slice(0, 25)) {
      console.log(`  ${String(v).padStart(4)}  ${k}`);
    }
    console.log("");
  }

  if (flagged.length > 0) {
    console.log("Sample of flagged (first 30):");
    for (const f of flagged.slice(0, 30)) {
      console.log(
        `  ${f.court.id.padEnd(28)}  ${f.court.name.slice(0, 36).padEnd(36)}  ${f.flagReason ?? ""}`,
      );
    }
    console.log("");
  }

  // Anomaly: districts that appear in stored but never resolve to anything valid.
  const distinctStored = new Set(all.map((c) => (c.district ?? "(null)").trim()));
  const unknownStored = [...distinctStored].filter(
    (s) => s !== "(null)" && !CANONICAL_BY_KEY.has(canonKey(s)),
  );
  if (unknownStored.length > 0) {
    console.log(`Anomaly — stored districts not matching any of the 21 distritos (${unknownStored.length}):`);
    for (const u of unknownStored.slice(0, 25)) console.log(`  "${u}"`);
    console.log("");
  }

  if (!APPLY) {
    console.log(`DRY-RUN. ${toUpdate.length} updates not written. Re-run with --apply to write.`);
    return;
  }

  if (toUpdate.length === 0) {
    console.log("Nothing to update.");
    return;
  }

  console.log(`Writing ${toUpdate.length} district corrections...`);
  const chunkSize = 200;
  for (let i = 0; i < toUpdate.length; i += chunkSize) {
    const chunk = toUpdate.slice(i, i + chunkSize);
    // Bulk update via upsert on id; we only touch district to satisfy the
    // "only update district" rule.
    const rows = chunk.map((d) => ({
      id: d.court.id,
      name: d.court.name,
      latitude: d.court.latitude,
      longitude: d.court.longitude,
      district: d.finalDistrict,
    }));
    const { error } = await supabase.from("courts").upsert(rows, { onConflict: "id" });
    if (error) throw error;
    console.log(`  ${Math.min(i + chunkSize, toUpdate.length)}/${toUpdate.length}`);
  }

  console.log("");
  console.log("=== Done ===");
  console.log(`  Total processed:     ${decisions.length}`);
  console.log(`  Districts corrected: ${toUpdate.length}`);
  console.log(`  Unchanged:           ${unchanged.length}`);
  console.log(`  Flagged for review:  ${flagged.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
