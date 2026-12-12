"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Conversation = {
  user: { id: number; name: string };
  course: { id: number; title: string } | null;
  last_message: { id: number; body: string; created_at: string; mine: boolean };
  unread: number;
};

type ThreadMessage = {
  id: number;
  body: string;
  sender: number;
  sender_name?: string;
  created_at: string;
};

export default function TeacherMessagesPage() {
  const convRes = useApiResource<Conversation[]>("/messages/");
  const conversations = convRes.data ?? [];
  const [active, setActive] = useState<Conversation | null>(null);
  const selected = active ?? conversations[0] ?? null;

  const threadRes = useApiResource<Page<ThreadMessage> | ThreadMessage[]>(
    selected?.course ? `/messages/with/${selected.user.id}/?course=${selected.course.id}` : null,
  );
  const thread = listResults(threadRes.data ?? []);

  const [reply, setReply] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected?.course || !reply.trim()) return;
    setNotice("");
    setBusy(true);
    try {
      await request("/messages/send/", {
        method: "POST",
        body: { recipient: selected.user.id, course: selected.course.id, body: reply.trim() },
      });
      setReply("");
      await Promise.all([threadRes.reload(), convRes.reload()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to send message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Messages</h1>
        <p className="mt-1 text-slate-600">Communicate directly with students enrolled in your courses.</p>
      </div>

      {notice && <p role="status" className="text-sm text-rose-600">{notice}</p>}
      <RequestNotice loading={convRes.loading} error={convRes.error} />

      <div className="grid min-h-[480px] overflow-hidden border border-slate-200 bg-white lg:grid-cols-[300px_1fr]">
        <aside className="border-r border-slate-200">
          <div className="border-b border-slate-100 p-4 font-heading text-sm font-bold text-slate-900">
            Conversations ({conversations.length})
          </div>
          <div className="divide-y divide-slate-100">
            {conversations.map((c) => {
              const isSelected = selected?.user.id === c.user.id && selected?.course?.id === c.course?.id;
              return (
                <button
                  key={`${c.user.id}-${c.course?.id ?? 0}`}
                  type="button"
                  onClick={() => setActive(c)}
                  className={`w-full p-4 text-left hover:bg-slate-50 ${isSelected ? "bg-blue-50/60" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{c.user.name}</span>
                    {c.unread > 0 && <span className="bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{c.unread}</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-blue-700">{c.course?.title ?? "General"}</p>
                  <p className="mt-1 truncate text-xs text-slate-500">{c.last_message.body}</p>
                </button>
              );
            })}
            {!convRes.loading && conversations.length === 0 && (
              <p className="p-4 text-sm text-slate-500">No student messages yet.</p>
            )}
          </div>
        </aside>

        <section className="flex flex-col">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
              Select a conversation to view messages.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 p-4">
                <p className="font-heading text-sm font-bold text-slate-900">{selected.user.name}</p>
                <p className="text-xs text-slate-500">{selected.course?.title ?? "Course conversation"}</p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                <RequestNotice loading={threadRes.loading} error={threadRes.error} />
                {thread.map((m) => (
                  <div key={m.id} className={`max-w-lg border p-3 text-sm ${m.sender === selected.user.id ? "border-slate-200 bg-slate-50" : "ml-auto border-blue-200 bg-blue-50"}`}>
                    <p className="text-slate-800">{m.body}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{new Date(m.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendReply} className="flex gap-2 border-t border-slate-100 p-3">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply..."
                  className="h-10 flex-1 border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                />
                <button type="submit" disabled={busy || !reply.trim()} className="inline-flex h-10 items-center gap-1.5 bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
