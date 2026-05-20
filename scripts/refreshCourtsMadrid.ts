/**
 * Refresh Madrid courts dataset — geo_engineer pass (v2: broadened discovery).
 *
 * Mission (skills/geo_engineer.md):
 *   - Only REAL public neighborhood football/futsal courts.
 *   - Discover more than just sport=soccer/futsal: include multi-sport courts
 *     inside parks & municipal sports_centres (the typical Madrid neighborhood
 *     "cancha"), and sport=football. Exclude pitches inside schools/colegios.
 *   - NO professional stadiums (Bernabéu, Metropolitano, Wanda, Cerro del Espino,
 *     Ciudad Real Madrid/Atlético training centres, etc.).
 *   - Real, recognizable names — borrow nearby park/sports-centre names from OSM
 *     when the pitch itself has no usable name.
 *   - Coordinates from OSM polygon centroid (`out center`), inside Madrid bbox.
 *   - Deduplicate within 30 m.
 *
 * Pipeline:
 *   1. Fetch from Overpass:
 *        a) pitches with sport in {soccer, futsal, football, multi}
 *        b) named parks + sports_centres (name donors + multi-sport gate)
 *        c) stadiums (exclusion zones)
 *        d) schools / education facilities (exclusion zones)
 *   2. Filter pitches:
 *        - valid coords inside Madrid bbox
 *        - public access (reject private/customers/members/no, fee=yes)
 *        - reject obvious club/academy/private/colegio names
 *        - sport=multi ONLY if the pitch sits inside a park or municipal
 *          sports_centre (≤80 m) AND is NOT inside a school polygon (≤120 m).
 *          This captures the typical neighborhood "cancha multiusos" used for
 *          futsal/football, while discarding tennis/basketball-only courts.
 *        - reject any pitch whose tags or proximity (≤40 m) matches a known
 *          professional stadium
 *        - reject pitches inside an OSM stadium element
 *        - reject excessively large pitches (capacity ≥ 2000)
 *        - reject any pitch sitting inside a school polygon (≤60 m centroid)
 *   3. Naming priority:
 *        OSM name → name:es → nearest named sports_centre within 120 m →
 *        nearest named park within 180 m → barrio fallback → district fallback
 *   4. Deduplicate within 30 m, keep best name-quality.
 *   5. Disambiguate identical names by sport → surface → numeric suffix.
 *   6. Diff vs DB; report new / updated / unchanged / stale.
 *   7. DRY-RUN by default. --apply writes, --delete-stale also removes rows
 *      no longer in the cleaned dataset (cascades to plans).
 *
 * Usage:
 *   npx tsx scripts/refreshCourtsMadrid.ts
 *   npx tsx scripts/refreshCourtsMadrid.ts --apply
 *   npx tsx scripts/refreshCourtsMadrid.ts --apply --delete-stale
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

type OverpassElement =
  | { type: "node"; id: number; lat: number; lon: number; tags?: Record<string, string> }
  | { type: "way" | "relation"; id: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

type OverpassResponse = { elements: OverpassElement[] };

type Court = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  district: string | null;
};

type NamedPlace = { name: string; lat: number; lon: number };

const MADRID_BBOX = { south: 40.312, west: -3.888, north: 40.56, east: -3.517 };
const DEDUP_RADIUS_M = 30;
const STADIUM_EXCLUSION_M = 40;
const SCHOOL_EXCLUSION_M = 60;          // pitch centroid inside a school polygon
const MULTI_SPORT_CONTEXT_M = 80;       // sport=multi must sit inside a park/sports_centre this close
const MULTI_SPORT_SCHOOL_GUARD_M = 120; // and NOT within this distance of a school
const SPORTS_CENTRE_NAME_RADIUS_M = 120;
const PARK_NAME_RADIUS_M = 180;
const EARTH_R = 6371000;

const SURFACE_ES: Record<string, string> = {
  artificial_turf: "Césped Artificial",
  grass: "Césped",
  concrete: "Hormigón",
  asphalt: "Asfalto",
  dirt: "Tierra",
  earth: "Tierra",
  ground: "Tierra",
  clay: "Arcilla",
  paving_stones: "Adoquín",
  sand: "Arena",
  rubber: "Caucho",
};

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

const APPLY = process.argv.includes("--apply");
const DELETE_STALE = process.argv.includes("--delete-stale");

function osmId(el: OverpassElement) {
  return `osm:${el.type}/${el.id}`;
}

function pickLatLon(el: OverpassElement) {
  if (el.type === "node") return { lat: el.lat, lon: el.lon };
  if (el.center) return { lat: el.center.lat, lon: el.center.lon };
  return null;
}

function pickDistrict(tags?: Record<string, string>): string | null {
  if (!tags) return null;
  const raw =
    tags["addr:district"] ??
    tags["is_in:suburb"] ??
    tags["addr:suburb"] ??
    tags["addr:city_district"] ??
    tags["is_in"] ??
    null;
  if (!raw) return null;
  return raw.split(",")[0].trim();
}

const PRIVATE_ACCESS = new Set(["private", "customers", "members", "no", "permit"]);

// Reject any pitch whose own name matches these. Covers professional stadiums
// and obvious private/elite venues.
const BANNED_NAME_RX =
  /\b(bernab[ée]u|metropolitano|wanda|cerro del espino|coliseum|alfonso p[eé]rez|ciudad (real madrid|del f[uú]tbol|deportiva)|valdebebas|alfredo di st[eé]fano|di st[eé]fano|estadio de vallecas|teresa rivero|club|privad[oa]|academia|residencial|colegio|colegial|escuela|instituto(?!\b\s+municipal)|country club|f[uú]tbol club|cf real|real madrid|atl[eé]tico de madrid|rayo vallecano|getafe cf|leganes|legan[eé]s)\b/i;

// Banned for being inside / part of a pro stadium complex. Matched against
// nearest sports_centre/park name as well as the pitch's own name.
const STADIUM_DONOR_RX =
  /\b(bernab[ée]u|metropolitano|wanda|estadio|stadium|ciudad (real madrid|del f[uú]tbol|deportiva)|valdebebas|cerro del espino|alfredo di st[eé]fano|di st[eé]fano|coliseum|teresa rivero)\b/i;

function isPublicAccess(tags: Record<string, string>): boolean {
  const access = (tags.access ?? "").toLowerCase().trim();
  if (PRIVATE_ACCESS.has(access)) return false;
  if ((tags.fee ?? "").toLowerCase() === "yes") return false;
  return true;
}

function inBbox(lat: number, lon: number): boolean {
  return lat >= MADRID_BBOX.south && lat <= MADRID_BBOX.north && lon >= MADRID_BBOX.west && lon <= MADRID_BBOX.east;
}

function haversineM(
  a: { latitude?: number; longitude?: number; lat?: number; lon?: number },
  b: { latitude?: number; longitude?: number; lat?: number; lon?: number },
) {
  const aLat = a.latitude ?? a.lat!;
  const aLon = a.longitude ?? a.lon!;
  const bLat = b.latitude ?? b.lat!;
  const bLon = b.longitude ?? b.lon!;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_R * Math.asin(Math.sqrt(h));
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

async function overpassQuery(q: string, label: string): Promise<OverpassResponse> {
  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`  [${label}] ${new URL(endpoint).host} attempt ${attempt}/2...`);
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            accept: "application/json",
            "user-agent": "GoalCall-GeoEngineer/1.0 (contact: dev@goalcall.local)",
          },
          body: `data=${encodeURIComponent(q)}`,
        });
        if (!res.ok) {
          const text = await res.text();
          if (res.status === 504 && attempt < 2) {
            console.log(`    504. Waiting 20s...`);
            await new Promise((r) => setTimeout(r, 20000));
            continue;
          }
          throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
        }
        const data = (await res.json()) as OverpassResponse;
        console.log(`    Got ${data.elements.length} elements`);
        return data;
      } catch (e) {
        lastError = e as Error;
        console.log(`    Failed: ${lastError.message}`);
        if (attempt < 2) await new Promise((r) => setTimeout(r, 4000));
      }
    }
  }
  throw lastError ?? new Error(`All Overpass mirrors failed for ${label}`);
}

async function fetchPitches() {
  const bbox = `${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east}`;
  // Broadened: soccer, futsal, football (loose Spanish usage), multi (typical
  // neighborhood "cancha multiusos"). Multi is gated by park/sports_centre
  // context downstream — we don't blindly trust it.
  const q = `
    [out:json][timeout:120];
    (
      node["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](${bbox});
      way["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](${bbox});
      relation["leisure"="pitch"]["sport"~"^(soccer|futsal|football|multi)$"](${bbox});
    );
    out center tags;
  `;
  return overpassQuery(q, "pitches");
}

async function fetchSchools() {
  const bbox = `${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east}`;
  // Madrid schools / colegios / institutos / universidades. We use their
  // centroids to KICK OUT pitches that sit inside private school complexes.
  const q = `
    [out:json][timeout:90];
    (
      way["amenity"~"^(school|college|university|kindergarten)$"](${bbox});
      relation["amenity"~"^(school|college|university|kindergarten)$"](${bbox});
      way["landuse"="education"](${bbox});
      relation["landuse"="education"](${bbox});
    );
    out center tags;
  `;
  return overpassQuery(q, "schools");
}

async function fetchNameDonors() {
  const bbox = `${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east}`;
  const q = `
    [out:json][timeout:90];
    (
      way["leisure"="park"]["name"](${bbox});
      relation["leisure"="park"]["name"](${bbox});
      way["leisure"="sports_centre"]["name"](${bbox});
      relation["leisure"="sports_centre"]["name"](${bbox});
      node["leisure"="sports_centre"]["name"](${bbox});
    );
    out center tags;
  `;
  return overpassQuery(q, "parks+sports_centres");
}

async function fetchStadiums() {
  const bbox = `${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east}`;
  const q = `
    [out:json][timeout:90];
    (
      way["leisure"="stadium"](${bbox});
      relation["leisure"="stadium"](${bbox});
      node["leisure"="stadium"](${bbox});
    );
    out center tags;
  `;
  return overpassQuery(q, "stadiums");
}

async function fetchBarrios() {
  const bbox = `${MADRID_BBOX.south},${MADRID_BBOX.west},${MADRID_BBOX.north},${MADRID_BBOX.east}`;
  // admin_level=10 in Spain == barrio (~131 in Madrid municipio + neighbouring towns inside the bbox)
  const q = `
    [out:json][timeout:90];
    relation["boundary"="administrative"]["admin_level"="10"]["name"](${bbox});
    out center tags;
  `;
  return overpassQuery(q, "barrios");
}

function cleanBarrioName(raw: string): string | null {
  // Strip "(sin urbanizaciones)" etc. that some adjacent municipalities use on admin_level=10.
  let s = raw.replace(/\s*\([^)]*\)\s*$/g, "").trim();
  // Reject useless administrative labels — let the pitch fall back to its 21-district name instead.
  if (/^distrito municipal\s+[ivx]+$/i.test(s)) return null;
  if (/^secci[oó]n\b/i.test(s)) return null;
  if (s.length < 2) return null;
  return s;
}

function toBarrios(resp: OverpassResponse): NamedPlace[] {
  const out: NamedPlace[] = [];
  for (const el of resp.elements) {
    const raw = (el.tags?.name ?? "").trim();
    const cleaned = cleanBarrioName(raw);
    const ll = pickLatLon(el);
    if (!cleaned || !ll) continue;
    out.push({ name: cleaned, lat: ll.lat, lon: ll.lon });
  }
  return out;
}

function nearestBarrio(barrios: NamedPlace[], lat: number, lon: number): string | null {
  if (barrios.length === 0) return null;
  let best = barrios[0];
  let bestD = Infinity;
  for (const b of barrios) {
    const dLat = lat - b.lat;
    const dLon = lon - b.lon;
    const sq = dLat * dLat + dLon * dLon;
    if (sq < bestD) {
      bestD = sq;
      best = b;
    }
  }
  return best.name;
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

function isStadiumLike(tags: Record<string, string>): boolean {
  if ((tags.leisure ?? "") === "stadium") return true;
  const capacity = parseInt(tags.capacity ?? "0", 10);
  if (!Number.isNaN(capacity) && capacity >= 2000) return true;
  return false;
}

type StadiumPoint = { lat: number; lon: number; name: string };

function toStadiumPoints(resp: OverpassResponse): StadiumPoint[] {
  const out: StadiumPoint[] = [];
  for (const el of resp.elements) {
    const ll = pickLatLon(el);
    if (!ll) continue;
    const name = (el.tags?.name ?? "").trim();
    out.push({ lat: ll.lat, lon: ll.lon, name });
  }
  return out;
}

function nearStadium(lat: number, lon: number, stadiums: StadiumPoint[]): StadiumPoint | null {
  for (const s of stadiums) {
    if (haversineM({ lat, lon }, { lat: s.lat, lon: s.lon }) < STADIUM_EXCLUSION_M) return s;
  }
  return null;
}

type NameSource = "osm_name" | "sports_centre" | "park" | "barrio_fallback" | "district_fallback";

function pickName(
  tags: Record<string, string>,
  ll: { lat: number; lon: number },
  barrio: string | null,
  district: string,
  parks: NamedPlace[],
  sportsCentres: NamedPlace[],
): { name: string; source: NameSource; donor?: string } | null {
  const raw = (tags.name ?? tags["name:es"] ?? "").trim();
  if (raw && raw.length > 1) {
    return { name: raw, source: "osm_name" };
  }
  const sc = findNearestNamed(sportsCentres, ll.lat, ll.lon, SPORTS_CENTRE_NAME_RADIUS_M);
  if (sc) {
    return { name: `Cancha Fútbol ${sc.name}`, source: "sports_centre", donor: sc.name };
  }
  const park = findNearestNamed(parks, ll.lat, ll.lon, PARK_NAME_RADIUS_M);
  if (park) {
    return { name: `Pistas ${park.name}`, source: "park", donor: park.name };
  }
  if (barrio) {
    return { name: `Pista ${barrio}`, source: "barrio_fallback" };
  }
  return { name: `Cancha ${district}`, source: "district_fallback" };
}

function nameQuality(source: NameSource, district: string | null, nameLen: number): number {
  let score = 0;
  if (source === "osm_name") score += 12;
  else if (source === "sports_centre") score += 8;
  else if (source === "park") score += 6;
  else if (source === "barrio_fallback") score += 3;
  else score += 1;
  if (district) score += 2;
  if (nameLen > 8) score += 1;
  return score;
}

type Stats = {
  rawPitches: number;
  rawParks: number;
  rawSportsCentres: number;
  rawStadiums: number;
  rawBarrios: number;
  rawSchools: number;
  noCoords: number;
  outOfBbox: number;
  privateAccess: number;
  stadiumLike: number;
  nearStadium: number;
  insideSchool: number;
  multiNoContext: number;
  multiNearSchool: number;
  bannedName: number;
  bannedDonor: number;
  afterFilter: number;
  dedupRemoved: number;
  finalCount: number;
  bySport: Record<string, number>;
  bySource: Record<NameSource, number>;
  disambiguatedBySport: number;
  disambiguatedBySurface: number;
  disambiguatedByNumber: number;
  uniqueNames: number;
};

function buildCleanedCourts(
  rawPitches: OverpassResponse,
  parks: NamedPlace[],
  sportsCentres: NamedPlace[],
  stadiums: StadiumPoint[],
  barrios: NamedPlace[],
  schools: NamedPlace[],
): { courts: Court[]; stats: Stats; removed: Array<{ id: string; reason: string; name?: string }> } {
  const stats: Stats = {
    rawPitches: rawPitches.elements.length,
    rawParks: parks.length,
    rawSportsCentres: sportsCentres.length,
    rawStadiums: stadiums.length,
    rawBarrios: barrios.length,
    rawSchools: schools.length,
    noCoords: 0,
    outOfBbox: 0,
    privateAccess: 0,
    stadiumLike: 0,
    nearStadium: 0,
    insideSchool: 0,
    multiNoContext: 0,
    multiNearSchool: 0,
    bannedName: 0,
    bannedDonor: 0,
    afterFilter: 0,
    dedupRemoved: 0,
    finalCount: 0,
    bySport: {},
    bySource: { osm_name: 0, sports_centre: 0, park: 0, barrio_fallback: 0, district_fallback: 0 },
    disambiguatedBySport: 0,
    disambiguatedBySurface: 0,
    disambiguatedByNumber: 0,
    uniqueNames: 0,
  };
  const removed: Array<{ id: string; reason: string; name?: string }> = [];

  type Candidate = Court & {
    _quality: number;
    _source: NameSource;
    _sport: string;
    _surface: string;
  };
  const candidates: Candidate[] = [];

  for (const el of rawPitches.elements) {
    const ll = pickLatLon(el);
    if (!ll) {
      stats.noCoords++;
      removed.push({ id: osmId(el), reason: "no-coords" });
      continue;
    }
    if (!inBbox(ll.lat, ll.lon)) {
      stats.outOfBbox++;
      continue;
    }
    const tags = el.tags ?? {};
    if (!isPublicAccess(tags)) {
      stats.privateAccess++;
      removed.push({ id: osmId(el), reason: "private/restricted access", name: tags.name });
      continue;
    }
    if (isStadiumLike(tags)) {
      stats.stadiumLike++;
      removed.push({ id: osmId(el), reason: "stadium-like (leisure=stadium or capacity≥2000)", name: tags.name });
      continue;
    }
    const stadium = nearStadium(ll.lat, ll.lon, stadiums);
    if (stadium) {
      stats.nearStadium++;
      removed.push({ id: osmId(el), reason: `inside stadium "${stadium.name || "(unnamed)"}"`, name: tags.name });
      continue;
    }
    const originalName = (tags.name ?? tags["name:es"] ?? "").trim();
    if (originalName && BANNED_NAME_RX.test(originalName)) {
      stats.bannedName++;
      removed.push({ id: osmId(el), reason: "banned name keyword", name: originalName });
      continue;
    }

    // Reject pitches sitting inside a school complex — BUT respect two
    // overrides used heavily in Madrid:
    //   1. Pitch name or operator clearly says "municipal" / "IDM" /
    //      "polideportivo" / "Ayuntamiento" → it's a public installation
    //      even if it happens to be next to a school.
    //   2. The pitch's nearest named feature is a park or sports_centre,
    //      not the school — meaning it's really in the park.
    const schoolHit = findNearestNamed(schools, ll.lat, ll.lon, SCHOOL_EXCLUSION_M);
    if (schoolHit) {
      const nameLower = (tags.name ?? "").toLowerCase();
      const opLower = (tags.operator ?? "").toLowerCase();
      const opTypeLower = (tags["operator:type"] ?? "").toLowerCase();
      const isMunicipal =
        /\b(idm|instalaci[oó]n deportiva municipal|polideportivo|ayuntamiento|municipal)\b/.test(nameLower) ||
        /\b(municipal|ayuntamiento|public)\b/.test(opLower) ||
        opTypeLower === "municipal" ||
        opTypeLower === "public";

      const nearestSchoolM = haversineM({ lat: ll.lat, lon: ll.lon }, { lat: schoolHit.lat, lon: schoolHit.lon });
      const sc = findNearestNamed(sportsCentres, ll.lat, ll.lon, SPORTS_CENTRE_NAME_RADIUS_M);
      const park = findNearestNamed(parks, ll.lat, ll.lon, PARK_NAME_RADIUS_M);
      const scDist = sc ? haversineM({ lat: ll.lat, lon: ll.lon }, { lat: sc.lat, lon: sc.lon }) : Infinity;
      const parkDist = park ? haversineM({ lat: ll.lat, lon: ll.lon }, { lat: park.lat, lon: park.lon }) : Infinity;
      const publicDist = Math.min(scDist, parkDist);

      if (!isMunicipal && publicDist > nearestSchoolM) {
        stats.insideSchool++;
        removed.push({ id: osmId(el), reason: `inside school "${schoolHit.name}"`, name: tags.name || undefined });
        continue;
      }
    }

    // sport=multi gating: only keep if it sits inside a park or municipal
    // sports_centre. (Same school-vs-public arbitration as above applies.)
    const sportTag = (tags.sport ?? "").toLowerCase().trim();
    if (sportTag === "multi") {
      const inPark = findNearestNamed(parks, ll.lat, ll.lon, MULTI_SPORT_CONTEXT_M);
      const inCentre = findNearestNamed(sportsCentres, ll.lat, ll.lon, MULTI_SPORT_CONTEXT_M);
      if (!inPark && !inCentre) {
        stats.multiNoContext++;
        removed.push({ id: osmId(el), reason: "sport=multi without park/sports_centre context", name: tags.name });
        continue;
      }
      // Tighter school guard for multi — but again only if the school is
      // the closest feature, not just nearby.
      const nearSchool = findNearestNamed(schools, ll.lat, ll.lon, MULTI_SPORT_SCHOOL_GUARD_M);
      if (nearSchool) {
        const ms = haversineM({ lat: ll.lat, lon: ll.lon }, { lat: nearSchool.lat, lon: nearSchool.lon });
        const mp = inPark ? haversineM({ lat: ll.lat, lon: ll.lon }, { lat: inPark.lat, lon: inPark.lon }) : Infinity;
        const mc = inCentre ? haversineM({ lat: ll.lat, lon: ll.lon }, { lat: inCentre.lat, lon: inCentre.lon }) : Infinity;
        if (Math.min(mp, mc) > ms) {
          stats.multiNearSchool++;
          removed.push({ id: osmId(el), reason: `sport=multi too close to school "${nearSchool.name}"`, name: tags.name });
          continue;
        }
      }
    }

    stats.bySport[sportTag || "(unset)"] = (stats.bySport[sportTag || "(unset)"] ?? 0) + 1;

    const tagDistrict = pickDistrict(tags);
    const district = tagDistrict ?? nearestDistrict(ll.lat, ll.lon);
    const barrio = nearestBarrio(barrios, ll.lat, ll.lon);
    const picked = pickName(tags, ll, barrio, district, parks, sportsCentres);
    if (!picked) continue;

    if (picked.donor && STADIUM_DONOR_RX.test(picked.donor)) {
      stats.bannedDonor++;
      removed.push({ id: osmId(el), reason: `donor "${picked.donor}" looks stadium-like` });
      continue;
    }
    if (STADIUM_DONOR_RX.test(picked.name)) {
      stats.bannedDonor++;
      removed.push({ id: osmId(el), reason: `final name "${picked.name}" looks stadium-like` });
      continue;
    }

    candidates.push({
      id: osmId(el),
      name: picked.name,
      latitude: ll.lat,
      longitude: ll.lon,
      district,
      _quality: nameQuality(picked.source, district, picked.name.length),
      _source: picked.source,
      _sport: (tags.sport ?? "").toLowerCase().trim(),
      _surface: (tags.surface ?? "").toLowerCase().trim(),
    });
  }
  stats.afterFilter = candidates.length;

  candidates.sort((a, b) => b._quality - a._quality);
  const accepted: Candidate[] = [];
  for (const c of candidates) {
    let dup = false;
    for (const a of accepted) {
      if (haversineM(c, a) < DEDUP_RADIUS_M) {
        dup = true;
        break;
      }
    }
    if (dup) {
      stats.dedupRemoved++;
    } else {
      accepted.push(c);
      stats.bySource[c._source]++;
    }
  }
  stats.finalCount = accepted.length;

  // ---- Name disambiguation pass ----
  // After geographic dedup we can still have many courts sharing the same name
  // (e.g. 156 × "Pista Latina", 4 pitches inside the same park). We add a
  // discriminator in priority order: sport → surface → geo-sorted number.
  // Goal: every court has a unique, recognizable name.

  const groupByName = () => {
    const m = new Map<string, Candidate[]>();
    for (const c of accepted) {
      const arr = m.get(c.name) ?? [];
      arr.push(c);
      m.set(c.name, arr);
    }
    return m;
  };

  // 1. Sport (futsal stands out from soccer)
  for (const [, group] of groupByName()) {
    if (group.length < 2) continue;
    const futsal = group.filter((c) => c._sport === "futsal");
    const soccer = group.filter((c) => c._sport === "soccer");
    if (futsal.length > 0 && soccer.length > 0) {
      // tag whichever group is the minority (usually futsal)
      const minority = futsal.length <= soccer.length ? futsal : soccer;
      const suffix = minority === futsal ? "Fútbol Sala" : "Fútbol";
      for (const c of minority) {
        c.name = `${c.name} (${suffix})`;
        stats.disambiguatedBySport++;
      }
    }
  }

  // 2. Surface
  for (const [, group] of groupByName()) {
    if (group.length < 2) continue;
    const surfaces = new Set(group.map((c) => c._surface).filter((s) => s.length > 0));
    if (surfaces.size >= 2) {
      for (const c of group) {
        const es = SURFACE_ES[c._surface];
        if (es) {
          c.name = `${c.name} (${es})`;
          stats.disambiguatedBySurface++;
        }
      }
    }
  }

  // 3. Numeric suffix as last resort. Sort north→south, west→east for stability.
  for (const [, group] of groupByName()) {
    if (group.length < 2) continue;
    group.sort((a, b) => (b.latitude - a.latitude) || (a.longitude - b.longitude));
    group.forEach((c, i) => {
      c.name = `${c.name} (${i + 1})`;
      stats.disambiguatedByNumber++;
    });
  }

  stats.uniqueNames = new Set(accepted.map((c) => c.name)).size;

  const courts: Court[] = accepted.map(({ _quality: _q, _source: _s, _sport: _sp, _surface: _su, ...rest }) => rest);
  return { courts, stats, removed };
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

  console.log(`Mode: ${APPLY ? "APPLY" : "DRY-RUN"}${DELETE_STALE ? " +delete-stale" : ""}`);
  console.log("");
  console.log("Fetching Overpass data (5 queries)...");
  const [rawPitches, rawDonors, rawStadiums, rawBarrios, rawSchools] = await Promise.all([
    fetchPitches(),
    fetchNameDonors(),
    fetchStadiums(),
    fetchBarrios(),
    fetchSchools(),
  ]);

  const parks = toNamedPlaces(rawDonors, "park");
  const sportsCentres = toNamedPlaces(rawDonors, "sports_centre");
  const stadiums = toStadiumPoints(rawStadiums);
  const barrios = toBarrios(rawBarrios);
  // Schools: use centroid + a fake name (for log messages). Reuse NamedPlace shape.
  const schools: NamedPlace[] = [];
  for (const el of rawSchools.elements) {
    const ll = pickLatLon(el);
    if (!ll) continue;
    const name = (el.tags?.name ?? el.tags?.amenity ?? "school").toString();
    schools.push({ name, lat: ll.lat, lon: ll.lon });
  }
  console.log(
    `  ${parks.length} parks, ${sportsCentres.length} sports_centres, ${stadiums.length} stadiums, ${barrios.length} barrios, ${schools.length} schools`,
  );

  const { courts: cleaned, stats, removed } = buildCleanedCourts(
    rawPitches,
    parks,
    sportsCentres,
    stadiums,
    barrios,
    schools,
  );

  console.log("");
  console.log("Reading existing courts from Supabase...");
  const existing: Court[] = [];
  let from = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from("courts")
      .select("id,name,latitude,longitude,district")
      .range(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    existing.push(...(data as Court[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }
  console.log(`  Existing: ${existing.length}`);

  const existingById = new Map(existing.map((c) => [c.id, c]));
  const cleanedById = new Map(cleaned.map((c) => [c.id, c]));

  const toInsert: Court[] = [];
  const toUpdate: Court[] = [];
  let renamed = 0;
  let movedCoords = 0;
  let unchanged = 0;

  for (const c of cleaned) {
    const prev = existingById.get(c.id);
    if (!prev) {
      toInsert.push(c);
      continue;
    }
    const nameChanged = prev.name !== c.name;
    const coordChanged =
      Math.abs(prev.latitude - c.latitude) > 1e-7 || Math.abs(prev.longitude - c.longitude) > 1e-7;
    const distChanged = (prev.district ?? null) !== (c.district ?? null);
    if (nameChanged || coordChanged || distChanged) {
      toUpdate.push(c);
      if (nameChanged) renamed++;
      if (coordChanged) movedCoords++;
    } else {
      unchanged++;
    }
  }
  const stale = existing.filter((c) => !cleanedById.has(c.id));

  console.log("");
  console.log("=== OSM filter stats ===");
  console.log(`  Raw pitches:             ${stats.rawPitches}`);
  console.log(`  No coords:               ${stats.noCoords}`);
  console.log(`  Outside bbox:            ${stats.outOfBbox}`);
  console.log(`  Private/restricted:      ${stats.privateAccess}`);
  console.log(`  Stadium-tagged:          ${stats.stadiumLike}`);
  console.log(`  Inside stadium polygon:  ${stats.nearStadium}`);
  console.log(`  Inside school polygon:   ${stats.insideSchool}`);
  console.log(`  multi w/o park/centre:   ${stats.multiNoContext}`);
  console.log(`  multi too close school:  ${stats.multiNearSchool}`);
  console.log(`  Banned name keyword:     ${stats.bannedName}`);
  console.log(`  Stadium-like donor:      ${stats.bannedDonor}`);
  console.log(`  After filters:           ${stats.afterFilter}`);
  console.log(`  Dedup within ${DEDUP_RADIUS_M}m:       -${stats.dedupRemoved}`);
  console.log(`  Final cleaned dataset:   ${stats.finalCount}`);
  console.log("");
  console.log("  Accepted by sport tag:");
  for (const [k, v] of Object.entries(stats.bySport).sort((a, b) => b[1] - a[1])) {
    console.log(`    ${k.padEnd(20)} ${v}`);
  }
  console.log("");
  console.log("  Name sources:");
  console.log(`    OSM real name:        ${stats.bySource.osm_name}`);
  console.log(`    Sports centre donor:  ${stats.bySource.sports_centre}`);
  console.log(`    Park donor:           ${stats.bySource.park}`);
  console.log(`    Barrio fallback:      ${stats.bySource.barrio_fallback}`);
  console.log(`    District fallback:    ${stats.bySource.district_fallback}`);
  console.log("");
  console.log("  Name disambiguation:");
  console.log(`    By sport suffix:      ${stats.disambiguatedBySport}`);
  console.log(`    By surface suffix:    ${stats.disambiguatedBySurface}`);
  console.log(`    By numeric suffix:    ${stats.disambiguatedByNumber}`);
  console.log(`    Final unique names:   ${stats.uniqueNames} / ${stats.finalCount}`);

  console.log("");
  console.log("=== DB diff ===");
  console.log(`  Currently in DB:        ${existing.length}`);
  console.log(`  Will insert (new):      ${toInsert.length}`);
  console.log(`  Will update:            ${toUpdate.length}`);
  console.log(`    - renamed:            ${renamed}`);
  console.log(`    - coords improved:    ${movedCoords}`);
  console.log(`  Unchanged:              ${unchanged}`);
  console.log(`  Stale (not in OSM):     ${stale.length} ${DELETE_STALE ? "(WILL DELETE)" : "(kept unless --delete-stale)"}`);

  // Show a sample of removed-for-cause entries so we can sanity-check
  if (removed.length > 0) {
    console.log("");
    console.log("=== Sample of pitches REJECTED (first 20) ===");
    for (const r of removed.slice(0, 20)) {
      console.log(`  ${r.id}  ${r.reason}${r.name ? `  [${r.name}]` : ""}`);
    }
  }

  // Show sample of stale (would be deleted) — only the ones that look like a stadium so we can verify
  if (stale.length > 0) {
    const suspectStale = stale.filter((s) => STADIUM_DONOR_RX.test(s.name) || BANNED_NAME_RX.test(s.name));
    if (suspectStale.length > 0) {
      console.log("");
      console.log("=== Stale rows matching stadium/banned keywords (would be removed with --delete-stale) ===");
      for (const s of suspectStale.slice(0, 30)) {
        console.log(`  ${s.id}  ${s.name}  (${s.district ?? "?"})`);
      }
    }
  }

  if (!APPLY) {
    console.log("");
    console.log("DRY-RUN. Re-run with --apply to write changes.");
    if (stale.length > 0) {
      console.log("Add --delete-stale to also remove courts no longer in the cleaned dataset.");
      console.log("  Note: plans referencing deleted courts cascade-delete.");
    }
    return;
  }

  const upserts = [...toInsert, ...toUpdate];
  if (upserts.length > 0) {
    console.log("");
    console.log(`Upserting ${upserts.length} courts...`);
    const chunkSize = 500;
    for (let i = 0; i < upserts.length; i += chunkSize) {
      const chunk = upserts.slice(i, i + chunkSize);
      const { error } = await supabase.from("courts").upsert(chunk, { onConflict: "id" });
      if (error) throw error;
      console.log(`  ${Math.min(i + chunkSize, upserts.length)}/${upserts.length}`);
    }
  }

  if (DELETE_STALE && stale.length > 0) {
    console.log("");
    console.log(`Deleting ${stale.length} stale courts...`);
    const ids = stale.map((c) => c.id);
    const chunkSize = 500;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const chunk = ids.slice(i, i + chunkSize);
      const { error } = await supabase.from("courts").delete().in("id", chunk);
      if (error) throw error;
      console.log(`  ${Math.min(i + chunkSize, ids.length)}/${ids.length}`);
    }
  }

  console.log("");
  console.log("=== Summary ===");
  console.log(`  Invalid stadiums removed (filter pass):  ${stats.stadiumLike + stats.nearStadium + stats.bannedName + stats.bannedDonor}`);
  console.log(`  Courts renamed:                          ${renamed}`);
  console.log(`  Courts with coordinates improved:        ${movedCoords}`);
  console.log(`  Duplicates removed (filter pass):        ${stats.dedupRemoved}`);
  console.log(`  Inserted:                                ${toInsert.length}`);
  console.log(`  Updated:                                 ${toUpdate.length}`);
  console.log(`  Deleted:                                 ${DELETE_STALE ? stale.length : 0}`);
  console.log(`  Final DB courts:                         ${existing.length + toInsert.length - (DELETE_STALE ? stale.length : 0)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
