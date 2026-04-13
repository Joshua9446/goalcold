"use client";

import { supabaseBrowser } from "@/lib/supabase";

export interface RankingUser {
  id: string;
  name: string | null;
  current_streak: number;
  total_check_ins: number;
  rank: number;
}

export interface UserRank {
  rank: number;
  total_users: number;
  user_percentile: number;
}

/**
 * Get top players by total check-ins
 */
export async function getTopPlayersByCheckIns(limit: number = 10): Promise<RankingUser[]> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("users")
    .select("id, name, total_check_ins, current_streak")
    .order("total_check_ins", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data || []).map((user, idx) => ({
    ...user,
    rank: idx + 1,
  }));
}

/**
 * Get top players by current streak
 */
export async function getTopPlayersByStreak(limit: number = 10): Promise<RankingUser[]> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("users")
    .select("id, name, current_streak, total_check_ins")
    .order("current_streak", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data || []).map((user, idx) => ({
    ...user,
    rank: idx + 1,
  }));
}

/**
 * Get user's ranking position
 */
export async function getUserRank(userId: string): Promise<UserRank> {
  const supabase = supabaseBrowser();

  // Get total users
  const { count: totalUsers, error: countError } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true });

  if (countError) throw countError;

  // Get user's check-ins
  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("total_check_ins")
    .eq("id", userId)
    .single();

  if (userError) throw userError;
  if (!userData) throw new Error("User not found");

  // Count how many have more check-ins
  const { count: betterCount, error: betterError } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true })
    .gt("total_check_ins", userData.total_check_ins);

  if (betterError) throw betterError;

  const rank = (betterCount || 0) + 1;
  const percentile = Math.round(((totalUsers! - rank) / totalUsers!) * 100);

  return {
    rank,
    total_users: totalUsers || 0,
    user_percentile: percentile,
  };
}
