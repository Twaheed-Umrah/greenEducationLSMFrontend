"use client";

import Link from "next/link";
import { Layers3 } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BackendImage } from "@/components/BackendImage";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Bundle = {
  id: number;
  slug: string;
  title: string;
  kind: "bundle" | "path";
  description: string;
  thumbnail: string | null;
  price: string;
  original_price: string;
  savings: string;
  courses: { id: number; slug: string; title: string; thumbnail: string | null }[];
};

export default function BundlesPage() {
  const resource = useApiResource<Page<Bundle> | Bundle[]>("/bundles/", false);
  const bundles = listResults(resource.data ?? []);
  return (
    <PublicLayout>
      <main className="mx-auto min-h-[65vh] max-w-7xl px-4 py-10 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Learning collections</p>
        <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900">Bundles & learning paths</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Explore curated groups of courses and structured learning paths.</p>
        <div className="mt-6"><RequestNotice loading={resource.loading} error={resource.error} /></div>
        {bundles.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{bundles.map((bundle) => <Link key={bundle.id} href={`/bundles/${bundle.slug}`} className="overflow-hidden border border-slate-200 bg-white transition hover:border-emerald-300 hover:shadow-md">
          <BackendImage src={bundle.thumbnail} alt={bundle.title} className="h-48 w-full object-cover" />
          <div className="p-5"><span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-emerald-800"><Layers3 className="h-3.5 w-3.5" />{bundle.kind === "path" ? "Learning path" : "Course bundle"}</span><h2 className="mt-2 font-heading text-xl font-bold text-slate-900">{bundle.title}</h2><p className="mt-2 line-clamp-3 text-sm text-slate-600">{bundle.description}</p><p className="mt-4 font-semibold text-slate-900">{bundle.price}{Number(bundle.savings) > 0 && <span className="ml-2 text-xs font-medium text-emerald-700">Save {bundle.savings}</span>}</p><p className="mt-2 text-xs text-slate-500">{bundle.courses.length} included courses</p></div>
        </Link>)}</div> : !resource.loading && !resource.error ? <div className="mt-6 border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No active bundles are available yet.</div> : null}
      </main>
    </PublicLayout>
  );
}
