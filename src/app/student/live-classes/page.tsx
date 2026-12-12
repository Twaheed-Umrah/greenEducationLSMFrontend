"use client";

import { useState } from "react";
import { CalendarPlus, Clock3, PlayCircle, Video } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type LiveClass = {
  id: number;
  course: number;
  course_title: string;
  title: string;
  description: string;
  start_at: string;
  duration_minutes: number;
  provider: string;
  is_cancelled: boolean;
  has_recording: boolean;
  join_available: boolean;
};

function classTime(start: string, duration: number) {
  const end = new Date(new Date(start).getTime() + duration * 60_000);
  return `${new Date(start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} – ${end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

export default function LiveClassesPage() {
  const { data: upcomingData, loading, error } = useApiResource<Page<LiveClass> | LiveClass[]>("/student/live-classes/");
  const { data: pastData, error: pastError } = useApiResource<Page<LiveClass> | LiveClass[]>("/student/live-classes/?past=true");
  const upcoming = listResults(upcomingData ?? []);
  const recordings = listResults(pastData ?? []).filter((item) => item.has_recording);
  const [actionError, setActionError] = useState("");

  async function joinClass(id: number) {
    setActionError("");
    try {
      const result = await request<{ join_url: string }>(`/live-classes/${id}/join/`, { method: "POST" });
      window.location.assign(result.join_url);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to join this class.");
    }
  }

  async function watchRecording(id: number) {
    setActionError("");
    try {
      const result = await request<{ recording_url: string }>(`/live-classes/${id}/recording/`);
      window.location.assign(result.recording_url);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to load this recording.");
    }
  }

  async function getCalendarLink() {
    setActionError("");
    try {
      const result = await request<{ url: string }>("/student/calendar/link/");
      window.location.assign(result.url);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to open your calendar feed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Live Classes</h1>
          <p className="mt-1 text-slate-600">Join upcoming sessions, add them to your calendar, and watch recordings.</p>
        </div>
        <button type="button" onClick={() => void getCalendarLink()} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><CalendarPlus className="h-4 w-4" /> Calendar feed</button>
      </div>
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Upcoming Sessions</h2>
        <div className="mt-3"><RequestNotice loading={loading} error={error} /></div>
        {!loading && !error && !upcoming.length && <p className="mt-4 text-sm text-slate-500">No live classes are scheduled for your enrolled courses.</p>}
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {upcoming.map((liveClass) => (
            <div key={liveClass.id} className="rounded-none border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${liveClass.join_available ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"}`}>{liveClass.join_available ? "Live now" : "Upcoming"}</span>
                <Video className="h-4 w-4 text-slate-400" />
              </div>
              <h3 className="mt-3 font-heading text-base font-semibold text-slate-900">{liveClass.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{liveClass.course_title}</p>
              <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                <p className="flex items-center gap-2"><CalendarPlus className="h-4 w-4 text-emerald-600" />{new Date(liveClass.start_at).toLocaleDateString()}</p>
                <p className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-emerald-600" />{classTime(liveClass.start_at, liveClass.duration_minutes)}</p>
              </div>
              <button type="button" disabled={!liveClass.join_available} onClick={() => void joinClass(liveClass.id)} className={`mt-5 inline-flex h-10 w-full items-center justify-center rounded-none text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${liveClass.join_available ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border border-slate-200 text-slate-500"}`}>
                {liveClass.join_available ? "Join Class" : "Join window not open"}
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Recorded Sessions</h2>
        {pastError && <p role="alert" className="mt-3 text-sm text-rose-700">{pastError}</p>}
        <div className="mt-4 divide-y divide-slate-100">
          {recordings.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-none bg-slate-100 text-slate-600"><PlayCircle className="h-5 w-5" /></span>
                <div><p className="font-medium text-slate-900">{item.title}</p><p className="text-xs text-slate-500">{item.course_title} · {new Date(item.start_at).toLocaleDateString()}</p></div>
              </div>
              <button type="button" onClick={() => void watchRecording(item.id)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Watch Recording</button>
            </div>
          ))}
          {!recordings.length && <p className="py-4 text-sm text-slate-500">No recordings are available yet.</p>}
        </div>
      </section>
    </div>
  );
}
