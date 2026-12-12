"use client";

import { useCallback, useEffect, useState } from "react";
import { request } from "@/lib/api";

export function useApiResource<T>(path: string, authenticated = true, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await request<T>(path, { authenticated }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load this information.");
    } finally {
      setLoading(false);
    }
  }, [authenticated, path]);

  useEffect(() => {
    let active = true;
    if (!enabled) {
      Promise.resolve().then(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError("");
        return request<T>(path, { authenticated });
      })
      .then((result) => {
        if (active && result !== null) setData(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load this information.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated, enabled, path]);

  return { data, loading, error, reload, setData };
}

export function RequestNotice({
  loading,
  error,
}: {
  loading: boolean;
  error: string;
}) {
  if (loading) {
    return <p className="text-sm text-slate-500" role="status">Loading from the learning platform...</p>;
  }
  if (error) {
    return <p className="text-sm text-rose-700" role="alert">{error}</p>;
  }
  return null;
}
