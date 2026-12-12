"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Search } from "lucide-react";
import { BackendImage } from "@/components/BackendImage";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover: string | null;
  category_name: string;
  author_name: string;
  published_at: string;
};

type BlogCategory = {
  id: number;
  name: string;
  slug: string;
  post_count: number;
};

export default function BlogPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));

  const { data, loading, error } = useApiResource<Page<BlogPost>>(
    `/blog/?${params.toString()}`,
    false,
  );
  const { data: categories, loading: categoriesLoading, error: categoriesError } =
    useApiResource<BlogCategory[]>("/blog/categories/", false);
  const posts = data?.results ?? [];

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <PublicLayout>
      <section className="border-b border-slate-200 bg-gradient-to-b from-emerald-50/70 to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Green Education</p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">Learning insights</h1>
          <p className="mt-2 max-w-2xl text-slate-600">News, ideas, and practical guidance from our learning community.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <form onSubmit={applySearch} className="flex min-w-0 flex-1 gap-2">
              <label htmlFor="blog-search" className="sr-only">Search articles</label>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="blog-search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search articles..."
                  className="h-11 w-full border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <button type="submit" className="h-11 bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800">
                Search
              </button>
            </form>
            <label className="sr-only" htmlFor="blog-category">Filter by category</label>
            <select
              id="blog-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              disabled={categoriesLoading || Boolean(categoriesError)}
              className="h-11 border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500 disabled:opacity-60"
            >
              <option value="">All categories</option>
              {(categories ?? []).map((item) => (
                <option key={item.id} value={item.slug}>{item.name} ({item.post_count})</option>
              ))}
            </select>
          </div>
          <RequestNotice loading={categoriesLoading} error={categoriesError} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <RequestNotice loading={loading} error={error} />
        {posts.length > 0 ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <article key={post.id} className="flex flex-col overflow-hidden border border-slate-200 bg-white shadow-sm">
                  <Link href={`/blog/${post.slug}`} aria-label={`Read ${post.title}`}>
                    <BackendImage src={post.cover} alt="" className="h-48 w-full object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{post.category_name || "Learning"}</p>
                    <h2 className="mt-2 font-heading text-xl font-bold text-slate-900">
                      <Link href={`/blog/${post.slug}`} className="hover:text-emerald-700">{post.title}</Link>
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{post.excerpt}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5 text-xs text-slate-500">
                      <span>{post.author_name || "Green Education"}</span>
                      <time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString()}</time>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <nav aria-label="Blog pagination" className="mt-8 flex items-center justify-between">
              <button
                type="button"
                disabled={!data?.previous || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-slate-500">Page {page}</span>
              <button
                type="button"
                disabled={!data?.next || loading}
                onClick={() => setPage((current) => current + 1)}
                className="border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </nav>
          </>
        ) : !loading && !error ? (
          <div className="border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
            No published articles match your search.
          </div>
        ) : null}
      </section>
    </PublicLayout>
  );
}
