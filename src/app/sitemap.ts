import type { MetadataRoute } from "next";

type SitemapData = {
  pages: { slug: string; updated_at: string }[];
  posts: { slug: string; updated_at: string }[];
  courses: { slug: string; updated_at: string }[];
};

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const response = await fetch(`${apiBase}/cms/sitemap/`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to generate sitemap: CMS API returned HTTP ${response.status}.`);
  }
  const data = await response.json() as SitemapData;
  const root = new URL(siteUrl);

  return [
    { url: new URL("/", root).toString(), changeFrequency: "daily", priority: 1 },
    ...data.pages.map((item) => ({ url: new URL(`/${encodeURIComponent(item.slug)}`, root).toString(), lastModified: item.updated_at })),
    ...data.posts.map((item) => ({ url: new URL(`/blog/${encodeURIComponent(item.slug)}`, root).toString(), lastModified: item.updated_at })),
    ...data.courses.map((item) => ({ url: new URL(`/courses/${encodeURIComponent(item.slug)}`, root).toString(), lastModified: item.updated_at })),
  ];
}
