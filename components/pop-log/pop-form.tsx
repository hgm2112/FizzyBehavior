"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function PopForm({
  userId,
  defaultName,
}: {
  userId: string;
  defaultName: string;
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
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
      const flavor = String(form.get("flavor") || "").trim();
      const type = String(form.get("type") || "").trim();
      const crispyVal = Number(form.get("crispy"));
      const syrupVal = Number(form.get("syrup"));
      const hitVal = Number(form.get("hit"));
      const imageUrlRaw = String(form.get("image_url") || "").trim();
      const finalImageUrl = imageUrlRaw || null;

      if (!flavor) {
        setMessage({ ok: false, text: "Give your pop a flavor! 🥤" });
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
        flavor,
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
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-foreground">
          log a pop <span className="text-pink">+</span>
        </h2>
        <span className="text-xs text-muted">for {defaultName}</span>
      </div>

      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          flavor
          <input
            name="flavor"
            required
            placeholder="e.g. Diet Coke, Dr Pepper..."
            className="rounded-2xl border border-card-border bg-background px-4 py-3 outline-none focus:border-pink"
          />
        </label>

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
          <ScaleInput name="crispy" label="crispy" emoji="✨" value={crispy} onChange={setCrispy} />
          <ScaleInput name="syrup" label="syrup" emoji="🍭" value={syrup} onChange={setSyrup} />
          <ScaleInput name="hit" label="hit" emoji="💥" value={hit} onChange={setHit} />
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
              type="url"
              value={imageUrl}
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
  value,
  onChange,
}: {
  name: string;
  label: string;
  emoji: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>
          {emoji} {label}
        </span>
        <span className="rounded-full bg-pink-soft px-2 py-0.5 text-xs font-bold text-pink-dark">
          {value}/10
        </span>
      </div>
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
