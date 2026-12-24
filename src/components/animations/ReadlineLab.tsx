"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";

/**
 * 8-bob: Readline buyruq satri muharriri simulyatori.
 * Kursor harakati, matnni tahrirlash, kill-ring (kesish va qo‘yish).
 * Tugmalar orqali yoki maydonni tanlab klaviaturadan boshqariladi.
 */

type St = { line: string; cur: number; ring: string[]; lastKill: boolean; msg: string };

const START = "ls -l /usr/bin > ls-output.txt";

const isW = (c: string | undefined) => c !== undefined && /[A-Za-z0-9]/.test(c);

function fwdWord(s: string, i: number) {
  while (i < s.length && !isW(s[i])) i++;
  while (i < s.length && isW(s[i])) i++;
  return i;
}
function backWord(s: string, i: number) {
  while (i > 0 && !isW(s[i - 1])) i--;
  while (i > 0 && isW(s[i - 1])) i--;
  return i;
}

type Act = {
  k: string;
  guruh: "harakat" | "tahrir" | "kesish";
  izoh: string;
  run: (s: St) => St;
};

/** Matnni kesib, kill-ring ga qo‘shadi. Ketma-ket kesishlar bitta yozuvga birlashadi. */
function kill(s: St, from: number, to: number, backward: boolean, msg: string): St {
  if (from === to) return { ...s, msg: "Kesiladigan matn yo‘q" };
  const piece = s.line.slice(from, to);
  const ring = [...s.ring];
  if (s.lastKill && ring.length) ring[0] = backward ? piece + ring[0] : ring[0] + piece;
  else ring.unshift(piece);
  return {
    line: s.line.slice(0, from) + s.line.slice(to),
    cur: from,
    ring: ring.slice(0, 5),
    lastKill: true,
    msg: `${msg}: “${piece}” kill-ring ga tushdi`,
  };
}

const ACTS: Act[] = [
  { k: "Ctrl+A", guruh: "harakat", izoh: "Qator boshiga", run: (s) => ({ ...s, cur: 0 }) },
  { k: "Ctrl+E", guruh: "harakat", izoh: "Qator oxiriga", run: (s) => ({ ...s, cur: s.line.length }) },
  { k: "Ctrl+F", guruh: "harakat", izoh: "Bir belgi oldinga (→)", run: (s) => ({ ...s, cur: Math.min(s.cur + 1, s.line.length) }) },
  { k: "Ctrl+B", guruh: "harakat", izoh: "Bir belgi orqaga (←)", run: (s) => ({ ...s, cur: Math.max(s.cur - 1, 0) }) },
  { k: "Alt+F", guruh: "harakat", izoh: "Bir so‘z oldinga", run: (s) => ({ ...s, cur: fwdWord(s.line, s.cur) }) },
  { k: "Alt+B", guruh: "harakat", izoh: "Bir so‘z orqaga", run: (s) => ({ ...s, cur: backWord(s.line, s.cur) }) },
  { k: "Ctrl+L", guruh: "harakat", izoh: "Ekranni tozalash (clear)", run: (s) => ({ ...s, msg: "Ekran tozalandi — joriy qator yuqori chap burchakka ko‘chdi" }) },
  {
    k: "Ctrl+D",
    guruh: "tahrir",
    izoh: "Kursordagi belgini o‘chirish",
    run: (s) =>
      s.line === ""
        ? { ...s, msg: "Qator bo‘sh: Ctrl-D bu holatda EOF yuboradi va shell yopiladi!" }
        : s.cur >= s.line.length
          ? { ...s, msg: "Kursor qator oxirida — o‘chiriladigan belgi yo‘q" }
          : { ...s, line: s.line.slice(0, s.cur) + s.line.slice(s.cur + 1) },
  },
  {
    k: "Ctrl+T",
    guruh: "tahrir",
    izoh: "Ikki belgining o‘rnini almashtirish",
    run: (s) => {
      if (s.line.length < 2 || s.cur === 0) return { ...s, msg: "Almashtirish uchun kursordan oldin belgi kerak" };
      const c = s.cur >= s.line.length ? s.line.length - 1 : s.cur;
      const a = s.line.split("");
      [a[c - 1], a[c]] = [a[c], a[c - 1]];
      return { ...s, line: a.join(""), cur: c + 1 };
    },
  },
  {
    k: "Alt+T",
    guruh: "tahrir",
    izoh: "Ikki so‘zning o‘rnini almashtirish",
    run: (s) => {
      const L = s.line;
      const e2 = fwdWord(L, s.cur);
      const s2 = backWord(L, e2);
      const s1 = backWord(L, s2);
      const e1 = fwdWord(L, s1);
      if (s1 === s2 || e1 > s2) return { ...s, msg: "Almashtirish uchun ikkita so‘z kerak" };
      const line = L.slice(0, s1) + L.slice(s2, e2) + L.slice(e1, s2) + L.slice(s1, e1) + L.slice(e2);
      return { ...s, line, cur: e2 };
    },
  },
  {
    k: "Alt+L",
    guruh: "tahrir",
    izoh: "So‘z oxirigacha — kichik harf",
    run: (s) => {
      const e = fwdWord(s.line, s.cur);
      return { ...s, line: s.line.slice(0, s.cur) + s.line.slice(s.cur, e).toLowerCase() + s.line.slice(e), cur: e };
    },
  },
  {
    k: "Alt+U",
    guruh: "tahrir",
    izoh: "So‘z oxirigacha — katta harf",
    run: (s) => {
      const e = fwdWord(s.line, s.cur);
      return { ...s, line: s.line.slice(0, s.cur) + s.line.slice(s.cur, e).toUpperCase() + s.line.slice(e), cur: e };
    },
  },
  { k: "Ctrl+K", guruh: "kesish", izoh: "Qator oxirigacha kesish", run: (s) => kill(s, s.cur, s.line.length, false, "Ctrl-K") },
  { k: "Ctrl+U", guruh: "kesish", izoh: "Qator boshigacha kesish", run: (s) => kill(s, 0, s.cur, true, "Ctrl-U") },
  { k: "Alt+D", guruh: "kesish", izoh: "So‘z oxirigacha kesish", run: (s) => kill(s, s.cur, fwdWord(s.line, s.cur), false, "Alt-D") },
  {
    k: "Alt+Backspace",
    guruh: "kesish",
    izoh: "So‘z boshigacha kesish",
    run: (s) => kill(s, backWord(s.line, s.cur), s.cur, true, "Alt-Backspace"),
  },
  {
    k: "Ctrl+Y",
    guruh: "kesish",
    izoh: "Kill-ring dan qo‘yish",
    run: (s) =>
      s.ring.length === 0
        ? { ...s, msg: "Kill-ring bo‘sh — avval biror narsani kesing" }
        : {
            ...s,
            line: s.line.slice(0, s.cur) + s.ring[0] + s.line.slice(s.cur),
            cur: s.cur + s.ring[0].length,
            msg: `“${s.ring[0]}” kursor joyiga qo‘yildi`,
          },
  },
];

const GURUH_NOM = { harakat: "Kursor harakati (8.1-jadval)", tahrir: "Matnni o‘zgartirish (8.2-jadval)", kesish: "Kesish va qo‘yish (8.3-jadval)" };

function keyName(e: React.KeyboardEvent): string | null {
  if (e.key === "Backspace" && e.altKey) return "Alt+Backspace";
  if (e.ctrlKey && !e.altKey && e.key.length === 1) return "Ctrl+" + e.key.toUpperCase();
  if (e.altKey && !e.ctrlKey && e.code.startsWith("Key")) return "Alt+" + e.code.slice(3);
  return null;
}

export default function ReadlineLab() {
  const init: St = { line: START, cur: START.length, ring: [], lastKill: false, msg: "" };
  const [st, setSt] = useState<St>(init);
  const [last, setLast] = useState<{ k: string; n: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const apply = (k: string) => {
    const a = ACTS.find((x) => x.k === k);
    if (!a) return false;
    setSt((s) => {
      const r = a.run({ ...s, msg: "" });
      return { ...r, lastKill: a.guruh === "kesish" && k !== "Ctrl+Y" ? r.lastKill : false, msg: r.msg || a.izoh };
    });
    setLast((p) => ({ k, n: (p?.n ?? 0) + 1 }));
    return true;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const name = keyName(e);
    if (name && apply(name)) {
      e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "ArrowLeft") apply("Ctrl+B");
    else if (e.key === "ArrowRight") apply("Ctrl+F");
    else if (e.key === "Home") apply("Ctrl+A");
    else if (e.key === "End") apply("Ctrl+E");
    else if (e.key === "Backspace")
      setSt((s) =>
        s.cur === 0 ? s : { ...s, line: s.line.slice(0, s.cur - 1) + s.line.slice(s.cur), cur: s.cur - 1, lastKill: false },
      );
    else if (e.key.length === 1)
      setSt((s) => ({ ...s, line: s.line.slice(0, s.cur) + e.key + s.line.slice(s.cur), cur: s.cur + 1, lastKill: false }));
    else return;
    e.preventDefault();
  };

  const chars = [...st.line, " "];

  return (
    <div className="not-prose p-4 font-sans">
      <div
        ref={box}
        tabIndex={0}
        onKeyDown={onKey}
        aria-label="Buyruq satri muharriri: bu yerni tanlab klaviaturadan foydalaning"
        className="group cursor-text rounded-md bg-term px-3 py-3 font-mono text-sm text-term-text outline-none ring-accent focus:ring-2"
      >
        <div className="flex flex-wrap items-center">
          <span className="mr-2 text-term-green">[me@linuxbox ~]$</span>
          <span className="whitespace-pre-wrap break-all">
            {chars.map((c, i) => (
              <span key={i} className={i === st.cur ? "bg-term-green text-term" : ""}>
                {c}
              </span>
            ))}
          </span>
        </div>
        <p className="mt-2 text-[0.68rem] text-term-text/60 group-focus:hidden">
          Bu maydonni bosib, klaviaturadan ham yozishingiz mumkin (Ctrl-T, Ctrl-L kabi ba’zi tugmalarni brauzer o‘zi egallaydi — ular uchun pastdagi tugmalardan foydalaning).
        </p>
      </div>

      <div className="mt-2 flex min-h-[1.5rem] items-center gap-2 text-xs">
        <AnimatePresence mode="wait">
          {last && (
            <motion.span
              key={last.n}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-2"
            >
              <Klav k={last.k} on />
              <span className="text-muted">{st.msg}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {(["harakat", "tahrir", "kesish"] as const).map((g) => (
          <div key={g}>
            <p className="mb-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted">{GURUH_NOM[g]}</p>
            <div className="space-y-1">
              {ACTS.filter((a) => a.guruh === g).map((a) => (
                <button
                  key={a.k}
                  onClick={() => {
                    apply(a.k);
                    box.current?.focus();
                  }}
                  className="flex w-full items-center gap-2 rounded border border-line bg-surface px-2 py-1 text-left text-xs transition hover:border-accent"
                >
                  <Klav k={a.k} on={last?.k === a.k} />
                  <span>{a.izoh}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs">
        <span className="font-semibold">Kill-ring:</span>
        {st.ring.length === 0 && <span className="text-muted">bo‘sh</span>}
        <AnimatePresence initial={false}>
          {st.ring.map((r, i) => (
            <motion.code
              key={r + i}
              layout="position"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: i === 0 ? 1 : 0.55, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`whitespace-pre rounded px-1.5 py-0.5 font-mono ${i === 0 ? "bg-accent-soft text-accent" : "bg-surface-2"}`}
            >
              {r}
            </motion.code>
          ))}
        </AnimatePresence>
        <button
          onClick={() => {
            setSt(init);
            setLast(null);
          }}
          className="ml-auto rounded border border-line px-2 py-0.5 hover:border-accent"
        >
          Qaytadan
        </button>
      </div>
    </div>
  );
}

function Klav({ k, on }: { k: string; on?: boolean }) {
  return (
    <span className="flex shrink-0 gap-0.5">
      {k.split("+").map((p) => (
        <kbd
          key={p}
          className={`rounded border px-1 py-px font-mono text-[0.65rem] ${
            on ? "border-accent bg-accent text-bg" : "border-line bg-bg text-ink"
          }`}
        >
          {p}
        </kbd>
      ))}
    </span>
  );
}
