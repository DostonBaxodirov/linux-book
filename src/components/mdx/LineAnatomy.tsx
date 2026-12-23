"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * Qator tahlili — buyruq yoki natija satrini qismlarga ajratib tushuntirish.
 * Har bir qism rangli; ustiga bosilganda (yoki sichqoncha olib borilganda) batafsil izoh chiqadi.
 *
 *   <QatorTahlili izoh="3.1-rasm. ..." qismlar={[
 *     { matn: "ls", nom: "buyruq", izoh: "Bajariladigan dastur nomi" },
 *     { matn: "-lt", nom: "parametrlar", izoh: "..." },
 *     { matn: "/usr", nom: "argument", izoh: "..." },
 *   ]} />
 *
 * Ranglar qismlar tartibida avtomatik beriladi; `rang` (0–6) bilan qo‘lda tanlash mumkin.
 * `prompt` berilsa, satr oldidan ko‘rsatiladi (masalan "[me@linuxbox ~]$").
 */
type Part = { matn: string; nom: string; izoh: string; rang?: number };

const PALETTE = [
  { text: "text-[#5ee39a]", bg: "bg-[#5ee39a]/15", ring: "ring-[#5ee39a]", dot: "bg-[#5ee39a]" },
  { text: "text-[#f2b84b]", bg: "bg-[#f2b84b]/15", ring: "ring-[#f2b84b]", dot: "bg-[#f2b84b]" },
  { text: "text-[#7cb7ff]", bg: "bg-[#7cb7ff]/15", ring: "ring-[#7cb7ff]", dot: "bg-[#7cb7ff]" },
  { text: "text-[#ff8a7a]", bg: "bg-[#ff8a7a]/15", ring: "ring-[#ff8a7a]", dot: "bg-[#ff8a7a]" },
  { text: "text-[#c792ea]", bg: "bg-[#c792ea]/15", ring: "ring-[#c792ea]", dot: "bg-[#c792ea]" },
  { text: "text-[#89ddff]", bg: "bg-[#89ddff]/15", ring: "ring-[#89ddff]", dot: "bg-[#89ddff]" },
  { text: "text-[#ffcb6b]", bg: "bg-[#ffcb6b]/15", ring: "ring-[#ffcb6b]", dot: "bg-[#ffcb6b]" },
];

export function QatorTahlili({
  qismlar,
  izoh,
  prompt,
}: {
  qismlar: Part[];
  izoh?: string;
  prompt?: string;
}) {
  const [active, setActive] = useState(0);
  const color = (p: Part, i: number) => PALETTE[(p.rang ?? i) % PALETTE.length];
  const cur = qismlar[active];

  return (
    <figure className="not-prose my-8 overflow-hidden rounded-xl border border-black/30 bg-term font-sans text-term-text shadow-lg">
      <div className="overflow-x-auto px-4 pt-5 pb-3">
        <div className="flex w-max items-start gap-x-2.5 font-mono text-[0.95rem]">
          {prompt && <span className="pt-1 text-term-green/70">{prompt}</span>}
          {qismlar.map((p, i) => {
            const c = color(p, i);
            const on = i === active;
            return (
              <button
                key={i}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                className="group flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <span
                  className={`rounded px-1.5 py-1 whitespace-pre transition ${c.text} ${on ? `${c.bg} ring-2 ${c.ring}` : "hover:bg-white/5"}`}
                >
                  {p.matn}
                </span>
                <span className={`h-3 w-px ${c.dot} ${on ? "opacity-100" : "opacity-40"}`} />
                <span
                  className={`rounded-full px-2 py-0.5 font-sans text-[0.68rem] font-semibold whitespace-nowrap transition ${
                    on ? `${c.dot} text-term` : "bg-white/10 text-white/60"
                  }`}
                >
                  {p.nom}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-20 border-t border-white/10 bg-white/[0.03] px-4 py-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="text-sm leading-relaxed"
          >
            <span className={`mr-2 font-mono font-bold ${color(cur, active).text}`}>{cur.matn}</span>
            <span className="text-white/85">{cur.izoh}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      {izoh && (
        <figcaption className="border-t border-white/10 px-4 py-2 text-center text-xs text-white/50">
          {izoh}
        </figcaption>
      )}
    </figure>
  );
}
