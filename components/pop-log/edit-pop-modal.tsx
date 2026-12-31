"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BADGES, computeBadgeCounts, diffBadgeAwards } from "@/lib/badges";
import { isHomeLocation, toLocalDateTimeInputValue } from "@/lib/utils";
import { POP_TEMP_OPTIONS, type PopLog, type PopTemp } from "@/lib/types";
import { PopTypeSticker } from "@/components/collection/pop-type-sticker";

type FlavorOption = { id: string; name: string; is_diet?: boolean };
type SpotOption = { id: string; name: string };

export function EditPopModal({
  pop,
  onClose,
  onSaved,
}: {
  pop: PopLog;
  onClose: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const isBackfill = !!pop.is_backfill;

  const [flavors, setFlavors] = useState<FlavorOption[]>([]);
  const [spots, setSpots] = useState<SpotOption[]>([]);
  const [editions, setEditions] = useState<string[]>([]);

  const [flavorQuery, setFlavorQuery] = useState(pop.flavor.toLowerCase());
  const [selectedFlavor, setSelectedFlavor] = useState<FlavorOption | null>(
    pop.flavor_id ? { id: pop.flavor_id, name: pop.flavor } : null,
  );
  const [flavorOpen, setFlavorOpen] = useState(false);
  const [newFlavorIsDiet, setNewFlavorIsDiet] = useState(true);

  const [edition, setEdition] = useState((pop.edition ?? "").toLowerCase());
  const [editionOpen, setEditionOpen] = useState(false);

  const [type, setType] = useState(pop.type);
  const [temp, setTemp] = useState<PopTemp | null>(pop.temp ?? null);
  const [spotQuery, setSpotQuery] = useState((pop.location && !isHomeLocation(pop.location) ? pop.location : "").toLowerCase());
  const [selectedSpot, setSelectedSpot] = useState<SpotOption | null>(
    pop.location_id && pop.location && !isHomeLocation(pop.location) ? { id: pop.location_id, name: pop.location } : null,
  );
  const [spotOpen, setSpotOpen] = useState(false);

  const [imageUrl] = useState(pop.image_url ?? "");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const [notes, setNotes] = useState(pop.notes ?? "");
  const [drankAtLocal, setDrankAtLocal] = useState(() => toLocalDateTimeInputValue(new Date(pop.drank_at)));

  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const flavorBoxRef = useRef<HTMLDivElement>(null);
  const spotBoxRef = useRef<HTMLDivElement>(null);
  const editionBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const [{ data: allFlavors }, { data: allSpots }, { data: editionRows }] = await Promise.all([
        supabase.from("pop_flavors").select("id, name, is_diet").order("name", { ascending: true }),
        supabase.from("fountain_spots").select("id, name").order("name", { ascending: true }),
        supabase.from("pop_logs").select("edition").not("edition", "is", null).order("drank_at", { ascending: false }).limit(200),
      ]);
      if (cancelled) return;
      const flavorsList = (allFlavors ?? []) as FlavorOption[];
      setFlavors(flavorsList);
      setSpots(((allSpots ?? []) as SpotOption[]).filter((s) => !isHomeLocation(s.name)));

      if (!selectedFlavor) {
        const match = flavorsList.find((f) => f.name.toLowerCase() === pop.flavor.trim().toLowerCase());
        if (match) setSelectedFlavor(match);
      }

      const seen = new Set<string>();
      const list: string[] = [];
      for (const row of (editionRows ?? []) as Array<{ edition: string | null }>) {
        const val = (row.edition || "").trim().toLowerCase();
        if (!val || seen.has(val)) continue;
        seen.add(val);
        list.push(val);
      }
      setEditions(list);
    }
    load();
    return () => { cancelled = true; };
  }, [pop.flavor, pop.flavor_id, selectedFlavor]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (!flavorBoxRef.current?.contains(e.target as Node)) setFlavorOpen(false);
      if (!spotBoxRef.current?.contains(e.target as Node)) setSpotOpen(false);
      if (!editionBoxRef.current?.contains(e.target as Node)) setEditionOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const filteredFlavors = useMemo(() => {
    const q = flavorQuery.trim().toLowerCase();
    if (!q) return flavors;
    return flavors.filter((f) => f.name.toLowerCase().includes(q));
  }, [flavors, flavorQuery]);

  const exactMatch = useMemo(() => {
    const q = flavorQuery.trim().toLowerCase();
    if (!q) return null;
    return flavors.find((f) => f.name.toLowerCase() === q) ?? null;
  }, [flavors, flavorQuery]);

  const showAddNew = flavorQuery.trim().length > 0 && !exactMatch && (!selectedFlavor || selectedFlavor.name.toLowerCase() !== flavorQuery.trim().toLowerCase());

  const filteredSpots = useMemo(() => {
    const q = spotQuery.trim().toLowerCase();
    if (!q) return spots;
    return spots.filter((s) => s.name.toLowerCase().includes(q));
  }, [spots, spotQuery]);

  const exactSpotMatch = useMemo(() => {
    const q = spotQuery.trim().toLowerCase();
    if (!q) return null;
    return spots.find((s) => s.name.toLowerCase() === q) ?? null;
  }, [spots, spotQuery]);

  const showAddNewSpot = spotQuery.trim().length > 0 && !exactSpotMatch && (!selectedSpot || selectedSpot.name.toLowerCase() !== spotQuery.trim().toLowerCase());

  const filteredEditions = useMemo(() => {
    const q = edition.trim().toLowerCase();
    if (!q) return editions;
    return editions.filter((e) => e.includes(q));
  }, [editions, edition]);

  async function handleAddFlavor() {
    const name = flavorQuery.trim().replace(/\s+/g, " ").toLowerCase();
    if (!name) return;
    setMessage(null);
    const supabase = createClient();
    const { data, error } = await supabase.from("pop_flavors").insert({ name, is_diet: newFlavorIsDiet }).select("id, name, is_diet").single();
    if (error) {
      const { data: existing } = await supabase.from("pop_flavors").select("id, name, is_diet").ilike("name", name).limit(1).maybeSingle();
      if (existing) {
        const found = existing as FlavorOption;
        setFlavors((prev) => prev.some((f) => f.id === found.id) ? prev : [...prev, found].sort((a,b)=>a.name.localeCompare(b.name)));
        setSelectedFlavor(found);
        setFlavorQuery(found.name);
        setFlavorOpen(false);
        return;
      }
      setMessage({ ok: false, text: error.message });
      return;
    }
    const created = data as FlavorOption;
    setFlavors((prev) => [...prev, created].sort((a,b)=>a.name.localeCompare(b.name)));
    setSelectedFlavor(created);
    setFlavorQuery(created.name);
    setFlavorOpen(false);
    setNewFlavorIsDiet(true);
  }

  async function handleAddSpot() {
    const name = spotQuery.trim().replace(/\s+/g, " ").toLowerCase();
    if (!name) return;
    setMessage(null);
    const supabase = createClient();
    const { data, error } = await supabase.from("fountain_spots").insert({ name }).select("id, name").single();
    if (error) {
      const { data: existing } = await supabase.from("fountain_spots").select("id, name").ilike("name", name).limit(1).maybeSingle();
      if (existing) {
        const found = existing as SpotOption;
        setSpots((prev) => prev.some((s) => s.id === found.id) ? prev : [...prev, found].sort((a,b)=>a.name.localeCompare(b.name)));
        setSelectedSpot(found);
        setSpotQuery(found.name);
        setSpotOpen(false);
        return;
      }
      setMessage({ ok: false, text: error.message });
      return;
    }
    const created = data as SpotOption;
    setSpots((prev) => [...prev, created].sort((a,b)=>a.name.localeCompare(b.name)));
    setSelectedSpot(created);
    setSpotQuery(created.name);
    setSpotOpen(false);
  }

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setMessage({ ok: false, text: "you need to be signed in." }); return; }
      const { error } = await supabase.from("pop_logs").delete().eq("id", pop.id).eq("user_id", user.id);
      if (error) { setMessage({ ok: false, text: error.message }); return; }
      router.refresh();
      onSaved();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "something went wrong deleting this pop.";
      setMessage({ ok: false, text: msg });
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const resolvedFlavor = selectedFlavor ?? flavors.find((f) => f.name.toLowerCase() === flavorQuery.trim().toLowerCase()) ?? null;
    if (!resolvedFlavor) {
      setMessage({ ok: false, text: "pick a flavor from the list (or add a new one)." });
      return;
    }
    const spotQueryTrimmed = spotQuery.trim();
    const typedHome = isHomeLocation(spotQueryTrimmed) || isHomeLocation(selectedSpot?.name);
    const resolvedSpot =
      type === "Fountain" && !typedHome
        ? (selectedSpot && !isHomeLocation(selectedSpot.name) ? selectedSpot : null) ??
          (spotQueryTrimmed ? spots.find((s) => s.name.toLowerCase() === spotQueryTrimmed.toLowerCase() && !isHomeLocation(s.name)) ?? null : null)
        : null;
    if (type === "Fountain" && spotQueryTrimmed && !resolvedSpot && !typedHome) {
      setMessage({ ok: false, text: "pick a fountain spot from the list (or add a new one)." });
      return;
    }

    const editionVal = edition.trim().toLowerCase() || null;
    const drankAtIso = isBackfill ? new Date(drankAtLocal).toISOString() : pop.drank_at;
    if (isBackfill && Number.isNaN(new Date(drankAtLocal).getTime())) {
      setMessage({ ok: false, text: "pick a valid date & time." });
      return;
    }
    if (isBackfill && new Date(drankAtIso).getTime() > Date.now()) {
      setMessage({ ok: false, text: "time can’t be in the future." });
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setMessage({ ok: false, text: "you need to be signed in." }); return; }

      const { error } = await supabase
        .from("pop_logs")
        .update({
          flavor: resolvedFlavor.name.toLowerCase(),
          flavor_id: resolvedFlavor.id,
          edition: editionVal,
          type,
          temp,
          location: resolvedSpot?.name.toLowerCase() ?? null,
          location_id: resolvedSpot?.id ?? null,
          image_url: removePhoto ? null : (imageUrl.trim() || null),
          notes: notes.trim() || null,
          ...(isBackfill ? { drank_at: drankAtIso } : {}),
        })
        .eq("id", pop.id)
        .eq("user_id", user.id);

      if (error) { setMessage({ ok: false, text: error.message }); return; }

      // Re-run badge check (accuracy): compute from corrected data.
      // computeBadgeCounts already ignores backfilled pops for time-based badges.
      try {
        const myLogsRes = await supabase
          .from("pop_logs")
          .select("id, user_id, squad_id, drank_at, flavor, flavor_id, edition, type, location, location_id, crispy, syrup, hit, temp, image_url, notes, is_backfill, created_at")
          .eq("user_id", user.id)
          .order("drank_at", { ascending: false })
          .limit(500);

        const { data: membership } = await supabase
          .from("squad_members")
          .select("squad_id")
          .eq("user_id", user.id)
          .maybeSingle();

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
          while (toGive > 0) {
            await supabase.rpc("award_badge", { p_user_id: user.id, p_badge_id: u.id, p_max_count: def?.maxCount ?? null });
            toGive--;
          }
        }
      } catch (badgeErr) {
        console.error("badge check error (edit):", badgeErr);
      }

      router.refresh();
      onSaved();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "something went wrong saving your edit.";
      setMessage({ ok: false, text: msg });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="edit pop">
      <div className="max-h-[90vh] w-full max-w-md overflow-auto rounded-3xl border border-card-border bg-card p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-foreground">edit pop</h2>
            <p className="mt-1 text-xs text-muted">
              {isBackfill ? "backfilled pop — you can fix the time too." : "crispy/syrup/hit and time are locked."}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-sm font-bold text-muted hover:bg-pink-soft/50" aria-label="close">✕</button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {isBackfill && (
            <label className="flex flex-col gap-1 text-sm font-semibold">
              when did you drink it?
              <input type="datetime-local" value={drankAtLocal} onChange={(e) => setDrankAtLocal(e.target.value)} max={toLocalDateTimeInputValue(new Date())} className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink" />
            </label>
          )}

          <div className="flex flex-col gap-1 text-sm font-semibold" ref={flavorBoxRef}>
            <span>flavor</span>
            <div className="relative">
              <input value={flavorQuery} onChange={(e) => { setFlavorQuery(e.target.value.toLowerCase()); setSelectedFlavor(null); setFlavorOpen(true); }} onFocus={() => setFlavorOpen(true)} placeholder="search a pop flavor..." className="w-full rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink" autoComplete="off" />
              {flavorOpen && (
                <div className="absolute z-20 mt-2 max-h-56 w-full overflow-auto rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                  {filteredFlavors.length === 0 && !showAddNew && <p className="px-3 py-2 text-sm text-muted">no flavors found.</p>}
                  {filteredFlavors.slice(0, 30).map((flavor) => (
                    <button key={flavor.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setSelectedFlavor(flavor); setFlavorQuery(flavor.name); setFlavorOpen(false); }} className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pink-soft/60 ${selectedFlavor?.id === flavor.id ? "bg-pink-soft/60 font-bold text-pink-dark" : "text-foreground"}`}>
                      {flavor.name.toLowerCase()}
                    </button>
                  ))}
                  {showAddNew && (
                    <div className="mt-1 rounded-xl border border-dashed border-card-border px-3 py-2">
                      <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground">
                        <input type="checkbox" checked={newFlavorIsDiet} onChange={(e) => setNewFlavorIsDiet(e.target.checked)} className="h-4 w-4 accent-[#f4a7c1]" />
                        <span>diet / zero sugar?</span>
                      </label>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleAddFlavor} className="flex w-full items-center gap-2 rounded-xl bg-pink-soft/40 px-3 py-2 text-left text-sm font-semibold text-pink-dark hover:bg-pink-soft/60">
                        add &quot;{flavorQuery.trim()}&quot; to the pop library?
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 text-sm font-semibold" ref={editionBoxRef}>
            <span>edition (optional)</span>
            <div className="relative">
              <input type="text" value={edition} onChange={(e) => { setEdition(e.target.value.toLowerCase()); setEditionOpen(true); }} onFocus={() => setEditionOpen(true)} placeholder="christmas, summer, etc..." maxLength={40} className="w-full rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink" autoComplete="off" />
              {editionOpen && filteredEditions.length > 0 && (
                <div className="absolute z-20 mt-2 max-h-40 w-full overflow-auto rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                  {filteredEditions.map((opt) => (
                    <button key={opt} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setEdition(opt); setEditionOpen(false); }} className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pink-soft/60 ${edition.trim().toLowerCase() === opt ? "bg-pink-soft/60 font-bold text-pink-dark" : "text-foreground"}`}>
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 text-sm font-semibold">
            <span>type</span>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {([
                { value: "Can" as const, label: "can" },
                { value: "Fountain" as const, label: "fountain" },
                { value: "Glass Bottle" as const, label: "glass" },
                { value: "Plastic Bottle" as const, label: "plastic" },
              ]).map((opt) => {
                const selected = type === opt.value;
                return (
                  <button key={opt.value} type="button" onClick={() => { setType(opt.value); if (opt.value !== "Fountain") { setSelectedSpot(null); setSpotQuery(""); setSpotOpen(false); } }} className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 px-1 py-2 transition sm:px-2 ${selected ? "border-pink bg-pink-soft shadow-sm" : "border-card-border bg-background hover:bg-pink-soft/30"}`} aria-pressed={selected}>
                    {selected && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink text-[9px] font-extrabold text-white">✓</span>}
                    <div className="flex h-10 w-8 items-center justify-center">
                      <PopTypeSticker type={opt.value} color={selected ? "#F07FA5" : "#DCC8D0"} className="h-full w-auto" title={opt.label} />
                    </div>
                    <span className={`text-[10px] font-bold leading-none ${selected ? "text-pink-dark" : "text-muted"}`}>{opt.label}</span>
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
                <input value={spotQuery} onChange={(e) => { setSpotQuery(e.target.value.toLowerCase()); setSelectedSpot(null); setSpotOpen(true); }} onFocus={() => setSpotOpen(true)} placeholder="search a spot..." className="w-full rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink" autoComplete="off" />
                {spotOpen && (
                  <div className="absolute z-20 mt-2 max-h-56 w-full overflow-auto rounded-2xl border border-card-border bg-white p-2 shadow-lg">
                    {filteredSpots.length === 0 && !showAddNewSpot && <p className="px-3 py-2 text-sm text-muted">no spots found.</p>}
                    {filteredSpots.slice(0, 30).map((spot) => (
                      <button key={spot.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setSelectedSpot(spot); setSpotQuery(spot.name); setSpotOpen(false); }} className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pink-soft/60 ${selectedSpot?.id === spot.id ? "bg-pink-soft/60 font-bold text-pink-dark" : "text-foreground"}`}>
                        {spot.name.toLowerCase()}
                      </button>
                    ))}
                    {showAddNewSpot && (
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleAddSpot} className="mt-1 flex w-full items-center gap-2 rounded-xl border border-dashed border-card-border px-3 py-2 text-left text-sm font-semibold text-pink-dark hover:bg-pink-soft/50">
                        add &quot;{spotQuery.trim()}&quot; as a spot?
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1 text-sm font-semibold">
            notes (optional)
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="any thoughts about this pop..."
              maxLength={280}
              rows={2}
              className="rounded-2xl border border-card-border bg-background px-4 py-3 text-sm font-normal outline-none focus:border-pink"
            />
          </label>

          {imageUrl.trim() && !removePhoto && (
            <div className="flex flex-col gap-2 text-sm font-semibold">
              <span>photo</span>
              <div className="flex items-center gap-3 rounded-2xl border border-card-border bg-background px-3 py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="pop photo" className="h-14 w-14 rounded-xl object-cover" />
                {!confirmRemovePhoto ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRemovePhoto(true)}
                    className="text-xs font-semibold text-muted hover:text-red-dark hover:underline"
                  >
                    remove photo
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-red-dark">remove photo?</span>
                    <button
                      type="button"
                      onClick={() => { setRemovePhoto(true); setConfirmRemovePhoto(false); }}
                      className="rounded-full bg-red-soft/60 px-2 py-1 font-bold text-red-dark hover:bg-red-soft"
                    >
                      yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemovePhoto(false)}
                      className="rounded-full px-2 py-1 font-semibold text-muted hover:bg-pink-soft/60"
                    >
                      no
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          {(!imageUrl.trim() || removePhoto) && (
            <p className="text-xs text-muted">no photo attached.</p>
          )}

          <div className="rounded-2xl bg-pink-soft/40 px-3 py-2 text-xs text-muted">
            crispy {pop.crispy}/10 · syrup {pop.syrup}/10 · hit {pop.hit}/10 (ratings stay locked)
          </div>

          {message && <p className={`text-sm ${message.ok ? "text-mint-dark" : "text-red-500"}`}>{message.text}</p>}

          <div className="flex w-full items-center gap-3">
            <button type="submit" disabled={pending || deleting} className="flex-1 rounded-full bg-pink px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-pink-dark disabled:opacity-60">
              {pending ? "saving..." : "save changes"}
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={pending || deleting}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-soft/40 text-red-dark hover:bg-red-soft disabled:opacity-60"
                aria-label="delete pop"
                title="delete pop"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v5" />
                  <path d="M14 11v5" />
                </svg>
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-full bg-red-soft/50 px-2 py-1">
                <span className="text-[11px] font-bold text-red-dark">delete?</span>
                <button type="button" onClick={handleDelete} disabled={deleting} className="rounded-full px-2 py-1 text-[11px] font-extrabold text-red-dark hover:bg-white/70 disabled:opacity-60">{deleting ? "..." : "yes"}</button>
                <button type="button" onClick={() => setConfirmDelete(false)} disabled={deleting} className="rounded-full px-2 py-1 text-[11px] font-semibold text-muted hover:bg-white/70 disabled:opacity-60">no</button>
              </div>
            )}

            <button type="button" onClick={onClose} className="text-sm font-semibold text-muted hover:underline">cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
