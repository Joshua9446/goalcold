export type Plan = {
  id: string;
  user_id: string;
  court_id: string;
  arrival_time: string; // timestamptz
  created_at: string;
  last_seen: string;
};
