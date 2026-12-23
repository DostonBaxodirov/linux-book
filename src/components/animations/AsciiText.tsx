"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 3-bob, “Matn nima?”: har bir belgi bitta songa (ASCII kodiga) mos keladi.
 * Foydalanuvchi matn yozadi — belgilar, o‘nlik kodlar va baytlar ko‘rinadi.
 */
const SPECIAL: Record<number, string> = { 32: "␠", 9: "⇥", 10: "↵" };

export default function AsciiText() {
  const [text, setText] = useState("Salom, Linux!");
  const chars = Array.from(text.slice(0, 24));
  const nonAscii = chars.some((c) => c.charCodeAt(0) > 127);
  const bytes = new TextEncoder().encode(text.slice(0, 24)).length;

  return (
    <div className="not-prose p-4 font-sans">
      <label className="mb-1 block text-xs font-semibold text-muted">Matn yozing (24 belgigacha):</label>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={24}
        className="w-full rounded-md border border-line bg-bg px-3 py-2 font-mono text-base outline-none focus:border-accent"
      />
      <div className="mt-4 flex flex-wrap gap-1.5">
        <AnimatePresence initial={false}>
          {chars.map((ch, i) => {
            const code = ch.charCodeAt(0);
            const ascii = code <= 127;
            return (
              <motion.div
                key={i + ch}
                initial={{ opacity: 0, y: -8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18 }}
                className={`flex w-12 flex-col items-center rounded-md border py-1.5 font-mono ${
                  ascii ? "border-line bg-bg" : "border-amber/60 bg-amber-soft"
                }`}
              >
                <span className="text-lg font-bold">{SPECIAL[code] ?? ch}</span>
                <span className="text-[0.7rem] text-accent">{code}</span>
                <span className="text-[0.55rem] text-muted">{ascii ? code.toString(2).padStart(8, "0") : "UTF-8"}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-md bg-surface-2 px-3 py-2">
          <b>{chars.length}</b> ta belgi → <b>{bytes}</b> bayt ma’lumot
          {!nonAscii && chars.length > 0 && <span className="text-accent"> (1 belgi = 1 bayt)</span>}
        </div>
        <div className="rounded-md bg-surface-2 px-3 py-2 text-muted">
          Shu matn Word hujjatida saqlansa: <b className="text-ink">~4 000+ bayt</b> (shrift, format, sahifa ma’lumotlari bilan)
        </div>
      </div>
      {nonAscii && (
        <p className="mt-2 text-xs text-amber">
          Sariq belgilar ASCII jadvalida yo‘q (masalan, ‘ yoki kirill harflari). Ular zamonaviy UTF-8 kodlashida 2–4 bayt bilan ifodalanadi.
        </p>
      )}
    </div>
  );
}
