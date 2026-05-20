/**
 * One-off: list any courts in the DB within 500 m of the Riyadh Air Metropolitano
 * to find out why a Metropolitano-area marker is still appearing on the map.
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

// Metropolitano stadium centroid (OSM way 4409945 area)
const METRO = { lat: 40.4362, lon: -3.5995 };
const RADIUS_M = 500;
const EARTH_R = 6371000;

function haversineM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_R * Math.asin(Math.sqrt(h));
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const all: Array<{ id: string; name: string; latitude: number; longitude: number; district: string | null }> = [];
  let from = 0;
  const page = 1000;
  while (true) {
    const { data, error } = await supabase
      .from("courts")
      .select("id,name,latitude,longitude,district")
      .range(from, from + page - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as typeof all));
    if (data.length < page) break;
    from += page;
  }

  const near = all
    .map((c) => ({ ...c, d: haversineM(METRO, { lat: c.latitude, lon: c.longitude }) }))
    .filter((c) => c.d <= RADIUS_M)
    .sort((a, b) => a.d - b.d);

  console.log(`Courts within ${RADIUS_M} m of Metropolitano (${METRO.lat}, ${METRO.lon}):`);
  console.log(`  Total in DB: ${all.length}`);
  console.log(`  Within radius: ${near.length}`);
  console.log("");
  for (const c of near) {
    console.log(`  ${Math.round(c.d).toString().padStart(4)} m  ${c.id}  "${c.name}"  (${c.district ?? "?"})  [${c.latitude}, ${c.longitude}]`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
