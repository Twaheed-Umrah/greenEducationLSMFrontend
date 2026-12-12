"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";

export function WishlistToggle({ courseId }: { courseId: number }) {
  const { user } = useAuth();
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user) {
      Promise.resolve().then(() => {
        if (!active) return;
        setWishlisted(false);
        setChecking(false);
        setError("");
      });
      return () => { active = false; };
    }
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setChecking(true);
        setError("");
        return request<Page<{ id: number }> | { id: number }[]>("/wishlist/");
      })
      .then((payload) => {
        if (active && payload) setWishlisted(listResults(payload).some((course) => course.id === courseId));
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load your wishlist state.");
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, user]);

  async function toggle() {
    if (!user) {
      router.push("/login/student");
      return;
    }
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

  const isWishlisted = Boolean(user && wishlisted);
  const isChecking = Boolean(user && checking);

  return (
    <div>
      <button type="button" onClick={() => void toggle()} disabled={busy || isChecking} aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={isWishlisted} aria-busy={isChecking || busy} title={error || undefined} className={`absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-none bg-white/90 ${isWishlisted ? "text-rose-500" : "text-slate-500 hover:text-rose-500"}`}>
        <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
      </button>
      {error && <span className="absolute right-2 top-12 z-10 max-w-48 rounded-none bg-white p-2 text-xs text-rose-700 shadow" role="alert">{error}</span>}
    </div>
  );
}
