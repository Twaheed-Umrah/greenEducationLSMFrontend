import type { ReactNode } from "react";
import { PublicLayout } from "./PublicLayout";

export function PublicContentPage({
  eyebrow = "Green Education",
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">{eyebrow}</p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">{title}</h1>
          <p className="mt-3 leading-7 text-slate-600">{description}</p>
        </header>
        <div className="mx-auto mt-10 max-w-5xl">{children}</div>
      </section>
    </PublicLayout>
  );
}
