"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, Star, Clock3 } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Page, request } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { WishlistToggle } from "@/components/WishlistToggle";

type CourseCard = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  teacher: { name: string; slug: string } | null;
  category: { name: string; slug: string } | null;
  level: string;
  price: string;
  discount_price: string | null;
  display_price: string;
  rating_avg: string;
  rating_count: number;
  enrolled_count: number;
  duration_minutes: number;
  is_featured: boolean;
};

type Category = { id: number; name: string; slug: string };
type CourseSuggestion = { title: string; slug: string };
const levels = ["All Levels", "beginner", "intermediate", "advanced"];

function durationLabel(minutes: number) {
  if (!minutes) return "Duration varies";
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return hours ? `${hours}h${remaining ? ` ${remaining}m` : ""}` : `${remaining}m`;
}

export default function CoursesPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [level, setLevel] = useState("All Levels");
  const [sort, setSort] = useState("popular");
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareMessage, setCompareMessage] = useState("");
  const [suggestions, setSuggestions] = useState<CourseSuggestion[]>([]);
  const [suggestionError, setSuggestionError] = useState("");
  const [suggestionErrorFor, setSuggestionErrorFor] = useState("");
  const [suggestionsFor, setSuggestionsFor] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchTerm = q.trim();

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchTerm), 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    let active = true;
    if (debouncedSearch.length < 2) return;
    void request<CourseSuggestion[]>(`/courses/suggest/?q=${encodeURIComponent(debouncedSearch)}`, { authenticated: false })
      .then((result) => {
        if (active) {
          setSuggestions(result);
          setSuggestionsFor(debouncedSearch);
          setSuggestionError("");
          setSuggestionErrorFor("");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setSuggestionError(reason instanceof Error ? reason.message : "Course suggestions are unavailable.");
          setSuggestionErrorFor(debouncedSearch);
          setSuggestionsFor(debouncedSearch);
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  const query = new URLSearchParams();
  if (q.trim()) query.set("q", q.trim());
  if (cat !== "All") query.set("category", cat);
  if (level !== "All Levels") query.set("level", level);
  query.set("sort", sort);
  const { data: coursePage, loading, error } = useApiResource<Page<CourseCard>>(
    `/courses/?${query.toString()}`,
    false,
  );
  const { data: categoryData } = useApiResource<Category[]>("/categories/", false);
  const categories = useMemo(
    () => [{ id: 0, name: "All", slug: "All" }, ...(categoryData ?? [])],
    [categoryData],
  );

  const filtered = coursePage?.results ?? [];

  function toggleCompare(courseId: number) {
    setCompareMessage("");
    if (compareIds.includes(courseId)) {
      setCompareIds(compareIds.filter((id) => id !== courseId));
      return;
    }
    if (compareIds.length >= 4) {
      setCompareMessage("Choose up to four courses to compare.");
      return;
    }
    setCompareIds([...compareIds, courseId]);
  }

  return (
    <PublicLayout>
      <section className="border-b border-slate-200 bg-gradient-to-b from-emerald-50/70 to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Course Catalogue</p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">Find the right course for you</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Browse practical, project-based courses in design, architecture, and AI — taught by industry professionals.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setSearchFocused(true)} onBlur={() => window.setTimeout(() => setSearchFocused(false), 120)} role="combobox" aria-autocomplete="list" aria-expanded={searchFocused && searchTerm.length >= 2} aria-controls="course-suggestions" placeholder="Search courses, skills, instructors..." className="h-11 w-full rounded-none border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none focus:border-emerald-500" />
              {searchFocused && searchTerm.length >= 2 && <div id="course-suggestions" role="listbox" className="absolute inset-x-0 top-full z-20 border border-slate-200 bg-white shadow-lg">{debouncedSearch !== searchTerm || suggestionsFor !== searchTerm ? <p role="status" className="px-4 py-3 text-sm text-slate-500">Finding courses...</p> : suggestionErrorFor === searchTerm ? <p role="alert" className="px-4 py-3 text-sm text-rose-700">{suggestionError}</p> : suggestions.length > 0 ? suggestions.map((suggestion) => <Link key={suggestion.slug} role="option" aria-selected="false" href={`/courses/${suggestion.slug}`} className="block border-b border-slate-100 px-4 py-3 text-sm text-slate-700 last:border-0 hover:bg-emerald-50 hover:text-emerald-800">{suggestion.title}</Link>) : <p className="px-4 py-3 text-sm text-slate-500">No matching course suggestions.</p>}</div>}
            </div>
            <div className="flex gap-2">
              <select value={level} onChange={(e) => setLevel(e.target.value)} className="h-11 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
                {levels.map((l) => <option key={l}>{l}</option>)}
              </select>
              <button className="inline-flex h-11 items-center gap-2 rounded-none border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"><SlidersHorizontal className="h-4 w-4" /> Filters</button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((category) => (
              <button key={category.slug} onClick={() => setCat(category.slug)} className={`rounded-none px-4 py-1.5 text-sm font-medium transition ${cat === category.slug ? "bg-emerald-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"}`}>
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <div><p>Showing <span className="font-semibold text-slate-900">{coursePage?.count ?? 0}</span> courses</p>{compareMessage && <p role="alert" className="mt-1 text-xs text-rose-700">{compareMessage}</p>}</div>
          <div className="flex flex-wrap items-center gap-2">
            {compareIds.length >= 2 && <Link href={`/courses/compare?ids=${compareIds.join(",")}`} className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800">Compare {compareIds.length} courses</Link>}
            <Link href="/bundles" className="border border-emerald-700 px-3 py-2 text-xs font-semibold text-emerald-800">Browse bundles</Link>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-none border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500">
            <option value="popular">Sort: Most Popular</option>
            <option value="newest">Newest</option>
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
        <RequestNotice loading={loading} error={error} />
        {filtered.length === 0 ? (
          !loading && !error ? <div className="rounded-none border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No courses match your filters.</div> : null
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => (
              <div key={course.id} className="group flex flex-col overflow-hidden rounded-none border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative">
                  <BackendImage src={course.thumbnail} alt={course.title} className="h-44 w-full object-cover" />
                  {course.is_featured && <span className="absolute left-3 top-3 rounded-none bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 shadow-sm">Featured</span>}
                  <WishlistToggle courseId={course.id} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-700">{course.category?.name ?? "Course"}</span>
                    <span className="rounded-none bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-600">{course.level}</span>
                  </div>
                  <h3 className="mt-2 font-heading text-base font-semibold leading-snug text-slate-900">{course.title}</h3>
                  <p className="mt-1 text-sm text-slate-500 line-clamp-2">{course.subtitle}</p>
                  <p className="mt-2 text-xs text-slate-500">By {course.teacher?.slug ? <Link href={`/teachers/${course.teacher.slug}`} className="font-medium text-emerald-800 hover:underline">{course.teacher.name}</Link> : <span className="font-medium text-slate-700">{course.teacher?.name ?? "Green Education"}</span>}</p>
                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{durationLabel(course.duration_minutes)}</span>
                    <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /><span className="font-semibold text-slate-700">{Number(course.rating_avg).toFixed(1)} ({course.rating_count})</span></span>
                  </div>
                  <button type="button" aria-pressed={compareIds.includes(course.id)} onClick={() => toggleCompare(course.id)} className={`mt-3 self-start border px-3 py-1.5 text-xs font-semibold ${compareIds.includes(course.id) ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600 hover:border-emerald-400"}`}>
                    {compareIds.includes(course.id) ? "Remove from comparison" : "Add to comparison"}
                  </button>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="font-heading text-lg font-bold text-slate-900">₹{course.display_price}</span>
                      {course.discount_price && Number(course.discount_price) < Number(course.price) && <span className="ml-2 text-sm text-slate-400 line-through">₹{course.price}</span>}
                    </div>
                    <Link href={`/courses/${course.slug}`} className="rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">View Details</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
