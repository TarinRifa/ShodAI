'use client';

import { useLanguage } from '@/components/language';

import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { PageHead } from '@/components/ui';

const checks = [
  'Brand name and logo printed cleanly, no blurred or misspelt text',
  'BSTI mark present where the product category needs one',
  'Batch number, manufacturing and expiry dates printed, not handwritten',
  'Seal unbroken and the price on the pack not covered by a sticker',
];

export default function Authenticity() {
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  return (
    <>
      <PageHead title={t("Is this pack genuine?")} sub={t("Photograph the label and get a list of things to look at. It flags doubts; it cannot prove a product is real or fake.")} />
      <div className="grid gap-10 lg:grid-cols-2">
        <section className="grid content-start gap-4">
          <label className="drop card">
            <input className="visually-hidden" type="file" accept="image/*" onChange={e => { setFile(e.target.files?.[0] ?? null); setDone(false); }} />
            {url && file ? <img src={url} alt={`Your photo: ${file.name}`} /> : <><Upload size={28} aria-hidden="true" /><span className="font-semibold">{t("Choose a photo of the label")}</span><span className="muted text-sm">{t("A clear, well-lit photo of the label works best.")}</span></>}
          </label>
          <button type="button" className="btn btn--primary justify-self-start" disabled={!file} onClick={() => setDone(true)}>{t("Check the label")}</button>
        </section>
        <section className="grid content-start gap-4" aria-live="polite">
          {done ? <>
            <span className="tag justify-self-start">{t("Your checklist")}</span>
            <h2 className="section-title">{t("Look at these yourself")}</h2>
            <p>{t("Compare the label in your photo with each point below. If any point fails, ask the shop before you buy.")}</p>
          </> : <h2 className="section-title">{t("What the check looks at")}</h2>}
          <ol className="m-0 grid gap-2 pl-5">{checks.map(c => <li key={c}>{t(c)}</li>)}</ol>
          <p className="note">{t("If something looks wrong, ask the shop and keep the receipt. A photo check is a hint, not proof.")}</p>
        </section>
      </div>
    </>
  );
}
