"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 2-bob: Windows — har bir qurilma uchun alohida daraxt (C:\, D:\),
 * Linux — yagona daraxt, qurilmalar unga ulanadi (mount).
 */
export default function DrivesVsTree() {
  const [usb, setUsb] = useState(false);

  return (
    <div className="not-prose p-4 font-sans">
      <div className="grid gap-4 md:grid-cols-2">
        {/* Windows */}
        <div className="rounded-lg border border-line bg-bg p-3">
          <div className="mb-2 text-sm font-semibold">🪟 Windows: har bir qurilma — alohida daraxt</div>
          <div className="flex flex-wrap gap-2 font-mono text-[0.78rem]">
            <Drive label="C:\" items={["Windows", "Program Files", "Users"]} />
            <Drive label="D:\" items={["Kinolar", "Rasmlar"]} />
            <AnimatePresence>
              {usb && (
                <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                  <Drive label="E:\" items={["hujjat.pdf"]} accent />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Linux */}
        <div className="rounded-lg border border-line bg-bg p-3">
          <div className="mb-2 text-sm font-semibold">🐧 Linux: yagona daraxt</div>
          <div className="font-mono text-[0.78rem] leading-6">
            <div className="font-bold text-accent">/ <span className="font-sans text-[0.7rem] font-normal text-muted">(ildiz, 1-disk)</span></div>
            <div className="ml-3 border-l border-line pl-3">
              <div>bin  etc  usr …</div>
              <div>home/ <span className="font-sans text-[0.7rem] text-muted">(2-disk shu yerga ulangan)</span></div>
              <div>media/</div>
              <div className="ml-3 border-l border-line pl-3">
                <AnimatePresence>
                  {usb ? (
                    <motion.div
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 30 }}
                      className="inline-block rounded bg-accent-soft px-1.5 text-accent"
                    >
                      usb/ → hujjat.pdf <span className="font-sans text-[0.7rem]">(fleshka ulandi)</span>
                    </motion.div>
                  ) : (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-muted">
                      (bo‘sh)
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 text-center">
        <button
          onClick={() => setUsb((u) => !u)}
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-bg transition hover:opacity-90"
        >
          {usb ? "⏏ Fleshkani chiqarish" : "🔌 USB fleshkani ulash"}
        </button>
      </div>
    </div>
  );
}

function Drive({ label, items, accent }: { label: string; items: string[]; accent?: boolean }) {
  return (
    <div className={`min-w-28 rounded-md border p-2 ${accent ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
      <div className="font-bold">💽 {label}</div>
      {items.map((i) => (
        <div key={i} className="ml-2 text-muted">
          └ {i}
        </div>
      ))}
    </div>
  );
}
