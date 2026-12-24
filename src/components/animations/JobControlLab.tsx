"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 10-bob: shellning ishlarni boshqarish (job control) simulyatori.
 * xlogo ni oldingi yoki orqa planda ishga tushirish, Ctrl-C, Ctrl-Z, jobs, fg, bg, kill, ps.
 */

type Job = { n: number; pid: number; state: "run" | "stop" };
type St = {
  fg: { pid: number; n?: number } | null; // oldingi plandagi jarayon (n — ish raqami, agar u ilgari ish bo‘lgan bo‘lsa)
  jobs: Job[];
  order: number[]; // ish raqamlari, oxirgisi — joriy (+)
  lines: { t: string; cmd?: boolean }[];
  nextPid: number;
};

const INIT: St = { fg: null, jobs: [], order: [], lines: [], nextPid: 28236 };
const P = "[me@linuxbox ~]$";

function mark(s: St, n: number) {
  const o = s.order;
  return o[o.length - 1] === n ? "+" : o[o.length - 2] === n ? "-" : " ";
}
const touch = (order: number[], n: number) => [...order.filter((x) => x !== n), n];
const drop = (order: number[], n: number) => order.filter((x) => x !== n);
const nextN = (jobs: Job[]) => (jobs.length ? Math.max(...jobs.map((j) => j.n)) + 1 : 1);
const pad = (s: string) => s.padEnd(24, " ");

export default function JobControlLab() {
  const [s, setS] = useState<St>(INIT);
  const term = useRef<HTMLDivElement>(null);

  useEffect(() => {
    term.current?.scrollTo({ top: term.current.scrollHeight });
  }, [s.lines]);

  const busy = s.fg !== null;
  const cmd = (c: string, f: (s: St) => St) =>
    setS((x) => {
      const withCmd = { ...x, lines: [...x.lines, { t: c, cmd: true }] };
      return f(withCmd);
    });
  const out = (x: St, ...t: string[]) => ({ ...x, lines: [...x.lines, ...t.map((v) => ({ t: v }))] });

  const run = () => cmd("xlogo", (x) => ({ ...x, fg: { pid: x.nextPid }, nextPid: x.nextPid + 1 }));
  const runBg = () =>
    cmd("xlogo &", (x) => {
      const n = nextN(x.jobs);
      return out({ ...x, jobs: [...x.jobs, { n, pid: x.nextPid, state: "run" }], order: touch(x.order, n), nextPid: x.nextPid + 1 }, `[${n}] ${x.nextPid}`);
    });

  const ctrlC = () =>
    setS((x) => {
      if (!x.fg) return out(x, "^C");
      const n = x.fg.n;
      return { ...out(x, "^C"), fg: null, jobs: n ? x.jobs.filter((j) => j.n !== n) : x.jobs, order: n ? drop(x.order, n) : x.order };
    });

  const ctrlZ = () =>
    setS((x) => {
      if (!x.fg) return out(x, "^Z");
      const n = x.fg.n ?? nextN(x.jobs);
      const jobs = x.fg.n
        ? x.jobs.map((j) => (j.n === n ? { ...j, state: "stop" as const } : j))
        : [...x.jobs, { n, pid: x.fg.pid, state: "stop" as const }];
      const y = { ...x, fg: null, jobs, order: touch(x.order, n) };
      return out(y, "^Z", `[${n}]+  ${pad("Stopped")}xlogo`);
    });

  const jobsCmd = () =>
    cmd("jobs", (x) =>
      out(x, ...x.jobs.map((j) => `[${j.n}]${mark(x, j.n)}  ${pad(j.state === "run" ? "Running" : "Stopped")}xlogo${j.state === "run" ? " &" : ""}`)),
    );

  const ps = () =>
    cmd("ps", (x) =>
      out(
        x,
        "  PID TTY          TIME CMD",
        "10603 pts/1    00:00:00 bash",
        ...x.jobs.map((j) => `${String(j.pid).padStart(5)} pts/1    00:00:00 xlogo`),
        `${String(x.nextPid + 3).padStart(5)} pts/1    00:00:00 ps`,
      ),
    );

  const fg = (n: number) =>
    cmd(`fg %${n}`, (x) => {
      const j = x.jobs.find((y) => y.n === n)!;
      return out({ ...x, fg: { pid: j.pid, n }, jobs: x.jobs.map((y) => (y.n === n ? { ...y, state: "run" as const } : y)), order: touch(x.order, n) }, "xlogo");
    });

  const bg = (n: number) =>
    cmd(`bg %${n}`, (x) => {
      const j = x.jobs.find((y) => y.n === n)!;
      if (j.state === "run") return out(x, `bash: bg: job ${n} already in background`);
      return out({ ...x, jobs: x.jobs.map((y) => (y.n === n ? { ...y, state: "run" as const } : y)), order: touch(x.order, n) }, `[${n}]+ xlogo &`);
    });

  const kill = (n: number) =>
    cmd(`kill %${n}`, (x) => {
      // To‘xtatilgan jarayon TERM ni faqat davom ettirilgandan keyin oladi; bash buni avtomatik qiladi.
      return out({ ...x, jobs: x.jobs.filter((y) => y.n !== n), order: drop(x.order, n) }, `[${n}]${mark(x, n)}  ${pad("Terminated")}xlogo`);
    });

  const killall = () =>
    cmd("killall xlogo", (x) =>
      out({ ...x, jobs: [], order: [] }, ...x.jobs.map((j) => `[${j.n}]${mark(x, j.n)}  ${pad("Terminated")}xlogo`)),
    );

  const windows = [
    ...(s.fg && !s.fg.n ? [{ key: s.fg.pid, pid: s.fg.pid, label: "oldingi plan", stopped: false }] : []),
    ...s.jobs.map((j) => ({
      key: j.pid,
      pid: j.pid,
      label: s.fg?.n === j.n ? "oldingi plan" : j.state === "run" ? `orqa plan · [${j.n}]` : `to‘xtatilgan · [${j.n}]`,
      stopped: j.state === "stop",
    })),
  ];

  return (
    <div className="not-prose p-4 font-sans">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div>
          <div ref={term} className="h-56 overflow-y-auto rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
            {s.lines.map((l, i) => (
              <div key={i} className="whitespace-pre">
                {l.cmd ? (
                  <>
                    <span className="text-term-green">{P}</span> {l.t}
                  </>
                ) : (
                  <span className="text-term-text/80">{l.t}</span>
                )}
              </div>
            ))}
            {!busy ? (
              <div>
                <span className="text-term-green">{P}</span> <span className="cursor-blink inline-block w-2 bg-term-green">&nbsp;</span>
              </div>
            ) : (
              <div className="text-term-text/50">(shell xlogo tugashini kutmoqda — taklif satri yo‘q)</div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <Btn onClick={run} dis={busy}>xlogo</Btn>
            <Btn onClick={runBg} dis={busy}>xlogo &amp;</Btn>
            <Btn onClick={jobsCmd} dis={busy}>jobs</Btn>
            <Btn onClick={ps} dis={busy}>ps</Btn>
            <Btn onClick={killall} dis={busy || s.jobs.length === 0}>killall xlogo</Btn>
            <span className="mx-1 w-px self-stretch bg-line" />
            <Btn onClick={ctrlC} k>Ctrl-C</Btn>
            <Btn onClick={ctrlZ} k>Ctrl-Z</Btn>
            <button onClick={() => setS(INIT)} className="ml-auto rounded px-2 py-1 text-xs text-muted hover:text-ink">
              Tozalash
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1 text-[0.7rem] font-semibold uppercase tracking-wide text-muted">Ishlar (jobs) va xlogo oynalari</p>
          {windows.length === 0 && <p className="text-xs text-muted">Hozircha hech narsa ishlamayapti. “xlogo” yoki “xlogo &” ni bosing.</p>}
          <div className="grid grid-cols-2 gap-2">
            <AnimatePresence>
              {windows.map((w) => {
                const job = s.jobs.find((j) => j.pid === w.pid);
                return (
                  <motion.div
                    key={w.key}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    className="overflow-hidden rounded-md border border-line bg-surface"
                  >
                    <div className="flex items-center justify-between bg-surface-2 px-1.5 py-0.5 text-[0.6rem]">
                      <span className="font-mono">xlogo · {w.pid}</span>
                    </div>
                    <div className={`relative flex h-16 items-center justify-center ${w.stopped ? "bg-surface-2" : "bg-bg"}`}>
                      <motion.svg
                        viewBox="0 0 40 40"
                        className={`h-11 w-11 ${w.stopped ? "text-muted/50" : "text-ink"}`}
                        animate={w.stopped ? { scale: 1 } : { scale: [1, 1.12, 1] }}
                        transition={w.stopped ? { duration: 0.2 } : { duration: 1.6, repeat: Infinity }}
                      >
                        <path d="M4 4 L14 4 L36 36 L26 36 Z" fill="currentColor" />
                        <path d="M36 4 L30 4 L4 36 L10 36 Z" fill="currentColor" />
                      </motion.svg>
                      {w.stopped && <span className="absolute bottom-0.5 text-[0.6rem] font-semibold text-amber">⏸ to‘xtatilgan</span>}
                    </div>
                    <div className="border-t border-line px-1.5 py-1 text-[0.65rem]">
                      <p className={w.label.startsWith("oldingi") ? "font-semibold text-accent" : "text-muted"}>{w.label}</p>
                      {job && s.fg?.n !== job.n && (
                        <div className="mt-1 flex gap-1">
                          <Btn onClick={() => fg(job.n)} dis={busy}>fg %{job.n}</Btn>
                          <Btn onClick={() => bg(job.n)} dis={busy || job.state === "run"}>bg</Btn>
                          <Btn onClick={() => kill(job.n)} dis={busy}>kill</Btn>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">
        Oldingi plandagi dastur ishlayotganda shell buyruq qabul qilmaydi — faqat terminal signallari (Ctrl-C, Ctrl-Z) ishlaydi. Orqa plandagi dasturga Ctrl-C ta’sir qilmaydi.
      </p>
    </div>
  );
}

function Btn({ onClick, children, dis, k }: { onClick: () => void; children: React.ReactNode; dis?: boolean; k?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      disabled={dis}
      className={`rounded border px-2 py-1 font-mono text-xs transition disabled:cursor-not-allowed disabled:opacity-35 ${
        k ? "border-amber bg-amber-soft text-amber" : "border-line bg-surface hover:border-accent"
      }`}
    >
      {children}
    </motion.button>
  );
}
