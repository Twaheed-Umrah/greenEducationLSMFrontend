"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Star,
  Clock3,
  BookOpen,
  Users,
  Globe,
  BadgeCheck,
  PlayCircle,
  Download,
  Award,
  CheckCircle2,
  ChevronDown,
  Lock,
  FileText,
  X,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BackendImage } from "@/components/BackendImage";
import { CourseReviews } from "@/components/catalog/CourseReviews";
import { request, resolveMediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type LessonOutline = {
  id: number;
  title: string;
  type: string;
  duration_seconds: number;
  is_preview: boolean;
  position: number;
};

type CurriculumSection = {
  id: number;
  title: string;
  description: string;
  position: number;
  lessons: LessonOutline[];
};

type CourseDetail = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnail: string | null;
  promo_video: string | null;
  category: { id: number; name: string; slug: string } | null;
  level: string;
  language: string;
  display_price: string;
  price: string;
  discount_price: string | null;
  is_free: boolean;
  access: string;
  rating_avg: string;
  rating_count: number;
  enrolled_count: number;
  duration_minutes: number;
  lesson_count: number;
  requirements: string[];
  outcomes: string[];
  target_audience: string[];
  teacher: {
    id: number;
    name: string;
    slug: string | null;
    headline?: string;
    bio?: string;
    experience_years?: number;
  };
  faqs: { id: number; question: string; answer: string }[];
  curriculum: CurriculumSection[];
};

type PreviewPayload = {
  id: number;
  title: string;
  type: string;
  video_url?: string;
  document_url?: string;
  audio_url?: string;
  text_content?: string;
  external_url?: string;
};

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const slug = params?.slug ?? "";
  const { data: course, loading, error } = useApiResource<CourseDetail>(
    slug ? `/courses/${slug}/` : null,
    false,
  );
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [openSec, setOpenSec] = useState<number | null>(null);

  async function openPreview(lessonId: number) {
    setNotice("");
    try {
      const data = await request<PreviewPayload>(`/courses/${slug}/preview/${lessonId}/`, {
        authenticated: false,
      });
      setPreview(data);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to load preview.");
    }
  }

  async function addToCart() {
    if (!course) return;
    if (!user) {
      router.push(`/login/student`);
      return;
    }
    setNotice("");
    setBusy(true);
    try {
      await request("/cart/", {
        method: "POST",
        body: { course_id: course.id },
      });
      setNotice("Course added to your cart.");
      router.push("/student/cart");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to add to cart.");
    } finally {
      setBusy(false);
    }
  }

  async function enrollCourse() {
    if (!course) return;
    if (!user) {
      router.push(`/login/student`);
      return;
    }
    setNotice("");
    setBusy(true);
    try {
      await request("/cart/", { method: "POST", body: { course_id: course.id } });
      router.push("/student/cart");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to start enrollment.");
    } finally {
      setBusy(false);
    }
  }

  const thumb = resolveMediaUrl(course?.thumbnail);
  const promoVideo = resolveMediaUrl(course?.promo_video);

  return (
    <PublicLayout>
      {loading || error || !course ? (
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <RequestNotice loading={loading} error={error} />
          {!loading && !error && !course && (
            <p className="text-slate-600">Course not found.</p>
          )}
        </div>
      ) : (
        <>
          <section className="border-b border-slate-200 bg-slate-950 text-white">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
              <div className="lg:col-span-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300">
                  <Link href="/courses" className="hover:underline">Courses</Link>
                  <span>/</span>
                  <span>{course.category?.name ?? "General"}</span>
                </div>
                <h1 className="mt-3 font-heading text-3xl font-bold leading-tight sm:text-4xl">
                  {course.title}
                </h1>
                {course.subtitle && (
                  <p className="mt-3 max-w-2xl text-slate-300">{course.subtitle}</p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-300">
                  <span className="rounded-none bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold capitalize text-emerald-300">
                    {course.level}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-white">{Number(course.rating_avg).toFixed(1)}</span> ({course.rating_count} reviews)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-4 w-4" />{course.enrolled_count.toLocaleString()} students
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-300">
                  Created by {course.teacher.slug ? <Link href={`/teachers/${course.teacher.slug}`} className="font-semibold text-white underline decoration-emerald-300 underline-offset-2">{course.teacher.name}</Link> : <span className="font-semibold text-white">{course.teacher.name}</span>} ·{" "}
                  <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {course.language || "English"}</span> ·{" "}
                  Access: {course.access}
                </p>
              </div>
              <div className="lg:relative">
                <div className="overflow-hidden rounded-none border border-slate-800 bg-white text-slate-900 shadow-2xl lg:sticky lg:top-24">
                  <div className="relative">
                    {promoVideo ? (
                      <video src={promoVideo} poster={thumb ?? undefined} controls className="h-48 w-full bg-black object-cover" />
                    ) : (
                      <BackendImage src={course.thumbnail} alt={course.title} className="h-48 w-full object-cover" />
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-end gap-2">
                      <span className="font-heading text-3xl font-bold">
                        {course.is_free ? "Free" : `₹${course.display_price}`}
                      </span>
                      {course.discount_price && Number(course.discount_price) < Number(course.price) && (
                        <span className="mb-1 text-sm text-slate-400 line-through">₹{course.price}</span>
                      )}
                    </div>
                    {notice && <p role="status" className="mt-3 text-xs font-medium text-emerald-700">{notice}</p>}
                    <div className="mt-4 grid gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void enrollCourse()}
                        className="inline-flex h-11 items-center justify-center rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {course.is_free ? "Enroll for Free" : "Enroll Now"}
                      </button>
                      {!course.is_free && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void addToCart()}
                          className="inline-flex h-11 items-center justify-center rounded-none border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                          Add to Cart
                        </button>
                      )}
                    </div>
                    <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                      <p className="font-semibold text-slate-900">This course includes:</p>
                      {[
                        { icon: Clock3, text: `${Math.max(1, Math.floor(course.duration_minutes / 60))}h total content` },
                        { icon: BookOpen, text: `${course.lesson_count} lessons` },
                        { icon: Download, text: "Downloadable resources & PDFs" },
                        { icon: BadgeCheck, text: `${course.access} access` },
                        { icon: Award, text: "Certificate of completion" },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <div key={item.text} className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-emerald-600" />
                            <span>{item.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-3">
              <div className="space-y-8 lg:col-span-2">
                {course.outcomes?.length > 0 && (
                  <div className="rounded-none border border-slate-200 bg-white p-6">
                    <h2 className="font-heading text-xl font-bold text-slate-900">What you will learn</h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {course.outcomes.map((o) => (
                        <div key={o} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-emerald-600" />
                          <span>{o}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {course.description && (
                  <div className="rounded-none border border-slate-200 bg-white p-6">
                    <h2 className="font-heading text-xl font-bold text-slate-900">Course Description</h2>
                    <div
                      className="mt-3 space-y-2 text-sm leading-6 text-slate-600"
                      dangerouslySetInnerHTML={{ __html: course.description }}
                    />
                  </div>
                )}

                <div className="rounded-none border border-slate-200 bg-white p-6">
                  <h2 className="font-heading text-xl font-bold text-slate-900">Course Curriculum</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {course.curriculum.length} sections · {course.lesson_count} lessons
                  </p>
                  <div className="mt-4 space-y-2">
                    {course.curriculum.map((sec) => {
                      const isOpen = openSec === null ? true : openSec === sec.id;
                      return (
                        <div key={sec.id} className="rounded-none border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setOpenSec(openSec === sec.id ? -1 : sec.id)}
                            className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left"
                          >
                            <span className="font-medium text-slate-900">{sec.title}</span>
                            <span className="flex items-center gap-2 text-xs text-slate-500">
                              {sec.lessons.length} lessons <ChevronDown className="h-4 w-4" />
                            </span>
                          </button>
                          {isOpen && (
                            <ul className="divide-y divide-slate-100">
                              {sec.lessons.map((l) => (
                                <li key={l.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                                  <span className="flex items-center gap-2.5 text-slate-700">
                                    {l.type === "document" ? (
                                      <FileText className="h-4 w-4 text-slate-400" />
                                    ) : (
                                      <PlayCircle className="h-4 w-4 text-slate-400" />
                                    )}
                                    {l.title}
                                  </span>
                                  <span className="flex items-center gap-3 text-xs">
                                    {l.is_preview ? (
                                      <button
                                        type="button"
                                        onClick={() => void openPreview(l.id)}
                                        className="font-semibold text-emerald-700 hover:underline"
                                      >
                                        Preview
                                      </button>
                                    ) : (
                                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                                    )}
                                    <span className="text-slate-400">
                                      {Math.ceil(l.duration_seconds / 60)}m
                                    </span>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-none border border-slate-200 bg-white p-6">
                  <h2 className="font-heading text-xl font-bold text-slate-900">Instructor</h2>
                  <div className="mt-4 flex items-start gap-4">
                    <div>
                      <p className="font-heading text-base font-bold text-slate-900">{course.teacher.slug ? <Link href={`/teachers/${course.teacher.slug}`} className="text-emerald-800 hover:underline">{course.teacher.name}</Link> : course.teacher.name}</p>
                      {course.teacher.headline && <p className="text-sm text-emerald-700">{course.teacher.headline}</p>}
                      {course.teacher.bio && <p className="mt-2 text-sm text-slate-600">{course.teacher.bio}</p>}
                    </div>
                  </div>
                </div>

                {course.faqs?.length > 0 && (
                  <div className="rounded-none border border-slate-200 bg-white p-6">
                    <h2 className="font-heading text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
                    <div className="mt-4 space-y-3">
                      {course.faqs.map((faq) => (
                        <div key={faq.id} className="border-b border-slate-100 pb-3">
                          <p className="font-medium text-slate-900">{faq.question}</p>
                          <p className="mt-1 text-sm text-slate-600">{faq.answer}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <CourseReviews slug={slug} />
              </div>
            </div>
          </section>

          {preview && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
              <div className="w-full max-w-3xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-heading text-lg font-bold text-slate-900">Preview: {preview.title}</h3>
                  <button type="button" onClick={() => setPreview(null)} className="p-1 text-slate-500 hover:text-slate-900">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-4 space-y-4">
                  {preview.video_url && <video src={preview.video_url} controls autoPlay className="aspect-video w-full bg-black" />}
                  {preview.document_url && (
                    <iframe src={preview.document_url} title={preview.title} className="h-[460px] w-full border border-slate-200" />
                  )}
                  {preview.audio_url && <audio src={preview.audio_url} controls className="w-full" />}
                  {preview.text_content && (
                    <div className="prose max-w-none text-sm text-slate-700" dangerouslySetInnerHTML={{ __html: preview.text_content }} />
                  )}
                  {preview.external_url && (
                    <a href={preview.external_url} target="_blank" rel="noreferrer" className="inline-block text-sm font-semibold text-emerald-700 underline">
                      Open external resource
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </PublicLayout>
  );
}
