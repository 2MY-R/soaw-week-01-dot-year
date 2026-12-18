import type { User } from "@supabase/supabase-js";
import { moodsPayload, parseMoods, type Mood } from "./mood";

/** Localhost-only stand-in user; moods live in this browser's localStorage, not Supabase. */
export const DEV_USER = {
  id: "local-dev",
  email: "dev@localhost",
  aud: "authenticated",
  created_at: "2025-01-01T00:00:00Z",
  app_metadata: {},
  user_metadata: {},
} as User;

export const devLoginEnabled = process.env.NODE_ENV === "development";

const key = (year: number) => `dev-moods-${year}`;

export async function fetchLocalMoods(year: number): Promise<Mood[]> {
  return parseMoods(localStorage.getItem(key(year)));
}

export async function saveLocalMoods(year: number, moods: Mood[]): Promise<void> {
  localStorage.setItem(key(year), JSON.stringify(moodsPayload(moods)));
}

export async function clearLocalMoods(): Promise<void> {
  Object.keys(localStorage)
    .filter((k) => k.startsWith("dev-moods-"))
    .forEach((k) => localStorage.removeItem(k));
}
