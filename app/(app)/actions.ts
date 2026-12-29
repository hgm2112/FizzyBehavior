"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { ok: boolean; message: string };

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return "Something went wrong.";
  }
}

export async function addPopLog(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "You need to be signed in." };

    const flavor = String(formData.get("flavor") || "").trim();
    const type = String(formData.get("type") || "").trim();
    const locationRaw = String(formData.get("location") || "").trim();
    const location = type === "Fountain" && locationRaw ? locationRaw : null;
    const crispy = Number(formData.get("crispy"));
    const syrup = Number(formData.get("syrup"));
    const hit = Number(formData.get("hit"));
    const imageUrlRaw = String(formData.get("image_url") || "").trim();
    const imageUrl = imageUrlRaw || null;

    if (!flavor) return { ok: false, message: "Give your pop a flavor! 🥤" };
    if (!["Can", "Fountain", "Glass Bottle", "Plastic Bottle"].includes(type)) {
      return { ok: false, message: "Pick a pop type." };
    }
    if (location && location.length > 80) {
      return { ok: false, message: "That spot name is a bit too long." };
    }
    for (const [name, val] of [
      ["crispy", crispy],
      ["syrup", syrup],
      ["hit", hit],
    ] as const) {
      if (!Number.isInteger(val) || val < 1 || val > 10) {
        return { ok: false, message: `${name} must be between 1 and 10.` };
      }
    }
    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
      return { ok: false, message: "Image link should start with http:// or https://." };
    }

    // find squad
    const { data: membership, error: membershipError } = await supabase
      .from("squad_members")
      .select("squad_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (membershipError) {
      console.error("addPopLog membership lookup error:", membershipError);
      return { ok: false, message: membershipError.message };
    }

    const { error } = await supabase.from("pop_logs").insert({
      user_id: user.id,
      squad_id: membership?.squad_id ?? null,
      flavor,
      type,
      location,
      crispy,
      syrup,
      hit,
      image_url: imageUrl,
      drank_at: new Date().toISOString(),
    });

    if (error) {
      console.error("addPopLog insert error:", error);
      return { ok: false, message: error.message };
    }

    revalidatePath("/home");
    revalidatePath("/stats");
    return { ok: true, message: "Pop logged! 🫧" };
  } catch (err) {
    console.error("addPopLog unexpected error:", err);
    return { ok: false, message: errorMessage(err) };
  }
}

export async function joinSquad(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "You need to be signed in." };

    const code = String(formData.get("code") || "").trim().toUpperCase();
    if (code.length !== 6) {
      return { ok: false, message: "Friend codes are 6 characters." };
    }

    const { error } = await supabase.rpc("join_squad_by_code", { code });
    if (error) {
      console.error("joinSquad rpc error:", error);
      return { ok: false, message: error.message };
    }

    revalidatePath("/home");
    revalidatePath("/stats");
    revalidatePath("/squad");
    return { ok: true, message: "You're in the squad! 💞" };
  } catch (err) {
    console.error("joinSquad unexpected error:", err);
    return { ok: false, message: errorMessage(err) };
  }
}

export async function updateDisplayName(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "You need to be signed in." };

    const name = String(formData.get("display_name") || "").trim();
    if (!name) return { ok: false, message: "Name can't be empty." };
    if (name.length > 40) return { ok: false, message: "Name is a bit too long." };

    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name })
      .eq("id", user.id);

    if (error) {
      console.error("updateDisplayName error:", error);
      return { ok: false, message: error.message };
    }
    revalidatePath("/home");
    revalidatePath("/stats");
    revalidatePath("/squad");
    return { ok: true, message: "Name updated! ✨" };
  } catch (err) {
    console.error("updateDisplayName unexpected error:", err);
    return { ok: false, message: errorMessage(err) };
  }
}

export async function deletePopLog(formData: FormData): Promise<void> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const id = String(formData.get("id") || "");
    if (!id) return;
    const { error } = await supabase.from("pop_logs").delete().eq("id", id).eq("user_id", user.id);
    if (error) {
      console.error("deletePopLog error:", error);
    }
    revalidatePath("/home");
    revalidatePath("/stats");
  } catch (err) {
    console.error("deletePopLog unexpected error:", err);
  }
}
