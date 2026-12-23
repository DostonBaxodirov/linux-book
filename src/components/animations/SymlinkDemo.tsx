"use client";

import { motion } from "motion/react";
import { useState } from "react";

/**
 * 3-bob: simvolik havola versiyalarni almashtirishni qanday osonlashtiradi.
 * Dasturlar doim "foo" ni ochadi; "foo" esa kerakli versiyaga ishora qiladi.
 */
const VERSIONS = ["foo-2.6", "foo-2.7"];

export default function SymlinkDemo() {
  const [installed, setInstalled] = useState(1); // nechta versiya o‘rnatilgan
  const [target, setTarget] = useState(0);
  const [log, setLog] = useState<string[]>(["$ ln -s foo-2.6 foo"]);

  const add = (l: string) => setLog((old) => [...old, l].slice(-4));

  const upgrade = () => {
    if (installed < 2) setInstalled(2);
    setTarget(1);
    add("$ rm foo && ln -s foo-2.7 foo   # yangilash");
  };
  const revert = () => {
    setTarget(0);
    add("$ rm foo && ln -s foo-2.6 foo   # eski versiyaga qaytish");
  };

  return (
    <div className="not-prose p-4 font-sans">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
        {/* Dasturlar */}
        <div className="space-y-2">
          {["dastur A", "dastur B", "dastur C"].map((p) => (
            <div key={p} className="rounded-md border border-line bg-bg px-3 py-1.5 text-center text-sm">
              ⚙️ {p}
              <div className="font-mono text-[0.65rem] text-muted">open(&quot;foo&quot;)</div>
            </div>
          ))}
        </div>

        {/* Havola */}
        <div className="flex flex-col items-center">
          <div className="rounded-lg border-2 border-accent bg-accent-soft px-4 py-3 text-center">
            <div className="font-mono text-lg font-bold text-accent">foo</div>
            <div className="text-[0.65rem] text-muted">simvolik havola</div>
            <div className="mt-1 font-mono text-[0.65rem]">foo → {VERSIONS[target]}</div>
          </div>
        </div>

        {/* Versiyalar */}
        <div className="relative space-y-3">
          {VERSIONS.map((v, i) => {
            const there = i < installed;
            const on = i === target;
            return (
              <motion.div
                key={v}
                initial={false}
                animate={{ opacity: there ? 1 : 0.25, scale: on ? 1.05 : 1 }}
                className={`rounded-md border px-3 py-2 text-center font-mono text-sm ${
                  on ? "border-accent bg-accent-soft font-bold text-accent" : "border-line bg-bg"
                }`}
              >
                📄 {v}
                <div className="font-sans text-[0.65rem] font-normal text-muted">
                  {!there ? "hali o‘rnatilmagan" : on ? "← hozir ishlatilmoqda" : "zaxirada turibdi"}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Ko‘rsatkich: qaysi versiyaga ulangan */}
      <div className="relative mx-auto mt-4 h-1.5 max-w-sm overflow-hidden rounded-full bg-surface-2">
        <motion.div
          className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-accent"
          animate={{ x: target === 0 ? "0%" : "100%" }}
          transition={{ type: "spring", stiffness: 200, damping: 22 }}
        />
      </div>

      <pre className="mt-4 rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
        {log.map((l, i) => (
          <div key={i} className={i === log.length - 1 ? "text-term-green" : "opacity-60"}>
            {l}
          </div>
        ))}
      </pre>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          onClick={upgrade}
          disabled={target === 1}
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-bg transition hover:opacity-90 disabled:opacity-40"
        >
          ⬆ foo-2.7 ga yangilash
        </button>
        <button
          onClick={revert}
          disabled={target === 0}
          className="rounded-md border border-line px-3 py-1.5 text-sm font-semibold transition hover:border-accent disabled:opacity-40"
        >
          ↩ 2.7 da xato chiqdi — 2.6 ga qaytish
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        E’tibor bering: dasturlar hech narsani o‘zgartirmaydi — ular doim <code>foo</code> ni ochadi.
      </p>
    </div>
  );
}
