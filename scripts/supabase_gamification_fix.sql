-- GoalCall gamification alignment for existing projects
-- Run this after scripts/supabase.sql in the Supabase SQL editor.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS total_check_ins INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_streak INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_check_in_date DATE,
  ADD COLUMN IF NOT EXISTS updated_streaks_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  emoji TEXT,
  requirement_type TEXT CHECK (requirement_type IN ('check_ins', 'streak')),
  requirement_value INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_users_current_streak ON public.users(current_streak DESC);
CREATE INDEX IF NOT EXISTS idx_users_total_check_ins ON public.users(total_check_ins DESC);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users(created_at DESC);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "achievements_read" ON public.achievements;
CREATE POLICY "achievements_read" ON public.achievements
FOR SELECT USING (true);

DROP POLICY IF EXISTS "user_achievements_read" ON public.user_achievements;
CREATE POLICY "user_achievements_read" ON public.user_achievements
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_achievements_insert" ON public.user_achievements;
CREATE POLICY "user_achievements_insert" ON public.user_achievements
FOR INSERT WITH CHECK (auth.uid() = user_id);

INSERT INTO public.achievements (name, description, emoji, requirement_type, requirement_value)
SELECT * FROM (
  VALUES
    ('First Match', 'Hiciste tu primer check-in', 'TROPHY', 'check_ins', 1),
    ('Week Warrior', '7 dias seguidos jugando', 'LIGHTNING', 'streak', 7),
    ('Fortnight Force', '14 dias de racha', 'FIRE', 'streak', 14),
    ('Month Master', '30 dias de racha', 'CROWN', 'streak', 30),
    ('Century Club', '100 check-ins totales', '100', 'check_ins', 100)
) AS seed(name, description, emoji, requirement_type, requirement_value)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.achievements existing
  WHERE existing.name = seed.name
);
