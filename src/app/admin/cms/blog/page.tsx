"use client";

import { FormEvent, useRef, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover: string | null;
  category: number | null;
  category_name: string;
  status: "draft" | "published";
  published_at: string | null;
};

type BlogCategory = { id: number; name: string; slug: string; post_count?: number };

type PostForm = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  status: BlogPost["status"];
  publishedAt: string;
};

const emptyPost: PostForm = { title: "", slug: "", excerpt: "", body: "", category: "", status: "draft", publishedAt: "" };

function localDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function AdminBlogPage() {
  const [page, setPage] = useState(1);
  const postsResource = useApiResource<Page<BlogPost> | BlogPost[]>(`/admin/cms/blog/posts/?page=${page}`);
  const categoriesResource = useApiResource<BlogCategory[]>("/admin/cms/blog/categories/");
  const posts = listResults(postsResource.data ?? []);
  const pageInfo = Array.isArray(postsResource.data) ? null : postsResource.data;
  const categories = listResults(categoriesResource.data ?? []);
  const [form, setForm] = useState<PostForm>(emptyPost);
  const [postId, setPostId] = useState<number | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function editPost(post: BlogPost) {
    setBusy(true);
    setError("");
    try {
      const detail = await request<BlogPost>(`/admin/cms/blog/posts/${post.id}/`);
      setPostId(detail.id);
      setCover(null);
      setForm({
        title: detail.title,
        slug: detail.slug,
        excerpt: detail.excerpt,
        body: detail.body,
        category: detail.category === null ? "" : String(detail.category),
        status: detail.status,
        publishedAt: localDateTime(detail.published_at),
      });
      setNotice("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load article details.");
    } finally {
      setBusy(false);
    }
  }

  function clearPostForm() {
    setPostId(null);
    setCover(null);
    if (coverInput.current) coverInput.current.value = "";
    setForm(emptyPost);
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const publishAt = form.publishedAt
        ? new Date(form.publishedAt).toISOString()
        : postId && form.status === "published"
          ? new Date().toISOString()
          : undefined;
      const payload = {
        title: form.title.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        excerpt: form.excerpt.trim(),
        body: form.body,
        category: form.category ? Number(form.category) : null,
        status: form.status,
        ...(publishAt ? { published_at: publishAt } : {}),
      };
      let body: FormData | typeof payload = payload;
      if (cover) {
        const multipart = new FormData();
        Object.entries(payload).forEach(([key, value]) => multipart.append(key, value === null ? "" : String(value)));
        multipart.append("cover", cover);
        body = multipart;
      }
      const path = postId
        ? `/admin/cms/blog/posts/${postId}/`
        : "/admin/cms/blog/posts/";
      await request(path, { method: postId ? "PATCH" : "POST", body });
      clearPostForm();
      setNotice(postId ? "Article updated." : "Article created.");
      await Promise.all([postsResource.reload(), categoriesResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this article.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(post: BlogPost) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await request(`/admin/cms/blog/posts/${post.id}/`, { method: "DELETE" });
      if (postId === post.id) clearPostForm();
      setNotice("Article deleted.");
      await Promise.all([postsResource.reload(), categoriesResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this article.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await request(
        categoryId ? `/admin/cms/blog/categories/${categoryId}/` : "/admin/cms/blog/categories/",
        { method: categoryId ? "PATCH" : "POST", body: { name: categoryName.trim() } },
      );
      setCategoryId(null);
      setCategoryName("");
      setNotice(categoryId ? "Category updated." : "Category created.");
      await categoriesResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this category.");
    } finally {
      setBusy(false);
    }
  }

  async function editCategory(category: BlogCategory) {
    setBusy(true);
    setError("");
    try {
      const detail = await request<BlogCategory>(`/admin/cms/blog/categories/${category.id}/`);
      setCategoryId(detail.id);
      setCategoryName(detail.name);
      setNotice("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load category details.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(category: BlogCategory) {
    if (!window.confirm(`Delete the “${category.name}” category? Existing articles will become uncategorized.`)) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await request(`/admin/cms/blog/categories/${category.id}/`, { method: "DELETE" });
      if (categoryId === category.id) {
        setCategoryId(null);
        setCategoryName("");
      }
      setNotice("Category deleted.");
      await Promise.all([categoriesResource.reload(), postsResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this category.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Blog & CMS</h1>
        <p className="mt-1 text-slate-600">Create, edit, publish, and organize public learning articles.</p>
      </header>
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">{error}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-slate-900">Articles</h2>
            <button type="button" onClick={clearPostForm} className="inline-flex items-center gap-2 rounded-md bg-emerald-800 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-900">
              <Plus className="h-4 w-4" /> New article
            </button>
          </div>
          <RequestNotice loading={postsResource.loading} error={postsResource.error} />
          <div className="overflow-hidden border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr><th className="px-4 py-3 font-medium">Article</th><th className="px-4 py-3 font-medium">Category</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 text-right font-medium">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {posts.map((post) => (
                    <tr key={post.id}>
                      <td className="px-4 py-3">
                        <div className="flex min-w-56 items-center gap-3">
                          <BackendImage src={post.cover} alt="" className="h-12 w-16 shrink-0 object-cover" />
                          <div><p className="font-semibold text-slate-900">{post.title}</p><p className="text-xs text-slate-500">/{post.slug}</p></div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{post.category_name || "—"}</td>
                      <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-semibold ${post.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{post.status}</span></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button type="button" disabled={busy} onClick={() => void editPost(post)} aria-label={`Edit ${post.title}`} className="p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50"><Pencil className="h-4 w-4" /></button>
                          <button type="button" disabled={busy} onClick={() => void deletePost(post)} aria-label={`Delete ${post.title}`} className="p-2 text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!postsResource.loading && !postsResource.error && posts.length === 0 && <p className="p-5 text-sm text-slate-500">No articles yet.</p>}
          </div>
          {pageInfo && (
            <nav aria-label="Article pagination" className="flex items-center justify-between">
              <button type="button" disabled={!pageInfo.previous || postsResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-200 px-3 py-2 text-sm font-medium disabled:opacity-50">Previous</button>
              <span className="text-sm text-slate-500">Page {pageInfo.count ? page : 0} · {pageInfo.count} articles</span>
              <button type="button" disabled={!pageInfo.next || postsResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-200 px-3 py-2 text-sm font-medium disabled:opacity-50">Next</button>
            </nav>
          )}
        </section>

        <section className="space-y-6">
          <form onSubmit={savePost} className="space-y-3 border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-lg font-bold text-slate-900">{postId ? "Edit article" : "Create article"}</h2>
              {postId && <button type="button" onClick={clearPostForm} aria-label="Cancel editing" className="p-1 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}
            </div>
            <label className="block text-sm font-medium text-slate-700">Title<input required maxLength={200} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
            <label className="block text-sm font-medium text-slate-700">Slug (optional)<input maxLength={220} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
            <label className="block text-sm font-medium text-slate-700">Excerpt<textarea maxLength={300} rows={2} value={form.excerpt} onChange={(event) => setForm((current) => ({ ...current, excerpt: event.target.value }))} className="mt-1 w-full border border-slate-200 p-2" /></label>
            <label className="block text-sm font-medium text-slate-700">Article body (HTML supported)<textarea required rows={8} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} className="mt-1 w-full border border-slate-200 p-2 font-mono text-xs" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">Category<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2"><option value="">Uncategorized</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="block text-sm font-medium text-slate-700">Status<select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as "draft" | "published" }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2"><option value="draft">Draft</option><option value="published">Published</option></select></label>
            </div>
            {form.status === "published" && (
              <label className="block text-sm font-medium text-slate-700">Publish date and time (leave blank to publish now)
                <input type="datetime-local" value={form.publishedAt} onChange={(event) => setForm((current) => ({ ...current, publishedAt: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" />
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">Cover image (max 5 MB)<input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setCover(event.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2" /></label>
            <button type="submit" disabled={busy || postsResource.loading || categoriesResource.loading} className="w-full rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">{busy ? "Saving..." : postId ? "Save changes" : "Create article"}</button>
          </form>

          <div className="space-y-3 border border-slate-200 bg-white p-5">
            <h2 className="font-heading text-lg font-bold text-slate-900">Categories</h2>
            <RequestNotice loading={categoriesResource.loading} error={categoriesResource.error} />
            <form onSubmit={saveCategory} className="flex gap-2">
              <label className="sr-only" htmlFor="blog-category-name">Category name</label>
              <input id="blog-category-name" required maxLength={80} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Category name" className="h-10 min-w-0 flex-1 border border-slate-200 px-3 text-sm" />
              <button type="submit" disabled={busy} className="rounded-md bg-emerald-800 px-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">{categoryId ? "Save" : "Add"}</button>
              {categoryId && <button type="button" onClick={() => { setCategoryId(null); setCategoryName(""); }} className="border border-slate-200 px-2 text-slate-600" aria-label="Cancel category edit"><X className="h-4 w-4" /></button>}
            </form>
            <ul className="divide-y divide-slate-100">
              {categories.map((category) => (
                <li key={category.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0 truncate text-slate-700">{category.name}</span>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" disabled={busy} onClick={() => void editCategory(category)} aria-label={`Edit ${category.name}`} className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"><Pencil className="h-4 w-4" /></button>
                    <button type="button" disabled={busy} onClick={() => void deleteCategory(category)} aria-label={`Delete ${category.name}`} className="p-1.5 text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
