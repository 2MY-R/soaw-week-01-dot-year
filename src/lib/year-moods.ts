import type { SupabaseClient } from "@supabase/supabase-js";
import { moodsPayload, parseMoods, type Mood } from "./mood";

export async function fetchYearMoods(
  supabase: SupabaseClient,
  year: number,
): Promise<Mood[]> {
  const { data, error } = await supabase
    .from("year_moods")
    .select("moods")
    .eq("year", year)
    .maybeSingle();

  if (error) throw error;
  return parseMoods(data?.moods ?? null);
}

export async function upsertYearMoods(
  supabase: SupabaseClient,
  userId: string,
  year: number,
  moods: Mood[],
): Promise<void> {
  const { error } = await supabase.from("year_moods").upsert(
    {
      user_id: userId,
      year,
      moods: moodsPayload(moods),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,year" },
  );

  if (error) throw error;
}

export async function deleteAllMoods(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  const { error } = await supabase.from("year_moods").delete().eq("user_id", userId);
  if (error) throw error;
}
