/**
 * Manually-curated courts (verified by Google Maps / local knowledge).
 *
 * Each entry uses id = `manual:<slug>` so it never collides with OSM-imported
 * ids (`osm:way/...`) and survives every `refreshCourtsMadrid.ts` pass —
 * the refresh script only touches rows whose ids appear in OSM.
 *
 * District is inferred from coordinates by nearest district centroid.
 * Override `district` here if the inferred value is wrong.
 */

export type ManualCourt = {
  name: string;
  latitude: number;
  longitude: number;
  district?: string;  // optional override
  source?: string;    // free-text: where the location came from (a URL, "user", etc.)
};

export const MANUAL_COURTS: ManualCourt[] = [
  {
    name: "Pista de fútbol El Hueco",
    latitude: 40.4325208,
    longitude: -3.6592934,
    source: "https://maps.app.goo.gl/6taf4MZ3ZjWoJr2x8",
  },
];
