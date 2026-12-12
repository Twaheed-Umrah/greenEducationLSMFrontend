"use client";

import { useState } from "react";
import { Save, Globe, Shield, RefreshCw } from "lucide-react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type SettingRow = {
  key: string;
  label: string;
  value: string | number;
  source: string;
  updated_at: string | null;
};

type FeatureMap = Record<string, boolean>;

export default function AdminSettingsPage() {
  const settingsRes = useApiResource<SettingRow[]>("/admin/settings/");
  const featuresRes = useApiResource<FeatureMap>("/admin/features/");
  const settings = settingsRes.data ?? [];
  const features = featuresRes.data ?? {};

  const [edits, setEdits] = useState<Record<string, string | number>>({});
  const [featureEdits, setFeatureEdits] = useState<FeatureMap>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveAll(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    setBusy(true);
    try {
      if (Object.keys(edits).length > 0) {
        await request("/admin/settings/", { method: "PUT", body: edits });
      }
      if (Object.keys(featureEdits).length > 0) {
        await request("/admin/features/", { method: "PUT", body: featureEdits });
      }
      setEdits({});
      setFeatureEdits({});
      setNotice("Platform settings saved.");
      await Promise.all([settingsRes.reload(), featuresRes.reload()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function clearCache() {
    setNotice("");
    setBusy(true);
    try {
      await request("/admin/cache/clear/", { method: "POST", body: { scope: "all" } });
      setNotice("Settings and content cache cleared.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to clear cache.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={saveAll} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Platform Settings</h1>
          <p className="mt-1 text-slate-600">Configure runtime settings, taxes/commissions, and platform feature toggles.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void clearCache()} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw className="h-4 w-4" /> Clear Cache
          </button>
          <button type="submit" disabled={busy || settingsRes.loading} className="inline-flex items-center gap-2 rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
            <Save className="h-4 w-4" /> {busy ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {notice && <p role="status" className="border border-violet-200 bg-violet-50 px-4 py-2 text-sm text-violet-900">{notice}</p>}
      <RequestNotice loading={settingsRes.loading || featuresRes.loading} error={settingsRes.error ?? featuresRes.error} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-violet-600" />
            <h2 className="font-heading text-lg font-bold text-slate-900">Platform & Commerce Settings</h2>
          </div>
          <div className="mt-4 grid gap-4">
            {settings.map((s) => {
              const currentValue = s.key in edits ? edits[s.key] : (s.value ?? "");
              return (
                <div key={s.key}>
                  <label className="mb-1 flex items-center justify-between text-sm font-medium text-slate-700">
                    <span>{s.label}</span>
                    <span className="text-[11px] font-normal text-slate-400">{s.source}</span>
                  </label>
                  <input
                    value={String(currentValue)}
                    onChange={(e) => setEdits((prev) => ({ ...prev, [s.key]: typeof s.value === "number" ? Number(e.target.value) : e.target.value }))}
                    className="h-10 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
                  />
                </div>
              );
            })}
          </div>
        </section>

        <section className="h-fit rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-violet-600" />
            <h2 className="font-heading text-lg font-bold text-slate-900">Feature Toggles</h2>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            {Object.entries(features).map(([key, enabled]) => {
              const checked = key in featureEdits ? featureEdits[key] : enabled;
              return (
                <label key={key} className="flex items-center justify-between rounded-none border border-slate-100 p-3">
                  <span className="font-medium capitalize text-slate-700">{key.replaceAll("_", " ")}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setFeatureEdits((prev) => ({ ...prev, [key]: e.target.checked }))}
                    className="h-4 w-4 accent-violet-600"
                  />
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </form>
  );
}
