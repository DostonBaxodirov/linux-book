"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 11-bob: shell o‘zgaruvchilari va muhit o‘zgaruvchilari.
 * export qilinmagan o‘zgaruvchi bola jarayonga (yangi bash) o‘tmaydi;
 * bola shelldagi o‘zgarishlar esa otaga qaytmaydi.
 */

type Var = { v: string; env: boolean };
type Shell = Record<string, Var>;
type Line = { t: string; cmd?: boolean; depth: number };

const BASE: Shell = {
  HOME: { v: "/home/me", env: true },
  USER: { v: "me", env: true },
  PATH: { v: "/usr/local/bin:/usr/bin:/bin", env: true },
  SHLVL: { v: "1", env: true },
  PS1: { v: "[\\u@\\h \\W]\\$ ", env: false },
};

const ACTIONS: { c: string; izoh: string }[] = [
  { c: 'foo="This is some "', izoh: "Shell o‘zgaruvchisi yaratiladi (hali export qilinmagan)." },
  { c: 'foo=$foo"text."', izoh: "Parametr kengaytirish: eski qiymat oxiriga matn qo‘shiladi." },
  { c: "echo $foo", izoh: "Qiymatni ko‘rish (shell va muhit o‘zgaruvchilari uchun ishlaydi)." },
  { c: "printenv foo", izoh: "Faqat muhit o‘zgaruvchilarini ko‘rsatadi." },
  { c: "export foo", izoh: "O‘zgaruvchi muhitga qo‘shiladi — endi bola jarayonlarga ham o‘tadi." },
  { c: "PATH=$PATH:$HOME/bin", izoh: "PATH oxiriga ~/bin katalogi qo‘shiladi." },
  { c: "bash", izoh: "Bola jarayon — yangi shell ishga tushadi. U faqat muhit o‘zgaruvchilarini meros oladi." },
  { c: "exit", izoh: "Bola shelldan chiqib, otaga qaytish. Bolada qilingan o‘zgarishlar yo‘qoladi." },
];

export default function ExportLab() {
  const [stack, setStack] = useState<Shell[]>([BASE]);
  const [lines, setLines] = useState<Line[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const term = useRef<HTMLDivElement>(null);

  useEffect(() => {
    term.current?.scrollTo({ top: term.current.scrollHeight });
  }, [lines]);

  const exec = (c: string) => {
    setLast(c);
    const depth = stack.length - 1;
    const cur = stack[depth];
    const out: string[] = [];
    let next = stack;
    const setTop = (sh: Shell) => (next = [...stack.slice(0, -1), sh]);

    if (c === 'foo="This is some "') setTop({ ...cur, foo: { v: "This is some ", env: cur.foo?.env ?? false } });
    else if (c === 'foo=$foo"text."') setTop({ ...cur, foo: { v: (cur.foo?.v ?? "") + "text.", env: cur.foo?.env ?? false } });
    else if (c === "echo $foo") out.push(cur.foo?.v ?? "");
    else if (c === "printenv foo") {
      if (cur.foo?.env) out.push(cur.foo.v);
    } else if (c === "export foo") setTop({ ...cur, foo: { v: cur.foo?.v ?? "", env: true } });
    else if (c === "PATH=$PATH:$HOME/bin") setTop({ ...cur, PATH: { ...cur.PATH, v: cur.PATH.v + ":/home/me/bin" } });
    else if (c === "bash") {
      if (stack.length >= 3) out.push("(namoyish uchun ikki darajali ichma-ich shell yetarli)");
      else {
        const child: Shell = {};
        for (const [k, val] of Object.entries(cur)) if (val.env) child[k] = { ...val };
        child.SHLVL = { v: String(Number(cur.SHLVL.v) + 1), env: true };
        child.PS1 = { ...BASE.PS1 }; // PS1 ni bash ~/.bashrc dan qayta o‘rnatadi
        next = [...stack, child];
      }
    } else if (c === "exit") {
      if (stack.length === 1) out.push("(bu eng tashqi shell — namoyishda yopilmaydi)");
      else {
        out.push("exit");
        next = stack.slice(0, -1);
      }
    }
    setStack(next);
    setLines((l) => [...l, { t: c, cmd: true, depth }, ...out.map((t) => ({ t, depth }))]);
  };

  const izoh = ACTIONS.find((a) => a.c === last)?.izoh;

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap gap-1.5">
        {ACTIONS.map((a) => (
          <motion.button
            key={a.c}
            whileTap={{ scale: 0.94 }}
            onClick={() => exec(a.c)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              a.c === last ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {a.c}
          </motion.button>
        ))}
        <button
          onClick={() => {
            setStack([BASE]);
            setLines([]);
            setLast(null);
          }}
          className="ml-auto rounded px-2 py-0.5 text-xs text-muted hover:text-ink"
        >
          Qaytadan
        </button>
      </div>
      <p className="mt-1.5 min-h-[1.25rem] text-xs text-muted">{izoh ?? "Tartib bilan sinab ko‘ring: foo=… → bash → echo $foo → exit → export foo → bash → echo $foo"}</p>

      <div className="mt-2 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div ref={term} className="h-60 overflow-y-auto rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
          {lines.map((l, i) => (
            <div key={i} className="whitespace-pre-wrap break-all">
              {l.cmd ? (
                <>
                  <span className="text-term-green">
                    {l.depth > 0 ? `(bola${l.depth > 1 ? "×" + l.depth : ""}) ` : ""}[me@linuxbox ~]$
                  </span>{" "}
                  {l.t}
                </>
              ) : (
                <span className="text-term-text/80">{l.t || " "}</span>
              )}
            </div>
          ))}
          <div>
            <span className="text-term-green">
              {stack.length > 1 ? `(bola${stack.length > 2 ? "×" + (stack.length - 1) : ""}) ` : ""}[me@linuxbox ~]$
            </span>{" "}
            <span className="cursor-blink inline-block w-2 bg-term-green">&nbsp;</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {stack.map((sh, d) => (
              <motion.div
                key={d}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={`rounded-md border p-2 ${d === stack.length - 1 ? "border-accent" : "border-line opacity-70"}`}
                style={{ marginLeft: `${d * 1.2}rem` }}
              >
                <p className="mb-1 text-xs font-semibold">
                  {d === 0 ? "Ota shell (bash)" : `Bola shell — ${d}-daraja`}{" "}
                  <span className="font-normal text-muted">{d === stack.length - 1 ? "· joriy" : ""}</span>
                </p>
                <div className="space-y-0.5 font-mono text-[0.7rem]">
                  {Object.entries(sh).map(([k, v]) => (
                    <motion.div key={k + v.v + v.env} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5">
                      <span
                        className={`w-12 shrink-0 rounded px-1 text-center text-[0.6rem] ${v.env ? "bg-accent-soft text-accent" : "bg-amber-soft text-amber"}`}
                      >
                        {v.env ? "muhit" : "shell"}
                      </span>
                      <span className="font-semibold">{k}</span>=<span className="truncate whitespace-pre text-muted">{/\s/.test(v.v) ? `"${v.v}"` : v.v}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <p className="text-[0.68rem] text-muted">
            <span className="rounded bg-accent-soft px-1 text-accent">muhit</span> — export qilingan, bola jarayonlarga o‘tadi ·{" "}
            <span className="rounded bg-amber-soft px-1 text-amber">shell</span> — faqat shu shellda
          </p>
        </div>
      </div>
    </div>
  );
}
