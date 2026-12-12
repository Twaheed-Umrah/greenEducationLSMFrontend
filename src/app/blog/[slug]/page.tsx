"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { BackendImage } from "@/components/BackendImage";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover: string | null;
  category_name: string;
  author_name: string;
  published_at: string;
};

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: post, loading, error } = useApiResource<BlogPost>(
    slug ? `/blog/${encodeURIComponent(slug)}/` : null,
    false,
  );

  if (error && /not found/i.test(error)) notFound();

  return (
    <PublicLayout>
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/blog" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← All articles
        </Link>
        <RequestNotice loading={loading} error={error} />
        {post && (
          <>
            <header className="mt-6">
              <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">{post.category_name || "Learning"}</p>
              <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">{post.title}</h1>
              {post.excerpt && <p className="mt-4 text-lg leading-7 text-slate-600">{post.excerpt}</p>}
              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                <span>{post.author_name || "Green Education"}</span>
                <time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString()}</time>
              </div>
            </header>
            {post.cover && (
              <BackendImage src={post.cover} alt={post.title} className="mt-8 max-h-[34rem] w-full object-cover" />
            )}
            <div
              className="prose-content mt-8 break-words text-slate-700 [&_a]:text-emerald-700 [&_a]:underline [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:font-heading [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-heading [&_h3]:text-xl [&_h3]:font-semibold [&_li]:ml-6 [&_li]:list-disc [&_ol]:my-4 [&_p]:my-4 [&_ul]:my-4 [&_img]:my-5 [&_img]:max-w-full"
              dangerouslySetInnerHTML={{ __html: post.body }}
            />
          </>
        )}
      </article>
    </PublicLayout>
  );
}
