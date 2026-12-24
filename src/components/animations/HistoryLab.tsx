"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 8-bob: buyruqlar tarixi bilan ishlash.
 * 1) Ctrl-R — teskari inkremental qidiruv (Ctrl-R qayta bosilsa — eskiroq moslik,
 *    Enter — bajarish, Ctrl-J — qatorga nusxalash, Ctrl-G — bekor qilish).
 * 2) Tarix kengaytirish: !!, !raqam, !satr, !?satr.
 */

const HIST: [number, string][] = [
  [80, "cd /usr/bin"],
  [81, "ls -l | less"],
  [82, "cd"],
  [83, "mkdir playground"],
  [84, "cd playground"],
  [85, "cp /etc/passwd ."],
  [86, "ls -l /etc | grep conf"],
  [87, "cd"],
  [88, "ls -l /usr/bin > ls-output.txt"],
  [89, "less ls-output.txt"],
  [90, "ls /bin /usr/bin | sort | uniq | wc -l"],
  [91, "echo $((2 + 2))"],
  [92, "mkdir Photos"],
  [93, "cd Photos"],
  [94, "ls -ld /usr/bin/zip"],
  [95, "history | grep /usr/bin"],
];

type Mode = "search" | "bang";

const BANG: { t: string; izoh: string }[] = [
  { t: "!!", izoh: "Oxirgi buyruqni takrorlaydi (yuqoriga strelka + Enter bilan bir xil)." },
  { t: "!88", izoh: "Tarixning 88-qatorini takrorlaydi." },
  { t: "!less", izoh: "less bilan boshlangan eng oxirgi buyruq." },
  { t: "!ls", izoh: "Ehtiyot bo‘ling: siz 88-qatorni nazarda tutgan bo‘lishingiz mumkin, lekin “ls” bilan boshlangan eng oxirgi buyruq — 94-qator!" },
  { t: "!?uniq", izoh: "Ichida “uniq” bo‘lgan eng oxirgi buyruq." },
  { t: "!?usr/bin", izoh: "Ichida “usr/bin” bo‘lgan eng oxirgi buyruq — bu 95-qatordagi history ning o‘zi chiqdi, ehtimol kutganingiz emas." },
  { t: "!200", izoh: "Bunday raqamli qator yo‘q." },
];

function resolveBang(t: string): { n: number; cmd: string } | { err: string } {
  const last = HIST[HIST.length - 1];
  const rev = [...HIST].reverse();
  if (t === "!!") return { n: last[0], cmd: last[1] };
  let m = /^!(\d+)$/.exec(t);
  if (m) {
    const h = HIST.find(([n]) => n === parseInt(m![1], 10));
    return h ? { n: h[0], cmd: h[1] } : { err: `bash: ${t}: event not found` };
  }
  m = /^!\?(.+?)\??$/.exec(t);
  if (m) {
    const h = rev.find(([, c]) => c.includes(m![1]));
    return h ? { n: h[0], cmd: h[1] } : { err: `bash: ${t}: event not found` };
  }
  m = /^!(\S+)$/.exec(t);
  if (m) {
    const h = rev.find(([, c]) => c.startsWith(m![1]));
    return h ? { n: h[0], cmd: h[1] } : { err: `bash: ${t}: event not found` };
  }
  return { err: "Tarix kengaytirish ! belgisi bilan boshlanadi" };
}

export default function HistoryLab() {
  const [mode, setMode] = useState<Mode>("search");
  const [q, setQ] = useState("/usr/bin");
  const [nth, setNth] = useState(0);
  const [done, setDone] = useState<null | { how: "enter" | "copy" | "cancel"; cmd: string }>(null);
  const [bang, setBang] = useState("!88");

  const matches = q ? [...HIST].reverse().filter(([, c]) => c.includes(q)) : [];
  const cur = matches[Math.min(nth, matches.length - 1)];
  const failing = q !== "" && (matches.length === 0 || nth >= matches.length);

  const br = resolveBang(bang.trim());
  const sel = mode === "search" ? cur?.[0] : "n" in br ? br.n : undefined;

  return (
    <div className="not-prose p-4 font-sans">
      <div className="mb-3 flex gap-1 text-xs">
        {(
          [
            ["search", "Ctrl-R qidiruvi"],
            ["bang", "! — tarix kengaytirish"],
          ] as const
        ).map(([m, nom]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-full px-3 py-1 transition ${m === mode ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}
          >
            {nom}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="rounded-md border border-line bg-surface p-2">
          <p className="mb-1 font-mono text-[0.7rem] text-muted">$ history</p>
          <ol className="space-y-px font-mono text-[0.7rem]">
            {HIST.map(([n, c]) => {
              const on = n === sel;
              const hit = mode === "search" && q !== "" && c.includes(q);
              return (
                <motion.li
                  key={n}
                  initial={false}
                  animate={{ opacity: on ? 1 : hit ? 0.85 : 0.5, x: on ? 4 : 0 }}
                  className={`flex gap-2 rounded px-1 ${on ? "bg-accent-soft font-semibold text-accent" : ""}`}
                >
                  <span className="w-6 shrink-0 text-right text-muted">{n}</span>
                  <span className="truncate">{c}</span>
                </motion.li>
              );
            })}
          </ol>
          <p className="mt-1 text-[0.65rem] text-muted">↑ eski · yangi ↓ — qidiruv pastdan yuqoriga boradi</p>
        </div>

        {mode === "search" ? (
          <div>
            <label className="block text-xs text-muted">
              Qidiruv matni (Ctrl-R dan keyin yoziladi):
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setNth(0);
                  setDone(null);
                }}
                spellCheck={false}
                className="mt-1 w-full rounded border border-line bg-bg px-2 py-1 font-mono text-sm text-ink outline-none focus:border-accent"
              />
            </label>

            <div className="mt-2 rounded-md bg-term px-3 py-2 font-mono text-[0.78rem] text-term-text">
              {done ? (
                <p>
                  <span className="text-term-green">[me@linuxbox ~]$</span> {done.how === "cancel" ? "" : done.cmd}
                  {done.how === "copy" && <span className="ml-px inline-block w-2 bg-term-green">&nbsp;</span>}
                </p>
              ) : (
                <p className="whitespace-pre-wrap break-all">
                  <span className={failing ? "text-danger" : "text-term-green"}>
                    {failing ? "(failed reverse-i-search)" : "(reverse-i-search)"}`{q}&apos;:
                  </span>{" "}
                  {cur && !failing && <Hl s={cur[1]} q={q} />}
                </p>
              )}
              {done?.how === "enter" && <p className="text-term-text/60">… buyruq bajarildi</p>}
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              <Btn onClick={() => { setNth((n) => n + 1); setDone(null); }} k="Ctrl-R" t="eskiroq moslik" />
              <Btn onClick={() => cur && !failing && setDone({ how: "enter", cmd: cur[1] })} k="Enter" t="bajarish" />
              <Btn onClick={() => cur && !failing && setDone({ how: "copy", cmd: cur[1] })} k="Ctrl-J" t="qatorga nusxalash" />
              <Btn onClick={() => { setDone({ how: "cancel", cmd: "" }); setNth(0); }} k="Ctrl-G" t="bekor qilish" />
            </div>
            <p className="mt-2 text-xs text-muted">
              {done
                ? done.how === "copy"
                  ? "Buyruq satrga yuklandi — endi uni tahrirlab, keyin Enter bosishingiz mumkin."
                  : done.how === "cancel"
                    ? "Qidiruv bekor qilindi, bo‘sh taklif satriga qaytdik."
                    : "Topilgan buyruq darhol bajarildi."
                : q === ""
                  ? "Matn yozing — har bir yangi harf qidiruvni toraytiradi."
                  : failing
                    ? "Bundan eskiroq moslik yo‘q (bash bu holatda “failed” deb yozadi)."
                    : `Mosliklar: ${matches.length} ta · hozir ${Math.min(nth, matches.length - 1) + 1}-chisi (${cur?.[0]}-qator)`}
            </p>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap gap-1.5">
              {BANG.map((b) => (
                <button
                  key={b.t}
                  onClick={() => setBang(b.t)}
                  className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
                    b.t === bang ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
                  }`}
                >
                  {b.t}
                </button>
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2 rounded-md bg-term px-3 py-2 font-mono text-sm text-term-text">
              <span className="shrink-0 text-term-green">[me@linuxbox ~]$</span>
              <input
                value={bang}
                onChange={(e) => setBang(e.target.value)}
                spellCheck={false}
                aria-label="Tarix kengaytirish"
                className="min-w-0 flex-1 bg-transparent text-term-text caret-term-green outline-none"
              />
            </label>
            <AnimatePresence mode="wait">
              <motion.pre
                key={bang}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="mt-1 whitespace-pre-wrap rounded-md bg-term px-3 py-2 font-mono text-[0.75rem] text-term-text"
              >
                {"n" in br ? (
                  <>
                    <span className="text-term-text/60"># bash avval kengaytirilgan buyruqni ko‘rsatadi, keyin bajaradi:</span>
                    {"\n"}
                    <span className="text-amber">{br.cmd}</span>
                  </>
                ) : (
                  <span className="text-danger">{br.err}</span>
                )}
              </motion.pre>
            </AnimatePresence>
            <p className="mt-2 text-xs text-muted">{BANG.find((b) => b.t === bang)?.izoh ?? " "}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Hl({ s, q }: { s: string; q: string }) {
  const i = s.indexOf(q);
  if (i < 0) return <>{s}</>;
  return (
    <>
      {s.slice(0, i)}
      <span className="bg-amber text-term">{q}</span>
      {s.slice(i + q.length)}
    </>
  );
}

function Btn({ onClick, k, t }: { onClick: () => void; k: string; t: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className="flex items-center gap-1.5 rounded border border-line bg-surface px-2 py-1 transition hover:border-accent"
    >
      <kbd className="rounded border border-line bg-bg px-1 font-mono text-[0.65rem]">{k}</kbd>
      {t}
    </motion.button>
  );
}
