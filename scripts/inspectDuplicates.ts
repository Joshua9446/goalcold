/**
 * Inspect duplicate court names in DB + what extra OSM tags are available
 * on each so we can disambiguate.
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

type Court = { id: string; name: string; latitude: number; longitude: number; district: string | null };

async function fetchOverpassTagsForIds(osmIds: string[]) {
  // ids look like "osm:way/12345" or "osm:node/12345"
  const parsed = osmIds
    .map((id) => {
      const m = id.match(/^osm:(node|way|relation)\/(\d+)$/);
      return m ? { type: m[1] as "node" | "way" | "relation", id: m[2] } : null;
    })
    .filter(Boolean) as Array<{ type: "node" | "way" | "relation"; id: string }>;

  // Build a single Overpass query
  const parts = parsed.map((p) => `${p.type}(${p.id});`).join("");
  const q = `[out:json][timeout:60];(${parts});out center tags;`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": "GoalCall-Inspector/1.0",
    },
    body: `data=${encodeURIComponent(q)}`,
  });
  if (!res.ok) throw new Error(`Overpass: ${res.status}`);
  return (await res.json()) as { elements: Array<{ type: string; id: number; tags?: Record<string, string> }> };
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const all: Court[] = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("courts")
      .select("id,name,latitude,longitude,district")
      .range(from, from + 999);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as Court[]));
    if (data.length < 1000) break;
    from += 1000;
  }

  // Group by name
  const byName = new Map<string, Court[]>();
  for (const c of all) {
    const arr = byName.get(c.name) ?? [];
    arr.push(c);
    byName.set(c.name, arr);
  }

  const duplicates = [...byName.entries()]
    .filter(([, arr]) => arr.length > 1)
    .sort((a, b) => b[1].length - a[1].length);

  console.log(`Total courts: ${all.length}`);
  console.log(`Unique names: ${byName.size}`);
  console.log(`Names shared by 2+ courts: ${duplicates.length}`);
  console.log("");
  console.log("=== Top 25 duplicated names ===");
  for (const [name, arr] of duplicates.slice(0, 25)) {
    console.log(`  ${arr.length.toString().padStart(3)} × "${name}"`);
  }

  // Sample one "Pistas Parque ..." duplicate group to see what OSM tags exist
  const sampleGroup = duplicates.find(([n, arr]) => n.startsWith("Pistas ") && arr.length >= 2 && arr.length <= 8);
  if (sampleGroup) {
    const [name, arr] = sampleGroup;
    console.log("");
    console.log(`=== Sample park group: "${name}" (${arr.length} courts) ===`);
    const tagResp = await fetchOverpassTagsForIds(arr.map((c) => c.id));
    const tagsById = new Map<string, Record<string, string>>();
    for (const el of tagResp.elements) {
      tagsById.set(`osm:${el.type}/${el.id}`, el.tags ?? {});
    }
    for (const c of arr) {
      const t = tagsById.get(c.id) ?? {};
      const keys = ["name", "ref", "sport", "surface", "addr:street", "addr:housenumber", "operator", "lit"];
      const summary = keys
        .filter((k) => t[k])
        .map((k) => `${k}=${t[k]}`)
        .join(" | ");
      console.log(`  ${c.id}  [${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}]  ${summary || "(no extra tags)"}`);
    }
  }

  // Sample a "Cancha District" group
  const sampleDistrict = duplicates.find(([n, arr]) => n.startsWith("Cancha ") && arr.length >= 4 && arr.length <= 10);
  if (sampleDistrict) {
    const [name, arr] = sampleDistrict;
    console.log("");
    console.log(`=== Sample district fallback group: "${name}" (${arr.length} courts) ===`);
    const tagResp = await fetchOverpassTagsForIds(arr.map((c) => c.id));
    const tagsById = new Map<string, Record<string, string>>();
    for (const el of tagResp.elements) {
      tagsById.set(`osm:${el.type}/${el.id}`, el.tags ?? {});
    }
    for (const c of arr) {
      const t = tagsById.get(c.id) ?? {};
      const keys = ["name", "ref", "sport", "surface", "addr:street", "addr:housenumber", "addr:suburb", "addr:neighbourhood", "operator"];
      const summary = keys
        .filter((k) => t[k])
        .map((k) => `${k}=${t[k]}`)
        .join(" | ");
      console.log(`  ${c.id}  [${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}]  ${summary || "(no extra tags)"}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
