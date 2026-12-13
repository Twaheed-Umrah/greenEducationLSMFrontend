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

const fallbackBodies: Record<CmsPage["kind"], string> = {
  about: "<p>Green Education empowers learners with practical, project-based courses in AutoCAD, SketchUp, 3D Rendering, Photography, and ChatGPT &amp; AI.</p>",
  contact: "<p>Reach our support team anytime through the Contact page or support@greeneducations.com.</p>",
  terms: "<p>By using Green Education, you agree to our course access, fair use, and intellectual property guidelines.</p>",
  privacy: "<p>We respect your privacy and protect your personal data. We never sell learner information to third parties.</p>",
  refund: "<p>Eligible courses may be refunded within 7 days of purchase when course progress is below 20%.</p>",
  other: "<p>Information from Green Education.</p>",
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
  const bodyHtml = page?.body ?? fallbackBodies[kind];

  return (
    <PublicContentPage
      eyebrow={eyebrow}
      title={page?.title ?? titles[kind] ?? "Information"}
      description={page ? `Updated ${new Date(page.updated_at).toLocaleDateString()}` : "Green Education Policy & Information"}
    >
      <RequestNotice loading={loading} error={error} />
      {error && (
        <button type="button" onClick={() => void reload()} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      )}
      <article
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 leading-7 text-slate-700 shadow-sm sm:p-8 [&_a]:font-medium [&_a]:text-emerald-700 [&_h2]:mt-8 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-6 [&_li]:list-disc [&_ol]:space-y-2 [&_p]:mb-4 [&_ul]:space-y-2"
        dangerouslySetInnerHTML={{ __html: bodyHtml }}
      />
    </PublicContentPage>
  );
}
