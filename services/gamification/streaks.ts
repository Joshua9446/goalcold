"use client";

import { supabaseBrowser } from "@/lib/supabase";

export interface StreakData {
  current_streak: number;
  longest_streak: number;
  total_check_ins: number;
  last_check_in_date: string | null;
}

/**
 * Calculate if streak should continue or break
 */
export function calculateStreakChange(
  lastCheckinDate: string | null
): {
  newCurrent: number;
  streakBroken: boolean;
} {
  if (!lastCheckinDate) {
    return { newCurrent: 1, streakBroken: false };
  }

  const last = new Date(lastCheckinDate);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Same day = already checked in
  if (last.toDateString() === today.toDateString()) {
    return { newCurrent: 0, streakBroken: false }; // No change
  }

  // Checked in yesterday = continue streak
  if (last.toDateString() === yesterday.toDateString()) {
    return { newCurrent: 1, streakBroken: false }; // Increment
  }

  // Gap > 1 day = break streak
  return { newCurrent: 1, streakBroken: true };
}

/**
 * Record a check-in and update streaks
 */
export async function recordCheckIn(userId: string) {
  const supabase = supabaseBrowser();

  // Get current user stats
  const { data: user, error: fetchError } = await supabase
    .from("users")
    .select("current_streak, longest_streak, total_check_ins, last_check_in_date")
    .eq("id", userId)
    .single();

  if (fetchError) throw fetchError;
  if (!user) throw new Error("User not found");

  const { newCurrent, streakBroken } = calculateStreakChange(user.last_check_in_date);

  // Calculate new values
  let updatedCurrent = user.current_streak;
  if (newCurrent !== 0) {
    updatedCurrent = streakBroken ? 1 : user.current_streak + newCurrent;
  }
  const updatedLongest = Math.max(updatedCurrent, user.longest_streak);
  const today = new Date().toISOString().split("T")[0];

  // Update user
  const { error: updateError } = await supabase
    .from("users")
    .update({
      current_streak: updatedCurrent,
      longest_streak: updatedLongest,
      total_check_ins: user.total_check_ins + 1,
      last_check_in_date: today,
      updated_streaks_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (updateError) throw updateError;

  return {
    current_streak: updatedCurrent,
    longest_streak: updatedLongest,
    total_check_ins: user.total_check_ins + 1,
    streak_broken: streakBroken,
  };
}

/**
 * Get user streak data
 */
export async function getUserStreaks(userId: string): Promise<StreakData> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("users")
    .select("current_streak, longest_streak, total_check_ins, last_check_in_date")
    .eq("id", userId)
    .single();

  if (error) throw error;
  if (!data) throw new Error("User not found");

  return data;
}
