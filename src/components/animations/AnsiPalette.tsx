"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { ANSI_BRIGHT, ANSI_NORMAL, applySgr, attrStyle, BG_NAMES, DEFAULT_ATTR, FG_NAMES } from "./ansi";

/**
 * 13-bob: ANSI rang kodlari palitrasi (13.2 va 13.3-jadvallar).
 * Matn rangi, fon va atributlarni tanlang — ekranlash ketma-ketligi va tayyor PS1 hosil bo‘ladi.
 */

export default function AnsiPalette() {
  const [fg, setFg] = useState<number | null>(1);
  const [bold, setBold] = useState(false);
  const [bg, setBg] = useState<number | null>(null);
  const [ul, setUl] = useState(false);
  const [blink, setBlink] = useState(false);
  const [inv, setInv] = useState(false);

  const params = [bold ? 1 : 0, ...(ul ? [4] : []), ...(blink ? [5] : []), ...(inv ? [7] : []), ...(fg !== null ? [30 + fg] : []), ...(bg !== null ? [40 + bg] : [])];
  const code = `\\033[${params.join(";")}m`;
  const attr = applySgr(DEFAULT_ATTR, params);
  const ps1 = `PS1="\\[${code}\\]<\\u@\\h \\W>\\$\\[\\033[0m\\] "`;

  return (
    <div className="not-prose p-4 font-sans text-sm">
      <div className="grid gap-4">
        <div>
          <div className="mb-1 text-xs font-semibold text-muted">Matn rangi (30–37) — yuqori qator oddiy (0), pastki qator qalin (1)</div>
          {[false, true].map((b) => (
            <div key={String(b)} className="mb-1 grid grid-cols-4 gap-1 sm:grid-cols-8">
              {ANSI_NORMAL.map((_, i) => {
                const sel = fg === i && bold === b;
                return (
                  <motion.button
                    key={i}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => {
                      setFg(i);
                      setBold(b);
                    }}
                    title={`\\033[${b ? 1 : 0};${30 + i}m`}
                    className={`rounded border px-1 py-1 text-[0.68rem] transition ${sel ? "border-accent ring-2 ring-accent" : "border-line"}`}
                    style={{ background: "var(--color-term)", color: b ? ANSI_BRIGHT[i] : ANSI_NORMAL[i], fontWeight: b ? 700 : 400 }}
                  >
                    {FG_NAMES[i][b ? 1 : 0]}
                    <span className="block font-mono opacity-70">
                      {b ? 1 : 0};{30 + i}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          ))}
          <button onClick={() => setFg(null)} className={`mt-1 rounded border px-2 py-0.5 text-xs ${fg === null ? "border-accent text-accent" : "border-line text-muted"}`}>
            rangsiz (terminal sukuti)
          </button>
        </div>

        <div>
          <div className="mb-1 text-xs font-semibold text-muted">Fon rangi (40–47) — qalin atributni qo‘llab-quvvatlamaydi</div>
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-9">
            {ANSI_NORMAL.map((c, i) => (
              <motion.button
                key={i}
                whileTap={{ scale: 0.93 }}
                onClick={() => setBg(i)}
                className={`rounded border px-1 py-1 text-[0.68rem] transition ${bg === i ? "border-accent ring-2 ring-accent" : "border-line"}`}
                style={{ background: c, color: i === 7 || i === 3 || i === 2 || i === 6 ? "#111" : "#eee" }}
              >
                {BG_NAMES[i]}
                <span className="block font-mono opacity-70">{40 + i}</span>
              </motion.button>
            ))}
            <button onClick={() => setBg(null)} className={`rounded border px-1 py-1 text-[0.68rem] ${bg === null ? "border-accent text-accent ring-2 ring-accent" : "border-line text-muted"}`}>
              fonsiz
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <Toggle on={ul} set={setUl} label="tagiga chizilgan" n={4} />
          <Toggle on={blink} set={setBlink} label="miltillovchi" n={5} />
          <Toggle on={inv} set={setInv} label="teskari" n={7} />
        </div>
      </div>

      <div className="mt-3 rounded-md bg-term px-3 py-2 font-mono text-[0.75rem] text-term-text">
        <span style={attrStyle(attr)} className={blink ? "cursor-blink" : undefined}>
          {"<me@linuxbox ~>$"}
        </span>{" "}
        ls -l
      </div>
      <div className="mt-2 space-y-1 font-mono text-xs">
        <div>
          <span className="text-muted">kod: </span>
          <span className="rounded bg-surface-2 px-1">{code}</span>
          <span className="ml-2 text-muted">(\033 — Esc tugmasi kodi, sakkizlikda 033 = 27)</span>
        </div>
        <div className="break-all">
          <span className="text-muted">PS1: </span>
          {ps1}
        </div>
      </div>
    </div>
  );
}

function Toggle({ on, set, label, n }: { on: boolean; set: (b: boolean) => void; label: string; n: number }) {
  return (
    <label className="flex items-center gap-1">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      {label} <code className="font-mono text-muted">({n})</code>
    </label>
  );
}
