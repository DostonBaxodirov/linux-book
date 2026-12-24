"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 10-bob: tizim yuklanishidan foydalanuvchi buyrug‘igacha jarayonlar daraxti.
 * Har bir qadamda yangi jarayonlar (ota → bola) paydo bo‘ladi.
 */

type P = { pid: number; ppid: number; user: string; cmd: string; tty: string; daemon?: boolean; from: number; to?: number };

const PROCS: P[] = [
  { pid: 2, ppid: 0, user: "root", cmd: "[kthreadd]", tty: "?", from: 0 },
  { pid: 1, ppid: 0, user: "root", cmd: "init (systemd)", tty: "?", from: 1 },
  { pid: 312, ppid: 1, user: "root", cmd: "systemd-journald", tty: "?", daemon: true, from: 2 },
  { pid: 655, ppid: 1, user: "root", cmd: "cron", tty: "?", daemon: true, from: 2 },
  { pid: 702, ppid: 1, user: "message+", cmd: "dbus-daemon", tty: "?", daemon: true, from: 2 },
  { pid: 811, ppid: 1, user: "root", cmd: "sshd", tty: "?", daemon: true, from: 2 },
  { pid: 1204, ppid: 1, user: "root", cmd: "gdm", tty: "?", daemon: true, from: 3 },
  { pid: 4980, ppid: 1204, user: "me", cmd: "gnome-terminal", tty: "?", from: 3 },
  { pid: 5198, ppid: 4980, user: "me", cmd: "bash", tty: "pts/1", from: 3 },
  { pid: 10129, ppid: 5198, user: "me", cmd: "ps", tty: "pts/1", from: 4, to: 4 },
];

const STEPS = [
  { t: "Yadro yuklandi", izoh: "Yadro o‘zining ichki faoliyatlarini jarayon sifatida ishga tushiradi (kvadrat qavsdagi nomlar — yadro oqimlari)." },
  { t: "init ishga tushdi", izoh: "Yadro init dasturini ishga tushiradi. U har doim PID 1 ni oladi va barcha foydalanuvchi jarayonlarining “bobokaloni” hisoblanadi." },
  { t: "Xizmatlar (demonlar)", izoh: "init skriptlar yordamida tizim xizmatlarini ishga tushiradi. Ular demonlar — fonda ishlaydigan, foydalanuvchi interfeysi yo‘q dasturlar (TTY ustunida ?)." },
  { t: "Foydalanuvchi kirdi", izoh: "Kirish dasturi foydalanuvchi seansini, u terminal emulyatorini, terminal esa bash’ni ishga tushiradi. Har biri oldingisining bolasi." },
  { t: "ps buyrug‘i", izoh: "Biz ps ni yozamiz: bash bola jarayon yaratadi (yangi PID — kattaroq raqam) va u tugashini kutadi." },
  { t: "ps tugadi", izoh: "ps ishini tugatdi va jarayoni yo‘q bo‘ldi; ota (bash) uning chiqish holatini yig‘ib oladi va taklif satri qaytadi." },
];

function children(ppid: number, step: number): P[] {
  return PROCS.filter((p) => p.ppid === ppid && p.from <= step && (p.to === undefined || p.to >= step)).sort((a, b) => a.pid - b.pid);
}

function Node({ p, step, depth }: { p: P; step: number; depth: number }) {
  const kids = children(p.pid, step);
  const fresh = p.from === step;
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.3 }}
    >
      <div
        className={`flex items-center gap-2 rounded px-1.5 py-0.5 ${fresh ? "bg-accent-soft" : ""}`}
        style={{ paddingLeft: `${depth * 1.1 + 0.4}rem` }}
      >
        {depth > 0 && <span className="text-muted">└─</span>}
        <span className={`font-semibold ${fresh ? "text-accent" : ""}`}>{p.cmd}</span>
        <span className="text-muted">PID {p.pid}</span>
        {p.ppid > 0 && <span className="hidden text-muted sm:inline">· PPID {p.ppid}</span>}
        <span className="ml-auto hidden text-muted sm:inline">{p.user}</span>
        <span className="w-12 text-right text-muted">{p.tty}</span>
      </div>
      {kids.length > 0 && (
        <ul>
          <AnimatePresence initial={false}>
            {kids.map((k) => (
              <Node key={k.pid} p={k} step={step} depth={depth + 1} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </motion.li>
  );
}

export default function ProcessTree() {
  const [step, setStep] = useState(0);
  const roots = children(0, step);
  const s = STEPS[step];

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap gap-1">
        {STEPS.map((x, i) => (
          <button
            key={x.t}
            onClick={() => setStep(i)}
            className={`rounded-full px-2.5 py-0.5 text-xs transition ${
              i === step ? "bg-accent text-bg" : i < step ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted hover:text-ink"
            }`}
          >
            {i + 1}. {x.t}
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-md border border-line bg-surface p-2 font-mono text-xs">
        <div className="mb-1 flex gap-2 border-b border-line px-1.5 pb-1 text-[0.65rem] uppercase tracking-wide text-muted">
          <span>Jarayon</span>
          <span className="ml-auto hidden sm:inline">USER</span>
          <span className="w-12 text-right">TTY</span>
        </div>
        <ul className="min-h-[13rem]">
          <AnimatePresence initial={false}>
            {roots.map((r) => (
              <Node key={r.pid} p={r} step={step} depth={0} />
            ))}
          </AnimatePresence>
        </ul>
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={step}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="mt-2 min-h-[2.5rem] text-sm"
        >
          {s.izoh}
        </motion.p>
      </AnimatePresence>

      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={() => setStep((x) => Math.max(0, x - 1))}
          disabled={step === 0}
          className="rounded border border-line px-3 py-1 text-xs disabled:opacity-40"
        >
          ← Oldingi
        </button>
        <button
          onClick={() => setStep((x) => Math.min(STEPS.length - 1, x + 1))}
          disabled={step === STEPS.length - 1}
          className="rounded bg-accent px-3 py-1 text-xs text-bg disabled:opacity-40"
        >
          Keyingi →
        </button>
        <span className="ml-auto text-xs text-muted">
          {step + 1} / {STEPS.length}
        </span>
      </div>
    </div>
  );
}
