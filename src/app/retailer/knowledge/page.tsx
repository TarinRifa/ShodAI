'use client';

import { useLanguage } from '@/components/language';

import { PageHead } from '@/components/ui';
import { knowledgeDocs, suppliers } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const questions: Record<string, string> = {
  'k-1': 'Can I return milk to Meadow Dairy?',
  'k-2': 'What happens to unsold bread?',
  'k-3': 'Can I return condensed milk to the supplier?',
  'k-4': 'How should I store yogurt and milk?',
};

export default function Knowledge() {
  const { t } = useLanguage();
  const { askCopilot } = useDemo();
  return (
    <>
      <PageHead title={t("Knowledge hub")} sub={t("Supplier terms and storage notes the copilot answers from. Every answer cites the document and page it used, and says so when nothing on file covers a question.")} />
      <ul className="m-0 grid list-none gap-6 p-0 md:grid-cols-2">
        {knowledgeDocs.map(d => {
          const s = suppliers.find(x => x.id === d.supplierId);
          return (
            <li key={d.id} className="panel grid content-start gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="section-title">{d.title}</h2>
                <span className={`tag ${s?.returnPolicy ? 'tone-leaf' : ''}`}>{s ? (s.returnPolicy ? 'Return policy on file' : 'No return clause') : 'Team notes'}</span>
              </div>
              <blockquote className="quote">{d.excerpt}</blockquote>
              <p className="muted text-sm">{t("Page")} {d.page}</p>
              <button type="button" className="btn justify-self-start" onClick={() => askCopilot(questions[d.id])}>Ask: {questions[d.id]}</button>
            </li>
          );
        })}
      </ul>
      <p className="note mt-6">Uploaded PDFs are split into passages and searched by meaning and keyword together, filtered to this shop’s suppliers.</p>
    </>
  );
}
