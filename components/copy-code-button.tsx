"use client";

import { useState } from "react";

export function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="mt-3 rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold text-pink-dark hover:bg-white"
    >
      {copied ? "copied! 💌" : "copy code"}
    </button>
  );
}
