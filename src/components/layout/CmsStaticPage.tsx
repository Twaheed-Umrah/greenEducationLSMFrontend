"use client";

import { RefreshCw } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { PublicContentPage } from "./PublicContentPage";

type CmsPage = {
  slug: string;
  kind: "about" | "contact" | "terms" | "privacy" | "refund" | "other";
  title: string;
  body: string;
  version: number;
  updated_at: string;
};

const titles: Record<CmsPage["kind"], string> = {
  about: "About Green Education",
  contact: "Contact Green Education",
  terms: "Terms & Conditions",
  privacy: "Privacy Policy",
  refund: "Refund Policy",
  other: "Information",
};

export function CmsStaticPage({
  kind,
  eyebrow,
}: {
  kind: CmsPage["kind"];
  eyebrow: string;
}) {
  const { data, loading, error, reload } = useApiResource<Page<CmsPage> | CmsPage[]>("/cms/pages/", false);
  const page = listResults(data ?? []).find((item) => item.kind === kind);

  return (
    <PublicContentPage
      eyebrow={eyebrow}
      title={page?.title ?? titles[kind] ?? "Information"}
      description={page ? `Updated ${new Date(page.updated_at).toLocaleDateString()}` : ""}
    >
      <RequestNotice loading={loading} error={error} />
      {error && (
        <button type="button" onClick={() => void reload()} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      )}
      {!loading && !error && !page && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          This page has not been published yet.
        </p>
      )}
      {page && (
        <article
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 leading-7 text-slate-700 shadow-sm sm:p-8 [&_a]:font-medium [&_a]:text-emerald-700 [&_h2]:mt-8 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-6 [&_li]:list-disc [&_ol]:space-y-2 [&_p]:mb-4 [&_ul]:space-y-2"
          dangerouslySetInnerHTML={{ __html: page.body }}
        />
      )}
    </PublicContentPage>
  );
}
