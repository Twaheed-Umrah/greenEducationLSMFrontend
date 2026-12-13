"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, Quote, Star, Laptop, ClipboardCheck, Users, Infinity as InfinityIcon } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type HomeCourse = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  category: { name: string; slug: string } | null;
  display_price: string;
  rating_avg: string;
  rating_count: number;
  duration_minutes: number;
};

type HomeContent = {
  banners: {
    id: number;
    title: string;
    subtitle: string;
    image: string;
    link_url: string;
    cta_label: string;
    placement: "hero" | "strip" | "sidebar";
  }[];
  sections: {
    id: number;
    title: string;
    kind: "courses" | "collection" | "categories";
    courses: HomeCourse[];
    categories: { id: number; name: string; slug: string }[];
  }[];
  testimonials: {
    id: number;
    name: string;
    designation: string;
    quote: string;
    avatar: string | null;
    rating: number | null;
  }[];
  partners: { id: number; name: string; logo: string; website: string }[];
};

function BannerAction({ banner }: { banner: HomeContent["banners"][number] }) {
  if (!banner.cta_label || !banner.link_url) return null;
  return (
    <a
      href={banner.link_url}
      className="mt-7 inline-flex items-center gap-2 rounded-md bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
    >
      {banner.cta_label}
      <ArrowRight className="h-4 w-4" />
    </a>
  );
}

export default function HomePage() {
  const { data, loading, error, reload } = useApiResource<HomeContent>("/cms/home/", false);
  const hero = data?.banners.find((banner) => banner.placement === "hero");
  const strip = data?.banners.find((banner) => banner.placement === "strip");

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <RequestNotice loading={loading} error={error} />
        {error && (
          <button type="button" onClick={() => void reload()} className="mt-2 text-sm font-semibold text-emerald-700 underline">
            Retry loading homepage content
          </button>
        )}
      </div>

      {hero && (
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Green Education</p>
              <h1 className="mt-4 max-w-2xl font-heading text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                {hero.title}
              </h1>
              {hero.subtitle && <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">{hero.subtitle}</p>}
              <BannerAction banner={hero} />
              <Link href="/courses" className="ml-3 mt-7 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-emerald-600 hover:text-emerald-700">
                Browse courses <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="relative">
              <BackendImage src={hero.image} alt={hero.title} className="h-72 w-full rounded-2xl object-cover shadow-xl sm:h-96" />
            </div>
          </div>
        </section>
      )}

      {!hero && (
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Green Education</p>
              <h1 className="mt-4 max-w-2xl font-heading text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                Learn In-Demand Skills. Build Real Projects. Grow Your Future.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                At Green Education, we help you master industry-relevant software, creative tools, and AI skills through practical, project-based courses.
              </p>
              <Link href="/courses" className="mt-7 inline-flex items-center gap-2 rounded-md bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800">
                Explore Courses <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="h-72 w-full rounded-2xl bg-emerald-50/80 sm:h-96" />
          </div>
        </section>
      )}

      {data?.sections.map((section) => (
        <section key={section.id} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Green Education</p>
              <h2 className="mt-2 font-heading text-3xl font-bold text-slate-900">{section.title}</h2>
            </div>
            <Link href="/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
              View all courses <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {section.courses.length > 0 && (
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {section.courses.map((course) => (
                <article key={course.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                  <Link href={`/courses/${course.slug}`} className="block">
                    <BackendImage src={course.thumbnail} alt={course.title} className="h-36 w-full object-cover" />
                    <div className="p-4">
                      <p className="text-xs font-semibold text-emerald-700">{course.category?.name ?? ""}</p>
                      <h3 className="mt-1 font-heading text-base font-semibold leading-snug text-slate-900">{course.title}</h3>
                      {course.subtitle && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{course.subtitle}</p>}
                      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-slate-500">
                        {course.duration_minutes > 0 && (
                          <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{Math.round(course.duration_minutes / 60)} hours</span>
                        )}
                        <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />Course</span>
                      </div>
                      {course.rating_count > 0 && (
                        <div className="mt-3 flex items-center gap-1 text-xs">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="font-semibold text-slate-800">{Number(course.rating_avg).toFixed(1)}</span>
                          <span className="text-slate-400">({course.rating_count})</span>
                        </div>
                      )}
                      <div className="mt-4 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-emerald-700">Learn more →</span>
                        <span className="font-heading text-sm font-bold text-slate-900">{course.display_price}</span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          )}
          {section.categories.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3">
              {section.categories.map((category) => (
                <Link key={category.id} href={`/courses?category=${encodeURIComponent(category.slug)}`} className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100">
                  {category.name}
                </Link>
              ))}
            </div>
          )}
          {!section.courses.length && !section.categories.length && (
            <p className="mt-5 text-sm text-slate-500">No published items are assigned to this section yet.</p>
          )}
        </section>
      ))}

      <section className="border-y border-emerald-100 bg-emerald-50/40 py-12">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Why Green Education</p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900">Why Learn With Us?</h2>
            <p className="mt-2 text-sm text-slate-600">We make learning simple, flexible, and practical so you build skills that matter.</p>
          </div>
          {[
            { icon: Laptop, title: "Learn at Your Own Pace", desc: "Access recorded lessons anytime, anywhere." },
            { icon: ClipboardCheck, title: "Practical Projects", desc: "Work on real-world assignments and build your portfolio." },
            { icon: Users, title: "Beginner Friendly", desc: "Step-by-step guidance even if you are starting from zero." },
            { icon: InfinityIcon, title: "Lifetime Access", desc: "Revisit your courses whenever you need." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-heading text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Student Projects</p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-slate-900">Featured Student Projects</h2>
          </div>
          <Link href="/projects" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
            View all projects <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { title: "Residential Floor Plan", category: "AutoCAD" },
            { title: "Living Room Interior", category: "SketchUp" },
            { title: "Exterior Visualization", category: "3D Rendering" },
            { title: "Product Photography", category: "Photography" },
            { title: "AI Content Creation", category: "ChatGPT & AI" },
          ].map((project, index) => {
            const thumb = data?.sections[0]?.courses[index]?.thumbnail ?? null;
            return (
              <div key={project.title} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <BackendImage src={thumb} alt={project.title} className="h-36 w-full object-cover" />
                <div className="p-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900">{project.title}</h3>
                  <p className="mt-1 text-xs font-medium text-emerald-700">{project.category}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {data?.testimonials.length ? (
        <section className="bg-emerald-50/70 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-heading text-3xl font-bold text-slate-900">Learner feedback</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {data.testimonials.map((testimonial) => (
                <article key={testimonial.id} className="relative rounded-xl border border-emerald-100 bg-white p-6 shadow-sm">
                  <Quote className="absolute right-5 top-5 h-7 w-7 text-emerald-100" />
                  {testimonial.rating && (
                    <div className="flex gap-1 text-amber-400" aria-label={`${testimonial.rating} out of 5 stars`}>
                      {Array.from({ length: testimonial.rating }, (_, index) => <Star key={index} className="h-4 w-4 fill-current" />)}
                    </div>
                  )}
                  <p className="mt-4 text-base leading-7 text-slate-700">{testimonial.quote}</p>
                  <div className="mt-5 flex items-center gap-3">
                    {testimonial.avatar && <BackendImage src={testimonial.avatar} alt={testimonial.name} className="h-10 w-10 rounded-full object-cover" />}
                    <div>
                      <p className="font-semibold text-slate-900">{testimonial.name}</p>
                      {testimonial.designation && <p className="text-xs text-slate-500">{testimonial.designation}</p>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {strip && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-emerald-50 p-7 sm:flex-row sm:items-center sm:p-10">
            <div>
              <h2 className="font-heading text-2xl font-bold text-slate-900">{strip.title}</h2>
              {strip.subtitle && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{strip.subtitle}</p>}
              <BannerAction banner={strip} />
            </div>
            <BackendImage src={strip.image} alt={strip.title} className="h-32 w-full rounded-xl object-cover sm:w-56" />
          </div>
        </section>
      )}

      {data?.partners.length ? (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <h2 className="text-center text-sm font-semibold uppercase tracking-wider text-slate-500">Our partners</h2>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-8">
            {data.partners.map((partner) => (
              <div key={partner.id}>
                {partner.website ? (
                  <a href={partner.website} aria-label={partner.name}>
                    <BackendImage src={partner.logo} alt={partner.name} className="h-12 max-w-36 object-contain" />
                  </a>
                ) : <BackendImage src={partner.logo} alt={partner.name} className="h-12 max-w-36 object-contain" />}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </PublicLayout>
  );
}
