"use client";

import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Kirish: bir xil vazifa — 300 ta rasmni qayta nomlash — GUI va CLI'da.
 * Chapda sichqoncha fayllarni birma-bir nomlaydi, o‘ngda bitta buyruq hammasini bajaradi.
 */
const TOTAL = 300;
const CMD = "for f in *.jpg; do mv \"$f\" \"toy_$f\"; done";

export default function GuiVsCli() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const [run, setRun] = useState(0);
  const [gui, setGui] = useState(0);
  const [typed, setTyped] = useState(0);
  const cliDone = typed >= CMD.length;

  // GUI: har bir fayl ~1.2 soniya (animatsiyada tezlashtirilgan)
  useEffect(() => {
    if (!inView || gui >= TOTAL) return;
    const t = setTimeout(() => setGui((g) => g + 1), 900);
    return () => clearTimeout(t);
  }, [inView, gui, run]);

  // CLI: buyruq yoziladi
  useEffect(() => {
    if (!inView || cliDone) return;
    const t = setTimeout(() => setTyped((c) => c + 1), 40);
    return () => clearTimeout(t);
  }, [inView, typed, cliDone, run]);

  const replay = () => {
    setGui(0);
    setTyped(0);
    setRun((r) => r + 1);
  };

  const files = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div ref={ref} className="not-prose p-4 font-sans">
      <div className="grid gap-4 md:grid-cols-2">
        {/* GUI */}
        <div className="flex flex-col rounded-lg border border-line bg-bg p-3">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold">🖱️ Grafik interfeys (GUI)</span>
            <span className="font-mono text-xs text-muted">
              {gui} / {TOTAL}
            </span>
          </div>
          <div className="relative grid flex-1 grid-cols-4 gap-2">
            {files.map((i) => {
              // Fayllar 12 tadan "sahifa" bo‘lib aylanadi
              const pos = gui % files.length;
              const done = gui >= TOTAL || i < pos;
              const active = gui < TOTAL && i === pos;
              return (
                <motion.div
                  key={i}
                  animate={{ scale: active ? 1.08 : 1 }}
                  className={`flex flex-col items-center rounded-md border p-1.5 text-center transition-colors ${
                    active ? "border-accent bg-accent-soft" : "border-transparent"
                  }`}
                >
                  <span className="text-xl">🖼️</span>
                  <span className="mt-0.5 truncate font-mono text-[0.6rem] text-muted">
                    {done ? "toy_" : ""}IMG_{String(Math.min(Math.floor(gui / files.length), 24) * files.length + i + 1).padStart(3, "0")}
                  </span>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-3 text-xs text-muted">
            O‘ng tugma → “Qayta nomlash” → yozish → Enter… va yana {TOTAL - gui} marta.
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <motion.div
                className="h-full origin-left bg-amber"
                initial={false}
                animate={{ scaleX: gui / TOTAL }}
              />
            </div>
            <div className="mt-1">
              Taxminiy vaqt: <b>~{Math.round((TOTAL * 6) / 60)} daqiqa</b>
            </div>
          </div>
        </div>

        {/* CLI */}
        <div className="flex flex-col rounded-lg border border-black/40 bg-term p-3 text-term-text">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-white">⌨️ Buyruqlar qatori (CLI)</span>
            <span className="font-mono text-xs text-white/50">
              {cliDone ? TOTAL : 0} / {TOTAL}
            </span>
          </div>
          <pre className="flex-1 overflow-x-auto font-mono text-[0.72rem] leading-relaxed whitespace-pre-wrap">
            <span className="text-term-green">[me@linuxbox rasmlar]$</span>{" "}
            <span className="text-white">{CMD.slice(0, typed)}</span>
            {!cliDone && <span className="cursor-blink ml-px inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-term-green" />}
            {cliDone && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                {"\n"}
                <span className="text-term-green">[me@linuxbox rasmlar]$</span> ls | head -3{"\n"}
                toy_IMG_001.jpg{"\n"}toy_IMG_002.jpg{"\n"}toy_IMG_003.jpg{"\n"}
                <span className="text-term-green">✓ 300 ta fayl 0.2 soniyada qayta nomlandi</span>
              </motion.span>
            )}
          </pre>
          <div className="mt-3 text-xs text-white/60">
            Bitta buyruq — fayllar 300 ta bo‘ladimi yoki 30 000 ta, farqi yo‘q.
          </div>
        </div>
      </div>
      <div className="mt-3 text-center">
        <button
          onClick={replay}
          className="rounded-md border border-line px-3 py-1 text-xs text-muted hover:border-accent hover:text-ink"
        >
          ↻ Qayta ko‘rsatish
        </button>
      </div>
    </div>
  );
}
