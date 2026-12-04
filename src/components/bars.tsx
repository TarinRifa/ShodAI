/** Plain SVG bar chart. Values are listed in the accessible label as well as drawn. */
export function Bars({ values, labels, highlight = [], format = String, summary, shade }: {
  values: number[];
  labels: string[];
  highlight?: number[];
  format?: (n: number) => string;
  summary: string;
  /** Index range [from, to) drawn on a leaf-green band, e.g. the reorder lead time. */
  shade?: [number, number];
}) {
  const max = Math.max(...values, 1);
  const w = 100 / values.length;
  return (
    <figure className="m-0">
      <svg viewBox="0 0 100 52" preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label={`${summary}: ${values.map((v, i) => `${labels[i]} ${format(v)}`).join(', ')}`}>
        {shade && <rect x={shade[0] * w} y="0" width={(shade[1] - shade[0]) * w} height="52" fill="var(--color-leaf-soft)" />}
        {values.map((v, i) => {
          const h = (v / max) * 46;
          return <rect key={i} className="bar" style={{ animationDelay: `${i * 50}ms` }} x={i * w + w * 0.18} y={50 - h} width={w * 0.64} height={h} rx="0.8" fill={highlight.includes(i) ? "var(--color-accent)" : "var(--color-bar)"} />;
        })}
        <line x1="0" x2="100" y1="50.5" y2="50.5" stroke="var(--color-rule-strong)" strokeWidth="0.4" />
      </svg>
      <div className="grid mt-2 text-center text-xs font-medium" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {labels.map((l, i) => <span key={i} className={highlight.includes(i) ? '' : 'muted'}>{l}</span>)}
      </div>
    </figure>
  );
}
