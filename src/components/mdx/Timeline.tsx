"use client";

import { motion } from "motion/react";

/**
 * Vaqt chizig‘i — tarixiy voqealar ketma-ketligi (scroll’da paydo bo‘ladi).
 *   <VaqtChizigi izoh="0.1-rasm. ..." voqealar={[
 *     { sana: "1969", sarlavha: "Unix yaratildi", matn: "Bell Labs ..." },
 *   ]} />
 */
export function VaqtChizigi({
  voqealar,
  izoh,
}: {
  voqealar: { sana: string; sarlavha: string; matn?: string }[];
  izoh?: string;
}) {
  return (
    <figure className="not-prose my-8 rounded-xl border border-line bg-surface px-5 py-6 font-sans">
      <ol className="relative ml-3 border-l-2 border-line">
        {voqealar.map((v, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            className="relative mb-5 pl-6 last:mb-0"
          >
            <span className="absolute top-1.5 -left-[7px] h-3 w-3 rounded-full border-2 border-surface bg-accent ring-2 ring-accent/30" />
            <div className="font-mono text-xs font-semibold text-accent">{v.sana}</div>
            <div className="font-semibold leading-snug">{v.sarlavha}</div>
            {v.matn && <div className="mt-0.5 text-sm text-muted">{v.matn}</div>}
          </motion.li>
        ))}
      </ol>
      {izoh && (
        <figcaption className="mt-5 text-center text-sm text-muted">{izoh}</figcaption>
      )}
    </figure>
  );
}
