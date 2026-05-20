/**
 * geo_engineer (v3) — apply OSM/Nominatim enrichment to existing courts.
 *
 * Skill reference: skills/geo_engineer.md
 *
 * Behaviour per court:
 *   - SKIP every court whose stored district === "Ciudad Lineal" (the skill
 *     explicitly forbids modifying these).
 *   - For the rest:
 *       1. Re-query Overpass for the original OSM element (by id) to read its
 *          authentic tags — specifically `name` / `name:es`.
 *       2. Reverse-geocode the coordinates with Nominatim:
 *            - If the point is inside Madrid municipio → normalize the raw
 *              borough/city_district/suburb to one of the 21 official distritos.
 *              Fall back to nearest-distrito-centroid if Nominatim returned
 *              nothing usable.
 *            - If the point is in another Comunidad-de-Madrid municipio
 *              (Alcobendas, Móstoles, Leganés, ...) → use that municipality
 *              name as the district. (Per user memory: scope is Comunidad de
 *              Madrid, do NOT delete out-of-municipio courts.)
 *       3. Choose a name:
 *            - If OSM has a non-trivial `name` / `name:es` tag on the pitch
 *              itself → use that EXACTLY (real public reference).
 *            - Otherwise → "Sin Nombre" (skill rule: don't invent).
 *       4. If name or district differs from DB → write update.
 *   - DRY-RUN by default. `--apply` writes. `--limit N` for testing.
 *
 * Usage:
 *   npx tsx scripts/applyGeoEngineerOSM.ts
 *   npx tsx scripts/applyGeoEngineerOSM.ts --limit 50
 *   npx tsx scripts/applyGeoEngineerOSM.ts --apply
 *   npx tsx scripts/applyGeoEngineerOSM.ts --apply --limit 50
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const APPLY = process.argv.includes("--apply");
const LIMIT_IDX = process.argv.indexOf("--limit");
const LIMIT = LIMIT_IDX >= 0 ? parseInt(process.argv[LIMIT_IDX + 1], 10) : Infinity;

const USER_AGENT = "GoalCall-GeoEngineer/3.0 (contact: dev@goalcall.local)";
const NOMINATIM_DELAY_MS = 1100;

type Court = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  district: string | null;
};

// ---------- Districts (Madrid municipio) ----------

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

const CANONICAL_BY_KEY: Map<string, string> = new Map();
for (const d of MADRID_DISTRICTS) CANONICAL_BY_KEY.set(canonKey(d.name), d.name);

const ALIASES: Array<[RegExp, string]> = [
  [/^puente\s*vallecas$/i, "Puente de Vallecas"],
  [/^villa\s*vallecas$/i, "Villa de Vallecas"],
  [/^vallecas$/i, "Puente de Vallecas"],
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

function normalizeMadridDistrict(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.split(",")[0].trim();
  if (!trimmed) return null;
  const direct = CANONICAL_BY_KEY.get(canonKey(trimmed));
  if (direct) return direct;
  for (const [rx, canonical] of ALIASES) {
    if (rx.test(stripAccents(trimmed))) return canonical;
  }
  const m = trimmed.match(/^(?:distrito\s+)?(.+)$/i);
  if (m) {
    const c = CANONICAL_BY_KEY.get(canonKey(m[1]));
    if (c) return c;
  }
  return null;
}

function nearestMadridDistrict(lat: number, lon: number): string {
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

// ---------- Overpass (re-fetch original tags for known OSM ids) ----------

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  tags?: Record<string, string>;
};

type OverpassResponse = { elements: OverpassElement[] };

async function overpassQuery(q: string, label: string): Promise<OverpassResponse> {
  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            accept: "application/json",
            "user-agent": USER_AGENT,
          },
          body: `data=${encodeURIComponent(q)}`,
        });
        if (!res.ok) {
          if ((res.status === 504 || res.status === 429) && attempt < 2) {
            await new Promise((r) => setTimeout(r, 15000));
            continue;
          }
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as OverpassResponse;
      } catch (e) {
        lastError = e as Error;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  throw lastError ?? new Error(`All Overpass mirrors failed for ${label}`);
}

function parseOsmId(id: string): { type: "node" | "way" | "relation"; id: number } | null {
  const m = id.match(/^osm:(node|way|relation)\/(\d+)$/);
  if (!m) return null;
  return { type: m[1] as "node" | "way" | "relation", id: parseInt(m[2], 10) };
}

async function fetchTagsForIds(ids: string[]): Promise<Map<string, Record<string, string>>> {
  const out = new Map<string, Record<string, string>>();
  const nodes: number[] = [];
  const ways: number[] = [];
  const relations: number[] = [];
  for (const id of ids) {
    const p = parseOsmId(id);
    if (!p) continue;
    if (p.type === "node") nodes.push(p.id);
    else if (p.type === "way") ways.push(p.id);
    else relations.push(p.id);
  }
  const chunkSize = 300;
  const chunk = <T>(arr: T[]) => {
    const r: T[][] = [];
    for (let i = 0; i < arr.length; i += chunkSize) r.push(arr.slice(i, i + chunkSize));
    return r;
  };
  const nodeChunks = chunk(nodes);
  const wayChunks = chunk(ways);
  const relChunks = chunk(relations);
  const maxLen = Math.max(nodeChunks.length, wayChunks.length, relChunks.length);

  for (let i = 0; i < maxLen; i++) {
    const parts: string[] = [];
    const n = nodeChunks[i];
    const w = wayChunks[i];
    const r = relChunks[i];
    if (n && n.length) parts.push(`node(id:${n.join(",")});`);
    if (w && w.length) parts.push(`way(id:${w.join(",")});`);
    if (r && r.length) parts.push(`relation(id:${r.join(",")});`);
    if (parts.length === 0) continue;
    const q = `[out:json][timeout:90];(${parts.join("")});out tags;`;
    console.log(`  Overpass batch ${i + 1}/${maxLen} (${parts.length} types)...`);
    const resp = await overpassQuery(q, `tags batch ${i + 1}`);
    for (const el of resp.elements) {
      out.set(`osm:${el.type}/${el.id}`, el.tags ?? {});
    }
    if (i < maxLen - 1) await new Promise((res) => setTimeout(res, 1500));
  }
  return out;
}

// ---------- Nominatim ----------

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
        headers: { "user-agent": USER_AGENT, accept: "application/json" },
      });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 5000 * attempt));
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

// ---------- Name + district decision ----------

function pickRealName(tags: Record<string, string>): string | null {
  // Strict: only OSM `name` / `name:es` directly on the pitch. No donor names.
  const raw = (tags.name ?? tags["name:es"] ?? "").trim();
  if (raw.length < 2) return null;
  // Reject purely numeric / placeholder names that crept into OSM
  if (/^[\W_\d]+$/.test(raw)) return null;
  return raw;
}

function pickDistrict(
  court: Court,
  resp: NominatimResponse,
): { district: string; source: "madrid-borough" | "madrid-fallback" | "municipality" } {
  const a = resp.address ?? {};
  const cityField = (a.city ?? a.town ?? a.village ?? a.municipality ?? null) || null;
  const isMadridMunicipio = (cityField ?? "").toLowerCase() === "madrid";

  if (isMadridMunicipio) {
    const raw = a.borough ?? a.city_district ?? a.suburb ?? a.neighbourhood ?? null;
    const normalized = normalizeMadridDistrict(raw);
    if (normalized) return { district: normalized, source: "madrid-borough" };
    return {
      district: nearestMadridDistrict(court.latitude, court.longitude),
      source: "madrid-fallback",
    };
  }

  // Outside Madrid municipio but inside Comunidad de Madrid.
  // Use municipality name (Alcobendas, Móstoles, Leganés, etc.)
  const muni = cityField ?? a.county ?? court.district ?? "Desconocido";
  return { district: muni, source: "municipality" };
}

// ---------- Main ----------

type Decision = {
  court: Court;
  proposedName: string;
  proposedDistrict: string;
  nameChanged: boolean;
  districtChanged: boolean;
  nameSource: "osm" | "sin-nombre";
  districtSource: "madrid-borough" | "madrid-fallback" | "municipality";
  rawDistrict: string | null;
  cityField: string | null;
};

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

  // 1. Load courts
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

  // 2. Filter out Ciudad Lineal (skill rule)
  const skipped = all.filter((c) => (c.district ?? "").trim() === "Ciudad Lineal");
  let candidates = all.filter((c) => (c.district ?? "").trim() !== "Ciudad Lineal");
  console.log(`  ${skipped.length} courts skipped (Ciudad Lineal — left intact)`);
  console.log(`  ${candidates.length} candidates for enrichment`);

  if (LIMIT !== Infinity) {
    candidates = candidates.slice(0, LIMIT);
    console.log(`  (limited to first ${candidates.length} for this run)`);
  }
  console.log("");

  // 3. Batch-fetch OSM tags for all candidates
  console.log("Fetching OSM tags for candidate courts...");
  const tagsById = await fetchTagsForIds(candidates.map((c) => c.id));
  console.log(`  Got tags for ${tagsById.size}/${candidates.length} courts`);
  console.log("");

  // 4. Nominatim per-court (rate-limited)
  const minutes = Math.ceil((candidates.length * NOMINATIM_DELAY_MS) / 1000 / 60);
  console.log(`Reverse-geocoding ${candidates.length} courts at ~1 req/s (≈${minutes} min)...`);
  console.log("");

  const decisions: Decision[] = [];
  const startedAt = Date.now();
  for (let i = 0; i < candidates.length; i++) {
    const court = candidates[i];
    try {
      const resp = await nominatimReverse(court.latitude, court.longitude);
      const a = resp.address ?? {};
      const cityField = (a.city ?? a.town ?? a.village ?? a.municipality ?? null) || null;
      const rawDistrict = a.borough ?? a.city_district ?? a.suburb ?? a.neighbourhood ?? null;
      const districtPick = pickDistrict(court, resp);

      const tags = tagsById.get(court.id) ?? {};
      const realName = pickRealName(tags);
      const proposedName = realName ?? "Sin Nombre";

      const nameChanged = proposedName !== court.name;
      const districtChanged = districtPick.district !== (court.district ?? "");

      decisions.push({
        court,
        proposedName,
        proposedDistrict: districtPick.district,
        nameChanged,
        districtChanged,
        nameSource: realName ? "osm" : "sin-nombre",
        districtSource: districtPick.source,
        rawDistrict,
        cityField,
      });

      if (nameChanged || districtChanged || i % 100 === 0) {
        const tag = nameChanged && districtChanged
          ? "N+D"
          : nameChanged
            ? "NAME"
            : districtChanged
              ? "DIST"
              : "ok ";
        console.log(
          `  ${String(i + 1).padStart(4)}/${candidates.length}  ${tag.padEnd(4)}  ${(court.name).slice(0, 50).padEnd(50)}  → "${proposedName.slice(0, 50)}"  [${court.district ?? "?"} → ${districtPick.district}]`,
        );
      }
    } catch (e) {
      console.log(`  ${String(i + 1).padStart(4)}/${candidates.length}  ERROR  ${court.name}: ${(e as Error).message}`);
    }

    if (i < candidates.length - 1) {
      await new Promise((r) => setTimeout(r, NOMINATIM_DELAY_MS));
    }
  }
  const elapsedMin = ((Date.now() - startedAt) / 1000 / 60).toFixed(1);

  // 5. Report
  const toUpdate = decisions.filter((d) => d.nameChanged || d.districtChanged);
  const renamed = decisions.filter((d) => d.nameChanged);
  const districtCorrected = decisions.filter((d) => d.districtChanged);
  const wipedToSinNombre = decisions.filter((d) => d.nameChanged && d.proposedName === "Sin Nombre");
  const realNameKept = decisions.filter((d) => !d.nameChanged && d.nameSource === "osm");
  const realNameRecovered = decisions.filter((d) => d.nameChanged && d.nameSource === "osm");

  console.log("");
  console.log("=== geo_engineer report ===");
  console.log(`  Processed:                 ${decisions.length} (in ${elapsedMin} min)`);
  console.log(`  Ciudad Lineal preserved:   ${skipped.length}`);
  console.log(`  To update:                 ${toUpdate.length}`);
  console.log(`    name changed:            ${renamed.length}`);
  console.log(`    district changed:        ${districtCorrected.length}`);
  console.log(`    → "Sin Nombre":          ${wipedToSinNombre.length}`);
  console.log(`    → recovered real OSM:    ${realNameRecovered.length}`);
  console.log(`  Already correct names:     ${realNameKept.length}`);
  console.log("");

  // Sample of per-court log in the format requested by the skill
  if (toUpdate.length > 0) {
    console.log("=== Sample of updates (first 25) ===");
    for (const d of toUpdate.slice(0, 25)) {
      console.log("---");
      console.log(`Court ID:     ${d.court.id}`);
      console.log(`Old Name:     ${d.court.name}`);
      console.log(`New Name:     ${d.proposedName}`);
      console.log(`Old District: ${d.court.district ?? "(null)"}`);
      console.log(`New District: ${d.proposedDistrict}`);
      console.log(`Source:       OSM tags + Nominatim (${d.districtSource})`);
    }
    console.log("---");
  }

  console.log("");
  console.log("Name source breakdown:");
  console.log(`  real OSM name → kept/used: ${realNameKept.length + realNameRecovered.length}`);
  console.log(`  no real name  → Sin Nombre: ${wipedToSinNombre.length + decisions.filter((d) => !d.nameChanged && d.proposedName === "Sin Nombre").length}`);

  console.log("");
  console.log("District source breakdown:");
  const distBySrc: Record<string, number> = {};
  for (const d of decisions) distBySrc[d.districtSource] = (distBySrc[d.districtSource] ?? 0) + 1;
  for (const [k, v] of Object.entries(distBySrc)) console.log(`  ${k.padEnd(20)} ${v}`);

  if (!APPLY) {
    console.log("");
    console.log(`DRY-RUN. ${toUpdate.length} updates not written. Re-run with --apply.`);
    return;
  }

  if (toUpdate.length === 0) {
    console.log("Nothing to update.");
    return;
  }

  console.log("");
  console.log(`Writing ${toUpdate.length} updates to Supabase...`);
  const chunkSize = 200;
  for (let i = 0; i < toUpdate.length; i += chunkSize) {
    const chunk = toUpdate.slice(i, i + chunkSize);
    const rows = chunk.map((d) => ({
      id: d.court.id,
      name: d.proposedName,
      latitude: d.court.latitude,
      longitude: d.court.longitude,
      district: d.proposedDistrict,
    }));
    const { error } = await supabase.from("courts").upsert(rows, { onConflict: "id" });
    if (error) throw error;
    console.log(`  ${Math.min(i + chunkSize, toUpdate.length)}/${toUpdate.length}`);
  }

  console.log("");
  console.log("=== Done ===");
  console.log(`  Updated:                  ${toUpdate.length}`);
  console.log(`  Names → "Sin Nombre":     ${wipedToSinNombre.length}`);
  console.log(`  Names → real OSM name:    ${realNameRecovered.length}`);
  console.log(`  Districts corrected:      ${districtCorrected.length}`);
  console.log(`  Ciudad Lineal untouched:  ${skipped.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
