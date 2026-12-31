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
    const baseSelect =
      "id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, image_url, created_at, profiles(id, display_name, friend_code, avatar_url, avatar_config)";
    const socialSelect =
      `${baseSelect}, pop_likes(user_id, pop_id), pop_comments(id, user_id, pop_id, text, created_at, profiles(display_name))`;
    const baseNoEdition =
      "id, user_id, squad_id, drank_at, flavor, flavor_id, type, location, location_id, crispy, syrup, hit, image_url, created_at, profiles(id, display_name, friend_code, avatar_url, avatar_config)";
    const socialNoEdition =
      `${baseNoEdition}, pop_likes(user_id, pop_id), pop_comments(id, user_id, pop_id, text, created_at, profiles(display_name))`;

    const { data, error } = await supabase
      .from("pop_logs")
      .select(socialSelect)
      .eq("squad_id", squadId)
      .order("drank_at", { ascending: false });

    if (error) {
      // Fallback if edition or social tables aren't created yet.
      const fallbackSocial = await supabase
        .from("pop_logs")
        .select(socialNoEdition)
        .eq("squad_id", squadId)
        .order("drank_at", { ascending: false });
      if (!fallbackSocial.error) return (fallbackSocial.data ?? []) as unknown as PopLog[];

      const fallbackBase = await supabase
        .from("pop_logs")
        .select(baseSelect)
        .eq("squad_id", squadId)
        .order("drank_at", { ascending: false });
      if (!fallbackBase.error) return (fallbackBase.data ?? []) as unknown as PopLog[];

      const fallbackBaseNoEdition = await supabase
        .from("pop_logs")
        .select(baseNoEdition)
        .eq("squad_id", squadId)
        .order("drank_at", { ascending: false });
      if (fallbackBaseNoEdition.error) {
        console.error("getSquadPopLogs error:", error);
        return [] as PopLog[];
      }
      return (fallbackBaseNoEdition.data ?? []) as unknown as PopLog[];
    }
    return (data ?? []) as unknown as PopLog[];
  } catch (err) {
    console.error("getSquadPopLogs unexpected error:", err);
    return [] as PopLog[];
  }
}

export async function getMyPopLogs(userId: string) {
  try {
    const { supabase } = await getCurrentUser();
    const { data, error } = await supabase
      .from("pop_logs")
      .select("id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, image_url, created_at")
      .eq("user_id", userId)
      .order("drank_at", { ascending: false });
    if (error) {
      const fallback = await supabase
        .from("pop_logs")
        .select("id, user_id, squad_id, drank_at, flavor, flavor_id, type, location, location_id, crispy, syrup, hit, image_url, created_at")
        .eq("user_id", userId)
        .order("drank_at", { ascending: false });
      if (fallback.error) {
        console.error("getMyPopLogs error:", error);
        return [] as PopLog[];
      }
      return (fallback.data ?? []) as unknown as PopLog[];
    }
    return (data ?? []) as unknown as PopLog[];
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
      .select("id, name")
      .order("name", { ascending: true });
    if (error) {
      console.error("getPopFlavors error:", error);
      return [] as PopFlavor[];
    }
    return (data ?? []) as PopFlavor[];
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
