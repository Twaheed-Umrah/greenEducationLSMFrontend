"use client";

import { useState } from "react";
import { Award, Flame, Medal, Trophy } from "lucide-react";
import { listResults } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Badge = {
  id: number;
  code: string;
  name: string;
  description: string;
  points: number;
  criteria: Record<string, unknown>;
  is_active: boolean;
  earned: boolean;
  awarded_at: string | null;
};
type Points = {
  total: number;
  streak: { current: number; longest: number };
  history: { points: number; reason: string; created_at: string }[];
};
type Leaderboard = {
  period: "week" | "all";
  top: { rank: number; name: string; points: number; me: boolean }[];
  me: { points: number; rank: number | null };
};

export default function StudentAchievementsPage() {
  const [period, setPeriod] = useState<"week" | "all">("week");
  const pointsResource = useApiResource<Points>("/student/points/");
  const badgesResource = useApiResource<Badge[]>("/student/badges/");
  const leaderboardResource = useApiResource<Leaderboard>(`/leaderboard/?period=${period}`);
  const badges = listResults(badgesResource.data ?? []);
  const history = pointsResource.data?.history ?? [];
  const leaderboard = leaderboardResource.data;

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Learning milestones</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Points, badges & leaderboard</h1><p className="mt-1 text-slate-600">Track your learning streaks and see which milestones you have earned.</p></header>
      <RequestNotice loading={pointsResource.loading} error={pointsResource.error} />
      <section className="grid gap-4 sm:grid-cols-3">
        <article className="border border-emerald-200 bg-emerald-50 p-5"><Trophy className="h-6 w-6 text-emerald-800" /><p className="mt-3 text-xs font-semibold uppercase text-emerald-800">Total points</p><p className="mt-1 text-3xl font-bold text-emerald-950">{pointsResource.data?.total ?? 0}</p></article>
        <article className="border border-amber-200 bg-amber-50 p-5"><Flame className="h-6 w-6 text-amber-700" /><p className="mt-3 text-xs font-semibold uppercase text-amber-800">Current streak</p><p className="mt-1 text-3xl font-bold text-amber-950">{pointsResource.data?.streak.current ?? 0} days</p></article>
        <article className="border border-slate-200 bg-white p-5"><Medal className="h-6 w-6 text-slate-600" /><p className="mt-3 text-xs font-semibold uppercase text-slate-500">Longest streak</p><p className="mt-1 text-3xl font-bold text-slate-900">{pointsResource.data?.streak.longest ?? 0} days</p></article>
      </section>
      <section className="space-y-4">
        <div><h2 className="font-heading text-xl font-bold text-slate-900">Badges</h2><p className="mt-1 text-sm text-slate-500">Badges are awarded automatically when their learning criteria are met.</p></div>
        <RequestNotice loading={badgesResource.loading} error={badgesResource.error} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{badges.map((badge) => <article key={badge.id} className={`border p-4 ${badge.earned ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}><div className="flex items-start gap-3"><Award className={`h-6 w-6 shrink-0 ${badge.earned ? "text-emerald-700" : "text-slate-400"}`} /><div><h3 className="font-semibold text-slate-900">{badge.name}</h3><p className="mt-1 text-sm text-slate-600">{badge.description || "Complete the required learning milestones."}</p><p className="mt-2 text-xs font-semibold text-emerald-800">{badge.points} points · {badge.earned ? `Earned${badge.awarded_at ? ` ${new Date(badge.awarded_at).toLocaleDateString()}` : ""}` : "Not earned yet"}</p><p className="mt-1 text-xs capitalize text-slate-400">{String(badge.criteria.type ?? "milestone")} milestone</p></div></div></article>)}</div>
        {!badgesResource.loading && !badgesResource.error && badges.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No badges are available yet.</p>}
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold text-slate-900">Recent points</h2><ul className="divide-y divide-slate-100">{history.map((item, index) => <li key={`${item.created_at}-${index}`} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium capitalize text-slate-800">{item.reason.replaceAll("_", " ")}</p><p className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p></div><span className={`text-sm font-bold ${item.points >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{item.points > 0 ? "+" : ""}{item.points}</span></li>)}</ul>{!pointsResource.loading && !pointsResource.error && history.length === 0 && <p className="text-sm text-slate-500">No points activity recorded.</p>}</section>
        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex items-center justify-between gap-2"><div><h2 className="font-heading text-lg font-bold text-slate-900">Leaderboard</h2><p className="text-xs text-slate-500">Names are privacy-limited by the backend.</p></div><select value={period} onChange={(event) => setPeriod(event.target.value as "week" | "all")} className="h-9 border border-slate-200 bg-white px-2 text-sm"><option value="week">Last 7 days</option><option value="all">All time</option></select></div>
          <RequestNotice loading={leaderboardResource.loading} error={leaderboardResource.error} />
          {leaderboard && <><div className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Your rank: <strong>{leaderboard.me.rank ? `#${leaderboard.me.rank}` : "not ranked yet"}</strong> · {leaderboard.me.points} points</div><ol className="divide-y divide-slate-100">{leaderboard.top.map((entry) => <li key={`${entry.rank}-${entry.name}`} className={`flex items-center justify-between gap-3 py-3 ${entry.me ? "font-bold text-emerald-900" : "text-slate-700"}`}><span>#{entry.rank} · {entry.name}{entry.me ? " (you)" : ""}</span><span>{entry.points} pts</span></li>)}</ol>{leaderboard.top.length === 0 && <p className="text-sm text-slate-500">No leaderboard points for this period yet.</p>}</>}
        </section>
      </div>
    </div>
  );
}
