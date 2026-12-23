"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 4-bob: “rm * .html” tuzog‘i. Bitta ortiqcha bo‘shliq argumentlarni
 * qanday o‘zgartirishini va qaysi fayllar o‘chishini ko‘rsatadi.
 */
const FILES = ["about.html", "index.html", "contact.html", "logo.png", "notes.txt", "style.css"];

type Mode = "ls" | "ok" | "trap";

const MODES: { id: Mode; cmd: string; label: string }[] = [
  { id: "ls", cmd: "ls *.html", label: "1. Avval ls bilan sinash" },
  { id: "ok", cmd: "rm *.html", label: "2. To‘g‘ri: rm *.html" },
  { id: "trap", cmd: "rm * .html", label: "⚠ Bo‘shliq bilan: rm * .html" },
];

const isHtml = (f: string) => f.endsWith(".html");

export default function RmTrap() {
  const [mode, setMode] = useState<Mode>("ls");
  const m = MODES.find((x) => x.id === mode)!;

  const args = mode === "trap" ? [...FILES, ".html"] : FILES.filter(isHtml);
  const removed = (f: string) => (mode === "ok" ? isHtml(f) : mode === "trap");
  const output =
    mode === "ls"
      ? FILES.filter(isHtml).join("  ")
      : mode === "trap"
        ? "rm: cannot remove '.html': No such file or directory"
        : "";

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap justify-center gap-2">
        {MODES.map((x) => (
          <button
            key={x.id}
            onClick={() => setMode(x.id)}
            className={`rounded-md border px-3 py-1.5 text-sm font-semibold transition ${
              x.id === mode
                ? x.id === "trap"
                  ? "border-danger bg-danger-soft text-danger"
                  : "border-accent bg-accent-soft text-accent"
                : "border-line hover:border-accent"
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>

      {/* Buyruq va kengaytirish */}
      <div className="mt-4 rounded-md bg-term px-3 py-2 font-mono text-[0.78rem] text-term-text">
        <div>
          <span className="text-term-green">[me@linuxbox site]$ </span>
          {m.cmd.split(" ").map((w, i) => (
            <span key={i}>
              {i > 0 && (
                <span className={mode === "trap" && i === 2 ? "rounded bg-danger px-1 text-white" : ""}>
                  {mode === "trap" && i === 2 ? "␣" : " "}
                </span>
              )}
              {w}
            </span>
          ))}
        </div>
        {output && <div className="mt-1 opacity-80">{output}</div>}
      </div>

      <div className="mt-3 text-xs text-muted">Shell kengaytirgandan keyin buyruq oladigan argumentlar:</div>
      <div className="mt-1 flex min-h-[1.75rem] flex-wrap gap-1">
        <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-bold">
          {mode === "ls" ? "ls" : "rm"}
        </span>
        <AnimatePresence mode="popLayout">
          {args.map((a) => (
            <motion.span
              key={mode + a}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`rounded border px-1.5 py-0.5 font-mono text-xs ${
                a === ".html" ? "border-danger text-danger" : "border-line"
              }`}
            >
              {a}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Katalog holati */}
      <div className="mt-4 text-xs text-muted">Katalogda qoladigan fayllar:</div>
      <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {FILES.map((f) => {
          const gone = removed(f);
          return (
            <motion.div
              key={f}
              initial={false}
              animate={{ opacity: gone ? 0.35 : 1, scale: gone ? 0.94 : 1 }}
              className={`rounded border px-2 py-1 font-mono text-xs ${
                gone
                  ? "border-danger bg-danger-soft text-danger line-through"
                  : mode === "ls" && isHtml(f)
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line bg-bg"
              }`}
            >
              {f}
            </motion.div>
          );
        })}
      </div>

      <p className="mt-3 text-center text-xs text-muted">
        {mode === "ls" && "ls hech narsani o‘chirmaydi — faqat qaysi fayllar tanlanishini ko‘rsatadi."}
        {mode === "ok" && "Faqat .html fayllar o‘chirildi. Buyruqni ls dan ↑ tugmasi bilan qaytarib, ls ni rm ga almashtirish kifoya."}
        {mode === "trap" &&
          "* alohida so‘z bo‘lib qoldi va barcha fayllarga kengaydi. rm hammasini o‘chirdi, so‘ng .html degan fayl yo‘qligidan shikoyat qildi."}
      </p>
    </div>
  );
}
