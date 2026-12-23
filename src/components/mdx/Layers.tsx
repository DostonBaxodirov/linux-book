"use client";

import { motion } from "motion/react";

/**
 * Qatlamlar — ustma-ust joylashgan tizim qatlamlari (yuqoridan pastga).
 *   <Qatlamlar izoh="..." ramka="Linux distributivi" qatlamlar={[
 *     { nom: "Ilovalar", misol: "Firefox, GIMP" },
 *     { nom: "Linux yadrosi", misol: "kernel", urgu: true },
 *   ]} tashqi={{ nom: "Apparat", misol: "CPU, disk" }} />
 * `urgu: true` — qatlamni aksent rang bilan ajratadi.
 * `tashqi` — ramkadan tashqaridagi eng pastki qatlam (ixtiyoriy).
 */
type Layer = { nom: string; misol?: string; urgu?: boolean };

export function Qatlamlar({
  qatlamlar,
  ramka,
  tashqi,
  izoh,
}: {
  qatlamlar: Layer[];
  ramka?: string;
  tashqi?: Layer;
  izoh?: string;
}) {
  const n = qatlamlar.length;
  return (
    <figure className="not-prose my-8 rounded-xl border border-line bg-surface p-5 font-sans">
      <div className={ramka ? "rounded-lg border-2 border-dashed border-accent/50 p-3 pt-2" : ""}>
        {ramka && (
          <div className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-accent">
            {ramka}
          </div>
        )}
        <div className="space-y-1.5">
          {qatlamlar.map((l, i) => (
            <LayerRow key={i} layer={l} delay={(n - 1 - i) * 0.12} />
          ))}
        </div>
      </div>
      {tashqi && (
        <div className="mt-1.5">
          <LayerRow layer={tashqi} delay={n * 0.12} outside />
        </div>
      )}
      {izoh && <figcaption className="mt-4 text-center text-sm text-muted">{izoh}</figcaption>}
    </figure>
  );
}

function LayerRow({ layer, delay, outside }: { layer: Layer; delay: number; outside?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35, delay }}
      className={`flex flex-col gap-0.5 rounded-md border px-4 py-2.5 sm:flex-row sm:items-baseline sm:gap-3 ${
        layer.urgu
          ? "border-accent bg-accent-soft"
          : outside
            ? "border-line bg-surface-2"
            : "border-line bg-bg"
      }`}
    >
      <span className={`font-semibold ${layer.urgu ? "text-accent" : ""}`}>{layer.nom}</span>
      {layer.misol && <span className="font-mono text-xs text-muted">{layer.misol}</span>}
    </motion.div>
  );
}
