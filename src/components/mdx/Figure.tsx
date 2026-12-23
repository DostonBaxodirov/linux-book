import type { ReactNode } from "react";

/**
 * Rasm (GIF/PNG/SVG) yoki istalgan animatsiya uchun izohli ramka.
 *   <Rasm src="/media/02/tree.gif" izoh="Fayl tizimi daraxti" />
 *   <Rasm izoh="..."><MyAnimation /></Rasm>
 * Media fayllar: public/media/<bob-slug>/...
 */
export function Rasm({
  src,
  alt,
  izoh,
  children,
}: {
  src?: string;
  alt?: string;
  izoh?: string;
  children?: ReactNode;
}) {
  return (
    <figure className="my-8">
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- GIF animatsiyalari optimizatsiyasiz ko'rsatiladi
          <img src={src} alt={alt ?? izoh ?? ""} className="mx-auto h-auto max-w-full" />
        ) : (
          children
        )}
      </div>
      {izoh && (
        <figcaption className="mt-2 text-center font-sans text-sm text-muted">
          {izoh}
        </figcaption>
      )}
    </figure>
  );
}
