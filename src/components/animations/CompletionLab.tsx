"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";

/**
 * 8-bob: Tab bilan to‘ldirish simulyatori.
 * Fayl nomlari, buyruqlar (birinchi so‘z), o‘zgaruvchilar ($), foydalanuvchilar (~)
 * va xost nomlari (@) to‘ldiriladi. Bir ma’noli bo‘lmasa — umumiy prefiksgacha,
 * ikkinchi Tab esa variantlar ro‘yxatini ko‘rsatadi.
 */

const FILES = ["Desktop/", "Documents/", "ls-output.txt", "Music/", "Pictures/", "Public/", "Templates/", "Videos/"];
const COMMANDS = ["cal", "cat", "cd", "clear", "cp", "date", "df", "echo", "file", "free", "grep", "history", "less", "ls", "lsblk", "man", "mkdir", "mv", "rm", "rmdir", "script", "sort", "type", "uniq", "wc", "which"];
const VARS = ["HISTFILE", "HISTSIZE", "HOME", "HOSTNAME", "LANG", "PATH", "PWD", "SHELL", "USER"];
const USERS = ["me", "foo", "root"];
const HOSTS = ["linuxbox", "localhost"];

const PRESETS: { t: string; izoh: string }[] = [
  { t: "ls l", izoh: "l bilan faqat bitta nom boshlanadi — Tab uni to‘liq yozib beradi." },
  { t: "ls D", izoh: "D bilan ikkita nom boshlanadi — birinchi Tab hech narsa qilmaydi, ikkinchisi variantlarni ko‘rsatadi." },
  { t: "ls Do", izoh: "“Do” endi bir ma’noli — Documents/ to‘ldiriladi." },
  { t: "ls P", izoh: "Pictures va Public: umumiy qism faqat “P” — qo‘shimcha to‘ldiriladigan narsa yo‘q, ikkinchi Tab variantlarni ko‘rsatadi." },
  { t: "his", izoh: "Satrdagi birinchi so‘z — buyruq nomi to‘ldiriladi." },
  { t: "echo $HIS", izoh: "$ bilan boshlangan so‘z — o‘zgaruvchi nomi; umumiy prefiks $HIST gacha to‘ldiriladi." },
  { t: "cd ~ro", izoh: "~ bilan boshlangan so‘z — foydalanuvchi nomi." },
  { t: "echo me@lo", izoh: "@ dan keyin — /etc/hosts dagi xost nomlari." },
];

function commonPrefix(xs: string[]) {
  if (!xs.length) return "";
  let p = xs[0];
  for (const x of xs) while (!x.startsWith(p)) p = p.slice(0, -1);
  return p;
}

type Res = { line: string; list: string[] | null; msg: string; kind: string };

function complete(line: string, second: boolean): Res {
  const m = /(\S*)$/.exec(line)!;
  const word = m[1];
  const before = line.slice(0, line.length - word.length);
  const first = before.trim() === "";
  let kind = "fayl nomi";
  let prefix = "";
  let stem = word;
  let pool = FILES;
  let suffix = (c: string): string => (c.endsWith("/") ? "" : " ");
  if (word.startsWith("$")) {
    kind = "o‘zgaruvchi";
    prefix = "$";
    stem = word.slice(1);
    pool = VARS;
    suffix = () => " ";
  } else if (word.startsWith("~") && !word.includes("/")) {
    kind = "foydalanuvchi nomi";
    prefix = "~";
    stem = word.slice(1);
    pool = USERS;
    suffix = () => "/";
  } else if (word.includes("@")) {
    kind = "xost nomi";
    const at = word.lastIndexOf("@");
    prefix = word.slice(0, at + 1);
    stem = word.slice(at + 1);
    pool = HOSTS;
    suffix = () => " ";
  } else if (first) {
    kind = "buyruq";
    pool = COMMANDS;
    suffix = () => " ";
  }
  const hits = pool.filter((p) => p.startsWith(stem));
  if (hits.length === 0) return { line, list: null, msg: `Mos ${kind} yo‘q — terminal faqat “chiyillaydi”.`, kind };
  if (hits.length === 1)
    return { line: before + prefix + hits[0] + suffix(hits[0]), list: null, msg: `Bir ma’noli ${kind} — to‘liq to‘ldirildi.`, kind };
  const cp = commonPrefix(hits);
  if (cp.length > stem.length)
    return { line: before + prefix + cp, list: null, msg: `${hits.length} ta variant: umumiy qism “${cp}” gacha to‘ldirildi.`, kind };
  if (!second) return { line, list: null, msg: `${hits.length} ta variant — to‘ldirib bo‘lmaydi. Yana bir marta Tab bosing.`, kind };
  return { line, list: hits.map((h) => prefix + h), msg: "Ikkinchi Tab: barcha variantlar. Yana bir-ikki harf yozib, Tab ni qayta bosing.", kind };
}

export default function CompletionLab() {
  const [line, setLine] = useState("ls D");
  const [tabs, setTabs] = useState(0);
  const [res, setRes] = useState<Res | null>(null);
  const [history, setHistory] = useState<string[][]>([]);
  const inp = useRef<HTMLInputElement>(null);

  const pressTab = () => {
    const r = complete(line, tabs >= 1);
    setRes(r);
    if (r.list) setHistory((h) => [...h.slice(-1), [line, ...r.list!]]);
    if (r.line !== line) {
      setLine(r.line);
      setTabs(0);
    } else setTabs((t) => t + 1);
    inp.current?.focus();
  };

  const set = (t: string) => {
    setLine(t);
    setTabs(0);
    setRes(null);
    setHistory([]);
    inp.current?.focus();
  };

  const preset = PRESETS.find((p) => p.t === line);

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.t}
            onClick={() => set(p.t)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              p.t === line ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {p.t}
          </button>
        ))}
      </div>
      <p className="mt-1.5 min-h-[1.25rem] text-xs text-muted">{preset?.izoh ?? " "}</p>

      <div className="mt-2 rounded-md bg-term px-3 py-2 font-mono text-sm text-term-text">
        <p className="text-term-text/70">[me@linuxbox ~]$ ls</p>
        <p className="text-term-text/70">Desktop    ls-output.txt   Pictures   Templates     Videos</p>
        <p className="text-term-text/70">Documents  Music           Public</p>
        {history.map((h, i) => (
          <div key={i}>
            <p>
              <span className="text-term-green">[me@linuxbox ~]$</span> {h[0]}
            </p>
            <p className="text-term-text/80">{h.slice(1).join("   ")}</p>
          </div>
        ))}
        <label className="flex items-center gap-2">
          <span className="shrink-0 text-term-green">[me@linuxbox ~]$</span>
          <input
            ref={inp}
            value={line}
            onChange={(e) => {
              setLine(e.target.value);
              setTabs(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Tab") {
                e.preventDefault();
                pressTab();
              } else if (e.key === "Enter") e.preventDefault();
            }}
            spellCheck={false}
            aria-label="Buyruq satri (Tab — to‘ldirish)"
            className="min-w-0 flex-1 bg-transparent text-term-text caret-term-green outline-none"
          />
        </label>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={pressTab}
          className="rounded-md border border-accent bg-accent px-3 py-1 font-mono text-xs text-bg"
        >
          Tab ⇥
        </motion.button>
        <span className="text-xs text-muted">yoki maydonda Tab tugmasini bosing</span>
      </div>

      <AnimatePresence mode="wait">
        {res && (
          <motion.p
            key={res.msg + line}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="mt-2 rounded border border-line bg-surface px-2.5 py-1.5 text-xs"
          >
            <span className="mr-1.5 rounded bg-surface-2 px-1.5 py-0.5 text-[0.65rem] uppercase tracking-wide text-muted">{res.kind}</span>
            {res.msg}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
