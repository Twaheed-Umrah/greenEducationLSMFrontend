"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { request } from "@/lib/api";

export function WishlistToggle({ courseId }: { courseId: number }) {
  const [wishlisted, setWishlisted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      if (wishlisted) {
        await request<void>(`/wishlist/${courseId}/`, { method: "DELETE" });
        setWishlisted(false);
      } else {
        await request<{ wishlisted: boolean }>(`/wishlist/${courseId}/`, { method: "POST" });
        setWishlisted(true);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update your wishlist.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={() => void toggle()} disabled={busy} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} title={error || undefined} className={`absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-none bg-white/90 ${wishlisted ? "text-rose-500" : "text-slate-500 hover:text-rose-500"}`}>
        <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
      </button>
      {error && <span className="absolute right-2 top-12 z-10 max-w-48 rounded-none bg-white p-2 text-xs text-rose-700 shadow" role="alert">{error}</span>}
    </div>
  );
}
