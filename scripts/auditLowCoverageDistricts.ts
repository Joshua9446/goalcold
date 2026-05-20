/**
 * geo_engineer audit: for each underrepresented Madrid distrito, query OSM
 * directly within that distrito's polygon and compare against the DB.
 *
 * Goal: confirm that low court counts in Centro / Chamberí / Salamanca / Tetuán
 * / Retiro / Arganzuela reflect real geographic density and not a filtering
 * miss in refreshCourtsMadrid.ts.
 *
 * We use Overpass `area["name"="<distrito>"]["admin_level"="9"]` to scope the
 * search to that exact distrito polygon, then count soccer/futsal/football
 * pitches inside. We compare the OSM count vs the DB count, and list any OSM
 * pitches whose id is missing from the DB so we can see if we filtered them
 * out (probably school / private / stadium).
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const LOW_COVERAGE_DISTRICTS = [
  "Centro",
  "Arganzuela",
  "Retiro",
  "Salamanca",
  "Tetuán",
  "Chamberí",
];

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

async function overpassQuery(q: string, label: string): Promise<{ elements: OverpassElement[] }> {
  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            accept: "application/json",
            "user-agent": "GoalCall-GeoEngineer/1.0",
          },
          body: `data=${encodeURIComponent(q)}`,
        });
        if (!res.ok) {
          if (res.status === 504 && attempt < 2) {
            await new Promise((r) => setTimeout(r, 15000));
            continue;
          }
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as { elements: OverpassElement[] };
      } catch (e) {
        lastError = e as Error;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  throw lastError ?? new Error(`All Overpass mirrors failed for ${label}`);
}

function osmId(el: OverpassElement) {
  return `osm:${el.type}/${el.id}`;
}

function pickLatLon(el: OverpassElement) {
  if (el.type === "node" && el.lat != null && el.lon != null) return { lat: el.lat, lon: el.lon };
  if (el.center) return { lat: el.center.lat, lon: el.center.lon };
  return null;
}

async function fetchPitchesInDistrict(district: string) {
  // Anchor to Madrid municipio (admin_level=8) to disambiguate from worldwide
  // homonyms ("Centro" matches dozens of districts globally). Then resolve the
  // distrito polygon (admin_level=9) inside Madrid and use it as the search area.
  const q = `
    [out:json][timeout:90];
    area["name"="Madrid"]["admin_level"="8"]->.madrid;
    relation["name"="${district}"]["admin_level"="9"](area.madrid)->.distRel;
    .distRel map_to_area->.distArea;
    (
      node["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](area.distArea);
      way["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](area.distArea);
      relation["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](area.distArea);
    );
    out center tags;
  `;
  return overpassQuery(q, `pitches in ${district}`);
}

async function main() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: dbCourts, error } = await supabase
    .from("courts")
    .select("id,name,district,latitude,longitude");
  if (error) throw error;

  const dbById = new Map((dbCourts ?? []).map((c) => [c.id, c]));
  const dbByDistrict = new Map<string, typeof dbCourts>();
  for (const c of dbCourts ?? []) {
    const arr = dbByDistrict.get(c.district ?? "(null)") ?? [];
    arr.push(c);
    dbByDistrict.set(c.district ?? "(null)", arr);
  }

  console.log(`Total courts in DB: ${dbCourts?.length}`);
  console.log("");
  console.log("== Low-coverage districts — OSM truth check ==");
  console.log("");

  for (const district of LOW_COVERAGE_DISTRICTS) {
    process.stdout.write(`-- ${district} `.padEnd(60, "-") + "\n");
    const inDb = dbByDistrict.get(district) ?? [];
    console.log(`  DB count:       ${inDb.length}`);
    try {
      const resp = await fetchPitchesInDistrict(district);
      const all = resp.elements;
      const withCoords = all.filter((el) => pickLatLon(el) !== null);
      const ids = withCoords.map(osmId);
      const knownInDb = ids.filter((id) => dbById.has(id));
      const unknownToDb = withCoords.filter((el) => !dbById.has(osmId(el)));

      const sportCounts: Record<string, number> = {};
      for (const el of withCoords) {
        const s = (el.tags?.sport ?? "(unset)").toLowerCase();
        sportCounts[s] = (sportCounts[s] ?? 0) + 1;
      }

      console.log(`  OSM raw count:  ${all.length} (${withCoords.length} with coords)`);
      console.log(`  Already in DB:  ${knownInDb.length}`);
      console.log(`  Missing in DB:  ${unknownToDb.length}`);
      console.log(
        `  By sport:       ${Object.entries(sportCounts)
          .map(([k, v]) => `${k}=${v}`)
          .join(", ")}`,
      );

      if (unknownToDb.length > 0) {
        console.log(`  Sample of missing OSM pitches (likely filtered as school/private):`);
        for (const el of unknownToDb.slice(0, 12)) {
          const t = el.tags ?? {};
          const ll = pickLatLon(el)!;
          const name = (t.name ?? t["name:es"] ?? "(unnamed)").slice(0, 60);
          const reasons: string[] = [];
          if (t.access && ["private", "customers", "members", "no", "permit"].includes(t.access)) reasons.push(`access=${t.access}`);
          if (t.fee === "yes") reasons.push("fee=yes");
          if (t.operator) reasons.push(`op="${t.operator.slice(0, 30)}"`);
          console.log(
            `    ${osmId(el).padEnd(28)} sport=${(t.sport ?? "?").padEnd(7)} ${name.padEnd(40)} ${ll.lat.toFixed(5)},${ll.lon.toFixed(5)} ${reasons.join(" ")}`,
          );
        }
      }
    } catch (e) {
      console.log(`  Overpass error: ${(e as Error).message}`);
    }
    console.log("");
    await new Promise((r) => setTimeout(r, 3000)); // be nice to Overpass
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
