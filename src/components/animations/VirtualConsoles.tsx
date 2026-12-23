"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 1-bob: virtual konsollar. Foydalanuvchi Ctrl+Alt+F1…F7 tugmalarini bosib
 * konsollar orasida almashadi; F7 — grafik ish stoli.
 */
const consoles = [1, 2, 3, 4, 5, 6, 7];

export default function VirtualConsoles() {
  const [active, setActive] = useState(7);

  return (
    <div className="not-prose p-4 font-sans">
      <div className="mb-3 flex flex-wrap justify-center gap-1.5">
        {consoles.map((n) => (
          <button
            key={n}
            onClick={() => setActive(n)}
            className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition ${
              active === n
                ? "border-accent bg-accent text-bg"
                : "border-line bg-bg hover:border-accent"
            }`}
          >
            {n === 7 ? "Alt+F7" : `Ctrl+Alt+F${n}`}
          </button>
        ))}
      </div>
      <div className="relative mx-auto aspect-[16/8] max-w-xl overflow-hidden rounded-lg border-8 border-[#2a2f2c] bg-term shadow-xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0"
          >
            {active === 7 ? <Desktop /> : <Tty n={active} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        Tugmalarni bosib ko‘ring: 1–6 — matnli virtual konsollar, 7 — grafik ish stoli.
      </p>
    </div>
  );
}

function Tty({ n }: { n: number }) {
  return (
    <div className="h-full p-4 font-mono text-[0.75rem] leading-relaxed text-term-text sm:text-sm">
      <div>Ubuntu 24.04 LTS linuxbox tty{n}</div>
      <div className="mt-3">
        linuxbox login: <span className="cursor-blink inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-term-text" />
      </div>
    </div>
  );
}

function Desktop() {
  return (
    <div className="flex h-full flex-col bg-gradient-to-br from-[#2b5876] to-[#4e4376]">
      <div className="flex h-5 items-center justify-between bg-black/50 px-2 text-[0.6rem] text-white/80">
        <span>Faoliyatlar</span>
        <span>15:09</span>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <div className="w-3/5 overflow-hidden rounded-md bg-term shadow-2xl">
          <div className="h-3 bg-white/10" />
          <div className="p-2 font-mono text-[0.6rem] text-term-text sm:text-xs">
            <span className="text-term-green">[me@linuxbox ~]$</span>{" "}
            <span className="cursor-blink inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-term-green" />
          </div>
        </div>
      </div>
    </div>
  );
}
