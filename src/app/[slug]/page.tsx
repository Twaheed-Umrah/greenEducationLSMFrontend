import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { PublicLayout } from "@/components/layout/PublicLayout";

type CmsPage = {
  slug: string;
  title: string;
  body: string;
  updated_at: string;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  noindex: boolean;
  og_image: string | null;
};

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const getPage = cache(async (slug: string): Promise<CmsPage | null> => {
  const response = await fetch(`${apiBase}/cms/pages/${encodeURIComponent(slug)}/`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Unable to load CMS page: API returned HTTP ${response.status}.`);
  return await response.json() as CmsPage;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return {};
  return {
    title: page.seo_title || page.title,
    description: page.seo_description || undefined,
    alternates: page.canonical_url ? { canonical: page.canonical_url } : undefined,
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: page.og_image ? { images: [page.og_image] } : undefined,
  };
}

export default async function CmsPageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();

  return (
    <PublicLayout>
      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Green Education · Information</p>
        <h1 className="mt-3 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">{page.title}</h1>
        <p className="mt-2 text-sm text-slate-500">Updated {new Date(page.updated_at).toLocaleDateString()}</p>
        <div
          className="prose prose-slate mt-8 max-w-none rounded-xl border border-emerald-100 bg-white p-6 leading-7 shadow-sm sm:p-9 [&_a]:font-medium [&_a]:text-emerald-800 [&_h2]:font-heading [&_h2]:text-slate-900"
          dangerouslySetInnerHTML={{ __html: page.body }}
        />
      </article>
    </PublicLayout>
  );
}
