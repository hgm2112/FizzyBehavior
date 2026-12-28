"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type FlavorOption = {
  id: string;
  name: string;
};

export function PopForm({
  userId,
}: {
  userId: string;
}) {
  const router = useRouter();
  const [crispy, setCrispy] = useState(7);
  const [syrup, setSyrup] = useState(7);
  const [hit, setHit] = useState(7);
  const [imageMode, setImageMode] = useState<"none" | "upload" | "url">("none");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [flavors, setFlavors] = useState<FlavorOption[]>([]);
  const [recentFlavors, setRecentFlavors] = useState<FlavorOption[]>([]);
  const [flavorQuery, setFlavorQuery] = useState("");
  const [selectedFlavor, setSelectedFlavor] = useState<FlavorOption | null>(null);
  const [flavorOpen, setFlavorOpen] = useState(false);
  const [addingFlavor, setAddingFlavor] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const flavorBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadFlavors() {
      const supabase = createClient();

      const [{ data: allFlavors }, { data: recentLogs }] = await Promise.all([
        supabase.from("pop_flavors").select("id, name").order("name", { ascending: true }),
        supabase
          .from("pop_logs")
          .select("flavor_id, flavor, drank_at")
          .eq("user_id", userId)
          .order("drank_at", { ascending: false })
          .limit(20),
      ]);

      if (cancelled) return;

      const all = (allFlavors ?? []) as FlavorOption[];
      setFlavors(all);

      const seen = new Set<string>();
      const recents: FlavorOption[] = [];
      for (const row of (recentLogs ?? []) as Array<{ flavor_id: string | null; flavor: string | null }>) {
        const name = row.flavor?.trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const match = all.find((f) => f.name.toLowerCase() === key);
        if (match) recents.push(match);
        else if (row.flavor_id) recents.push({ id: row.flavor_id, name });
        if (recents.length >= 5) break;
      }
      setRecentFlavors(recents);
    }
    loadFlavors();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (!flavorBoxRef.current?.contains(e.target as Node)) {
        setFlavorOpen(false);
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

  async function handleAddFlavor() {
    const name = flavorQuery.trim().replace(/\s+/g, " ");
    if (!name) return;
    setAddingFlavor(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pop_flavors")
        .insert({ name })
        .select("id, name")
        .single();

      if (error) {
        // Likely duplicate (case-insensitive). Re-fetch existing row.
        const { data: existing } = await supabase
          .from("pop_flavors")
          .select("id, name")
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
      const type = String(form.get("type") || "").trim();
      const crispyVal = Number(form.get("crispy"));
      const syrupVal = Number(form.get("syrup"));
      const hitVal = Number(form.get("hit"));
      const imageUrlRaw = String(form.get("image_url") || "").trim();
      const finalImageUrl = imageUrlRaw || null;

      if (!selectedFlavor) {
        setMessage({ ok: false, text: "Pick a flavor from the list (or add a new one). 🥤" });
        return;
      }
      if (!["Can", "Fountain", "Glass Bottle", "Plastic Bottle"].includes(type)) {
        setMessage({ ok: false, text: "Pick a pop type." });
        return;
      }
      for (const [name, val] of [["crispy", crispyVal], ["syrup", syrupVal], ["hit", hitVal]] as const) {
        if (!Number.isInteger(val) || val < 1 || val > 10) {
          setMessage({ ok: false, text: `${name} must be between 1 and 10.` });
          return;
        }
      }
      if (finalImageUrl && !/^https?:\/\//i.test(finalImageUrl)) {
        setMessage({ ok: false, text: "Image link should start with http:// or https://." });
        return;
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

      const { error } = await supabase.from("pop_logs").insert({
        user_id: user.id,
        squad_id: membership?.squad_id ?? null,
        flavor: selectedFlavor.name,
        flavor_id: selectedFlavor.id,
        type,
        crispy: crispyVal,
        syrup: syrupVal,
        hit: hitVal,
        image_url: finalImageUrl,
        drank_at: new Date().toISOString(),
      });

      if (error) {
        setMessage({ ok: false, text: error.message });
        return;
      }

      formRef.current?.reset();
      setCrispy(7);
      setSyrup(7);
      setHit(7);
      setImageMode("none");
      setImageUrl("");
      setUploadError(null);
      setSelectedFlavor(null);
      setFlavorQuery("");
      setFlavorOpen(false);
      // Add used flavor to recents locally.
      setRecentFlavors((prev) => {
        const without = prev.filter((f) => f.id !== selectedFlavor.id);
        return [selectedFlavor, ...without].slice(0, 5);
      });
      if (fileRef.current) fileRef.current.value = "";
      setMessage({ ok: true, text: "Pop logged! 🫧" });
      router.refresh();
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
          log a pop <span className="text-pink">+</span>
        </h2>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-sm font-semibold" ref={flavorBoxRef}>
          <span>flavor</span>
          <div className="relative">
            <input
              value={flavorQuery}
              onChange={(e) => {
                setFlavorQuery(e.target.value);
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
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleAddFlavor}
                    disabled={addingFlavor}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl border border-dashed border-card-border px-3 py-2 text-left text-sm font-semibold text-pink-dark hover:bg-pink-soft/50 disabled:opacity-60"
                  >
                    {addingFlavor ? "adding..." : `add "${flavorQuery.trim()}" to the pop library?`}
                  </button>
                )}
              </div>
            )}
          </div>
          <p className="text-xs font-normal text-muted">pick from the list so stats stay clean.</p>
        </div>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          type
          <select
            name="type"
            className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
            defaultValue="Can"
          >
            <option value="Can">Can 🥫</option>
            <option value="Fountain">Fountain ⛲</option>
            <option value="Glass Bottle">Glass Bottle 🍾</option>
            <option value="Plastic Bottle">Plastic Bottle 🧴</option>
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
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

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">photo (optional)</span>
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
              onClick={() => { setImageMode("upload"); setImageUrl(""); setUploadError(null); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${imageMode === "upload" ? "bg-pink-soft text-pink-dark" : "bg-background text-muted border border-card-border"}`}
            >
              upload a pic
            </button>
            <button
              type="button"
              onClick={() => { setImageMode("url"); setImageUrl(""); setUploadError(null); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${imageMode === "url" ? "bg-pink-soft text-pink-dark" : "bg-background text-muted border border-card-border"}`}
            >
              paste a link
            </button>
          </div>

          {imageMode === "upload" && (
            <div className="flex flex-col gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-pink-soft file:px-4 file:py-2 file:text-sm file:font-bold file:text-pink-dark"
              />
              {uploading && <p className="text-xs text-muted">uploading your pop pic...</p>}
            </div>
          )}

          {imageMode === "url" && (
            <input
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="rounded-2xl border border-card-border bg-background px-4 py-3 text-sm outline-none focus:border-pink"
            />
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
  return (
    <label className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>
          {emoji} {label}
        </span>
        <span className="rounded-full bg-pink-soft px-2 py-0.5 text-xs font-bold text-pink-dark">
          {value}/10
        </span>
      </div>
      <p className="text-[10px] font-normal leading-tight text-muted/70">{description}</p>
      <input
        type="range"
        name={name}
        min={1}
        max={10}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-[#f4a7c1]"
      />
    </label>
  );
}
