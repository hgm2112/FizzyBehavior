import { createClient } from "@/lib/supabase/server";
import { generateFriendCode } from "@/lib/utils";
import type { PopLog, Profile, SquadMember, UserBadgeAward, PopFlavor } from "@/lib/types";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function ensureProfile(): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>["user"]>;
  profile: Profile;
} | null> {
  try {
    const { supabase, user } = await getCurrentUser();
    if (!user) return null;

    const { data: existing, error: selectError } = await supabase
      .from("profiles")
      .select("id, display_name, friend_code, avatar_url, avatar_config")
      .eq("id", user.id)
      .maybeSingle();

    if (selectError) {
      console.error("ensureProfile select error:", selectError);
      return null;
    }

    if (existing) {
      return { supabase, user, profile: existing as Profile };
    }

    const displayName =
      (user.user_metadata?.display_name as string | undefined)?.trim() ||
      user.email?.split("@")[0] ||
      "Pop Pal";

    // Try a few times in case of friend_code collision.
    for (let i = 0; i < 5; i++) {
      const friendCode = generateFriendCode();
      const { data: created, error } = await supabase
        .from("profiles")
        .insert({
          id: user.id,
          display_name: displayName,
          friend_code: friendCode,
        })
        .select("id, display_name, friend_code, avatar_url, avatar_config")
        .single();

      if (!error && created) {
        return { supabase, user, profile: created as Profile };
      }
      // if unique violation on friend_code, retry; otherwise bail
      if (error && !error.message.toLowerCase().includes("duplicate")) {
        console.error("ensureProfile insert error:", error);
        // Last resort: try to read again (maybe created by another request)
        const { data: retry } = await supabase
          .from("profiles")
          .select("id, display_name, friend_code, avatar_url, avatar_config")
          .eq("id", user.id)
          .maybeSingle();
        if (retry) return { supabase, user, profile: retry as Profile };
        return null;
      }
    }

    // final read
    const { data: finalProfile, error: finalError } = await supabase
      .from("profiles")
      .select("id, display_name, friend_code, avatar_url, avatar_config")
      .eq("id", user.id)
      .maybeSingle();
    if (finalError) {
      console.error("ensureProfile final read error:", finalError);
      return null;
    }
    if (finalProfile) return { supabase, user, profile: finalProfile as Profile };
    console.error("ensureProfile: could not create profile after retries");
    return null;
  } catch (err) {
    console.error("ensureProfile unexpected error:", err);
    return null;
  }
}

export async function getMySquad() {
  const ctx = await ensureProfile();
  if (!ctx) return null;
  const { supabase, profile } = ctx;

  try {
    const { data: membership, error: membershipError } = await supabase
      .from("squad_members")
      .select("squad_id")
      .eq("user_id", profile.id)
      .maybeSingle();

    if (membershipError) {
      console.error("getMySquad membership error:", membershipError);
      return { ...ctx, squadId: null as string | null, members: [] as SquadMember[] };
    }

    if (!membership) {
      return { ...ctx, squadId: null as string | null, members: [] as SquadMember[] };
    }

    const { data: members, error: membersError } = await supabase
      .from("squad_members")
      .select("squad_id, user_id, joined_at, profiles(id, display_name, friend_code, avatar_url, avatar_config)")
      .eq("squad_id", membership.squad_id)
      .order("joined_at", { ascending: true });

    if (membersError) {
      console.error("getMySquad members error:", membersError);
      return { ...ctx, squadId: membership.squad_id as string, members: [] as SquadMember[] };
    }

    return {
      ...ctx,
      squadId: membership.squad_id as string,
      members: (members ?? []) as unknown as SquadMember[],
    };
  } catch (err) {
    console.error("getMySquad unexpected error:", err);
    return { ...ctx, squadId: null as string | null, members: [] as SquadMember[] };
  }
}

export async function getSquadPopLogs(squadId: string) {
  try {
    const { supabase } = await getCurrentUser();
    const profileCols = "profiles(id, display_name, friend_code, avatar_url, avatar_config)";
    const socialCols = "pop_likes(user_id, pop_id), pop_comments(id, user_id, pop_id, text, created_at, profiles(display_name))";

    const base =
      `id, user_id, squad_id, drank_at, flavor, flavor_id, edition, is_backfill, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, created_at, ${profileCols}`;
    const social = `${base}, ${socialCols}`;

    const baseNoTemp =
      `id, user_id, squad_id, drank_at, flavor, flavor_id, edition, is_backfill, type, location, location_id, crispy, syrup, hit, image_url, notes, created_at, ${profileCols}`;
    const socialNoTemp = `${baseNoTemp}, ${socialCols}`;

    const baseNoBackfill =
      `id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, created_at, ${profileCols}`;
    const socialNoBackfill = `${baseNoBackfill}, ${socialCols}`;
    const baseNoBackfillNoTemp =
      `id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, image_url, notes, created_at, ${profileCols}`;
    const socialNoBackfillNoTemp = `${baseNoBackfillNoTemp}, ${socialCols}`;

    const baseNoEdition =
      `id, user_id, squad_id, drank_at, flavor, flavor_id, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, created_at, ${profileCols}`;
    const socialNoEdition = `${baseNoEdition}, ${socialCols}`;
    const baseNoEditionNoTemp =
      `id, user_id, squad_id, drank_at, flavor, flavor_id, type, location, location_id, crispy, syrup, hit, image_url, notes, created_at, ${profileCols}`;
    const socialNoEditionNoTemp = `${baseNoEditionNoTemp}, ${socialCols}`;

    for (const select of [
      social,
      socialNoTemp,
      socialNoBackfill,
      socialNoBackfillNoTemp,
      socialNoEdition,
      socialNoEditionNoTemp,
      base,
      baseNoTemp,
      baseNoBackfill,
      baseNoBackfillNoTemp,
      baseNoEdition,
      baseNoEditionNoTemp,
    ]) {
      const { data, error } = await supabase
        .from("pop_logs")
        .select(select)
        .eq("squad_id", squadId)
        .order("drank_at", { ascending: false });
      if (!error) return (data ?? []) as unknown as PopLog[];
    }

    console.error("getSquadPopLogs error: all select attempts failed");
    return [] as PopLog[];
  } catch (err) {
    console.error("getSquadPopLogs unexpected error:", err);
    return [] as PopLog[];
  }
}

export async function getMyPopLogs(userId: string) {
  try {
    const { supabase } = await getCurrentUser();
    const select = "id, user_id, squad_id, drank_at, flavor, flavor_id, edition, is_backfill, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, created_at";
    const selectNoTemp = "id, user_id, squad_id, drank_at, flavor, flavor_id, edition, is_backfill, type, location, location_id, crispy, syrup, hit, image_url, notes, created_at";
    const selectNoBackfill = "id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, created_at";
    const selectNoBackfillNoTemp = "id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, image_url, notes, created_at";
    const selectNoEdition = "id, user_id, squad_id, drank_at, flavor, flavor_id, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, created_at";
    const selectNoEditionNoTemp = "id, user_id, squad_id, drank_at, flavor, flavor_id, type, location, location_id, crispy, syrup, hit, image_url, notes, created_at";
    for (const sel of [select, selectNoTemp, selectNoBackfill, selectNoBackfillNoTemp, selectNoEdition, selectNoEditionNoTemp]) {
      const { data, error } = await supabase
        .from("pop_logs")
        .select(sel)
        .eq("user_id", userId)
        .order("drank_at", { ascending: false });
      if (!error) return (data ?? []) as unknown as PopLog[];
    }
    console.error("getMyPopLogs error: all select attempts failed");
    return [] as PopLog[];
  } catch (err) {
    console.error("getMyPopLogs unexpected error:", err);
    return [] as PopLog[];
  }
}

export async function getBadgesForUsers(userIds: string[]) {
  try {
    if (userIds.length === 0) return [] as UserBadgeAward[];
    const { supabase } = await getCurrentUser();
    const { data, error } = await supabase
      .from("user_badges")
      .select("user_id, badge_id, count, first_earned_at, updated_at")
      .in("user_id", userIds);
    if (error) {
      console.error("getBadgesForUsers error:", error);
      return [] as UserBadgeAward[];
    }
    return (data ?? []) as UserBadgeAward[];
  } catch (err) {
    console.error("getBadgesForUsers unexpected error:", err);
    return [] as UserBadgeAward[];
  }
}

export async function getPopFlavors() {
  try {
    const { supabase } = await getCurrentUser();
    const { data, error } = await supabase
      .from("pop_flavors")
      .select("id, name, is_diet, created_at")
      .order("name", { ascending: true });
    if (error) {
      const fallback = await supabase
        .from("pop_flavors")
        .select("id, name, created_at")
        .order("name", { ascending: true });
      if (fallback.error) {
        console.error("getPopFlavors error:", error);
        return [] as PopFlavor[];
      }
      return ((fallback.data ?? []) as Array<{ id: string; name: string; created_at?: string }>).map((f) => ({ ...f, is_diet: true })) as unknown as PopFlavor[];
    }
    return (data ?? []) as unknown as PopFlavor[];
  } catch (err) {
    console.error("getPopFlavors unexpected error:", err);
    return [] as PopFlavor[];
  }
}

export async function getUserFlavorStickers(userId: string) {
  try {
    const { supabase } = await getCurrentUser();
    const { data, error } = await supabase
      .from("user_flavor_stickers")
      .select("flavor_key, image_url")
      .eq("user_id", userId);
    if (error) {
      console.error("getUserFlavorStickers error:", error);
      return [] as { flavor_key: string; image_url: string | null }[];
    }
    return (data ?? []) as { flavor_key: string; image_url: string | null }[];
  } catch (err) {
    console.error("getUserFlavorStickers unexpected error:", err);
    return [] as { flavor_key: string; image_url: string | null }[];
  }
}
