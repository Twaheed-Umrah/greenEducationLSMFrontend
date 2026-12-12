"use client";

import { PublicContentPage } from "@/components/layout/PublicContentPage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type FAQGroup = {
  category: string;
  items: { id: number; question: string; answer: string }[];
};

export default function FAQsPage() {
  const { data, loading, error } = useApiResource<FAQGroup[]>("/cms/faqs/", false);

  return (
    <PublicContentPage
      eyebrow="Support"
      title="Frequently Asked Questions"
      description="Answers to common questions about browsing courses, student accounts, and getting support."
    >
      <RequestNotice loading={loading} error={error} />
      {data?.map((group) => (
        <section key={group.category} className="space-y-3">
          <h2 className="font-heading text-lg font-semibold text-slate-900">{group.category}</h2>
          {group.items.map(({ id, question, answer }) => (
            <details key={id} className="group border border-slate-200 bg-white p-5">
              <summary className="cursor-pointer list-none font-heading font-semibold text-slate-900 marker:hidden">
                {question}
              </summary>
              <p className="mt-3 leading-7 text-slate-600">{answer}</p>
            </details>
          ))}
        </section>
      ))}
      {!loading && !error && !data?.length && <p className="text-sm text-slate-500">There are no published FAQs yet.</p>}
    </PublicContentPage>
  );
}
