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

  const all: Array<{ id: string; name: string; district: string | null }> = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase.from("courts").select("id,name,district").range(from, from + 999);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as typeof all));
    if (data.length < 1000) break;
    from += 1000;
  }

  const byName = new Map<string, number>();
  for (const c of all) byName.set(c.name, (byName.get(c.name) ?? 0) + 1);
  const dups = [...byName.entries()].filter(([, n]) => n > 1);

  console.log(`Total: ${all.length}, unique names: ${byName.size}, duplicate names: ${dups.length}`);
  console.log("");
  console.log("=== 25 random court names ===");
  const shuffled = [...all].sort(() => Math.random() - 0.5).slice(0, 25);
  for (const c of shuffled) console.log(`  ${c.name}   (${c.district ?? "?"})`);

  console.log("");
  console.log("=== 15 OSM-real-name samples (no parenthesis) ===");
  const real = all.filter((c) => !c.name.includes("(") && !c.name.startsWith("Pista ") && !c.name.startsWith("Pistas ") && !c.name.startsWith("Cancha ")).slice(0, 15);
  for (const c of real) console.log(`  ${c.name}   (${c.district ?? "?"})`);

  console.log("");
  console.log("=== Sample by barrio: 5 random 'Pista X' groups ===");
  const barrioGroups = new Map<string, string[]>();
  for (const c of all) {
    const m = c.name.match(/^Pista ([^()]+?)(?: \(.+\))?$/);
    if (m) {
      const g = barrioGroups.get(m[1].trim()) ?? [];
      g.push(c.name);
      barrioGroups.set(m[1].trim(), g);
    }
  }
  const groupSamples = [...barrioGroups.entries()].filter(([, v]) => v.length >= 3).sort(() => Math.random() - 0.5).slice(0, 5);
  for (const [barrio, names] of groupSamples) {
    console.log(`  ${barrio} (${names.length} pistas):`);
    for (const n of names.slice(0, 5)) console.log(`    - ${n}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
