/**
 * Upsert manually-curated courts from `scripts/manualCourts.ts` into Supabase.
 *
 *   npx tsx scripts/addManualCourts.ts          # dry-run
 *   npx tsx scripts/addManualCourts.ts --apply  # write to DB
 *
 * IDs are `manual:<slug-of-name>` so they never collide with OSM-derived ids
 * and the refresh pipeline ignores them.
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";
import { MANUAL_COURTS, type ManualCourt } from "./manualCourts";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const APPLY = process.argv.includes("--apply");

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

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function toRow(c: ManualCourt) {
  const slug = slugify(c.name);
  if (!slug) throw new Error(`Empty slug for "${c.name}"`);
  return {
    id: `manual:${slug}`,
    name: c.name,
    latitude: c.latitude,
    longitude: c.longitude,
    district: c.district ?? nearestDistrict(c.latitude, c.longitude),
  };
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  const supa = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const rows = MANUAL_COURTS.map(toRow);
  console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}`);
  console.log(`Manual courts to upsert: ${rows.length}`);
  console.log("");
  for (const r of rows) {
    console.log(`  ${r.id}`);
    console.log(`     ${r.name}`);
    console.log(`     [${r.latitude}, ${r.longitude}]  → ${r.district}`);
  }

  if (!APPLY) {
    console.log("");
    console.log("DRY-RUN. Re-run with --apply to write to DB.");
    return;
  }

  const { error } = await supa.from("courts").upsert(rows, { onConflict: "id" });
  if (error) throw error;
  console.log("");
  console.log(`✓ Upserted ${rows.length} manual courts.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
