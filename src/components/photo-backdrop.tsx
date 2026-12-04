import { shopPhotos } from '@/lib/photos';

/** Shop photographs that fade in, drift and fade out behind a dark tint, one after another. Pure CSS; reduced motion shows the first, still. */
export function PhotoBackdrop({ captions = false }: { captions?: boolean }) {
  return (
    <div className="backdrop" aria-hidden="true" style={{ '--n': shopPhotos.length } as React.CSSProperties}>
      {shopPhotos.map((p, i) => (
        <figure key={p.src} className="backdrop__slide" style={{ '--i': i, '--dx': i % 2 ? '-3%' : '3%' } as React.CSSProperties}>
          <img src={p.src} alt="" decoding="async" loading={i === 0 ? 'eager' : 'lazy'} style={{ objectPosition: p.position ?? '50% 50%' }} />
          {captions && <figcaption>{p.place}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
