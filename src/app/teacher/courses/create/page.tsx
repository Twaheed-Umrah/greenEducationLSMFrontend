import { redirect } from "next/navigation";

export default function TeacherCourseCreateDisabledPage() {
  redirect("/teacher/courses");
}
