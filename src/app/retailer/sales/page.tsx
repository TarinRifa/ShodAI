'use client';

import { useState } from 'react';
import { Bars } from '@/components/bars';
import { RecordSale } from '@/components/record-sale';
import { PageHead } from '@/components/ui';
import { money } from '@/lib/logic';
import { salesByDay, todaysSales } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

export default function Sales() {
  const { salesToday, salesLog } = useDemo();
  const [open, setOpen] = useState(false);
  const days = salesByDay.map((d, i) => d.amount + (i === 6 ? salesToday : 0));
  const week = days.reduce((a, b) => a + b, 0);
  const rows = [...salesLog, ...todaysSales];

  return (
    <>
      <PageHead title="Sales" sub="Each recorded sale updates stock now and, once the backend is live, the next forecast.">
        <button type="button" className="btn btn--primary" onClick={() => setOpen(true)}>Record a sale</button>
      </PageHead>
      <dl className="mb-10 grid grid-cols-2 gap-6 lg:grid-cols-3">
        <div className="stat"><dt>Last 7 days</dt><dd>{money(week)}</dd></div>
        <div className="stat"><dt>Daily average</dt><dd>{money(week / 7)}</dd></div>
        <div className="stat"><dt>Today so far</dt><dd>{money(days[6])}</dd></div>
      </dl>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section aria-labelledby="chart-title">
          <h2 id="chart-title" className="section-title mb-4">Daily sales, 29 Nov to 5 Dec</h2>
          <Bars values={days} labels={salesByDay.map(d => `${d.day}`)} highlight={[5]} format={money} summary="Sample daily sales" />
          <p className="demo-note mt-3">Sample figures. Friday, the weekend, is the busiest day.</p>
        </section>
        <section aria-labelledby="tx-title">
          <h2 id="tx-title" className="section-title mb-3">Today’s sales</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Sale</th><th>Time</th><th>Items</th><th>Paid by</th><th className="r">Amount</th></tr></thead>
              <tbody>{rows.map(s => <tr key={s.id}><td className="font-bold">{s.id}</td><td>{s.time}</td><td>{s.items}</td><td>{s.method}</td><td className="r font-bold">{money(s.amount)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      </div>
      <RecordSale open={open} onClose={() => setOpen(false)} />
    </>
  );
}
