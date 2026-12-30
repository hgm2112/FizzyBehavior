"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import type { AvatarConfig, AvatarType } from "@/lib/types";

const MAIN_PRESETS = [
  "#F4C6D7", "#F2A6A6", "#BFE8D5", "#F7C9A8", "#D7C6F3",
  "#D7E8A8", "#D8C3A5", "#BFDDF6", "#F6E7A8", "#FFF3F7",
];
const FACE_PRESETS = [
  "#F06C9B", "#FF8A7A", "#9B7DFF", "#59B8FF", "#5FD3A5", "#6B4C4C",
];

const DEFAULT_CONFIG: AvatarConfig = {
  type: "can",
  color: "#F4C6D7",
  eyeColor: "#5C3B3B",
  mouthColor: "#8B4A5E",
  labelColor: "#68E0EC",
};

function normalize(config: AvatarConfig | null | undefined): AvatarConfig | null {
  if (!config || typeof config !== "object") return null;
  if (
    config.type !== "can" &&
    config.type !== "fountain" &&
    config.type !== "bottle" &&
    config.type !== "bubble" &&
    config.type !== "star" &&
    config.type !== "cloud"
  ) return null;
  if (typeof config.color !== "string" || typeof config.eyeColor !== "string" || typeof config.mouthColor !== "string") return null;
  return config;
}

export function AvatarEditor({
  userId,
  initialConfig,
}: {
  userId: string;
  initialConfig: AvatarConfig | null;
}) {
  const router = useRouter();
  const initial = normalize(initialConfig);
  const [config, setConfig] = useState<AvatarConfig>(initial ?? DEFAULT_CONFIG);
  const [useDefault, setUseDefault] = useState(!initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const previewConfig = useDefault ? null : config;

  async function save() {
    setMessage(null);
    setPending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_config: useDefault ? null : config })
        .eq("id", userId);
      if (error) {
        setMessage({ ok: false, text: error.message });
        return;
      }
      setMessage({ ok: true, text: "avatar saved! ✨" });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "something went wrong." });
    } finally {
      setPending(false);
    }
  }

  function setType(type: AvatarType) {
    setUseDefault(false);
    setConfig((c) => ({
      ...c,
      type,
      labelColor: c.labelColor ?? "#68E0EC",
    }));
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-pink-soft/50 p-4 sm:flex-row sm:items-start sm:gap-5">
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-full border-4 border-white shadow-sm">
            <Avatar config={previewConfig} size={96} />
          </div>
          <p className="text-xs font-semibold text-muted">preview</p>
        </div>

        <div className="flex-1 space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">style</p>
            <div className="flex flex-wrap gap-2">
              {([
                { type: "can" as const, label: "pop can" },
                { type: "fountain" as const, label: "fountain" },
                { type: "bottle" as const, label: "bottle" },
                { type: "bubble" as const, label: "bubble" },
                { type: "star" as const, label: "star" },
                { type: "cloud" as const, label: "cloud" },
              ]).map((opt) => {
                const active = !useDefault && config.type === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setType(opt.type)}
                    className={`rounded-full px-3 py-2 text-xs font-bold transition ${
                      active ? "bg-pink text-white" : "border border-card-border bg-white text-muted hover:bg-pink-soft/60"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setUseDefault(true)}
                className={`rounded-full px-3 py-2 text-xs font-bold transition ${
                  useDefault ? "bg-pink text-white" : "border border-card-border bg-white text-muted hover:bg-pink-soft/60"
                }`}
              >
                default 🌸
              </button>
            </div>
          </div>

          {!useDefault && (
            <>
              <ColorRow
                label="main color"
                value={config.color}
                presets={MAIN_PRESETS}
                onChange={(color) => setConfig((c) => ({ ...c, color }))}
              />
              {config.type === "bottle" && (
                <ColorRow
                  label="label color"
                  value={config.labelColor ?? "#68E0EC"}
                  presets={["#68E0EC", "#F4A7C1", "#BFE8D5", "#D7C6F3", "#F6E7A8", "#FFF3F7"]}
                  onChange={(labelColor) => setConfig((c) => ({ ...c, labelColor }))}
                />
              )}
              {(config.type === "can" || config.type === "bubble" || config.type === "star" || config.type === "cloud") && (
                <>
                  <ColorRow
                    label="eye color"
                    value={config.eyeColor}
                    presets={FACE_PRESETS}
                    onChange={(eyeColor) => setConfig((c) => ({ ...c, eyeColor }))}
                  />
                  <ColorRow
                    label="mouth color"
                    value={config.mouthColor}
                    presets={FACE_PRESETS}
                    onChange={(mouthColor) => setConfig((c) => ({ ...c, mouthColor }))}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-full bg-pink px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-pink-dark disabled:opacity-60"
        >
          {pending ? "saving..." : "save avatar"}
        </button>
        {message && (
          <p className={`text-xs font-semibold ${message.ok ? "text-mint-dark" : "text-red-dark"}`}>{message.text}</p>
        )}
      </div>
    </div>
  );
}

function ColorRow({
  label,
  value,
  presets,
  onChange,
}: {
  label: string;
  value: string;
  presets: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            className={`h-7 w-7 rounded-full border-2 transition ${
              value.toLowerCase() === c.toLowerCase() ? "border-pink-dark scale-110" : "border-white hover:scale-105"
            }`}
            style={{ backgroundColor: c }}
            aria-label={`${label} ${c}`}
            title={c}
          />
        ))}
        <label className="flex items-center gap-2 rounded-full border border-card-border bg-white px-2 py-1 text-[11px] font-semibold text-muted">
          <span>pick</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
            aria-label={`custom ${label}`}
          />
        </label>
      </div>
    </div>
  );
}
