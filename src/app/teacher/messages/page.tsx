import { Search, Send } from "lucide-react";

const conversations = [
  { name: "Aman Khan", preview: "Thank you for the feedback on my assignment!", time: "10:24 AM", unread: 1 },
  { name: "Sara Malik", preview: "Could you clarify the requirements for...", time: "Yesterday", unread: 2 },
  { name: "Course Q&A: AutoCAD", preview: "New question posted in Lesson 5", time: "Yesterday", unread: 0 },
  { name: "Omar Hassan", preview: "The recorded session was very helpful.", time: "Mon", unread: 0 },
];

export default function TeacherMessagesPage() {
  return (
    <div className="space-y-6">
      <div><h1 className="font-heading text-2xl font-bold text-slate-900">Messages & Announcements</h1><p className="mt-1 text-slate-600">Communicate with students, answer Q&A, and send course announcements.</p></div>
      <div className="grid overflow-hidden rounded-none border border-slate-200 bg-white lg:grid-cols-[320px_1fr]">
        <aside className="border-b border-slate-200 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 p-3"><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input placeholder="Search messages..." className="h-9 w-full rounded-none border border-slate-200 pl-9 pr-3 text-sm outline-none" /></div></div>
          <ul>{conversations.map((c,i)=>(<li key={c.name} className={`cursor-pointer border-b border-slate-50 p-4 hover:bg-slate-50 ${i===0?"bg-blue-50/40":""}`}><div className="flex items-start justify-between gap-2"><div className="flex items-center gap-3"><span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-blue-100 text-xs font-bold text-blue-700">{c.name.split(" ").map(n=>n[0]).slice(0,2).join("")}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{c.name}</p><p className="truncate text-xs text-slate-500">{c.preview}</p></div></div><div className="text-right"><p className="text-[10px] text-slate-400">{c.time}</p>{c.unread>0 && <span className="mt-1 inline-flex h-5 min-w-5 items-center justify-center rounded-none bg-blue-600 px-1 text-[10px] font-semibold text-white">{c.unread}</span>}</div></div></li>))}</ul>
        </aside>
        <section className="flex min-h-[420px] flex-col">
          <div className="border-b border-slate-100 p-4"><p className="font-semibold text-slate-900">Aman Khan</p><p className="text-xs text-slate-500">Student · AutoCAD Masterclass</p></div>
          <div className="flex-1 space-y-3 p-4 text-sm">
            <div className="max-w-md rounded-none rounded-none bg-slate-100 p-3 text-slate-700">Hi! I submitted the floor plan assignment. Could you please review it when you have time?</div>
            <div className="ml-auto max-w-md rounded-none rounded-none bg-blue-600 p-3 text-white">Sure, I&apos;ll review it today and share feedback shortly.</div>
            <div className="max-w-md rounded-none rounded-none bg-slate-100 p-3 text-slate-700">Thank you for the feedback on my assignment!</div>
          </div>
          <div className="border-t border-slate-100 p-3"><div className="flex gap-2"><input placeholder="Type a message..." className="h-10 flex-1 rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" /><button className="inline-flex h-10 w-10 items-center justify-center rounded-none bg-blue-600 text-white hover:bg-blue-700"><Send className="h-4 w-4" /></button></div></div>
        </section>
      </div>
    </div>
  );
}
