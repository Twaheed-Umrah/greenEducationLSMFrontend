"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type RegionalPrice = { id: number; country: string; price: string };

export default function RegionalPricesPage() {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);
  const validId = Number.isSafeInteger(courseId) && courseId > 0;
  const resource = useApiResource<Page<RegionalPrice> | RegionalPrice[]>(validId ? `/teacher/courses/${courseId}/regional-prices/` : null);
  const prices = listResults(resource.data ?? []);
  const [country, setCountry] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function addPrice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<RegionalPrice>(`/teacher/courses/${courseId}/regional-prices/`, {
        method: "POST",
        body: { country: country.toUpperCase(), price },
      });
      setCountry("");
      setPrice("");
      setNotice("Regional price saved.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this regional price.");
    } finally {
      setBusy(false);
    }
  }

  async function removePrice(item: RegionalPrice) {
    if (!window.confirm(`Remove the ${item.country} regional price?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/teacher/courses/${courseId}/regional-prices/${encodeURIComponent(item.country)}/`, { method: "DELETE" });
      setNotice(`${item.country} regional price removed.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to remove this regional price.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Course authoring</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Regional prices</h1><p className="mt-1 text-slate-600">Set country-specific prices for course {validId ? `#${courseId}` : ""}. Use ISO 3166-1 alpha-2 country codes.</p></header>
      {!validId && <p role="alert" className="text-sm text-rose-700">Invalid course identifier.</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form onSubmit={addPrice} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <label className="text-sm font-medium text-slate-700">Country code<input required pattern="[A-Za-z]{2}" title="Enter a two-letter ISO country code." maxLength={2} value={country} onChange={(event) => setCountry(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 uppercase" placeholder="US" /></label>
        <label className="text-sm font-medium text-slate-700">Price<input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <button type="submit" disabled={!validId || busy} className="h-10 bg-emerald-700 px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save price"}</button>
      </form>
      <div className="overflow-hidden border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Country</th><th className="px-5 py-3 font-medium">Price</th><th className="px-5 py-3 text-right font-medium">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{prices.map((item) => <tr key={item.id}><td className="px-5 py-3 font-semibold text-slate-800">{item.country}</td><td className="px-5 py-3 text-slate-700">{item.price}</td><td className="px-5 py-3 text-right"><button type="button" disabled={busy} onClick={() => void removePrice(item)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Remove</button></td></tr>)}</tbody></table>
        {!resource.loading && !resource.error && prices.length === 0 && <p className="p-5 text-sm text-slate-500">No country-specific prices configured.</p>}
      </div>
    </div>
  );
}
