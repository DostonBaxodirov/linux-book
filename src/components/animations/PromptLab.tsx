"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { applySgr, attrStyle, DEFAULT_ATTR, describeCsi, type Attr } from "./ansi";

/**
 * 13-bob: PS1 konstruktori.
 * 1) shell qo‘shtirnoqlarni qayta ishlaydi (echo $PS1 natijasi);
 * 2) bash prompt ekranlash kodlarini kengaytiradi (\u, \h, \W, \t, \$, \[ \], \033 …);
 * 3) terminal emulyatori olingan baytlarni talqin qiladi (ANSI ranglar, kursor harakati, sarlavha, qo‘ng‘iroq).
 */

type Q = '"' | "'";
type Preset = { nom: string; q: Q; v: string };

const PRESETS: Preset[] = [
  { nom: "Sukut bo‘yicha", q: "'", v: "[\\u@\\h \\W]\\$ " },
  { nom: "Bo‘sh", q: '"', v: "" },
  { nom: "Minimal", q: '"', v: "\\$ " },
  { nom: "Qo‘ng‘iroq", q: '"', v: "\\[\\a\\]\\$ " },
  { nom: "Vaqt va xost", q: '"', v: "\\A \\h \\$ " },
  { nom: "<…>", q: '"', v: "<\\u@\\h \\W>\\$ " },
  { nom: "Qizil", q: '"', v: "\\[\\033[0;31m\\]<\\u@\\h \\W>\\$ " },
  { nom: "Qizil + tiklash", q: '"', v: "\\[\\033[0;31m\\]<\\u@\\h \\W>\\$\\[\\033[0m\\] " },
  { nom: "Qizil fon", q: '"', v: "\\[\\033[0;41m\\]<\\u@\\h \\W>\\$\\[\\033[0m\\] " },
  { nom: "Soatli panel", q: '"', v: "\\[\\033[s\\033[0;0H\\033[0;41m\\033[K\\033[1;33m\\t\\033[0m\\033[u\\]<\\u@\\h \\W>\\$ " },
  { nom: "Ubuntu", q: "'", v: "\\[\\e]0;\\u@\\h: \\w\\a\\]${debian_chroot:+($debian_chroot)}\\[\\033[01;32m\\]\\u@\\h\\[\\033[00m\\]:\\[\\033[01;34m\\]\\w\\[\\033[00m\\]\\$ " },
  { nom: "Xato: \\[ \\] siz", q: '"', v: "\\033[0;32m\\u@\\h\\033[0m:\\w\\$ " },
];

const DIRS = ["/home/me", "/home/me/Documents", "/usr/bin", "/etc"];

/* --- 1. qo‘shtirnoqlarni qayta ishlash --- */
function unquote(v: string, q: Q): string {
  if (q === "'") return v;
  return v.replace(/\\([$`"\\])/g, "$1");
}

/* --- 2. bash prompt kengaytirish --- */
type Ctx = { root: boolean; dir: string; now: Date; n: number };
type Exp = { out: string; leak: boolean };

const pad = (x: number) => String(x).padStart(2, "0");

function expandPrompt(ps1: string, ctx: Ctx): Exp {
  const user = ctx.root ? "root" : "me";
  const home = ctx.root ? "/root" : "/home/me";
  const dir = ctx.root && ctx.dir === "/home/me" ? "/root" : ctx.dir;
  const w = dir === home ? "~" : dir.startsWith(home + "/") ? "~" + dir.slice(home.length) : dir;
  const W = dir === home ? "~" : dir.split("/").pop() || "/";
  const d = ctx.now;
  const h12 = d.getHours() % 12 || 12;
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let out = "";
  let inNp = false;
  let leak = false;
  const vars: Record<string, string> = { USER: user, HOME: home, PWD: dir, HOSTNAME: "linuxbox", SHELL: "/bin/bash" };
  for (let i = 0; i < ps1.length; i++) {
    const ch = ps1[i];
    if (ch === "$" && ps1[i + 1] === "{") {
      const end = ps1.indexOf("}", i);
      if (end > 0) {
        i = end;
        continue;
      }
    }
    if (ch === "$" && /[A-Za-z_]/.test(ps1[i + 1] ?? "")) {
      const m = ps1.slice(i + 1).match(/^[A-Za-z_]\w*/)!;
      out += vars[m[0]] ?? "";
      i += m[0].length;
      continue;
    }
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const c = ps1[++i];
    if (c === undefined) {
      out += "\\";
      break;
    }
    if (/[0-7]/.test(c)) {
      const m = ps1.slice(i).match(/^[0-7]{1,3}/)!;
      const code = String.fromCharCode(parseInt(m[0], 8));
      if (!inNp && (code === "\x1b" || code === "\x07")) leak = true;
      out += code;
      i += m[0].length - 1;
      continue;
    }
    switch (c) {
      case "a":
        if (!inNp) leak = true;
        out += "\x07";
        break;
      case "e":
        if (!inNp) leak = true;
        out += "\x1b";
        break;
      case "n":
        out += "\n";
        break;
      case "r":
        out += "\r";
        break;
      case "u":
        out += user;
        break;
      case "h":
        out += "linuxbox";
        break;
      case "H":
        out += "linuxbox.localdomain";
        break;
      case "w":
        out += w;
        break;
      case "W":
        out += W;
        break;
      case "d":
        out += `${days[d.getDay()]} ${mons[d.getMonth()]} ${pad(d.getDate())}`;
        break;
      case "t":
        out += `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        break;
      case "T":
        out += `${pad(h12)}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        break;
      case "@":
        out += `${pad(h12)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`;
        break;
      case "A":
        out += `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        break;
      case "j":
        out += "0";
        break;
      case "l":
        out += "0";
        break;
      case "s":
        out += "bash";
        break;
      case "v":
        out += "5.2";
        break;
      case "V":
        out += "5.2.21";
        break;
      case "!":
        out += String(501 + ctx.n);
        break;
      case "#":
        out += String(1 + ctx.n);
        break;
      case "$":
        out += ctx.root ? "#" : "$";
        break;
      case "\\":
        out += "\\";
        break;
      case "[":
        inNp = true;
        break;
      case "]":
        inNp = false;
        break;
      default:
        out += "\\" + c;
    }
  }
  return { out, leak };
}

/* --- 3. terminal emulyatori --- */
const ROWS = 9;
const COLS = 64;
type Cell = { ch: string; a: Attr };
type Screen = { grid: Cell[][]; r: number; c: number; a: Attr; saved: { r: number; c: number }; title: string; bell: boolean };

const blank = (a: Attr = DEFAULT_ATTR): Cell => ({ ch: " ", a });
const blankRow = (a?: Attr) => Array.from({ length: COLS }, () => blank(a));

function newScreen(): Screen {
  return { grid: Array.from({ length: ROWS }, () => blankRow()), r: 0, c: 0, a: { ...DEFAULT_ATTR }, saved: { r: 0, c: 0 }, title: "", bell: false };
}

function feed(s: Screen, data: string) {
  const lf = () => {
    s.c = 0;
    s.r++;
    if (s.r >= ROWS) {
      s.grid.shift();
      s.grid.push(blankRow());
      s.r = ROWS - 1;
      s.saved = { r: Math.max(0, s.saved.r - 1), c: s.saved.c };
    }
  };
  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    if (ch === "\x1b") {
      if (data[i + 1] === "[") {
        const m = data.slice(i + 2).match(/^([\d;]*)([A-Za-z])/);
        if (!m) continue;
        i += 1 + m[0].length;
        const nums = m[1] === "" ? [] : m[1].split(";").map((x) => parseInt(x || "0"));
        const n = nums[0] || 1;
        switch (m[2]) {
          case "m":
            s.a = applySgr(s.a, nums);
            break;
          case "H":
          case "f":
            s.r = Math.min(ROWS - 1, Math.max(0, (nums[0] || 1) - 1));
            s.c = Math.min(COLS - 1, Math.max(0, (nums[1] || 1) - 1));
            break;
          case "A":
            s.r = Math.max(0, s.r - n);
            break;
          case "B":
            s.r = Math.min(ROWS - 1, s.r + n);
            break;
          case "C":
            s.c = Math.min(COLS - 1, s.c + n);
            break;
          case "D":
            s.c = Math.max(0, s.c - n);
            break;
          case "J":
            if (nums[0] === 2) {
              s.grid = Array.from({ length: ROWS }, () => blankRow());
              s.r = 0;
              s.c = 0;
            }
            break;
          case "K":
            for (let k = s.c; k < COLS; k++) s.grid[s.r][k] = blank({ ...DEFAULT_ATTR, bg: s.a.bg });
            break;
          case "s":
            s.saved = { r: s.r, c: s.c };
            break;
          case "u":
            s.r = s.saved.r;
            s.c = s.saved.c;
            break;
        }
        continue;
      }
      if (data[i + 1] === "]") {
        const end = data.indexOf("\x07", i);
        const body = data.slice(i + 2, end < 0 ? undefined : end);
        const m = body.match(/^[02];(.*)$/);
        if (m) s.title = m[1];
        i = end < 0 ? data.length : end;
        continue;
      }
      continue;
    }
    if (ch === "\x07") {
      s.bell = true;
      continue;
    }
    if (ch === "\n") {
      lf();
      continue;
    }
    if (ch === "\r") {
      s.c = 0;
      continue;
    }
    if (s.c >= COLS) lf();
    s.grid[s.r][s.c] = { ch, a: { ...s.a } };
    s.c++;
  }
}

function sameAttr(a: Attr, b: Attr) {
  return a.fg === b.fg && a.bg === b.bg && a.bold === b.bold && a.ul === b.ul && a.blink === b.blink && a.inv === b.inv;
}

/* --- PS1 bo‘laklarini tushuntirish --- */
type Chip = { src: string; izoh: string; np?: boolean };
const SIMPLE: Record<string, string> = {
  a: "qo‘ng‘iroq (beep)",
  d: "sana",
  h: "xost nomi",
  H: "to‘liq xost nomi",
  j: "ishlar soni",
  l: "terminal qurilmasi",
  n: "yangi qator",
  r: "karetka qaytishi",
  s: "shell nomi",
  t: "vaqt (24 soat, s:d:s)",
  T: "vaqt (12 soat)",
  "@": "vaqt (AM/PM)",
  A: "vaqt (24 soat, s:d)",
  u: "foydalanuvchi",
  v: "bash versiyasi",
  V: "bash versiyasi va relizi",
  w: "joriy katalog (to‘liq)",
  W: "joriy katalogning oxirgi qismi",
  "!": "tarixdagi raqami",
  "#": "seansdagi buyruq raqami",
  $: "$ yoki root uchun #",
  "[": "bosilmaydigan belgilar boshi",
  "]": "bosilmaydigan belgilar oxiri",
};

function chips(ps1: string): Chip[] {
  const res: Chip[] = [];
  const re = /\\(?:033|e)\[([\d;]*)([A-Za-z])|\\(?:033|e)\]0;|\\[a-zA-Z@!#$[\]]|\$\{[^}]*\}|\$[A-Za-z_]\w*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(ps1))) {
    const t = m[0];
    if (m[2]) res.push({ src: t, izoh: describeCsi(m[1], m[2]), np: true });
    else if (t.endsWith("]0;")) res.push({ src: t, izoh: "oyna sarlavhasini o‘rnatish (\\a gacha)", np: true });
    else if (t.startsWith("${")) res.push({ src: t, izoh: "parametr kengaytirish (bu yerda bo‘sh)" });
    else if (t.startsWith("$")) res.push({ src: t, izoh: "o‘zgaruvchi qiymati" });
    else res.push({ src: t, izoh: SIMPLE[t[1]] ?? "noma’lum kod" });
  }
  return res;
}

/* --- komponent --- */
export default function PromptLab() {
  const [q, setQ] = useState<Q>(PRESETS[0].q);
  const [v, setV] = useState(PRESETS[0].v);
  const [root, setRoot] = useState(false);
  const [dir, setDir] = useState(DIRS[0]);
  const [n, setN] = useState(0);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const clock = now ?? new Date(2018, 4, 26, 17, 33, 0);
  const ps1 = unquote(v, q);
  const quoteBroken = q === "'" ? v.includes("'") : /(^|[^\\])"/.test(v);

  // ekran: avval biroz tarix, so‘ng n ta bajarilgan buyruq va oxirgi prompt
  const scr = newScreen();
  feed(scr, `[me@linuxbox ~]$ PS1=${q}${v}${q}\n`);
  let leak = false;
  for (let k = 0; k <= n; k++) {
    const e = expandPrompt(ps1, { root, dir, now: clock, n: k });
    leak ||= e.leak;
    scr.bell = false;
    feed(scr, e.out);
    if (k < n) feed(scr, "echo hello\nhello\n");
  }
  const cur = { r: scr.r, c: scr.c };
  const list = chips(ps1);

  return (
    <div className="not-prose p-4 font-sans">
      {/* tayyor namunalar */}
      <div className="mb-2 flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.nom}
            onClick={() => {
              setQ(p.q);
              setV(p.v);
              setN(0);
            }}
            className={`rounded border px-2 py-0.5 text-xs transition ${p.v === v && p.q === q ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface hover:border-accent"}`}
          >
            {p.nom}
          </button>
        ))}
      </div>

      {/* PS1 kiritish */}
      <div className="flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1.5 font-mono text-xs">
        <span className="text-muted">PS1=</span>
        <button onClick={() => setQ(q === '"' ? "'" : '"')} title="qo‘shtirnoq turini almashtirish" className="rounded bg-surface-2 px-1 text-amber">
          {q}
        </button>
        <input
          value={v}
          onChange={(e) => {
            setV(e.target.value);
            setN(0);
          }}
          spellCheck={false}
          aria-label="PS1 qiymati"
          className="min-w-0 flex-1 bg-transparent outline-none"
        />
        <span className="text-amber">{q}</span>
      </div>
      <div className="mt-1 font-mono text-[0.7rem] text-muted">
        echo $PS1 → <span className="whitespace-pre text-ink">{ps1 || "(bo‘sh)"}</span>
        {quoteBroken && <span className="ml-2 text-danger">qo‘shtirnoq yopilib qoladi!</span>}
      </div>

      {/* sozlamalar */}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={root} onChange={(e) => setRoot(e.target.checked)} /> superfoydalanuvchi (root)
        </label>
        <select value={dir} onChange={(e) => setDir(e.target.value)} className="rounded border border-line bg-surface px-1 py-0.5 font-mono">
          {DIRS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setN((x) => Math.min(x + 1, 12))} className="rounded border border-line bg-surface px-2 py-0.5 font-mono hover:border-accent">
          echo hello ⏎
        </motion.button>
        <button onClick={() => setN(0)} className="text-muted hover:text-ink">
          tozalash
        </button>
      </div>

      {/* terminal oynasi */}
      <div className="relative mt-2 overflow-hidden rounded-md border border-line">
        <div className="flex items-center gap-1.5 bg-surface-2 px-2 py-1 text-[0.7rem] text-muted">
          <span className="h-2 w-2 rounded-full bg-danger/70" />
          <span className="h-2 w-2 rounded-full bg-amber/70" />
          <span className="h-2 w-2 rounded-full bg-accent/70" />
          <span className="ml-2 truncate font-mono">{scr.title || "Terminal"}</span>
        </div>
        <div className="overflow-x-auto bg-term px-2 py-1.5 font-mono text-[0.72rem] leading-[1.45] text-term-text">
          {scr.grid.map((row, ri) => {
            const segs: { t: string; a: Attr; cur?: boolean }[] = [];
            row.forEach((cell, ci) => {
              const isCur = ri === cur.r && ci === cur.c;
              const last = segs[segs.length - 1];
              if (!isCur && last && !last.cur && sameAttr(last.a, cell.a)) last.t += cell.ch;
              else segs.push({ t: cell.ch, a: cell.a, cur: isCur });
            });
            return (
              <div key={ri} className="min-w-max whitespace-pre">
                {segs.map((sg, i) =>
                  sg.cur ? (
                    <span key={i} className="cursor-blink bg-term-green text-term">
                      {sg.t}
                    </span>
                  ) : (
                    <span key={i} style={attrStyle(sg.a)} className={sg.a.blink ? "cursor-blink" : undefined}>
                      {sg.t}
                    </span>
                  ),
                )}
              </div>
            );
          })}
        </div>
        {scr.bell && (
          <motion.div key={`bell${n}${v}`} initial={{ opacity: 0.45 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pointer-events-none absolute inset-0 bg-amber" />
        )}
        {scr.bell && <div className="absolute right-2 top-7 rounded bg-amber/90 px-1.5 text-[0.65rem] text-term">🔔 beep</div>}
      </div>

      {leak && (
        <p className="mt-2 rounded border border-danger/40 bg-danger-soft px-2 py-1 text-xs text-danger">
          Bosilmaydigan boshqaruv belgilari (\033, \e, \a) <code className="font-mono">\[ … \]</code> ichiga olinmagan: bash ularni ham prompt uzunligiga qo‘shib hisoblaydi va uzun buyruqlarni tahrirlashda kursor noto‘g‘ri joyga tushadi.
        </p>
      )}

      {/* bo‘laklar */}
      {list.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {list.map((c, i) => (
            <span key={i} className={`rounded border px-1.5 py-0.5 text-[0.68rem] ${c.np ? "border-info/40 bg-info-soft" : "border-line bg-surface"}`}>
              <code className="font-mono text-ink">{c.src}</code> <span className="text-muted">— {c.izoh}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
