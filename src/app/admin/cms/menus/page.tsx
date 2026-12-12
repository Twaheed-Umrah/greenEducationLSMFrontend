"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type MenuItem = { label: string; url: string; children?: MenuItem[] };
type Menu = { location: "header" | "footer"; items: MenuItem[]; footer_text: string; social_links: Record<string, string> };
type Menus = Partial<Record<"header" | "footer", Menu>>;
type Draft = { items: string; footer_text: string; social_links: string };
const blank: Draft = { items: "[]", footer_text: "", social_links: "{}" };

function draftFrom(menu?: Menu): Draft {
  return menu ? {
    items: JSON.stringify(menu.items ?? [], null, 2),
    footer_text: menu.footer_text ?? "",
    social_links: JSON.stringify(menu.social_links ?? {}, null, 2),
  } : blank;
}

export default function CmsMenusPage() {
  const resource = useApiResource<Menus>("/admin/cms/menus/");
  const [drafts, setDrafts] = useState<Record<"header" | "footer", Draft>>({ header: blank, footer: blank });
  const [edited, setEdited] = useState<Record<"header" | "footer", boolean>>({ header: false, footer: false });
  const [busy, setBusy] = useState<"header" | "footer" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function current(location: "header" | "footer") {
    return edited[location] ? drafts[location] : draftFrom(resource.data?.[location]);
  }
  function change(location: "header" | "footer", field: keyof Draft, value: string) {
    setEdited((v) => ({ ...v, [location]: true }));
    setDrafts((v) => ({ ...v, [location]: { ...current(location), [field]: value } }));
  }
  function reset(location: "header" | "footer") {
    setEdited((v) => ({ ...v, [location]: false }));
    setDrafts((v) => ({ ...v, [location]: draftFrom(resource.data?.[location]) }));
  }
  async function save(location: "header" | "footer") {
    setBusy(location); setNotice(""); setError("");
    try {
      const draft = current(location);
      const items: unknown = JSON.parse(draft.items);
      const social_links: unknown = JSON.parse(draft.social_links);
      if (!Array.isArray(items) || !social_links || Array.isArray(social_links) || typeof social_links !== "object") {
        throw new Error("Menu items must be a JSON array and social links must be a JSON object.");
      }
      await request("/admin/cms/menus/", { method: "PUT", body: { location, items, footer_text: draft.footer_text, social_links } });
      await resource.reload();
      setEdited((v) => ({ ...v, [location]: false }));
      setNotice(`${location === "header" ? "Header" : "Footer"} menu saved.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this menu.");
    } finally { setBusy(null); }
  }

  const label = "block text-sm font-medium text-slate-700";
  const editor = "mt-1 min-h-44 w-full rounded-md border border-slate-200 bg-white p-3 font-mono text-xs focus:border-emerald-600 focus:outline-none";

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Site navigation</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Navigation menus</h1><p className="mt-1 text-sm text-slate-600">Edit header and footer link trees. Links are validated by the backend before publishing.</p></header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="grid gap-6 xl:grid-cols-2">
        {(["header", "footer"] as const).map((location) => {
          const draft = current(location);
          return (
            <section key={location} className="space-y-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div><h2 className="font-heading text-xl font-semibold capitalize text-slate-900">{location} menu</h2><p className="mt-1 text-sm text-slate-500">Nested children are supported to two levels, up to 30 items.</p></div>
              <label className={label}>Menu items JSON<textarea spellCheck={false} value={draft.items} onChange={(e) => change(location, "items", e.target.value)} className={editor} /></label>
              {location === "footer" && <label className={label}>Footer text<input maxLength={300} value={draft.footer_text} onChange={(e) => change(location, "footer_text", e.target.value)} className="mt-1 h-10 w-full rounded-md border border-slate-200 px-3 text-sm focus:border-emerald-600 focus:outline-none" /></label>}
              <label className={label}>Social links JSON<textarea spellCheck={false} value={draft.social_links} onChange={(e) => change(location, "social_links", e.target.value)} className="mt-1 min-h-24 w-full rounded-md border border-slate-200 bg-white p-3 font-mono text-xs focus:border-emerald-600 focus:outline-none" /></label>
              <div className="flex gap-2">
                <button type="button" disabled={busy !== null || resource.loading} onClick={() => void save(location)} className="inline-flex items-center gap-2 rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Save className="h-4 w-4" />{busy === location ? "Saving..." : `Save ${location} menu`}</button>
                <button type="button" disabled={busy !== null || !edited[location]} onClick={() => reset(location)} className="rounded-md border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Discard changes</button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
