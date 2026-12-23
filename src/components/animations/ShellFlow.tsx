"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";

/**
 * 1-bob: buyruq foydalanuvchidan yadrogacha va natija qaytib kelish yo‘li.
 */
const nodes = [
  { icon: "⌨️", title: "Siz", sub: "klaviatura" },
  { icon: "🖥️", title: "Terminal emulyatori", sub: "gnome-terminal, konsole" },
  { icon: "🐚", title: "Shell", sub: "bash" },
  { icon: "⚙️", title: "Linux yadrosi", sub: "kernel" },
  { icon: "💾", title: "Apparat", sub: "disk, xotira, ekran" },
];

export default function ShellFlow() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: "-60px" });
  const n = nodes.length;
  const cycle = 6;

  return (
    <div ref={ref} className="not-prose px-4 py-6 font-sans">
      <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-2">
        {nodes.map((node, i) => (
          <motion.div
            key={node.title}
            initial={{ opacity: 0, y: 12 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: i * 0.15 }}
            className="relative z-10 flex flex-row items-center gap-3 rounded-lg border border-line bg-bg px-3 py-2 sm:flex-col sm:gap-1 sm:py-3 sm:text-center"
          >
            <motion.span
              className="text-2xl"
              animate={
                inView
                  ? { scale: [1, 1, 1.35, 1, 1] }
                  : {}
              }
              transition={{
                duration: cycle,
                times: [0, (i / n) * 0.5, (i / n) * 0.5 + 0.05, (i / n) * 0.5 + 0.12, 1],
                repeat: Infinity,
              }}
            >
              {node.icon}
            </motion.span>
            <div>
              <div className="text-sm font-semibold leading-tight">{node.title}</div>
              <div className="font-mono text-[0.7rem] text-muted">{node.sub}</div>
            </div>
          </motion.div>
        ))}
      </div>
      <div className="relative mt-3 hidden h-6 rounded-full bg-surface-2 sm:block">
        {/* Harakatlanuvchi "buyruq" paketi (faqat keng ekranda) */}
        {inView && (
          <motion.div
            className="absolute top-0 z-20 rounded-full bg-accent px-2 py-0.5 font-mono text-[0.7rem] font-bold text-bg shadow sm:block"
            animate={{
              left: ["2%", "88%", "88%", "2%", "2%"],
              opacity: [1, 1, 1, 1, 0],
            }}
            transition={{ duration: cycle, times: [0, 0.48, 0.52, 0.95, 1], repeat: Infinity }}
          >
            <motion.span
              animate={{ opacity: [1, 1, 0, 0] }}
              transition={{ duration: cycle, times: [0, 0.5, 0.5, 1], repeat: Infinity }}
              className="absolute inset-0 flex items-center justify-center"
            >
              date
            </motion.span>
            <motion.span
              animate={{ opacity: [0, 0, 1, 1] }}
              transition={{ duration: cycle, times: [0, 0.5, 0.5, 1], repeat: Infinity }}
            >
              15:09
            </motion.span>
          </motion.div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-xs text-muted">
        <span>→ buyruq ichkariga boradi</span>
        <span>← natija ekranga qaytadi</span>
      </div>
    </div>
  );
}
