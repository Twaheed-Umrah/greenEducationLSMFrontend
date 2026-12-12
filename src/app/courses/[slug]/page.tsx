import Link from "next/link";
import { notFound } from "next/navigation";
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
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { courses, instructorImages } from "@/lib/data";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = courses.find((c) => c.slug === slug);
  if (!course) notFound();

  const curriculum = [
    { title: "Getting Started & Course Overview", lessons: 4, duration: "32 min" },
    { title: "Core Tools and Interface", lessons: 8, duration: "1h 45m" },
    { title: "Hands-on Project: Foundations", lessons: 10, duration: "3h 10m" },
    { title: "Advanced Techniques & Best Practices", lessons: 7, duration: "2h 20m" },
    { title: "Final Project & Certification Prep", lessons: 5, duration: "1h 30m" },
  ];

  const includes = [
    { icon: PlayCircle, text: `${course.duration} on-demand video` },
    { icon: BookOpen, text: `${course.lectures} lessons & articles` },
    { icon: Download, text: "Downloadable resources" },
    { icon: Globe, text: "Full lifetime access" },
    { icon: BadgeCheck, text: "Access on mobile and desktop" },
    { icon: Award, text: "Certificate of completion" },
  ];

  return (
    <PublicLayout>
      <section className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300">
              <Link href="/courses" className="hover:underline">Courses</Link> / <span>{course.category}</span>
            </div>
            <h1 className="mt-3 font-heading text-3xl font-bold leading-tight sm:text-4xl">{course.title}</h1>
            <p className="mt-3 max-w-2xl text-slate-300">{course.description} Gain practical, job-ready skills through hands-on projects and expert guidance.</p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-300">
              {course.tag && <span className="rounded-none bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">{course.tag}</span>}
              <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /><span className="font-semibold text-white">{course.rating}</span> ({course.reviews} reviews)</span>
              <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{course.students.toLocaleString()} students</span>
            </div>
            <p className="mt-3 text-sm text-slate-300">Created by <span className="font-semibold text-white">{course.instructor}</span> · <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> English</span> · Updated Oct 2026</p>
          </div>
          <div className="lg:relative">
            <div className="overflow-hidden rounded-none border border-slate-800 bg-white text-slate-900 shadow-2xl lg:sticky lg:top-24">
              <div className="relative">
                <img src={course.image} alt={course.title} className="h-48 w-full object-cover" />
                <button className="absolute inset-0 flex items-center justify-center bg-slate-900/30 text-white hover:bg-slate-900/40">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-semibold backdrop-blur"><PlayCircle className="h-5 w-5" /> Preview this course</span>
                </button>
              </div>
              <div className="p-5">
                <div className="flex items-end gap-2">
                  <span className="font-heading text-3xl font-bold">₹{course.price}</span>
                  {course.originalPrice && <span className="mb-1 text-sm text-slate-400 line-through">₹{course.originalPrice}</span>}
                  {course.originalPrice && <span className="mb-1 ml-auto rounded-none bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{Math.round((1 - course.price / course.originalPrice) * 100)}% off</span>}
                </div>
                <div className="mt-4 grid gap-2">
                  <Link href="/register" className="inline-flex h-11 items-center justify-center rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700">Enroll Now</Link>
                  <button className="inline-flex h-11 items-center justify-center rounded-none border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50">Add to Cart</button>
                </div>
                <p className="mt-3 text-center text-xs text-slate-500">30-day money-back guarantee · Lifetime access</p>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="font-heading text-sm font-semibold text-slate-900">This course includes:</p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    {includes.map((item) => { const Icon = item.icon; return <li key={item.text} className="flex items-center gap-2"><Icon className="h-4 w-4 text-emerald-600" />{item.text}</li>; })}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-8 lg:col-span-2">
          <div className="rounded-none border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-xl font-bold text-slate-900">What you&apos;ll learn</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 text-sm text-slate-700">
              {[
                "Master core tools and professional workflows",
                "Build real-world projects for your portfolio",
                "Apply industry best practices and standards",
                "Work confidently on client-ready deliverables",
                "Understand key concepts from beginner to advanced",
                "Prepare for certification and career opportunities",
              ].map((item) => (
                <li key={item} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-emerald-600" /><span>{item}</span></li>
              ))}
            </ul>
          </div>

          <div className="rounded-none border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-xl font-bold text-slate-900">Course content</h2>
            <p className="mt-1 text-sm text-slate-500">{curriculum.length} sections · {course.lectures} lessons · {course.duration} total length</p>
            <div className="mt-4 divide-y divide-slate-100 rounded-none border border-slate-200">
              {curriculum.map((sec, i) => (
                <div key={sec.title} className="flex items-center justify-between p-4">
                  <div className="flex items-start gap-3">
                    <ChevronDown className={`mt-0.5 h-4 w-4 text-slate-400 ${i === 0 ? "" : "-rotate-90"}`} />
                    <div>
                      <p className="font-medium text-slate-900">{sec.title}</p>
                      <p className="text-xs text-slate-500">{sec.lessons} lessons</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{sec.duration}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-none border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-xl font-bold text-slate-900">Instructor</h2>
            <div className="mt-4 flex items-start gap-4">
              <img src={instructorImages[0]} alt={course.instructor} className="h-16 w-16 rounded-none object-cover" />
              <div>
                <p className="font-heading text-lg font-semibold text-slate-900">{course.instructor}</p>
                <p className="text-sm text-emerald-700">Industry Expert & Lead Instructor</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Experienced professional with years of real-world practice in {course.category}. Passionate about helping students build practical, job-ready skills through project-based learning.</p>
              </div>
            </div>
          </div>

          <div className="rounded-none border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-xl font-bold text-slate-900">Student reviews</h2>
            <div className="mt-4 flex items-center gap-4 rounded-none bg-slate-50 p-4">
              <div className="text-center">
                <p className="font-heading text-4xl font-bold text-slate-900">{course.rating}</p>
                <div className="mt-1 flex justify-center gap-0.5 text-amber-400">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
                <p className="mt-1 text-xs text-slate-500">Course rating</p>
              </div>
              <div className="flex-1 space-y-2 text-xs">
                {[82, 12, 4, 1, 1].map((pct, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-10 text-slate-500">{5 - i} star</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-none bg-slate-200"><div className="h-full rounded-none bg-amber-400" style={{ width: `${pct}%` }} /></div>
                    <span className="w-8 text-slate-500">{pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <aside className="hidden lg:block" />
      </section>
    </PublicLayout>
  );
}
