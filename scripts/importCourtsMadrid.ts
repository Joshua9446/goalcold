import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

// Load .env.local
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

type OverpassElement =
  | {
      type: "node";
      id: number;
      lat: number;
      lon: number;
      tags?: Record<string, string>;
    }
  | {
      type: "way" | "relation";
      id: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    };

type OverpassResponse = {
  elements: OverpassElement[];
};

const MADRID_BBOX = {
  south: 40.312,
  west: -3.888,
  north: 40.56,
  east: -3.517,
};

function osmId(el: OverpassElement) {
  return `osm:${el.type}/${el.id}`;
}

function pickLatLon(el: OverpassElement) {
  if (el.type === "node") return { lat: el.lat, lon: el.lon };
  if (el.center) return { lat: el.center.lat, lon: el.center.lon };
  return null;
}

function pickDistrict(tags?: Record<string, string>) {
  if (!tags) return null;
  return (
    tags["addr:district"] ??
    tags["is_in:suburb"] ??
    tags["addr:suburb"] ??
    tags["is_in"] ??
    null
  );
}

async function fetchOverpass(): Promise<OverpassResponse> {
  const q = `
    [out:json][timeout:60];
    (
      node["leisure"="pitch"]["sport"~"^(soccer|futsal)$"](${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east});
      way["leisure"="pitch"]["sport"~"^(soccer|futsal)$"](${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east});
      relation["leisure"="pitch"]["sport"~"^(soccer|futsal)$"](${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east});
    );
    out center tags;
  `;

  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Fetching Overpass data (attempt ${attempt}/${maxRetries})...`);
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "content-type": "text/plain; charset=utf-8" },
        body: q,
      });

      if (!res.ok) {
        const text = await res.text();
        if (res.status === 504 && attempt < maxRetries) {
          console.log(`Overpass timeout (504). Waiting 30s before retry...`);
          await new Promise((r) => setTimeout(r, 30000));
          continue;
        }
        throw new Error(`Overpass error: ${res.status} ${text.slice(0, 500)}`);
      }

      const data = await res.json() as OverpassResponse;
      console.log(`✓ Fetched ${data.elements.length} elements from Overpass`);
      return data;
    } catch (e) {
      lastError = e as Error;
      if (attempt < maxRetries) {
        console.log(`Retry ${attempt} failed: ${lastError.message}`);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  }

  throw lastError || new Error("Failed to fetch Overpass data");
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRole) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env"
    );
  }

  const supabase = createClient(supabaseUrl, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const data = await fetchOverpass();

  const rows = data.elements
    .map((el) => {
      const ll = pickLatLon(el);
      if (!ll) return null;
      const tags = el.tags ?? {};
      const district = pickDistrict(tags);
      const name =
        tags.name ??
        tags["name:es"] ??
        (district ? `Pista ${district}` : "Pista sin nombre");

      return {
        id: osmId(el),
        name,
        latitude: ll.lat,
        longitude: ll.lon,
        district,
      };
    })
    .filter(Boolean) as Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    district: string | null;
  }>;

  const chunkSize = 500;
  let upserted = 0;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase
      .from("courts")
      .upsert(chunk, { onConflict: "id" });
    if (error) throw error;
    upserted += chunk.length;
    console.log(`Upserted ${upserted}/${rows.length}`);
  }

  console.log(`Done. Courts: ${rows.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

