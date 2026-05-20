/**
 * geo_engineer supplemental pass for low-coverage central distritos.
 *
 * The main refresh pipeline (refreshCourtsMadrid.ts) rejects ~98 OSM pitches
 * across Centro / Arganzuela / Retiro / Salamanca / Tetuán / Chamberí because
 * they look school-adjacent or lack a strong name donor. In the dense central
 * districts that filter is too aggressive — many of those pitches are real
 * public canchas in plazas / parques.
 *
 * This script applies a softer rescue filter:
 *   - Anchored to the Madrid distrito polygon (admin_level=9), so no global
 *     homonym contamination.
 *   - Public access only (reject access=private/customers/members/no/permit,
 *     reject fee=yes).
 *   - Reject banned-name keywords.
 *   - REQUIRE a park or sports_centre name donor within 180 m. Without a real
 *     name donor we don't insert — barrio/district fallback names are too vague
 *     in the central districts where streets matter more than barrios.
 *   - Skip if within 30 m of a court already in the DB (dedup).
 *
 * Dry-run by default. --apply inserts new courts.
 *
 * Usage:
 *   npx tsx scripts/proposeSupplementalCourts.ts
 *   npx tsx scripts/proposeSupplementalCourts.ts --apply
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const APPLY = process.argv.includes("--apply");

const TARGET_DISTRICTS = [
  "Centro",
  "Arganzuela",
  "Retiro",
  "Salamanca",
  "Tetuán",
  "Chamberí",
];

const DEDUP_M = 30;
const PARK_NAME_RADIUS_M = 180;
const SPORTS_CENTRE_NAME_RADIUS_M = 120;
const EARTH_R = 6371000;

const BANNED_NAME_RX =
  /\b(bernab[ée]u|metropolitano|wanda|cerro del espino|coliseum|alfonso p[eé]rez|ciudad (real madrid|del f[uú]tbol|deportiva)|valdebebas|alfredo di st[eé]fano|di st[eé]fano|estadio de vallecas|teresa rivero|club|privad[oa]|academia|residencial|colegio|colegial|escuela|instituto(?!\b\s+municipal)|country club|f[uú]tbol club|cf real|real madrid|atl[eé]tico de madrid|rayo vallecano|getafe cf|leganes|legan[eé]s)\b/i;
const STADIUM_DONOR_RX =
  /\b(bernab[ée]u|metropolitano|wanda|estadio|stadium|ciudad (real madrid|del f[uú]tbol|deportiva)|valdebebas|cerro del espino|alfredo di st[eé]fano|di st[eé]fano|coliseum|teresa rivero)\b/i;
const PRIVATE_ACCESS = new Set(["private", "customers", "members", "no", "permit"]);

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};
type OverpassResponse = { elements: OverpassElement[] };

type NamedPlace = { name: string; lat: number; lon: number };
type Court = { id: string; name: string; latitude: number; longitude: number; district: string | null };

function osmId(el: OverpassElement) {
  return `osm:${el.type}/${el.id}`;
}
function pickLatLon(el: OverpassElement) {
  if (el.type === "node" && el.lat != null && el.lon != null) return { lat: el.lat, lon: el.lon };
  if (el.center) return { lat: el.center.lat, lon: el.center.lon };
  return null;
}
function haversineM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat));
  return 2 * EARTH_R * Math.asin(Math.sqrt(h));
}
function isPublicAccess(tags: Record<string, string>): boolean {
  const access = (tags.access ?? "").toLowerCase().trim();
  if (PRIVATE_ACCESS.has(access)) return false;
  if ((tags.fee ?? "").toLowerCase() === "yes") return false;
  return true;
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

async function overpass(q: string, label: string): Promise<OverpassResponse> {
  let lastErr: Error | null = null;
  for (const ep of OVERPASS_ENDPOINTS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(ep, {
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
        return (await res.json()) as OverpassResponse;
      } catch (e) {
        lastErr = e as Error;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  throw lastErr ?? new Error(`Overpass failed for ${label}`);
}

async function fetchDistrictData(district: string) {
  const q = `
    [out:json][timeout:90];
    area["name"="Madrid"]["admin_level"="8"]->.madrid;
    relation["name"="${district}"]["admin_level"="9"](area.madrid)->.distRel;
    .distRel map_to_area->.distArea;
    (
      node["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](area.distArea);
      way["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](area.distArea);
      relation["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](area.distArea);
      way["leisure"="park"]["name"](area.distArea);
      relation["leisure"="park"]["name"](area.distArea);
      way["leisure"="sports_centre"]["name"](area.distArea);
      node["leisure"="sports_centre"]["name"](area.distArea);
      relation["leisure"="sports_centre"]["name"](area.distArea);
    );
    out center tags;
  `;
  return overpass(q, `district ${district}`);
}

function toNamedPlaces(resp: OverpassResponse, leisure: "park" | "sports_centre"): NamedPlace[] {
  const out: NamedPlace[] = [];
  for (const el of resp.elements) {
    if ((el.tags?.leisure ?? "") !== leisure) continue;
    const name = (el.tags?.name ?? el.tags?.["name:es"] ?? "").trim();
    if (!name) continue;
    const ll = pickLatLon(el);
    if (!ll) continue;
    out.push({ name, lat: ll.lat, lon: ll.lon });
  }
  return out;
}

function findNearestNamed(places: NamedPlace[], lat: number, lon: number, maxM: number): NamedPlace | null {
  let best: NamedPlace | null = null;
  let bestD = Infinity;
  for (const p of places) {
    const d = haversineM({ lat, lon }, { lat: p.lat, lon: p.lon });
    if (d < bestD && d <= maxM) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

async function main() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}`);
  console.log("");

  const { data: dbRaw, error } = await supabase
    .from("courts")
    .select("id,name,latitude,longitude,district");
  if (error) throw error;
  const db: Court[] = (dbRaw ?? []) as Court[];
  const dbById = new Map(db.map((c) => [c.id, c]));
  console.log(`DB has ${db.length} courts.`);
  console.log("");

  // Per-district lookup
  const proposalsByDistrict = new Map<string, Court[]>();
  const rejectionsByDistrict = new Map<string, Array<{ id: string; reason: string }>>();
  const totalBeforeByDistrict = new Map<string, number>();

  for (const district of TARGET_DISTRICTS) {
    totalBeforeByDistrict.set(district, db.filter((c) => c.district === district).length);
    proposalsByDistrict.set(district, []);
    rejectionsByDistrict.set(district, []);

    process.stdout.write(`-- ${district} `.padEnd(60, "-") + "\n");
    const resp = await fetchDistrictData(district);
    const parks = toNamedPlaces(resp, "park");
    const sportsCentres = toNamedPlaces(resp, "sports_centre");
    const pitches = resp.elements.filter((el) => (el.tags?.leisure ?? "") === "pitch");
    console.log(`  OSM pitches in distrito: ${pitches.length}  (parks=${parks.length}, sports_centres=${sportsCentres.length})`);

    for (const el of pitches) {
      const id = osmId(el);
      const ll = pickLatLon(el);
      if (!ll) {
        rejectionsByDistrict.get(district)!.push({ id, reason: "no coords" });
        continue;
      }
      if (dbById.has(id)) continue; // already imported
      const tags = el.tags ?? {};

      if (!isPublicAccess(tags)) {
        rejectionsByDistrict.get(district)!.push({ id, reason: `access=${tags.access ?? "?"}` });
        continue;
      }
      const ownName = (tags.name ?? tags["name:es"] ?? "").trim();
      if (ownName && BANNED_NAME_RX.test(ownName)) {
        rejectionsByDistrict.get(district)!.push({ id, reason: `banned name "${ownName}"` });
        continue;
      }

      const sc = findNearestNamed(sportsCentres, ll.lat, ll.lon, SPORTS_CENTRE_NAME_RADIUS_M);
      const park = findNearestNamed(parks, ll.lat, ll.lon, PARK_NAME_RADIUS_M);
      let pickedName: string | null = null;
      let nameSource: "osm" | "sports_centre" | "park" = "osm";
      if (ownName && ownName.length > 1) {
        pickedName = ownName;
        nameSource = "osm";
      } else if (sc) {
        pickedName = `Cancha Fútbol ${sc.name}`;
        nameSource = "sports_centre";
      } else if (park) {
        pickedName = `Pistas ${park.name}`;
        nameSource = "park";
      } else {
        rejectionsByDistrict.get(district)!.push({ id, reason: "no name donor (park/sports_centre) within radius" });
        continue;
      }
      if (STADIUM_DONOR_RX.test(pickedName)) {
        rejectionsByDistrict.get(district)!.push({ id, reason: `donor name "${pickedName}" looks stadium-like` });
        continue;
      }

      // Dedup vs existing DB courts (proximity).
      const dup = db.find((c) => haversineM(ll, { lat: c.latitude, lon: c.longitude }) < DEDUP_M);
      if (dup) {
        rejectionsByDistrict.get(district)!.push({ id, reason: `within ${DEDUP_M} m of DB court "${dup.name}" (${dup.id})` });
        continue;
      }
      // Dedup vs proposals we already accepted this run.
      const proposals = proposalsByDistrict.get(district)!;
      const dupP = proposals.find((c) => haversineM(ll, { lat: c.latitude, lon: c.longitude }) < DEDUP_M);
      if (dupP) {
        rejectionsByDistrict.get(district)!.push({ id, reason: `within ${DEDUP_M} m of proposed court "${dupP.name}"` });
        continue;
      }

      proposals.push({
        id,
        name: pickedName,
        latitude: ll.lat,
        longitude: ll.lon,
        district,
      });
    }

    // Disambiguate identical names within proposals + against existing DB
    const proposals = proposalsByDistrict.get(district)!;
    const nameCounts = new Map<string, number>();
    for (const c of db) nameCounts.set(c.name, (nameCounts.get(c.name) ?? 0) + 1);
    for (const c of proposals) nameCounts.set(c.name, (nameCounts.get(c.name) ?? 0) + 1);
    // For proposed courts that share a name (whether with DB or each other), add a numeric suffix.
    const usedNames = new Set(db.map((c) => c.name));
    for (const p of proposals) {
      if (!usedNames.has(p.name) && (nameCounts.get(p.name) ?? 1) === 1) {
        usedNames.add(p.name);
        continue;
      }
      let i = 2;
      while (usedNames.has(`${p.name} (${i})`)) i++;
      p.name = `${p.name} (${i})`;
      usedNames.add(p.name);
    }

    console.log(`  Proposals: ${proposals.length}`);
    for (const p of proposals.slice(0, 20)) {
      console.log(`    ${p.id.padEnd(28)} ${p.name.slice(0, 50).padEnd(50)} ${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`);
    }
    if (proposals.length > 20) console.log(`    ... +${proposals.length - 20} more`);
    console.log("");
    await new Promise((r) => setTimeout(r, 3000)); // be nice to Overpass
  }

  // === Summary
  console.log("=== Supplemental proposals summary ===");
  let totalProposals = 0;
  for (const district of TARGET_DISTRICTS) {
    const before = totalBeforeByDistrict.get(district)!;
    const proposals = proposalsByDistrict.get(district)!;
    totalProposals += proposals.length;
    console.log(`  ${district.padEnd(22)} before=${String(before).padStart(3)}  +${proposals.length}  → after=${before + proposals.length}`);
  }
  console.log(`  TOTAL                   +${totalProposals}`);
  console.log("");

  if (!APPLY) {
    console.log("DRY-RUN. Re-run with --apply to insert these courts.");
    return;
  }

  // Apply: insert all proposals
  const allProposals: Court[] = [];
  for (const arr of proposalsByDistrict.values()) allProposals.push(...arr);
  if (allProposals.length === 0) {
    console.log("Nothing to insert.");
    return;
  }
  console.log(`Inserting ${allProposals.length} courts...`);
  const chunkSize = 200;
  for (let i = 0; i < allProposals.length; i += chunkSize) {
    const chunk = allProposals.slice(i, i + chunkSize);
    const { error } = await supabase.from("courts").upsert(chunk, { onConflict: "id" });
    if (error) throw error;
    console.log(`  ${Math.min(i + chunkSize, allProposals.length)}/${allProposals.length}`);
  }
  console.log("Done.");
}

main().catch((e) => { console.error(e); process.exit(1); });
