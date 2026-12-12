import Link from "next/link";
import { PlusCircle, Edit, Eye, BarChart3, MoreHorizontal } from "lucide-react";
import { courses } from "@/lib/data";

const myCourses = courses.slice(0, 4).map((c, i) => ({
  ...c,
  status: ["Published", "Published", "Draft", "Pending Review"][i],
  students: [520, 410, 0, 0][i],
  revenue: ["₹5,200", "₹4,100", "₹0", "₹0"][i],
}));
const badge = (s: string) => s === "Published" ? "bg-emerald-50 text-emerald-700" : s === "Draft" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700";

export default function TeacherCoursesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">My Courses</h1>
          <p className="mt-1 text-slate-600">Create, manage, and track performance of your courses.</p>
        </div>
        <Link href="/teacher/courses/create" className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><PlusCircle className="h-4 w-4" /> Create New Course</Link>
      </div>
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Students</th><th className="px-5 py-3 font-medium">Price</th><th className="px-5 py-3 font-medium">Revenue</th><th className="px-5 py-3 font-medium text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {myCourses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/50">
                  <td className="px-5 py-4"><div className="flex items-center gap-3"><img src={c.image} alt={c.title} className="h-12 w-16 rounded-none object-cover" /><div><p className="font-medium text-slate-900">{c.title}</p><p className="text-xs text-slate-500">{c.category} · {c.level}</p></div></div></td>
                  <td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${badge(c.status)}`}>{c.status}</span></td>
                  <td className="px-5 py-4 text-slate-700">{c.students}</td>
                  <td className="px-5 py-4 text-slate-700">₹{c.price}</td>
                  <td className="px-5 py-4 font-medium text-slate-900">{c.revenue}</td>
                  <td className="px-5 py-4"><div className="flex justify-end gap-1"><button className="rounded-none p-2 text-slate-500 hover:bg-slate-100" title="Edit"><Edit className="h-4 w-4" /></button><button className="rounded-none p-2 text-slate-500 hover:bg-slate-100" title="Preview"><Eye className="h-4 w-4" /></button><button className="rounded-none p-2 text-slate-500 hover:bg-slate-100" title="Analytics"><BarChart3 className="h-4 w-4" /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
