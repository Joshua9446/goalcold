// Quick probe: which OSM tagging best gives us Madrid barrios?
const bbox = "40.312,-3.888,40.56,-3.517";
const queries = [
  { label: "admin_level=10", q: `relation["boundary"="administrative"]["admin_level"="10"](${bbox});out center tags;` },
  { label: "admin_level=9", q: `relation["boundary"="administrative"]["admin_level"="9"](${bbox});out center tags;` },
  { label: "place=suburb", q: `node["place"="suburb"](${bbox});out tags;` },
  { label: "place=neighbourhood", q: `node["place"="neighbourhood"](${bbox});out tags;` },
  { label: "place=quarter", q: `node["place"="quarter"](${bbox});out tags;` },
];

async function main() {
  for (const { label, q } of queries) {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "GoalCall-Probe/1.0" },
      body: `data=${encodeURIComponent("[out:json][timeout:60];" + q)}`,
    });
    if (!res.ok) {
      console.log(`${label}: HTTP ${res.status}`);
      continue;
    }
    const j = (await res.json()) as { elements: Array<{ type: string; id: number; tags?: Record<string, string>; lat?: number; lon?: number; center?: { lat: number; lon: number } }> };
    console.log(`${label}: ${j.elements.length} elements`);
    j.elements.slice(0, 4).forEach((e) => {
      const ll = e.center ?? (e.lat ? { lat: e.lat, lon: e.lon } : null);
      console.log(`  - ${e.tags?.name ?? "(no name)"} @ ${ll ? `${ll.lat?.toFixed(4)}, ${ll.lon?.toFixed(4)}` : "?"}`);
    });
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
