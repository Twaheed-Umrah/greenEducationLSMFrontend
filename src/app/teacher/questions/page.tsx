import { redirect } from "next/navigation";

export default function TeacherQuestionsDisabledPage() {
  redirect("/teacher/dashboard");
}
