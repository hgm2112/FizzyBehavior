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
    config.type !== "cloud" &&
    config.type !== "cat" &&
    config.type !== "rainbow" &&
    config.type !== "mermer"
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
    setConfig((c) => {
      const nextLabel =
        type === "star"
          ? (c.type === "star" ? (c.labelColor ?? "#F7C841") : "#F7C841")
          : type === "bottle"
            ? (c.type === "bottle" ? (c.labelColor ?? "#68E0EC") : "#68E0EC")
            : (c.labelColor ?? "#68E0EC");
      return {
        ...c,
        type,
        labelColor: nextLabel,
        color: type === "star" && c.type !== "star" ? "#FFD961" : c.color,
        catColorLight: c.catColorLight ?? "#B1B1AF",
        catColorDark: c.catColorDark ?? "#868686",
        rainbowColor1: c.rainbowColor1 ?? "#EDE0EE",
        rainbowColor2: c.rainbowColor2 ?? "#E1CFE5",
        eyeColor:
          type === "rainbow"
            ? (c.type === "rainbow" ? (c.eyeColor || "#FFA9B7") : "#FFA9B7")
            : type === "cloud"
              ? (c.type === "cloud" ? (c.eyeColor || "#00BFBC") : "#00BFBC")
              : (c.eyeColor || "#5C3B3B"),
        mouthColor:
          type === "rainbow"
            ? (c.type === "rainbow" ? (c.mouthColor || "#68E0EC") : "#68E0EC")
            : type === "cloud"
              ? (c.type === "cloud" ? (c.mouthColor || "#FF9A2A") : "#FF9A2A")
              : (c.mouthColor || "#8B4A5E"),
        hairColor: c.hairColor ?? "#FFF78F",
        shellColor: c.shellColor ?? "#9B00C1",
        lipsColor: c.lipsColor ?? "#D3007E",
        flowerColor: c.flowerColor ?? "#FF3434",
      };
    });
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
                { type: "cat" as const, label: "cat" },
                { type: "rainbow" as const, label: "rainbow" },
                { type: "mermer" as const, label: "mermer" },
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
              {(config.type === "can" || config.type === "fountain" || config.type === "bottle" || config.type === "bubble" || config.type === "star" || config.type === "cloud") && (
                <ColorRow
                  label="main color"
                  value={config.color}
                  presets={MAIN_PRESETS}
                  onChange={(color) => setConfig((c) => ({ ...c, color }))}
                />
              )}

              {config.type === "bottle" && (
                <ColorRow
                  label="label color"
                  value={config.labelColor ?? "#68E0EC"}
                  presets={["#68E0EC", "#F4A7C1", "#BFE8D5", "#D7C6F3", "#F6E7A8", "#FFF3F7"]}
                  onChange={(labelColor) => setConfig((c) => ({ ...c, labelColor }))}
                />
              )}

              {config.type === "cat" && (
                <>
                  <ColorRow
                    label="cat color (light)"
                    value={config.catColorLight ?? "#B1B1AF"}
                    presets={["#B1B1AF", "#F4C6D7", "#D7C6F3", "#BFDDF6", "#F7C9A8", "#FFF3F7"]}
                    onChange={(catColorLight) => setConfig((c) => ({ ...c, catColorLight }))}
                  />
                  <ColorRow
                    label="cat shade (dark)"
                    value={config.catColorDark ?? "#868686"}
                    presets={["#868686", "#9A7B7B", "#7B8C9A", "#8A7B9A", "#7B9A8A", "#6B6B6B"]}
                    onChange={(catColorDark) => setConfig((c) => ({ ...c, catColorDark }))}
                  />
                </>
              )}

              {config.type === "rainbow" && (
                <>
                  <ColorRow
                    label="rainbow color 1"
                    value={config.rainbowColor1 ?? "#EDE0EE"}
                    presets={["#EDE0EE", "#FDE8EF", "#D7E8F7", "#FFF3C4", "#D7F3E3", "#F7D7C9"]}
                    onChange={(rainbowColor1) => setConfig((c) => ({ ...c, rainbowColor1 }))}
                  />
                  <ColorRow
                    label="rainbow color 2"
                    value={config.rainbowColor2 ?? "#E1CFE5"}
                    presets={["#E1CFE5", "#F4C6D7", "#BFDDF6", "#F6E7A8", "#BFE8D5", "#F7C9A8"]}
                    onChange={(rainbowColor2) => setConfig((c) => ({ ...c, rainbowColor2 }))}
                  />
                  <ColorRow
                    label="eye color"
                    value={config.eyeColor || "#FFA9B7"}
                    presets={["#FFA9B7", "#F06C9B", "#531462", "#FF8A7A", "#59B8FF", "#6B4C4C"]}
                    onChange={(eyeColor) => setConfig((c) => ({ ...c, eyeColor }))}
                  />
                  <ColorRow
                    label="mouth color"
                    value={config.mouthColor || "#68E0EC"}
                    presets={["#68E0EC", "#F06C9B", "#FF8A7A", "#9B7DFF", "#5FD3A5", "#6B4C4C"]}
                    onChange={(mouthColor) => setConfig((c) => ({ ...c, mouthColor }))}
                  />
                </>
              )}

              {config.type === "mermer" && (
                <>
                  <ColorRow
                    label="hair color"
                    value={config.hairColor ?? "#FFF78F"}
                    presets={["#FFF78F", "#F4C6D7", "#BFDDF6", "#D7C6F3", "#BFE8D5", "#F7C9A8"]}
                    onChange={(hairColor) => setConfig((c) => ({ ...c, hairColor }))}
                  />
                  <ColorRow
                    label="shell color"
                    value={config.shellColor ?? "#9B00C1"}
                    presets={["#9B00C1", "#F06C9B", "#7B5CFF", "#59B8FF", "#5FD3A5", "#FF8A7A"]}
                    onChange={(shellColor) => setConfig((c) => ({ ...c, shellColor }))}
                  />
                  <ColorRow
                    label="lips & blush color"
                    value={config.lipsColor ?? "#D3007E"}
                    presets={["#D3007E", "#F06C9B", "#FF8A7A", "#9B7DFF", "#FF6FB1", "#E05A8A"]}
                    onChange={(lipsColor) => setConfig((c) => ({ ...c, lipsColor }))}
                  />
                  <ColorRow
                    label="flower color"
                    value={config.flowerColor ?? "#FF3434"}
                    presets={["#FF3434", "#FF8A7A", "#F4A7C1", "#F6E7A8", "#7ED9A3", "#59B8FF"]}
                    onChange={(flowerColor) => setConfig((c) => ({ ...c, flowerColor }))}
                  />
                </>
              )}

              {config.type === "star" && (
                <ColorRow
                  label="star shadow"
                  value={config.labelColor ?? "#F7C841"}
                  presets={["#F7C841", "#F4A7C1", "#D7C6F3", "#BFDDF6", "#BFE8D5", "#F7C9A8"]}
                  onChange={(labelColor) => setConfig((c) => ({ ...c, labelColor }))}
                />
              )}

              {(config.type === "can" || config.type === "bubble" || config.type === "cloud") && (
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
