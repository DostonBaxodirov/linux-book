"use client";

import { motion } from "motion/react";
import { useState } from "react";

/**
 * 6-bob: standart oqimlar (0, 1, 2) va yo‘naltirish operatorlari.
 * Yo‘naltirishlar shell kabi chapdan o‘ngga qayta ishlanadi — shuning uchun
 * `> f 2>&1` va `2>&1 > f` turli natija beradi.
 */
const CMD = "ls -l /usr/bin /bin/usr";
const OUT = [
  "-rwxr-xr-x 1 root root  31316 2017-12-05 08:58 [",
  "-rwxr-xr-x 1 root root   8240 2017-12-09 13:39 411toppm",
  "-rwxr-xr-x 1 root root 111276 2017-11-26 14:27 a2p",
  "…",
];
const ERR = ["ls: cannot access '/bin/usr': No such file or directory"];

const PRESETS: { r: string; izoh: string }[] = [
  { r: "", izoh: "Yo‘naltirishsiz: natija ham, xato ham ekranga chiqadi." },
  { r: "> ls-output.txt", izoh: "Faqat stdout faylga ketdi. Xato (stderr) baribir ekranda." },
  { r: ">> ls-output.txt", izoh: "stdout faylning oxiriga qo‘shiladi — eski mazmun saqlanadi." },
  { r: "2> ls-error.txt", izoh: "Faqat stderr (2-deskriptor) faylga ketdi. Natija ekranda." },
  { r: "> ls-output.txt 2>&1", izoh: "Avval 1 → fayl, keyin 2 → “1 hozir qayerda bo‘lsa” = fayl. Ikkala oqim ham faylda." },
  { r: "2>&1 > ls-output.txt", izoh: "Tartib teskari! Avval 2 → “1 hozir qayerda” = ekran, keyin faqat 1 faylga o‘tadi. Xato ekranda qoldi." },
  { r: "&> ls-output.txt", izoh: "bash’ning qisqa yozuvi: stdout va stderr ikkalasi ham faylga." },
  { r: "2> /dev/null", izoh: "Xatolar “bit chelak”ka tashlandi — ular hech qayerda ko‘rinmaydi." },
];

type Target = { name: string; append?: boolean };

function apply(redir: string) {
  const fd: Target[] = [{ name: "klaviatura" }, { name: "ekran" }, { name: "ekran" }];
  const steps: string[] = [];
  const re = /(&>>|&>|2>>|2>&1|2>|>>|>|<)\s*(\S*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(redir))) {
    const [, op, arg] = m;
    if (op === "2>&1") {
      fd[2] = { ...fd[1] };
      steps.push(`2>&1 : 2 → ${fd[1].name}`);
      re.lastIndex = m.index + 4;
      continue;
    }
    if (!arg) continue;
    const t = { name: arg, append: op.includes(">>") };
    if (op === ">" || op === ">>") fd[1] = t;
    else if (op === "2>" || op === "2>>") fd[2] = t;
    else if (op === "&>" || op === "&>>") fd[1] = fd[2] = t;
    else if (op === "<") fd[0] = t;
    steps.push(`${op} ${arg} : ${op.startsWith("&") ? "1, 2" : op.startsWith("2") ? "2" : op === "<" ? "0" : "1"} → ${arg}`);
  }
  return { fd, steps };
}

const STREAMS = [
  { n: 0, nom: "stdin", rang: "text-info", bg: "bg-info" },
  { n: 1, nom: "stdout", rang: "text-accent", bg: "bg-accent" },
  { n: 2, nom: "stderr", rang: "text-danger", bg: "bg-danger" },
];

export default function RedirectLab() {
  const [redir, setRedir] = useState("> ls-output.txt 2>&1");
  const { fd, steps } = apply(redir);
  const preset = PRESETS.find((p) => p.r === redir.trim());

  const sinks = new Map<string, { lines: { t: string; err: boolean }[]; append: boolean }>();
  const push = (name: string, lines: string[], err: boolean, append = false) => {
    const s = sinks.get(name) ?? { lines: [], append: false };
    s.lines.push(...lines.map((t) => ({ t, err })));
    s.append ||= append;
    sinks.set(name, s);
  };
  sinks.set("ekran", { lines: [], append: false });
  // ls avval xatoni, so‘ng natijani chiqaradi
  push(fd[2].name, ERR, true, fd[2].append);
  push(fd[1].name, OUT, false, fd[1].append);

  return (
    <div className="not-prose p-4 font-sans">
      <label className="flex flex-wrap items-center gap-x-2 rounded-md bg-term px-3 py-2 font-mono text-sm text-term-text">
        <span className="shrink-0 text-term-green">[me@linuxbox ~]$</span>
        <span className="shrink-0">{CMD}</span>
        <input
          value={redir}
          onChange={(e) => setRedir(e.target.value)}
          spellCheck={false}
          aria-label="Yo‘naltirish"
          placeholder="(yo‘naltirish yo‘q)"
          className="min-w-[10rem] flex-1 bg-transparent text-amber caret-term-green outline-none placeholder:text-term-text/40"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.r || "none"}
            onClick={() => setRedir(p.r)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              p.r === redir.trim() ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {p.r || "(yo‘q)"}
          </button>
        ))}
      </div>

      {/* Oqimlar */}
      <div className="mt-4 space-y-2">
        {STREAMS.map((s) => {
          const t = fd[s.n];
          const isNull = t.name === "/dev/null";
          return (
            <div key={s.n} className="grid grid-cols-[6.5rem_1fr_9rem] items-center gap-2 sm:grid-cols-[7.5rem_1fr_11rem]">
              <div className={`font-mono text-xs font-bold ${s.rang}`}>
                {s.n} · {s.nom}
              </div>
              <div className="relative h-2 overflow-hidden rounded-full bg-surface-2">
                {s.n !== 0 && (
                  <motion.div
                    key={t.name}
                    className={`absolute inset-y-0 left-0 w-1/5 rounded-full ${s.bg}`}
                    initial={{ x: "-100%" }}
                    animate={{ x: "500%" }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "linear", delay: s.n * 0.3 }}
                  />
                )}
              </div>
              <motion.div
                key={t.name + s.n}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className={`truncate rounded border px-2 py-1 text-center font-mono text-xs ${
                  isNull
                    ? "border-line bg-surface-2 text-muted"
                    : t.name === "ekran" || t.name === "klaviatura"
                      ? "border-line bg-bg"
                      : "border-amber bg-amber-soft text-amber"
                }`}
              >
                {s.n === 0 ? "⌨ " : t.name === "ekran" ? "🖥 " : isNull ? "🕳 " : "📄 "}
                {t.name}
                {t.append ? " (+)" : ""}
              </motion.div>
            </div>
          );
        })}
      </div>

      {steps.length > 0 && (
        <div className="mt-3 rounded-md border border-line bg-bg px-3 py-1.5 font-mono text-[0.7rem] text-muted">
          {steps.map((s, i) => (
            <div key={i}>
              {i + 1}) {s}
            </div>
          ))}
        </div>
      )}

      {/* Natijalar */}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {[...sinks.entries()]
          .filter(([n]) => n !== "/dev/null")
          .map(([name, s]) => (
            <div key={name} className="overflow-hidden rounded-md border border-line">
              <div className="bg-surface-2 px-2 py-1 font-mono text-[0.68rem] font-semibold">
                {name === "ekran" ? "🖥 ekran" : `📄 ${name}${s.append ? " — oxiriga qo‘shildi" : ""}`}
              </div>
              <pre className="min-h-[3.5rem] overflow-x-auto bg-term px-2 py-1.5 font-mono text-[0.66rem] leading-relaxed text-term-text">
                {s.append && <div className="opacity-40">…(avvalgi mazmun)</div>}
                {s.lines.length === 0 ? (
                  <span className="opacity-40">(bo‘sh)</span>
                ) : (
                  s.lines.map((l, i) => (
                    <div key={i} className={l.err ? "text-[#ff8a7a]" : ""}>
                      {l.t}
                    </div>
                  ))
                )}
              </pre>
            </div>
          ))}
      </div>

      <p className="mt-3 min-h-[2.5rem] text-center text-xs text-muted">
        {preset ? preset.izoh : "O‘zingiz yozgan yo‘naltirish: oqimlar chapdan o‘ngga qayta ishlanadi."}
      </p>
    </div>
  );
}
