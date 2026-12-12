"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BookOpen, CheckCircle2, ShoppingCart } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BackendImage } from "@/components/BackendImage";
import { request } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type BundleDetail = {
  id: number;
  slug: string;
  title: string;
  kind: "bundle" | "path";
  description: string;
  thumbnail: string | null;
  price: string;
  original_price: string;
  savings: string;
  courses: { id: number; slug: string; title: string; subtitle: string; thumbnail: string | null; display_price: string; level: string }[];
};

export default function BundleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const resource = useApiResource<BundleDetail>(`/bundles/${encodeURIComponent(slug)}/`, false);
  const bundle = resource.data;
  async function addBundleToCart() {
    if (!bundle) return;
    if (!user) {
      router.push("/login/student");
      return;
    }
    setBusy(true);
    setActionError("");
    try {
      await request("/cart/", { method: "POST", body: { bundle_id: bundle.id } });
      router.push("/student/cart");
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to add this bundle to your cart.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <PublicLayout>
      <main className="mx-auto min-h-[65vh] max-w-6xl px-4 py-10 sm:px-8">
        <Link href="/bundles" className="text-sm font-semibold text-emerald-800 hover:underline">← All bundles</Link>
        <div className="mt-5"><RequestNotice loading={resource.loading} error={resource.error} /></div>
        {bundle && <>
          <section className="mt-5 grid overflow-hidden border border-slate-200 bg-white lg:grid-cols-2">
            <BackendImage src={bundle.thumbnail} alt={bundle.title} className="h-64 w-full object-cover lg:h-full" />
            <div className="p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{bundle.kind === "path" ? "Learning path" : "Course bundle"}</p><h1 className="mt-2 font-heading text-3xl font-bold text-slate-900">{bundle.title}</h1><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{bundle.description}</p><p className="mt-6 text-2xl font-bold text-slate-900">{bundle.price}</p>{Number(bundle.savings) > 0 && <p className="mt-1 text-sm text-emerald-800">Save {bundle.savings} from the individual course total of {bundle.original_price}.</p>}{actionError && <p role="alert" className="mt-4 text-sm text-rose-700">{actionError}</p>}<button type="button" disabled={busy} onClick={() => void addBundleToCart()} className="mt-5 inline-flex items-center gap-2 bg-emerald-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><ShoppingCart className="h-4 w-4" />{busy ? "Adding..." : "Add bundle to cart"}</button></div>
          </section>
          <section className="mt-8"><h2 className="font-heading text-2xl font-bold text-slate-900">Included courses</h2><div className="mt-4 space-y-3">{bundle.courses.map((course) => <Link key={course.id} href={`/courses/${course.slug}`} className="flex flex-col gap-4 border border-slate-200 bg-white p-4 transition hover:border-emerald-300 sm:flex-row sm:items-center">
            {course.thumbnail ? <BackendImage src={course.thumbnail} alt={course.title} className="h-24 w-full object-cover sm:w-40" /> : <div className="flex h-24 items-center justify-center bg-emerald-50 sm:w-40"><BookOpen className="h-8 w-8 text-emerald-700" /></div>}
            <div className="flex-1"><p className="text-xs font-semibold uppercase text-emerald-800">{course.level}</p><h3 className="mt-1 font-heading text-lg font-bold text-slate-900">{course.title}</h3><p className="mt-1 text-sm text-slate-500">{course.subtitle}</p></div><span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800"><CheckCircle2 className="h-4 w-4" />Included</span>
          </Link>)}</div>{!bundle.courses.length && <p className="mt-4 border border-dashed border-slate-300 p-6 text-sm text-slate-500">No published courses are currently included.</p>}</section>
        </>}
      </main>
    </PublicLayout>
  );
}
