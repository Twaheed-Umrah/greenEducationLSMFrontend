import Link from "next/link";
import { PlayCircle, CheckCircle2, ChevronLeft, FileText, Download, MessageSquare, Clock3, Bookmark, StickyNote } from "lucide-react";
import { courses } from "@/lib/data";

export function generateStaticParams() {
  return courses.map((c) => ({ id: c.id }));
}

export default async function CoursePlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const course = courses.find((c) => c.id === id) || courses[0];
  const sections = [
    { title: "Introduction & Setup", lessons: [
      { t: "Welcome to the course", d: "4:20", done: true, active: false },
      { t: "Tools and resources overview", d: "8:15", done: true, active: false },
      { t: "Setting up your workspace", d: "12:40", done: false, active: true },
    ]},
    { title: "Core Concepts", lessons: [
      { t: "Understanding the interface", d: "15:10", done: false, active: false },
      { t: "Essential tools walkthrough", d: "18:32", done: false, active: false },
      { t: "Your first practical exercise", d: "22:05", done: false, active: false },
    ]},
    { title: "Hands-on Project", lessons: [
      { t: "Project brief and planning", d: "10:00", done: false, active: false },
      { t: "Building step by step", d: "35:20", done: false, active: false },
    ]},
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm">
        <Link href="/student/courses" className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800"><ChevronLeft className="h-4 w-4" /> Back to My Courses</Link>
        <span className="text-slate-300">/</span>
        <span className="font-medium text-slate-700">{course.title}</span>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-none border border-slate-200 bg-slate-950 shadow-sm">
            <div className="relative aspect-video">
              <img src={course.image} alt={course.title} className="h-full w-full object-cover opacity-70" />
              <div className="absolute inset-0 flex items-center justify-center">
                <button className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/30"><PlayCircle className="h-8 w-8" /></button>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4 text-white">
                <p className="text-sm font-semibold">Lesson 3: Setting up your workspace</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-200"><span>04:12 / 12:40</span><div className="h-1.5 flex-1 overflow-hidden rounded-none bg-white/20"><div className="h-full w-1/3 rounded-none bg-emerald-400" /></div></div>
              </div>
            </div>
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-xl font-bold text-slate-900">Setting up your workspace</h1>
                <p className="mt-1 text-sm text-slate-500">Section 1 · Lesson 3 of {course.lectures}</p>
              </div>
              <div className="flex gap-2">
                <button className="inline-flex items-center gap-2 rounded-none border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><Bookmark className="h-4 w-4" /> Bookmark</button>
                <button className="inline-flex items-center gap-2 rounded-none bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"><CheckCircle2 className="h-4 w-4" /> Mark Complete</button>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-100 pb-3 text-sm">
              {["Overview", "Resources", "Notes", "Q&A"].map((t, i) => (
                <button key={t} className={`rounded-none px-4 py-1.5 font-medium ${i === 0 ? "bg-emerald-50 text-emerald-700" : "text-slate-600 hover:bg-slate-50"}`}>{t}</button>
              ))}
            </div>
            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <p>In this lesson, you&apos;ll configure your workspace for an efficient workflow. We&apos;ll cover layout customization, essential panels, and best practices used by professionals.</p>
              <div className="rounded-none bg-slate-50 p-4">
                <p className="font-medium text-slate-800">Lesson resources</p>
                <ul className="mt-2 space-y-2">
                  {["Workspace-template.zip", "Keyboard-shortcuts.pdf"].map((r) => (
                    <li key={r} className="flex items-center justify-between rounded-none border border-slate-200 bg-white px-3 py-2"><span className="flex items-center gap-2 text-slate-700"><FileText className="h-4 w-4 text-emerald-600" />{r}</span><Download className="h-4 w-4 text-slate-400" /></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between"><p className="font-heading text-sm font-semibold text-slate-900">Course Progress</p><span className="text-xs font-semibold text-emerald-700">34%</span></div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full w-[34%] rounded-none bg-emerald-500" /></div>
            <p className="mt-1 text-xs text-slate-500">8 of 24 lessons completed</p>
          </div>
          <div className="rounded-none border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-4"><p className="font-heading text-sm font-semibold text-slate-900">Course Content</p></div>
            <div className="max-h-[520px] overflow-y-auto p-2">
              {sections.map((sec) => (
                <div key={sec.title} className="mb-2">
                  <p className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{sec.title}</p>
                  <ul className="space-y-1">
                    {sec.lessons.map((l) => (
                      <li key={l.t} className={`flex items-center gap-3 rounded-none px-3 py-2 text-sm ${l.active ? "bg-emerald-50 text-emerald-800" : "hover:bg-slate-50"}`}>
                        <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-none ${l.done ? "bg-emerald-600 text-white" : l.active ? "bg-emerald-200 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
                          {l.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <PlayCircle className="h-3.5 w-3.5" />}
                        </span>
                        <span className="flex-1 truncate">{l.t}</span>
                        <span className="flex-none text-xs text-slate-400">{l.d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button className="flex items-center justify-center gap-2 rounded-none border border-slate-200 bg-white p-3 text-sm font-medium text-slate-700 hover:bg-slate-50"><StickyNote className="h-4 w-4 text-emerald-600" /> Notes</button>
            <button className="flex items-center justify-center gap-2 rounded-none border border-slate-200 bg-white p-3 text-sm font-medium text-slate-700 hover:bg-slate-50"><MessageSquare className="h-4 w-4 text-emerald-600" /> Q&amp;A</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
