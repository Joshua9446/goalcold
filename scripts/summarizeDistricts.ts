/**
 * Print district histogram for sanity-checking the data.
 */
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

async function main() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const all: Array<{ district: string | null }> = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("courts")
      .select("district")
      .range(from, from + 999);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as Array<{ district: string | null }>));
    if (data.length < 1000) break;
    from += 1000;
  }
  const counts = new Map<string, number>();
  for (const c of all) {
    const k = c.district ?? "(null)";
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  console.log(`Total: ${all.length}`);
  console.log("");
  for (const [k, v] of sorted) {
    console.log(`  ${String(v).padStart(4)}  ${k}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
