"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BADGES, computeBadgeCounts, diffBadgeAwards } from "@/lib/badges";
import { isHomeLocation } from "@/lib/utils";
import { POP_TEMP_OPTIONS, type PopLog, type PopTemp } from "@/lib/types";
import { PopTypeSticker } from "@/components/collection/pop-type-sticker";

type FlavorOption = {
  id: string;
  name: string;
  is_diet?: boolean;
};

type SpotOption = {
  id: string;
  name: string;
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function toLocalDateTimeInputValue(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function defaultBackfillValue() {
  const d = new Date();
  d.setHours(d.getHours() - 2);
  d.setMinutes(0, 0, 0);
  return toLocalDateTimeInputValue(d);
}

export function PopForm({
  userId,
  backfill = false,
  onSuccess,
}: {
  userId: string;
  backfill?: boolean;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [drankAtLocal, setDrankAtLocal] = useState(() => (backfill ? defaultBackfillValue() : ""));
  const [type, setType] = useState("Can");
  const [edition, setEdition] = useState("");
  const [temp, setTemp] = useState<PopTemp | null>("chilled");
  const [crispy, setCrispy] = useState(7);
  const [syrup, setSyrup] = useState(7);
  const [hit, setHit] = useState(7);
  const [imageMode, setImageMode] = useState<"none" | "camera" | "upload">("none");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [notes, setNotes] = useState("");
  const [flavors, setFlavors] = useState<FlavorOption[]>([]);
  const [recentFlavors, setRecentFlavors] = useState<FlavorOption[]>([]);
  const [flavorQuery, setFlavorQuery] = useState("");
  const [selectedFlavor, setSelectedFlavor] = useState<FlavorOption | null>(null);
  const [flavorOpen, setFlavorOpen] = useState(false);
  const [addingFlavor, setAddingFlavor] = useState(false);
  const [newFlavorIsDiet, setNewFlavorIsDiet] = useState(true);
  const [spots, setSpots] = useState<SpotOption[]>([]);
  const [recentSpots, setRecentSpots] = useState<SpotOption[]>([]);
  const [spotQuery, setSpotQuery] = useState("");
  const [selectedSpot, setSelectedSpot] = useState<SpotOption | null>(null);
  const [spotOpen, setSpotOpen] = useState(false);
  const [addingSpot, setAddingSpot] = useState(false);
  const [editions, setEditions] = useState<string[]>([]);
  const [editionOpen, setEditionOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const flavorBoxRef = useRef<HTMLDivElement>(null);
  const spotBoxRef = useRef<HTMLDivElement>(null);
  const editionBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      const supabase = createClient();

      const [{ data: allFlavors }, { data: recentLogs }, { data: allSpots }] = await Promise.all([
        supabase.from("pop_flavors").select("id, name, is_diet").order("name", { ascending: true }),
        supabase
          .from("pop_logs")
          .select("flavor_id, flavor, location_id, location, type, drank_at")
          .eq("user_id", userId)
          .order("drank_at", { ascending: false })
          .limit(40),
        supabase.from("fountain_spots").select("id, name").order("name", { ascending: true }),
      ]);

      const { data: editionRows } = await supabase
        .from("pop_logs")
        .select("edition")
        .not("edition", "is", null)
        .order("drank_at", { ascending: false })
        .limit(200);

      if (cancelled) return;

      const seenEditions = new Set<string>();
      const editionList: string[] = [];
      for (const row of (editionRows ?? []) as Array<{ edition: string | null }>) {
        const val = (row.edition || "").trim().toLowerCase();
        if (!val || seenEditions.has(val)) continue;
        seenEditions.add(val);
        editionList.push(val);
      }
      setEditions(editionList);

      const all = (allFlavors ?? []) as FlavorOption[];
      const allSpotOptions = ((allSpots ?? []) as SpotOption[]).filter((s) => !isHomeLocation(s.name));
      setFlavors(all);
      setSpots(allSpotOptions);

      const seen = new Set<string>();
      const recents: FlavorOption[] = [];
      const seenSpots = new Set<string>();
      const recentSpotList: SpotOption[] = [];
      for (const row of (recentLogs ?? []) as Array<{
        flavor_id: string | null;
        flavor: string | null;
        location_id: string | null;
        location: string | null;
        type: string | null;
      }>) {
        const name = row.flavor?.trim();
        if (name) {
          const key = name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            const match = all.find((f) => f.name.toLowerCase() === key);
            if (match) recents.push(match);
            else if (row.flavor_id) recents.push({ id: row.flavor_id, name });
          }
        }

        if (row.type === "Fountain") {
          const spotName = row.location?.trim();
          if (spotName && !isHomeLocation(spotName)) {
            const spotKey = spotName.toLowerCase();
            if (!seenSpots.has(spotKey)) {
              seenSpots.add(spotKey);
              const match = allSpotOptions.find((s) => s.name.toLowerCase() === spotKey);
              if (match) recentSpotList.push(match);
              else if (row.location_id) recentSpotList.push({ id: row.location_id, name: spotName });
            }
          }
        }

        if (recents.length >= 5 && recentSpotList.length >= 5) break;
      }
      setRecentFlavors(recents.slice(0, 5));
      setRecentSpots(recentSpotList.slice(0, 5));
    }
    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (!flavorBoxRef.current?.contains(e.target as Node)) {
        setFlavorOpen(false);
      }
      if (!spotBoxRef.current?.contains(e.target as Node)) {
        setSpotOpen(false);
      }
      if (!editionBoxRef.current?.contains(e.target as Node)) {
        setEditionOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const filteredFlavors = useMemo(() => {
    const q = flavorQuery.trim().toLowerCase();
    const base = q ? flavors.filter((f) => f.name.toLowerCase().includes(q)) : flavors;

    // When no query, show recents first then the rest.
    if (!q) {
      const recentIds = new Set(recentFlavors.map((f) => f.id));
      const rest = base.filter((f) => !recentIds.has(f.id));
      return [...recentFlavors, ...rest];
    }
    return base;
  }, [flavors, flavorQuery, recentFlavors]);

  const exactMatch = useMemo(() => {
    const q = flavorQuery.trim().toLowerCase();
    if (!q) return null;
    return flavors.find((f) => f.name.toLowerCase() === q) ?? null;
  }, [flavors, flavorQuery]);

  const showAddNew =
    flavorQuery.trim().length > 0 &&
    !exactMatch &&
    (!selectedFlavor || selectedFlavor.name.toLowerCase() !== flavorQuery.trim().toLowerCase());

  const filteredSpots = useMemo(() => {
    const q = spotQuery.trim().toLowerCase();
    const base = q ? spots.filter((s) => s.name.toLowerCase().includes(q)) : spots;
    if (!q) {
      const recentIds = new Set(recentSpots.map((s) => s.id));
      const rest = base.filter((s) => !recentIds.has(s.id));
      return [...recentSpots, ...rest];
    }
    return base;
  }, [spots, spotQuery, recentSpots]);

  const exactSpotMatch = useMemo(() => {
    const q = spotQuery.trim().toLowerCase();
    if (!q) return null;
    return spots.find((s) => s.name.toLowerCase() === q) ?? null;
  }, [spots, spotQuery]);

  const showAddNewSpot =
    spotQuery.trim().length > 0 &&
    !exactSpotMatch &&
    (!selectedSpot || selectedSpot.name.toLowerCase() !== spotQuery.trim().toLowerCase());

  const filteredEditions = useMemo(() => {
    const q = edition.trim().toLowerCase();
    if (!q) return editions;
    return editions.filter((e) => e.includes(q));
  }, [editions, edition]);

  async function handleAddSpot() {
    const name = spotQuery.trim().replace(/\s+/g, " ").toLowerCase();
    if (!name) return;
    setAddingSpot(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("fountain_spots")
        .insert({ name })
        .select("id, name")
        .single();

      if (error) {
        const { data: existing } = await supabase
          .from("fountain_spots")
          .select("id, name")
          .ilike("name", name)
          .limit(1)
          .maybeSingle();
        if (existing) {
          const found = existing as SpotOption;
          setSpots((prev) => {
            if (prev.some((s) => s.id === found.id)) return prev;
            return [...prev, found].sort((a, b) => a.name.localeCompare(b.name));
          });
          setSelectedSpot(found);
          setSpotQuery(found.name);
          setSpotOpen(false);
          return;
        }
        setMessage({ ok: false, text: error.message });
        return;
      }

      const created = data as SpotOption;
      setSpots((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedSpot(created);
      setSpotQuery(created.name);
      setSpotOpen(false);
    } finally {
      setAddingSpot(false);
    }
  }

  async function handleAddFlavor() {
    const name = flavorQuery.trim().replace(/\s+/g, " ").toLowerCase();
    if (!name) return;
    setAddingFlavor(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pop_flavors")
        .insert({ name, is_diet: newFlavorIsDiet })
        .select("id, name, is_diet")
        .single();

      if (error) {
        // Likely duplicate (case-insensitive). Re-fetch existing row.
        const { data: existing } = await supabase
          .from("pop_flavors")
          .select("id, name, is_diet")
          .ilike("name", name)
          .limit(1)
          .maybeSingle();
        if (existing) {
          const found = existing as FlavorOption;
          setFlavors((prev) => {
            if (prev.some((f) => f.id === found.id)) return prev;
            return [...prev, found].sort((a, b) => a.name.localeCompare(b.name));
          });
          setSelectedFlavor(found);
          setFlavorQuery(found.name);
          setFlavorOpen(false);
          return;
        }
        setMessage({ ok: false, text: error.message });
        return;
      }

      const created = data as FlavorOption;
      setFlavors((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedFlavor(created);
      setFlavorQuery(created.name);
      setFlavorOpen(false);
      setNewFlavorIsDiet(true);
    } finally {
      setAddingFlavor(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("pop-photos")
        .upload(path, file, { upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("pop-photos").getPublicUrl(path);
      setImageUrl(data.publicUrl);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setUploadError(msg);
      setImageUrl("");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setPending(true);
    try {
      const form = new FormData(e.currentTarget);
      const typeVal = type;
      const crispyVal = Number(form.get("crispy"));
      const syrupVal = Number(form.get("syrup"));
      const hitVal = Number(form.get("hit"));
      const imageUrlRaw = String(form.get("image_url") || "").trim();
      const finalImageUrl = imageUrlRaw || null;

      if (!selectedFlavor) {
        setMessage({ ok: false, text: "Pick a flavor from the list (or add a new one). 🥤" });
        return;
      }
      if (!["Can", "Fountain", "Glass Bottle", "Plastic Bottle"].includes(typeVal)) {
        setMessage({ ok: false, text: "Pick a pop type." });
        return;
      }

      const spotQueryTrimmed = spotQuery.trim();
      const typedHome = isHomeLocation(spotQueryTrimmed) || isHomeLocation(selectedSpot?.name);
      const resolvedSpot =
        typeVal === "Fountain" && !typedHome
          ? (selectedSpot && !isHomeLocation(selectedSpot.name) ? selectedSpot : null) ??
            (spotQueryTrimmed
              ? spots.find((s) => s.name.toLowerCase() === spotQueryTrimmed.toLowerCase() && !isHomeLocation(s.name)) ?? null
              : null)
          : null;
      if (typeVal === "Fountain" && spotQueryTrimmed && !resolvedSpot && !typedHome) {
        setMessage({ ok: false, text: "Pick a fountain spot from the list (or add a new one). ⛲" });
        return;
      }

      for (const [name, val] of [["crispy", crispyVal], ["syrup", syrupVal], ["hit", hitVal]] as const) {
        const isHalfStep = Number.isFinite(val) && (val * 2) === Math.round(val * 2);
        if (!isHalfStep || val < 0.5 || val > 10) {
          setMessage({ ok: false, text: `${name} must be between 0.5 and 10.` });
          return;
        }
      }
      if (finalImageUrl && !/^https?:\/\//i.test(finalImageUrl)) {
        setMessage({ ok: false, text: "Image link should start with http:// or https://." });
        return;
      }

      let drankAtIso = new Date().toISOString();
      if (backfill) {
        if (!drankAtLocal) {
          setMessage({ ok: false, text: "pick when you drank it." });
          return;
        }
        const parsed = new Date(drankAtLocal);
        if (Number.isNaN(parsed.getTime())) {
          setMessage({ ok: false, text: "that date/time doesn't look right." });
          return;
        }
        if (parsed.getTime() > Date.now()) {
          setMessage({ ok: false, text: "you can't log a pop in the future." });
          return;
        }
        drankAtIso = parsed.toISOString();
      }

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setMessage({ ok: false, text: "You need to be signed in." });
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from("squad_members")
        .select("squad_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (membershipError) {
        setMessage({ ok: false, text: membershipError.message });
        return;
      }

      const editionVal = edition.trim().toLowerCase() || null;
      const notesVal = notes.trim() || null;
      const isBackfill = !!backfill;

      const { data: inserted, error } = await supabase
        .from("pop_logs")
        .insert({
          user_id: user.id,
          squad_id: membership?.squad_id ?? null,
          flavor: selectedFlavor.name.toLowerCase(),
          flavor_id: selectedFlavor.id,
          edition: editionVal,
          type: typeVal,
          location: resolvedSpot?.name.toLowerCase() ?? null,
          location_id: resolvedSpot?.id ?? null,
          crispy: crispyVal,
          syrup: syrupVal,
          hit: hitVal,
          temp: temp,
          image_url: finalImageUrl,
          notes: notesVal,
          drank_at: drankAtIso,
          is_backfill: isBackfill,
        })
        .select("id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, is_backfill, created_at")
        .single();

      if (error) {
        setMessage({ ok: false, text: error.message });
        return;
      }

      // Badge check (cute + quick)
      let celebration: string | null = null;
      try {
        const insertedLog = inserted as unknown as PopLog;
        const myLogsRes = await supabase
          .from("pop_logs")
          .select("id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, is_backfill, created_at")
          .eq("user_id", user.id)
          .order("drank_at", { ascending: false })
          .limit(500);

        const squadLogsRes = membership?.squad_id
          ? await supabase
              .from("pop_logs")
              .select("id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, is_backfill, created_at")
              .eq("squad_id", membership.squad_id)
              .order("drank_at", { ascending: false })
              .limit(1000)
          : null;

        const myBadgesRes = await supabase
          .from("user_badges")
          .select("user_id, badge_id, count, first_earned_at, updated_at")
          .eq("user_id", user.id);

        const myLogs = ((myLogsRes.data ?? []) as unknown as PopLog[]);
        const squadLogs = ((squadLogsRes?.data ?? myLogs) as unknown as PopLog[]);
        const existing: Record<string, number> = {};
        for (const row of (myBadgesRes.data ?? []) as Array<{ badge_id: string; count: number }>) {
          existing[row.badge_id] = row.count;
        }

        const targets = computeBadgeCounts(user.id, myLogs, squadLogs);
        const unlocked = diffBadgeAwards(targets, existing);

        for (const u of unlocked) {
          const def = BADGES.find((b) => b.id === u.id);
          let toGive = u.count - u.previous;
          // If somehow behind by multiple, award the difference.
          while (toGive > 0) {
            await supabase.rpc("award_badge", {
              p_user_id: user.id,
              p_badge_id: u.id,
              p_max_count: def?.maxCount ?? null,
            });
            toGive--;
          }
        }

        // Time-based squad badges: only award mates when this pop is NOT backfilled (timestamp is a guess).
        if (!isBackfill && membership?.squad_id && insertedLog) {
          const newTime = new Date(insertedLog.drank_at).getTime();
          const mates = squadLogs.filter((l) => l.user_id !== user.id);
          const matchedMateIds = Array.from(
            new Set(
              mates
                .filter((m) => Math.abs(new Date(m.drank_at).getTime() - newTime) <= 5 * 60 * 1000)
                .map((m) => m.user_id),
            ),
          );

          for (const mateId of matchedMateIds) {
            const mateLogs = squadLogs.filter((l) => l.user_id === mateId);
            const mateTargets = computeBadgeCounts(mateId, mateLogs, squadLogs);
            const mateTarget = mateTargets["bestie-bubbles"] ?? 0;
            const { data: mateBadge } = await supabase
              .from("user_badges")
              .select("count")
              .eq("user_id", mateId)
              .eq("badge_id", "bestie-bubbles")
              .maybeSingle();
            const mateExisting = (mateBadge?.count as number | undefined) ?? 0;
            let toGive = Math.max(0, mateTarget - mateExisting);
            while (toGive > 0) {
              await supabase.rpc("award_badge", {
                p_user_id: mateId,
                p_badge_id: "bestie-bubbles",
                p_max_count: null,
              });
              toGive--;
            }
          }

          // Super bestie bubbles: 60-second sync (repeatable), award matched mates too.
          const superMatchedMateIds = Array.from(
            new Set(
              mates
                .filter((m) => Math.abs(new Date(m.drank_at).getTime() - newTime) <= 60 * 1000)
                .map((m) => m.user_id),
            ),
          );

          for (const mateId of superMatchedMateIds) {
            const mateLogs = squadLogs.filter((l) => l.user_id === mateId);
            const mateTargets = computeBadgeCounts(mateId, mateLogs, squadLogs);
            const mateTarget = mateTargets["super-bestie-bubbles"] ?? 0;
            const { data: mateBadge } = await supabase
              .from("user_badges")
              .select("count")
              .eq("user_id", mateId)
              .eq("badge_id", "super-bestie-bubbles")
              .maybeSingle();
            const mateExisting = (mateBadge?.count as number | undefined) ?? 0;
            let toGive = Math.max(0, mateTarget - mateExisting);
            while (toGive > 0) {
              await supabase.rpc("award_badge", {
                p_user_id: mateId,
                p_badge_id: "super-bestie-bubbles",
                p_max_count: null,
              });
              toGive--;
            }
          }
        }

        if (unlocked.length > 0) {
          const first = BADGES.find((b) => b.id === unlocked[0].id);
          if (first) {
            const extra = unlocked.length > 1 ? ` (+${unlocked.length - 1} more!)` : "";
            celebration = `badge unlocked: ${first.name}! ${first.emoji}${extra}`;
          }
        }
      } catch (badgeErr) {
        console.error("badge check error:", badgeErr);
      }

      formRef.current?.reset();
      setType("Can");
      setNotes("");
      if (editionVal) {
        setEditions((prev) => [editionVal, ...prev.filter((e) => e !== editionVal)]);
      }
      setEdition("");
      setTemp("chilled");
      setCrispy(7);
      setSyrup(7);
      setHit(7);
      setImageMode("none");
      setImageUrl("");
      setUploadError(null);
      setSelectedFlavor(null);
      setFlavorQuery("");
      setFlavorOpen(false);
      setSelectedSpot(null);
      setSpotQuery("");
      setSpotOpen(false);
      // Add used flavor/spot to recents locally.
      setRecentFlavors((prev) => {
        const without = prev.filter((f) => f.id !== selectedFlavor.id);
        return [selectedFlavor, ...without].slice(0, 5);
      });
      if (resolvedSpot) {
        setRecentSpots((prev) => {
          const without = prev.filter((s) => s.id !== resolvedSpot.id);
          return [resolvedSpot, ...without].slice(0, 5);
        });
      }
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (uploadInputRef.current) uploadInputRef.current.value = "";
      setMessage({
        ok: true,
        text: celebration ? `Pop logged! 🫧 ${celebration}` : "Pop logged! 🫧",
      });
      router.refresh();
      onSuccess?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong saving your pop.";
      setMessage({ ok: false, text: msg });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="rounded-3xl border border-card-border bg-card px-5 py-4 shadow-sm"
    >
      <div className="mb-4">
        <h2 className="text-lg font-extrabold text-foreground">
          {backfill ? "log a past pop" : "log a pop"} <span className="text-pink">+</span>
        </h2>
      </div>

      <div className="flex flex-col gap-4">
        {backfill && (
          <div className="flex flex-col gap-1 text-sm font-semibold">
            <span>when did you drink it?</span>
            <input
              type="datetime-local"
              value={drankAtLocal}
              onChange={(e) => setDrankAtLocal(e.target.value)}
              max={toLocalDateTimeInputValue(new Date())}
              className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
            />
            <p className="text-xs font-normal text-muted">pick the real time (not right now).</p>
          </div>
        )}

        <div className="flex flex-col gap-1 text-sm font-semibold" ref={flavorBoxRef}>
          <span>flavor</span>
          <div className="relative">
            <input
              value={flavorQuery}
              onChange={(e) => {
                setFlavorQuery(e.target.value.toLowerCase());
                setSelectedFlavor(null);
                setFlavorOpen(true);
              }}
              onFocus={() => setFlavorOpen(true)}
              placeholder="search a pop flavor..."
              className="w-full rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
              autoComplete="off"
            />
            {selectedFlavor && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-mint-dark">
                selected ✓
              </span>
            )}

            {flavorOpen && (
              <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                {flavorQuery.trim() === "" && recentFlavors.length > 0 && (
                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                    your recent pops
                  </p>
                )}
                {filteredFlavors.length === 0 && !showAddNew && (
                  <p className="px-3 py-2 text-sm text-muted">no flavors found.</p>
                )}
                {filteredFlavors.map((flavor, index) => {
                  const showRecentDivider =
                    flavorQuery.trim() === "" &&
                    recentFlavors.length > 0 &&
                    index === recentFlavors.length &&
                    filteredFlavors.length > recentFlavors.length;
                  return (
                    <div key={flavor.id}>
                      {showRecentDivider && (
                        <p className="mt-1 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                          all pops
                        </p>
                      )}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setSelectedFlavor(flavor);
                          setFlavorQuery(flavor.name);
                          setFlavorOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pink-soft/60 ${
                          selectedFlavor?.id === flavor.id ? "bg-pink-soft/60 font-bold text-pink-dark" : "text-foreground"
                        }`}
                      >
                        <span>{flavor.name.toLowerCase()}</span>
                        {recentFlavors.some((r) => r.id === flavor.id) && flavorQuery.trim() === "" && (
                          <span className="text-[11px] font-semibold text-muted">recent</span>
                        )}
                      </button>
                    </div>
                  );
                })}
                {showAddNew && (
                  <div className="mt-1 rounded-xl border border-dashed border-card-border px-3 py-2">
                    <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground">
                      <input
                        type="checkbox"
                        checked={newFlavorIsDiet}
                        onChange={(e) => setNewFlavorIsDiet(e.target.checked)}
                        className="h-4 w-4 accent-[#f4a7c1]"
                      />
                      <span>diet / zero sugar?</span>
                    </label>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={handleAddFlavor}
                      disabled={addingFlavor}
                      className="flex w-full items-center gap-2 rounded-xl bg-pink-soft/40 px-3 py-2 text-left text-sm font-semibold text-pink-dark hover:bg-pink-soft/60 disabled:opacity-60"
                    >
                      {addingFlavor ? "adding..." : `add "${flavorQuery.trim()}" to the pop library?`}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-xs font-normal text-muted">pick from the list so stats stay clean.</p>
        </div>

        <div className="flex flex-col gap-1 text-sm font-semibold" ref={editionBoxRef}>
          <span>edition (optional)</span>
          <div className="relative">
            <input
              type="text"
              value={edition}
              onChange={(e) => {
                setEdition(e.target.value.toLowerCase());
                setEditionOpen(true);
              }}
              onFocus={() => setEditionOpen(true)}
              placeholder="christmas, summer, etc..."
              maxLength={40}
              className="w-full rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
              autoComplete="off"
            />

            {editionOpen && filteredEditions.length > 0 && (
              <div className="absolute z-20 mt-2 max-h-48 w-full overflow-auto rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                {edition.trim() === "" && (
                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                    used before
                  </p>
                )}
                {filteredEditions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setEdition(opt);
                      setEditionOpen(false);
                    }}
                    className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pink-soft/60 ${
                      edition.trim().toLowerCase() === opt ? "bg-pink-soft/60 font-bold text-pink-dark" : "text-foreground"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="text-xs font-normal text-muted">same flavor, special can/theme.</span>
        </div>

        <div className="flex flex-col gap-2 text-sm font-semibold">
          <span>type</span>
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {([
              { value: "Can", label: "can" },
              { value: "Fountain", label: "fountain" },
              { value: "Glass Bottle", label: "glass" },
              { value: "Plastic Bottle", label: "plastic" },
            ] as const).map((opt) => {
              const selected = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setType(opt.value);
                    if (opt.value !== "Fountain") {
                      setSelectedSpot(null);
                      setSpotQuery("");
                      setSpotOpen(false);
                    }
                  }}
                  className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 px-1 py-2 transition sm:px-2 ${
                    selected
                      ? "border-pink bg-pink-soft shadow-sm"
                      : "border-card-border bg-background hover:bg-pink-soft/30"
                  }`}
                  aria-pressed={selected}
                  aria-label={opt.value.toLowerCase()}
                >
                  {selected && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink text-[9px] font-extrabold text-white">
                      ✓
                    </span>
                  )}
                  <div className="flex h-12 w-10 items-center justify-center">
                    <PopTypeSticker
                      type={opt.value}
                      color={selected ? "#F07FA5" : "#DCC8D0"}
                      className="h-full w-auto"
                      title={opt.label}
                    />
                  </div>
                  <span className={`text-[10px] font-bold leading-none ${selected ? "text-pink-dark" : "text-muted"}`}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 text-sm font-semibold">
          <span>temp</span>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {POP_TEMP_OPTIONS.map((opt) => {
              const selected = temp === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTemp((prev) => (prev === opt.value ? null : opt.value))}
                  className="flex flex-col items-center gap-1"
                  aria-pressed={selected}
                  aria-label={opt.label}
                  title={opt.label}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-lg transition ${
                      selected
                        ? "border-pink bg-pink-soft shadow-sm"
                        : "border-pink-soft/80 bg-white hover:bg-pink-soft/30"
                    }`}
                    aria-hidden="true"
                  >
                    <span className={opt.value === "chilled" ? "translate-x-[0.5px] translate-y-[1px]" : undefined}>
                      {opt.emoji}
                    </span>
                  </span>
                  <span className={`text-[10px] font-bold leading-none ${selected ? "text-pink-dark" : "text-muted"}`}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {type === "Fountain" && (
          <div className="flex flex-col gap-1 text-sm font-semibold" ref={spotBoxRef}>
            <span>where&apos;d you get it?</span>
            <div className="relative">
              <input
                value={spotQuery}
                onChange={(e) => {
                  setSpotQuery(e.target.value.toLowerCase());
                  setSelectedSpot(null);
                  setSpotOpen(true);
                }}
                onFocus={() => setSpotOpen(true)}
                placeholder="search a spot..."
                className="w-full rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
                autoComplete="off"
              />
              {selectedSpot && (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-mint-dark">
                  selected ✓
                </span>
              )}

              {spotOpen && (
                <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                  {spotQuery.trim() === "" && recentSpots.length > 0 && (
                    <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                      your recent spots
                    </p>
                  )}
                  {filteredSpots.length === 0 && !showAddNewSpot && (
                    <p className="px-3 py-2 text-sm text-muted">no spots found.</p>
                  )}
                  {filteredSpots.map((spot, index) => {
                    const showRecentDivider =
                      spotQuery.trim() === "" &&
                      recentSpots.length > 0 &&
                      index === recentSpots.length &&
                      filteredSpots.length > recentSpots.length;
                    return (
                      <div key={spot.id}>
                        {showRecentDivider && (
                          <p className="mt-1 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                            all spots
                          </p>
                        )}
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setSelectedSpot(spot);
                            setSpotQuery(spot.name);
                            setSpotOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pink-soft/60 ${
                            selectedSpot?.id === spot.id ? "bg-pink-soft/60 font-bold text-pink-dark" : "text-foreground"
                          }`}
                        >
                          <span>{spot.name.toLowerCase()}</span>
                          {recentSpots.some((r) => r.id === spot.id) && spotQuery.trim() === "" && (
                            <span className="text-[11px] font-semibold text-muted">recent</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                  {showAddNewSpot && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={handleAddSpot}
                      disabled={addingSpot}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl border border-dashed border-card-border px-3 py-2 text-left text-sm font-semibold text-pink-dark hover:bg-pink-soft/50 disabled:opacity-60"
                    >
                      {addingSpot ? "adding..." : `add "${spotQuery.trim()}" to the spot list?`}
                    </button>
                  )}
                </div>
              )}
            </div>
            <p className="text-xs font-normal text-muted">pick from the list so stats stay clean (optional).</p>
          </div>
        )}

        <div className="rounded-2xl border border-card-border/60 bg-pink-soft/10 px-3 py-3">
          <div className="grid gap-2">
            <ScaleInput
              name="crispy"
              label="crispy"
              emoji="✨"
              description="how sharp, crisp, and bubbly is the carbonation? that crispy crisp."
              value={crispy}
              onChange={setCrispy}
            />
            <ScaleInput
              name="syrup"
              label="syrup"
              emoji="🍭"
              description="how sweet and syrup-forward is the flavor?"
              value={syrup}
              onChange={setSyrup}
            />
            <ScaleInput
              name="hit"
              label="hit"
              emoji="💥"
              description="the ultimate fix. how much did it hit the spot?"
              value={hit}
              onChange={setHit}
            />
          </div>
        </div>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          notes (optional)
          <textarea
            name="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="any thoughts about this pop..."
            maxLength={280}
            rows={2}
            className="rounded-2xl border border-card-border bg-background px-4 py-3 text-sm font-normal outline-none focus:border-pink"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">photo</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setImageMode("none"); setImageUrl(""); setUploadError(null); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${imageMode === "none" ? "bg-pink-soft text-pink-dark" : "bg-background text-muted border border-card-border"}`}
            >
              none
            </button>
            <button
              type="button"
              onClick={() => { setImageMode("camera"); setImageUrl(""); setUploadError(null); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${imageMode === "camera" ? "bg-pink-soft text-pink-dark" : "bg-background text-muted border border-card-border"}`}
            >
              take a picture
            </button>
            <button
              type="button"
              onClick={() => { setImageMode("upload"); setImageUrl(""); setUploadError(null); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${imageMode === "upload" ? "bg-pink-soft text-pink-dark" : "bg-background text-muted border border-card-border"}`}
            >
              upload a picture
            </button>
          </div>

          {imageMode === "camera" && (
            <div className="flex flex-col gap-2">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex w-fit items-center gap-2 rounded-full bg-pink-soft px-4 py-2 text-sm font-bold text-pink-dark hover:bg-pink/20 disabled:opacity-60"
              >
                📷 open camera
              </button>
              {uploading && <p className="text-xs text-muted">uploading your pop pic...</p>}
            </div>
          )}

          {imageMode === "upload" && (
            <div className="flex flex-col gap-2">
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex w-fit items-center gap-2 rounded-full bg-pink-soft px-4 py-2 text-sm font-bold text-pink-dark hover:bg-pink/20 disabled:opacity-60"
              >
                🖼️ choose a photo
              </button>
              {uploading && <p className="text-xs text-muted">uploading your pop pic...</p>}
            </div>
          )}

          <input type="hidden" name="image_url" value={imageUrl} />

          {uploadError && (
            <p className="text-xs text-red-dark">{uploadError}</p>
          )}

          {imageUrl && (
            <div className="relative mt-1 h-28 w-28 overflow-hidden rounded-2xl border border-card-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt="Pop preview" className="h-full w-full object-cover" />
            </div>
          )}
        </div>

        {message && (
          <p
            className={`rounded-2xl px-4 py-3 text-sm ${
              message.ok ? "bg-mint/40 text-mint-dark" : "bg-red-soft text-red-dark"
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || uploading}
          className="mt-1 rounded-full bg-pink px-5 py-3 font-bold text-white shadow-sm transition hover:bg-pink-dark disabled:opacity-60"
        >
          {pending ? "logging..." : "log this pop 🫧"}
        </button>
      </div>
    </form>
  );
}

function ScaleInput({
  name,
  label,
  emoji,
  description,
  value,
  onChange,
}: {
  name: string;
  label: string;
  emoji: string;
  description: string;
  value: number;
  onChange: (n: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(false);
  const movedRef = useRef(false);

  function clampHalf(v: number) {
    const stepped = Math.round(v * 2) / 2;
    return Math.min(10, Math.max(0.5, stepped));
  }

  function valueFromPointer(clientX: number) {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const raw = ratio * 10; // 0..10 across 10 bubbles
    const half = clampHalf(raw);
    return half < 0.5 ? 0.5 : half;
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    activeRef.current = true;
    movedRef.current = false;
    (e.currentTarget as HTMLDivElement).focus({ preventScroll: true });
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    onChange(valueFromPointer(e.clientX));
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!activeRef.current) return;
    movedRef.current = true;
    onChange(valueFromPointer(e.clientX));
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!activeRef.current) return;
    activeRef.current = false;
    // if it was a drag, finalize to half-step position
    if (movedRef.current) {
      onChange(valueFromPointer(e.clientX));
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(clampHalf(value + 0.5));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(clampHalf(value - 0.5));
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(0.5);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(10);
    }
  }

  const display = Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");

  return (
    <div className="flex flex-col gap-0">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>
          {emoji} {label}
        </span>
        <span className="rounded-full bg-pink-soft px-2 py-0.5 text-xs font-bold text-pink-dark">
          {display} / 10
        </span>
      </div>
      <p className="mt-0.5 text-[10px] font-normal leading-tight text-muted/70">{description}</p>

      <input type="hidden" name={name} value={value} />

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0.5}
        aria-valuemax={10}
        aria-valuenow={value}
        aria-valuetext={`${display} out of 10`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="flex w-full max-w-[360px] touch-none select-none items-center justify-between gap-1.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-pink/40 rounded-xl"
      >
        {Array.from({ length: 10 }, (_, i) => {
          const bubbleNum = i + 1;
          const fill = Math.min(1, Math.max(0, value - i)); // 0..1
          return (
            <div
              key={bubbleNum}
              className="relative h-[26px] w-[26px] shrink-0 overflow-hidden rounded-full border border-pink/25 bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.95),rgba(255,235,242,0.45)_60%,rgba(244,167,193,0.12)_100%)] shadow-[inset_0_-2px_4px_rgba(244,167,193,0.18),0_1px_2px_rgba(244,167,193,0.18)]"
              aria-hidden="true"
            >
              <div
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#ef8fb2] via-[#f4a9c4] to-[#fbd4e3]"
                style={{ height: `${fill * 100}%` }}
              />
              {/* glossy shine */}
              <div className="pointer-events-none absolute left-[5px] top-[4px] h-[5px] w-[5px] rounded-full bg-white/90" />
              <div className="pointer-events-none absolute left-[8px] top-[9px] h-[2px] w-[2px] rounded-full bg-white/70" />
              <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/35" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
