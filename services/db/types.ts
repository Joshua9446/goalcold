export type DbUser = {
  id: string;
  name: string | null;
  email: string | null;
  age: number | null;
  created_at: string;
};

export type Court = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  district: string | null;
  created_at: string;
};

export type Plan = {
  id: string;
  user_id: string;
  court_id: string;
  arrival_time: string; // timestamptz
  created_at: string;
  last_seen: string;
};

export type CourtStats = {
  court_id: string;
  players_going: number;
  avg_age: number | null;
  peak_eta: string | null;
  hot: boolean;
};

