"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 4-bob: qattiq va simvolik havolalar inode darajasida.
 * Qadamma-qadam: fayl → qattiq havola → simvolik havola → asl nomni o‘chirish → oxirgi nomni o‘chirish.
 */
type Entry = { name: string; kind: "hard" } | { name: string; kind: "sym"; target: string };

type Step = {
  cmd: string | null;
  entries: Entry[];
  links: number;
  ls: string[];
  izoh: string;
};

const INODE = 12353538;
const SYM_INODE = 12353541;

const STEPS: Step[] = [
  {
    cmd: null,
    entries: [{ name: "fun", kind: "hard" }],
    links: 1,
    ls: [`${INODE} -rw-r--r-- 1 me me 1650 fun`],
    izoh: "Har bir fayl kamida bitta qattiq havolaga ega: fayl nomining o‘zi — ma’lumotlar (inode) ga ishora qiluvchi katalog yozuvi.",
  },
  {
    cmd: "ln fun fun-hard",
    entries: [
      { name: "fun", kind: "hard" },
      { name: "fun-hard", kind: "hard" },
    ],
    links: 2,
    ls: [`${INODE} -rw-r--r-- 2 me me 1650 fun`, `${INODE} -rw-r--r-- 2 me me 1650 fun-hard`],
    izoh: "Qattiq havola — ayni inode ga ikkinchi nom. Ikkala nomning inode raqami bir xil, havolalar soni 2 ga oshdi. Qaysi biri “asl” ekanini ajratib bo‘lmaydi.",
  },
  {
    cmd: "ln -s fun fun-sym",
    entries: [
      { name: "fun", kind: "hard" },
      { name: "fun-hard", kind: "hard" },
      { name: "fun-sym", kind: "sym", target: "fun" },
    ],
    links: 2,
    ls: [
      `${INODE} -rw-r--r-- 2 me me 1650 fun`,
      `${INODE} -rw-r--r-- 2 me me 1650 fun-hard`,
      `${SYM_INODE} lrwxrwxrwx 1 me me    3 fun-sym -> fun`,
    ],
    izoh: "Simvolik havola — o‘z inode’iga ega alohida kichik fayl. Uning ichida faqat “fun” degan matn (3 bayt) bor. Havolalar soni o‘zgarmadi.",
  },
  {
    cmd: "rm fun",
    entries: [
      { name: "fun-hard", kind: "hard" },
      { name: "fun-sym", kind: "sym", target: "fun" },
    ],
    links: 1,
    ls: [`${INODE} -rw-r--r-- 1 me me 1650 fun-hard`, `${SYM_INODE} lrwxrwxrwx 1 me me    3 fun-sym -> fun`],
    izoh: "fun nomi o‘chdi, lekin ma’lumot joyida: fun-hard hali unga ishora qilmoqda. fun-sym esa endi mavjud bo‘lmagan nomni ko‘rsatadi — havola uzildi.",
  },
  {
    cmd: "rm fun-hard",
    entries: [{ name: "fun-sym", kind: "sym", target: "fun" }],
    links: 0,
    ls: [`${SYM_INODE} lrwxrwxrwx 1 me me    3 fun-sym -> fun`],
    izoh: "Oxirgi qattiq havola o‘chirildi — havolalar soni 0. Tizim endi ma’lumot bloklarini bo‘shatadi. Uzilgan simvolik havola esa qolaveradi.",
  },
];

export default function LinksLab() {
  const [i, setI] = useState(0);
  const s = STEPS[i];
  const names = new Set(s.entries.map((e) => e.name));
  const alive = s.links > 0;

  return (
    <div className="not-prose p-4 font-sans">
      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
        {/* Katalog yozuvlari */}
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
            Nomlar (katalog yozuvlari)
          </div>
          <div className="space-y-1.5">
            <AnimatePresence initial={false}>
              {s.entries.map((e) => {
                const broken = e.kind === "sym" && !names.has(e.target);
                return (
                  <motion.div
                    key={e.name}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    className={`flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 ${
                      e.kind === "hard"
                        ? "border-accent bg-accent-soft"
                        : broken
                          ? "border-danger bg-danger-soft"
                          : "border-info bg-info-soft"
                    }`}
                  >
                    <span className="font-mono text-sm font-bold">{e.name}</span>
                    <span className="text-right font-mono text-[0.68rem]">
                      {e.kind === "hard" ? (
                        <span className="text-accent">→ inode {INODE}</span>
                      ) : broken ? (
                        <span className="text-danger">→ “{e.target}” ✗ uzilgan</span>
                      ) : (
                        <span className="text-info">→ “{e.target}” → inode {INODE}</span>
                      )}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Inode va ma’lumot */}
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Inode va ma’lumot</div>
          <motion.div
            initial={false}
            animate={{ opacity: alive ? 1 : 0.3, scale: alive ? 1 : 0.95 }}
            className="rounded-md border-2 border-accent bg-surface p-3"
          >
            <div className="font-mono text-xs text-muted">inode {INODE}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-sm">havolalar soni:</span>
              <motion.span
                key={s.links}
                initial={{ scale: 1.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`font-mono text-2xl font-bold ${alive ? "text-accent" : "text-danger"}`}
              >
                {s.links}
              </motion.span>
            </div>
            <div className="mt-2 flex gap-1" aria-hidden>
              {Array.from({ length: 5 }).map((_, k) => (
                <div key={k} className={`h-4 flex-1 rounded-sm ${alive ? "bg-accent" : "bg-surface-2"}`} />
              ))}
            </div>
            <div className="mt-1 text-[0.68rem] text-muted">
              {alive ? "ma’lumot bloklari: 1650 bayt" : "bloklar bo‘shatildi"}
            </div>
          </motion.div>
        </div>
      </div>

      <pre className="mt-4 overflow-x-auto rounded-md bg-term px-3 py-2 font-mono text-[0.7rem] leading-relaxed text-term-text">
        {s.cmd && (
          <div className="text-term-green">
            [me@linuxbox playground]$ <span className="text-term-text">{s.cmd}</span>
          </div>
        )}
        <div className="text-term-green">
          [me@linuxbox playground]$ <span className="text-term-text">ls -li</span>
        </div>
        {s.ls.map((l) => (
          <div key={l} className={l.includes("fun-sym") && i >= 3 ? "text-[#ff8a7a]" : ""}>
            {l}
          </div>
        ))}
      </pre>

      <p className="mt-3 min-h-[3rem] text-sm">{s.izoh}</p>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={() => setI((x) => Math.max(0, x - 1))}
          disabled={i === 0}
          className="rounded-md border border-line px-3 py-1.5 text-sm font-semibold transition hover:border-accent disabled:opacity-40"
        >
          ← Orqaga
        </button>
        <span className="font-mono text-xs text-muted">
          {i + 1} / {STEPS.length}
        </span>
        {i < STEPS.length - 1 ? (
          <button
            onClick={() => setI((x) => x + 1)}
            className="rounded-md bg-accent px-3 py-1.5 font-mono text-sm font-semibold text-bg transition hover:opacity-90"
          >
            {STEPS[i + 1].cmd} →
          </button>
        ) : (
          <button
            onClick={() => setI(0)}
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-bg transition hover:opacity-90"
          >
            ↺ Qaytadan
          </button>
        )}
      </div>
    </div>
  );
}
