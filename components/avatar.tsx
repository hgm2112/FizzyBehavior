import type { AvatarConfig } from "@/lib/types";
import { SodaCanSticker } from "@/components/collection/soda-can-sticker";
import { FountainSticker } from "@/components/collection/fountain-sticker";
import { BottleSticker } from "@/components/collection/bottle-sticker";

function isValidConfig(config: AvatarConfig | null | undefined): config is AvatarConfig {
  if (!config || typeof config !== "object") return false;
  return (
    (config.type === "can" ||
      config.type === "fountain" ||
      config.type === "bottle" ||
      config.type === "bubble" ||
      config.type === "star" ||
      config.type === "cloud") &&
    typeof config.color === "string" &&
    typeof config.eyeColor === "string" &&
    typeof config.mouthColor === "string"
  );
}

export function Avatar({
  config,
  size = 40,
  className = "",
}: {
  config: AvatarConfig | null | undefined;
  size?: number;
  className?: string;
}) {
  if (!isValidConfig(config)) {
    return (
      <div
        className={`flex items-center justify-center rounded-full bg-pink-soft ${className}`}
        style={{ width: size, height: size }}
        aria-label="default avatar"
      >
        <span style={{ fontSize: Math.max(16, size * 0.48), lineHeight: 1 }}>🌸</span>
      </div>
    );
  }

  if (config.type === "can") {
    return <CanAvatar config={config} size={size} className={className} />;
  }
  if (config.type === "fountain") {
    return <FountainAvatar config={config} size={size} className={className} />;
  }
  if (config.type === "bottle") {
    return <BottleAvatar config={config} size={size} className={className} />;
  }
  if (config.type === "bubble") {
    return <BubbleAvatar config={config} size={size} className={className} />;
  }
  if (config.type === "cloud") {
    return <CloudAvatar config={config} size={size} className={className} />;
  }
  return <StarAvatar config={config} size={size} className={className} />;
}

function CanAvatar({ config, size, className }: { config: AvatarConfig; size: number; className: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: "#FFF7FA" }}
      aria-label="can avatar"
    >
      <div className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: size * 0.08 }}>
        <SodaCanSticker
          color={config.color}
          eyeColor={config.eyeColor}
          mouthColor={config.mouthColor}
          className="h-[88%] w-auto"
        />
      </div>
    </div>
  );
}

function FountainAvatar({ config, size, className }: { config: AvatarConfig; size: number; className: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: "#FFF7FA" }}
      aria-label="fountain avatar"
    >
      <div className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: size * 0.06 }}>
        <FountainSticker
          color={config.color}
          eyeColor={config.eyeColor}
          mouthColor={config.mouthColor}
          className="h-[92%] w-auto"
        />
      </div>
    </div>
  );
}

function BottleAvatar({ config, size, className }: { config: AvatarConfig; size: number; className: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: "#FFF7FA" }}
      aria-label="bottle avatar"
    >
      <div className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: size * 0.04 }}>
        <BottleSticker
          color={config.color}
          eyeColor={config.eyeColor}
          mouthColor={config.mouthColor}
          className="h-[94%] w-auto"
        />
      </div>
    </div>
  );
}

function BubbleAvatar({ config, size, className }: { config: AvatarConfig; size: number; className: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size }}
      aria-label="bubble avatar"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <g transform="translate(50 50) scale(0.88) translate(-50 -50)">
          <circle cx="50" cy="50" r="46" fill={config.color} fillOpacity="0.28" stroke={config.color} strokeWidth="2.5" />
          <circle cx="44" cy="44" r="34" fill={config.color} fillOpacity="0.18" />
          <ellipse cx="36" cy="34" rx="10" ry="7" fill="white" opacity="0.75" />
          <circle cx="60" cy="28" r="3" fill="white" opacity="0.8" />
          {/* eyes */}
          <ellipse cx="40" cy="52" rx="3.4" ry="4" fill={config.eyeColor} />
          <ellipse cx="60" cy="52" rx="3.4" ry="4" fill={config.eyeColor} />
          <circle cx="41.3" cy="50.5" r="1.2" fill="white" opacity="0.95" />
          <circle cx="61.3" cy="50.5" r="1.2" fill="white" opacity="0.95" />
          {/* blush */}
          <ellipse cx="33" cy="58" rx="4" ry="2.5" fill="#F9B7C7" opacity="0.55" />
          <ellipse cx="67" cy="58" rx="4" ry="2.5" fill="#F9B7C7" opacity="0.55" />
          {/* mouth */}
          <path d="M 42 64 Q 50 71 58 64" fill="none" stroke={config.mouthColor} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

function StarAvatar({ config, size, className }: { config: AvatarConfig; size: number; className: string }) {
  // 5-point star
  const points = [
    [50, 8],
    [61, 36],
    [92, 38],
    [67, 56],
    [76, 86],
    [50, 68],
    [24, 86],
    [33, 56],
    [8, 38],
    [39, 36],
  ]
    .map((p) => p.join(","))
    .join(" ");

  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: "#FFF7FA" }}
      aria-label="star avatar"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={points} fill={config.color} fillOpacity="0.85" stroke={config.color} strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points={points} fill="white" fillOpacity="0.18" stroke="none" />
        {/* sparkle */}
        <circle cx="38" cy="28" r="2.5" fill="white" opacity="0.75" />
        <circle cx="65" cy="34" r="1.5" fill="white" opacity="0.6" />
        {/* eyes */}
        <ellipse cx="43" cy="48" rx="3.2" ry="3.8" fill={config.eyeColor} />
        <ellipse cx="57" cy="48" rx="3.2" ry="3.8" fill={config.eyeColor} />
        <circle cx="44.2" cy="46.7" r="1.1" fill="white" opacity="0.95" />
        <circle cx="58.2" cy="46.7" r="1.1" fill="white" opacity="0.95" />
        {/* blush */}
        <ellipse cx="36" cy="54" rx="3.8" ry="2.3" fill="#F9B7C7" opacity="0.55" />
        <ellipse cx="64" cy="54" rx="3.8" ry="2.3" fill="#F9B7C7" opacity="0.55" />
        {/* mouth */}
        <path d="M 43 60 Q 50 67 57 60" fill="none" stroke={config.mouthColor} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function CloudAvatar({ config, size, className }: { config: AvatarConfig; size: number; className: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: "#FFF7FA" }}
      aria-label="cloud avatar"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <g transform="translate(50 54) scale(1.16) translate(-50 -54)">
          {/* cloud body */}
          <g>
            <ellipse cx="50" cy="58" rx="30" ry="18" fill={config.color} fillOpacity="0.95" />
            <circle cx="30" cy="54" r="14" fill={config.color} fillOpacity="0.95" />
            <circle cx="70" cy="54" r="14" fill={config.color} fillOpacity="0.95" />
            <circle cx="40" cy="44" r="14" fill={config.color} fillOpacity="0.95" />
            <circle cx="58" cy="42" r="15" fill={config.color} fillOpacity="0.95" />
            {/* soft highlight */}
            <ellipse cx="43" cy="46" rx="10" ry="6" fill="white" opacity="0.35" />
            <circle cx="60" cy="40" r="4" fill="white" opacity="0.25" />
          </g>
          {/* eyes */}
          <ellipse cx="42" cy="56" rx="3.2" ry="3.8" fill={config.eyeColor} />
          <ellipse cx="58" cy="56" rx="3.2" ry="3.8" fill={config.eyeColor} />
          <circle cx="43.2" cy="54.7" r="1.1" fill="white" opacity="0.95" />
          <circle cx="59.2" cy="54.7" r="1.1" fill="white" opacity="0.95" />
          {/* blush */}
          <ellipse cx="35" cy="62" rx="3.8" ry="2.3" fill="#F9B7C7" opacity="0.55" />
          <ellipse cx="65" cy="62" rx="3.8" ry="2.3" fill="#F9B7C7" opacity="0.55" />
          {/* mouth */}
          <path d="M 43 66 Q 50 73 57 66" fill="none" stroke={config.mouthColor} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}
