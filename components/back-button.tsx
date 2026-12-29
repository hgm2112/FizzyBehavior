"use client";

import { useRouter } from "next/navigation";

export function BackButton({ fallback = "/home" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className="text-sm font-semibold text-pink-dark hover:underline"
    >
      ← back
    </button>
  );
}
