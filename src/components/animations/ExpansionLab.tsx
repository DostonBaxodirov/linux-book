"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";

/**
 * 7-bob: shell buyruq satrini qanday o‘zgartirishini bosqichma-bosqich
 * ko‘rsatuvchi laboratoriya. Kichik bash simulyatori: tokenlash →
 * qavsli kengaytirish → tilda → parametr/arifmetik/buyruq almashtirish →
 * so‘zlarni bo‘lish → yo‘l nomi kengaytirish → qo‘shtirnoqlarni olib tashlash.
 */

/* ───────────────────────── Muhit ───────────────────────── */

const HOME = "/home/me";

const ENV: Record<string, string> = {
  USER: "me",
  HOME,
  PWD: HOME,
  SHELL: "/bin/bash",
  LANG: "en_US.UTF-8",
  PATH: "/usr/local/bin:/usr/bin:/bin",
};

const FS: Record<string, string[]> = {
  "/": ["bin", "etc", "home", "tmp", "usr", "var"],
  "/home": ["foo", "me"],
  "/home/foo": [],
  "/home/me": [
    ".bash_history",
    ".bashrc",
    ".profile",
    "Desktop",
    "Documents",
    "Music",
    "Pictures",
    "Public",
    "Templates",
    "Videos",
    "ls-output.txt",
  ],
  "/home/me/Desktop": [],
  "/home/me/Documents": [],
  "/home/me/Music": [],
  "/home/me/Pictures": [],
  "/home/me/Public": [],
  "/home/me/Templates": [],
  "/home/me/Videos": [],
  "/usr": ["bin", "include", "kerberos", "lib", "local"],
  "/usr/kerberos": ["bin", "share"],
  "/usr/kerberos/share": [],
  "/usr/local": ["bin", "share"],
  "/usr/local/share": [],
  "/usr/bin": ["bunzip2", "bzip2", "cal", "cat", "file", "gunzip", "gzip", "less", "zip"],
  "/bin": ["bash", "cp", "echo", "ls", "mv", "rm"],
};

const CAL = [
  "   February 2020",
  "Su Mo Tu We Th Fr Sa",
  "                   1",
  " 2  3  4  5  6  7  8",
  " 9 10 11 12 13 14 15",
  "16 17 18 19 20 21 22",
  "23 24 25 26 27 28 29",
].join("\n");

/* ───────────────────────── Model ───────────────────────── */

/** q: 0 — qo‘shtirnoqsiz, 1 — "..." ichida, 2 — '...' yoki \ bilan himoyalangan. x — kengaytirish natijasi. */
type Ch = { k: "c"; c: string; q: 0 | 1 | 2; x?: boolean };
type Sub = { k: "s"; kind: "var" | "arith" | "cmd"; body: string; raw: string; q: 0 | 1 };
type Part = Ch | Sub;
type Word = { parts: Part[]; raw: string; quoted: boolean };

class ShellError extends Error {}

/* ───────────────────────── Tokenlash ───────────────────────── */

/** `s[i]` dagi ochuvchi qavsga mos yopuvchi qavs indeksini topadi. */
function matchParen(s: string, i: number): number {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "(") depth++;
    else if (s[j] === ")") {
      depth--;
      if (depth === 0) return j;
    }
  }
  throw new ShellError("Qavs yopilmagan: “)” yetishmayapti");
}

const ANSI: Record<string, string> = { a: "\u0007", b: "\b", n: "\n", r: "\r", t: "\t", "\\": "\\", "'": "'", e: "\u001b" };

/** `$`, `$(...)`, `$((...))`, `${...}` ni o‘qiydi. Qaytaradi: [qism, keyingi indeks] yoki null. */
function readDollar(s: string, i: number, q: 0 | 1): [Part, number] | null {
  const n = s[i + 1];
  if (n === "(" && s[i + 2] === "(") {
    const end = matchParen(s, i + 1);
    const inner = s.slice(i + 3, end - 1);
    if (s[end - 1] !== ")") throw new ShellError("Arifmetik ifoda “))” bilan yopilishi kerak");
    return [{ k: "s", kind: "arith", body: inner, raw: s.slice(i, end + 1), q }, end + 1];
  }
  if (n === "(") {
    const end = matchParen(s, i + 1);
    return [{ k: "s", kind: "cmd", body: s.slice(i + 2, end), raw: s.slice(i, end + 1), q }, end + 1];
  }
  if (n === "{") {
    const end = s.indexOf("}", i + 2);
    if (end === -1) throw new ShellError("“${” yopilmagan");
    return [{ k: "s", kind: "var", body: s.slice(i + 2, end), raw: s.slice(i, end + 1), q }, end + 1];
  }
  if (n !== undefined && /[0-9]/.test(n)) {
    return [{ k: "s", kind: "var", body: n, raw: s.slice(i, i + 2), q }, i + 2];
  }
  const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i + 1));
  if (m) return [{ k: "s", kind: "var", body: m[0], raw: "$" + m[0], q }, i + 1 + m[0].length];
  return null;
}

function tokenize(s: string): Word[] {
  const words: Word[] = [];
  let parts: Part[] = [];
  let start = -1;
  let quoted = false;
  const flush = (end: number) => {
    if (start >= 0) words.push({ parts, raw: s.slice(start, end), quoted });
    parts = [];
    start = -1;
    quoted = false;
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      flush(i);
      i++;
      continue;
    }
    if (start < 0) start = i;
    if (c === "\\") {
      if (i + 1 < s.length) parts.push({ k: "c", c: s[i + 1], q: 2 });
      quoted = true;
      i += 2;
    } else if (c === "'") {
      const end = s.indexOf("'", i + 1);
      if (end === -1) throw new ShellError("Yagona qo‘shtirnoq (') yopilmagan — bash bunday holatda “>” bilan davomini kutadi");
      for (const ch of s.slice(i + 1, end)) parts.push({ k: "c", c: ch, q: 2 });
      quoted = true;
      i = end + 1;
    } else if (c === "$" && s[i + 1] === "'") {
      let j = i + 2;
      while (j < s.length && s[j] !== "'") {
        if (s[j] === "\\" && j + 1 < s.length) {
          parts.push({ k: "c", c: ANSI[s[j + 1]] ?? "\\" + s[j + 1], q: 2 });
          j += 2;
        } else {
          parts.push({ k: "c", c: s[j], q: 2 });
          j++;
        }
      }
      if (j >= s.length) throw new ShellError("$'...' yopilmagan");
      quoted = true;
      i = j + 1;
    } else if (c === '"') {
      let j = i + 1;
      quoted = true;
      while (j < s.length && s[j] !== '"') {
        const d = s[j];
        if (d === "\\" && j + 1 < s.length && "$`\"\\".includes(s[j + 1])) {
          parts.push({ k: "c", c: s[j + 1], q: 2 });
          j += 2;
        } else if (d === "$") {
          const r = readDollar(s, j, 1);
          if (r) {
            parts.push(r[0]);
            j = r[1];
          } else {
            parts.push({ k: "c", c: d, q: 1 });
            j++;
          }
        } else if (d === "`") {
          const end = s.indexOf("`", j + 1);
          if (end === -1) throw new ShellError("Teskari apostrof (`) yopilmagan");
          parts.push({ k: "s", kind: "cmd", body: s.slice(j + 1, end), raw: s.slice(j, end + 1), q: 1 });
          j = end + 1;
        } else {
          parts.push({ k: "c", c: d, q: 1 });
          j++;
        }
      }
      if (j >= s.length) throw new ShellError("Qo‘sh qo‘shtirnoq (\") yopilmagan — bash bunday holatda “>” bilan davomini kutadi");
      i = j + 1;
    } else if (c === "$") {
      const r = readDollar(s, i, 0);
      if (r) {
        parts.push(r[0]);
        i = r[1];
      } else {
        parts.push({ k: "c", c, q: 0 });
        i++;
      }
    } else if (c === "`") {
      const end = s.indexOf("`", i + 1);
      if (end === -1) throw new ShellError("Teskari apostrof (`) yopilmagan");
      parts.push({ k: "s", kind: "cmd", body: s.slice(i + 1, end), raw: s.slice(i, end + 1), q: 0 });
      i = end + 1;
    } else {
      parts.push({ k: "c", c, q: 0 });
      i++;
    }
  }
  flush(s.length);
  return words;
}

/* ───────────────────────── 1. Qavsli kengaytirish ───────────────────────── */

const isOpen = (p: Part | undefined, prev: Part | undefined) =>
  p?.k === "c" && p.q === 0 && p.c === "{" && !(prev?.k === "c" && prev.c === "$");
const isCh = (p: Part | undefined, c: string) => p?.k === "c" && p.q === 0 && p.c === c;

function seqItems(content: Part[]): Part[][] | null {
  if (content.some((p) => p.k !== "c" || p.q !== 0)) return null;
  const s = content.map((p) => (p as Ch).c).join("");
  const num = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(s);
  const chr = /^([A-Za-z])\.\.([A-Za-z])(?:\.\.(-?\d+))?$/.exec(s);
  const out: string[] = [];
  if (num) {
    const a = parseInt(num[1], 10);
    const b = parseInt(num[2], 10);
    const step = Math.abs(parseInt(num[3] ?? "1", 10)) || 1;
    const pad = /^-?0\d/.test(num[1]) || /^-?0\d/.test(num[2]) ? Math.max(num[1].length, num[2].length) : 0;
    const dir = a <= b ? 1 : -1;
    for (let v = a; dir > 0 ? v <= b : v >= b; v += dir * step) {
      if (out.length > 400) break;
      const abs = String(Math.abs(v)).padStart(pad - (v < 0 ? 1 : 0), "0");
      out.push((v < 0 ? "-" : "") + abs);
    }
  } else if (chr) {
    const a = chr[1].charCodeAt(0);
    const b = chr[2].charCodeAt(0);
    const step = Math.abs(parseInt(chr[3] ?? "1", 10)) || 1;
    const dir = a <= b ? 1 : -1;
    for (let v = a; dir > 0 ? v <= b : v >= b; v += dir * step) out.push(String.fromCharCode(v));
  } else return null;
  return out.map((t) => [...t].map((c) => ({ k: "c", c, q: 0 }) as Ch));
}

function braceExpand(parts: Part[], from = 0): Part[][] {
  for (let i = from; i < parts.length; i++) {
    if (!isOpen(parts[i], parts[i - 1])) continue;
    let depth = 0;
    let j = i;
    const commas: number[] = [];
    for (; j < parts.length; j++) {
      if (isOpen(parts[j], parts[j - 1])) depth++;
      else if (isCh(parts[j], "}")) {
        depth--;
        if (depth === 0) break;
      } else if (depth === 1 && isCh(parts[j], ",")) commas.push(j);
    }
    if (j >= parts.length) return [parts];
    const content = parts.slice(i + 1, j);
    let alts: Part[][] | null = null;
    if (commas.length) {
      alts = [];
      let s = i + 1;
      for (const c of [...commas, j]) {
        alts.push(parts.slice(s, c));
        s = c + 1;
      }
    } else alts = seqItems(content);
    if (!alts) continue;
    const pre = parts.slice(0, i);
    const post = parts.slice(j + 1);
    const res: Part[][] = [];
    for (const a of alts) {
      for (const e of braceExpand([...pre, ...a, ...post], 0)) {
        res.push(e);
        if (res.length > 600) return res;
      }
    }
    return res;
  }
  return [parts];
}

/* ───────────────────────── 2. Tilda ───────────────────────── */

function tildeExpand(parts: Part[]): Part[] {
  if (!isCh(parts[0], "~")) return parts;
  let j = 1;
  let name = "";
  while (j < parts.length && !isCh(parts[j], "/")) {
    const p = parts[j];
    if (p.k !== "c" || p.q !== 0) return parts;
    name += p.c;
    j++;
  }
  let dir: string | null = null;
  if (name === "") dir = HOME;
  else if (FS["/home"].includes(name)) dir = `/home/${name}`;
  if (!dir) return parts;
  return [...[...dir].map((c) => ({ k: "c", c, q: 2, x: true }) as Ch), ...parts.slice(j)];
}

/* ───────────────────────── 3. Arifmetika ───────────────────────── */

function arith(expr: string): number {
  const toks = expr.match(/\*\*|\d+|[A-Za-z_][A-Za-z0-9_]*|[-+*/%()]|\S/g) ?? [];
  let k = 0;
  const peek = () => toks[k];
  const next = () => toks[k++];
  const primary = (): number => {
    const t = next();
    if (t === undefined) throw new ShellError("Arifmetik ifoda to‘liq emas");
    if (t === "(") {
      const v = add();
      if (next() !== ")") throw new ShellError("Arifmetik ifodada “)” yetishmayapti");
      return v;
    }
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    if (/^[A-Za-z_]/.test(t)) return parseInt(ENV[t] ?? "0", 10) || 0;
    throw new ShellError(`Arifmetik ifodada kutilmagan belgi: “${t}”`);
  };
  const unary = (): number => {
    if (peek() === "-") {
      next();
      return -unary();
    }
    if (peek() === "+") {
      next();
      return unary();
    }
    return primary();
  };
  const pow = (): number => {
    const b = unary();
    if (peek() === "**") {
      next();
      const e = pow();
      if (e < 0) throw new ShellError("Daraja ko‘rsatkichi manfiy bo‘lishi mumkin emas");
      return Math.trunc(b ** e);
    }
    return b;
  };
  const mul = (): number => {
    let v = pow();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = next();
      const r = pow();
      if ((op === "/" || op === "%") && r === 0) throw new ShellError("division by 0 — nolga bo‘lish mumkin emas");
      v = op === "*" ? v * r : op === "/" ? Math.trunc(v / r) : v % r;
    }
    return v;
  };
  const add = (): number => {
    let v = mul();
    while (peek() === "+" || peek() === "-") {
      const op = next();
      const r = mul();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  const v = add();
  if (k < toks.length) throw new ShellError(`Arifmetik ifodada ortiqcha belgi: “${toks[k]}”`);
  return v;
}

/** Arifmetik ifoda ichidagi $VAR va ichma-ich $((...)) larni oldin hisoblaydi. */
function expandInline(body: string): string {
  let out = "";
  let i = 0;
  while (i < body.length) {
    if (body[i] === "$") {
      const r = readDollar(body, i, 1);
      if (r) {
        out += evalSub(r[0] as Sub);
        i = r[1];
        continue;
      }
    }
    out += body[i++];
  }
  return out;
}

/* ───────────────────────── 4. Buyruqlarni “bajarish” ───────────────────────── */

const WHICH: Record<string, string> = {};
for (const d of ["/usr/bin", "/bin"]) for (const f of FS[d]) WHICH[f] ??= `${d}/${f}`;

function echoEscapes(s: string): string {
  return s.replace(/\\([abnrte\\])/g, (_, c: string) => ANSI[c]);
}

/** Argumentlar ro‘yxati bo‘yicha oddiy buyruqlarning natijasini qaytaradi (null — simulyatsiya qilinmaydi). */
function exec(argv: string[]): string | null {
  const [cmd, ...args] = argv;
  if (cmd === "echo") {
    let e = false;
    let n = false;
    while (args[0] === "-e" || args[0] === "-n" || args[0] === "-en" || args[0] === "-ne") {
      const f = args.shift()!;
      if (f.includes("e")) e = true;
      if (f.includes("n")) n = true;
    }
    const s = args.join(" ");
    return (e ? echoEscapes(s) : s) + (n ? "" : "\n");
  }
  if (cmd === "ls" && args.filter((a) => !a.startsWith("-")).length === 0) {
    return FS[HOME].filter((f) => !f.startsWith(".")).sort((a, b) => a.localeCompare(b, "en")).join("\n") + "\n";
  }
  if (cmd === "ls" && args.includes("-d")) {
    return args.filter((a) => !a.startsWith("-")).join("\n") + "\n";
  }
  if (cmd === "ls" && args[0] === "-l" && args[1] === "/bin/cp") {
    return "-rwxr-xr-x 1 root root 71516 2007-12-05 08:58 /bin/cp\n";
  }
  if (cmd === "which") {
    return args.filter((a) => WHICH[a]).map((a) => WHICH[a]).join("\n") + "\n";
  }
  if (cmd === "cal") return CAL + "\n";
  if (cmd === "whoami") return "me\n";
  if (cmd === "pwd") return HOME + "\n";
  if (cmd === "date") return "Thu Feb 20 13:03:00 EST 2020\n";
  return null;
}

function runString(src: string): string {
  const words = tokenize(src);
  const argv = finalArgs(expandAll(words).at(-1)!.words);
  if (argv.length === 0) return "";
  const out = exec(argv);
  if (out === null) throw new ShellError(`Bu laboratoriya $( ) ichida “${argv[0]}” buyrug‘ini bajara olmaydi`);
  return out;
}

function evalSub(s: Sub): string {
  if (s.kind === "var") return ENV[s.body] ?? "";
  if (s.kind === "arith") return String(arith(expandInline(s.body)));
  return runString(s.body).replace(/\n+$/, "");
}

/* ───────────────────────── 5–6. So‘zlarni bo‘lish va globbing ───────────────────────── */

function splitWord(w: Word): Word[] {
  const res: Word[] = [];
  let cur: Part[] = [];
  let touched = false;
  for (const p of w.parts) {
    if (p.k === "c" && p.q === 0 && p.x && /\s/.test(p.c)) {
      if (cur.length) res.push({ ...w, parts: cur });
      cur = [];
      touched = true;
    } else cur.push(p);
  }
  if (cur.length || (!touched && w.quoted)) res.push({ ...w, parts: cur });
  return res;
}

function hasGlob(parts: Part[]) {
  return parts.some((p) => p.k === "c" && p.q === 0 && (p.c === "*" || p.c === "?" || p.c === "["));
}

const CLASSES: Record<string, string> = {
  alnum: "a-zA-Z0-9",
  alpha: "a-zA-Z",
  digit: "0-9",
  lower: "a-z",
  upper: "A-Z",
  space: "\\s",
  punct: "!-\\/:-@\\[-`{-~",
};

const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");

function segRegex(seg: Ch[]): RegExp {
  let re = "";
  let i = 0;
  while (i < seg.length) {
    const p = seg[i];
    if (p.q !== 0) {
      re += esc(p.c);
      i++;
    } else if (p.c === "*") {
      re += ".*";
      i++;
    } else if (p.c === "?") {
      re += ".";
      i++;
    } else if (p.c === "[") {
      let j = i + 1;
      let body = "";
      let neg = false;
      if (seg[j]?.c === "!" || seg[j]?.c === "^") {
        neg = true;
        j++;
      }
      let first = true;
      let ok = false;
      while (j < seg.length) {
        const c = seg[j].c;
        if (c === "]" && !first) {
          ok = true;
          break;
        }
        if (c === "[" && seg[j + 1]?.c === ":") {
          let e = j + 2;
          let name = "";
          while (e < seg.length && !(seg[e].c === ":" && seg[e + 1]?.c === "]")) name += seg[e++].c;
          body += CLASSES[name] ?? "";
          j = e + 2;
        } else {
          body += c === "\\" || c === "]" || c === "^" ? "\\" + c : c;
          j++;
        }
        first = false;
      }
      if (ok) {
        re += `[${neg ? "^" : ""}${body}]`;
        i = j + 1;
      } else {
        re += "\\[";
        i++;
      }
    } else {
      re += esc(p.c);
      i++;
    }
  }
  try {
    return new RegExp(`^${re}$`);
  } catch {
    return /^\b\B$/;
  }
}

function glob(parts: Ch[]): string[] {
  const abs = parts[0]?.c === "/";
  const segs: Ch[][] = [[]];
  for (const p of parts) {
    if (p.c === "/") segs.push([]);
    else segs[segs.length - 1].push(p);
  }
  if (abs) segs.shift();
  let cands: { path: string; shown: string }[] = [{ path: abs ? "/" : HOME, shown: abs ? "/" : "" }];
  const join = (c: { path: string; shown: string }, n: string) => ({
    path: c.path === "/" ? "/" + n : c.path + "/" + n,
    shown: c.shown === "" || c.shown.endsWith("/") ? c.shown + n : c.shown + "/" + n,
  });
  segs.forEach((seg, idx) => {
    const last = idx === segs.length - 1;
    const next: typeof cands = [];
    for (const c of cands) {
      const entries = FS[c.path];
      if (!entries) continue;
      if (!hasGlob(seg)) {
        const n = seg.map((p) => p.c).join("");
        if (n === "" && last) next.push({ path: c.path, shown: c.shown + "/" });
        else if (entries.includes(n) && (last || FS[join(c, n).path])) next.push(join(c, n));
        continue;
      }
      const re = segRegex(seg);
      const dot = seg[0]?.c === ".";
      const list = dot ? [".", "..", ...entries] : entries;
      for (const n of list) {
        if (n.startsWith(".") && !dot) continue;
        if (!re.test(n)) continue;
        const j = join(c, n);
        if (!last && !FS[j.path]) continue;
        next.push(j);
      }
    }
    cands = next;
  });
  return cands.map((c) => c.shown).sort((a, b) => a.localeCompare(b, "en"));
}

/* ───────────────────────── Bosqichlar ───────────────────────── */

type Stage = { id: string; nom: string; words: Word[]; changed: boolean; note?: string };

const sig = (ws: Word[]) =>
  JSON.stringify(ws.map((w) => w.parts.map((p) => (p.k === "c" ? p.c + p.q + (p.x ? "x" : "") : p.raw))));

function expandAll(words: Word[]): Stage[] {
  const stages: Stage[] = [];
  const push = (id: string, nom: string, ws: Word[], note?: string) => {
    const prev = stages.at(-1);
    stages.push({ id, nom, words: ws, changed: !prev || sig(prev.words) !== sig(ws), note });
  };
  push("tok", "So‘zlarga ajratish", words);

  let ws = words.flatMap((w) => braceExpand(w.parts).map((parts) => ({ ...w, parts })));
  push("brace", "Qavsli kengaytirish  { }", ws);

  ws = ws.map((w) => ({ ...w, parts: tildeExpand(w.parts) }));
  push("tilde", "Tilda kengaytirish  ~", ws);

  ws = ws.map((w) => ({
    ...w,
    parts: w.parts.flatMap((p): Part[] =>
      p.k === "s" ? [...evalSub(p)].map((c) => ({ k: "c", c, q: p.q === 0 ? 0 : 2, x: true }) as Ch) : [p],
    ),
  }));
  push("subst", "Parametr, arifmetik, buyruq almashtirish  $", ws);

  const before = ws.length;
  ws = ws.flatMap(splitWord);
  push(
    "split",
    "So‘zlarni bo‘lish",
    ws,
    ws.length < before ? "Bo‘sh natija bergan qo‘shtirnoqsiz kengaytirish argument sifatida butunlay yo‘qoldi" : undefined,
  );

  ws = ws.flatMap((w) => {
    const cs = w.parts as Ch[];
    if (!hasGlob(cs)) return [w];
    const hits = glob(cs);
    if (!hits.length) return [w];
    return hits.map((h) => ({ ...w, quoted: false, parts: [...h].map((c) => ({ k: "c", c, q: 2, x: true }) as Ch) }));
  });
  push("glob", "Yo‘l nomi kengaytirish  * ? [ ]", ws);

  return stages;
}

function finalArgs(ws: Word[]): string[] {
  return ws.map((w) => w.parts.map((p) => (p.k === "c" ? p.c : p.raw)).join(""));
}

/* ───────────────────────── Ko‘rinish ───────────────────────── */

const visible = (c: string) => (c === "\n" ? "↵" : c === "\t" ? "⇥" : c === "\u0007" ? "␇" : c);

function WordChip({ w, plain }: { w: Word; plain?: boolean }) {
  return (
    <span className="inline-block min-h-[1.6rem] max-w-full whitespace-pre-wrap break-all rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-xs leading-5">
      {w.parts.length === 0 && <span className="text-muted">(bo‘sh)</span>}
      {w.parts.map((p, i) =>
        p.k === "s" ? (
          <span key={i} className="rounded-sm bg-accent-soft text-accent">
            {p.raw}
          </span>
        ) : (
          <span
            key={i}
            className={
              plain
                ? ""
                : p.x
                  ? "text-accent underline decoration-accent/40 underline-offset-2"
                  : p.q === 1
                    ? "bg-amber-soft text-amber"
                    : p.q === 2
                      ? "bg-info-soft text-info"
                      : ""
            }
          >
            {visible(p.c)}
          </span>
        ),
      )}
    </span>
  );
}

export type Misol = { cmd: string; izoh: string };

export const GURUHLAR: Record<string, { nom: string; misollar: Misol[] }> = {
  yol: {
    nom: "Yo‘l nomi",
    misollar: [
      { cmd: "echo *", izoh: "* shell tomonidan joriy katalogdagi fayl nomlariga almashtiriladi — echo yulduzchani umuman ko‘rmaydi." },
      { cmd: "echo D*", izoh: "D bilan boshlanadigan nomlar." },
      { cmd: "echo *s", izoh: "s bilan tugaydigan nomlar." },
      { cmd: "echo [[:upper:]]*", izoh: "Katta harf bilan boshlanadigan nomlar." },
      { cmd: "echo /usr/*/share", izoh: "Shablon yo‘lning o‘rtasida ham ishlaydi: /usr ichidagi share quyi katalogi bor kataloglar." },
      { cmd: "echo .*", izoh: "Yashirin fayllar ham chiqdi, lekin . va .. ham qo‘shilib qoldi (kitobdagi xatti-harakat; bash 5.2 dan buni globskipdots o‘chiradi)." },
      { cmd: "echo .[!.]*", izoh: "Faqat bitta nuqta bilan boshlanadigan nomlar — . va .. kirmaydi." },
      { cmd: "echo Z*", izoh: "Mos fayl yo‘q — shablon o‘zgarmasdan, so‘zma-so‘z uzatiladi." },
    ],
  },
  tilda: {
    nom: "Tilda",
    misollar: [
      { cmd: "echo ~", izoh: "Joriy foydalanuvchining uy katalogi." },
      { cmd: "echo ~foo", izoh: "foo nomli foydalanuvchining uy katalogi." },
      { cmd: "echo ~/*.txt", izoh: "Avval tilda, keyin shablon kengayadi." },
      { cmd: "echo a~b", izoh: "Tilda faqat so‘z boshida maxsus ma’noga ega." },
    ],
  },
  arifmetik: {
    nom: "Arifmetik",
    misollar: [
      { cmd: "echo $((2 + 2))", izoh: "$((ifoda)) — butun sonlar arifmetikasi." },
      { cmd: "echo $(($((5**2)) * 3))", izoh: "Ichma-ich ifodalar: avval 5², keyin ×3." },
      { cmd: "echo $(((5**2) * 3))", izoh: "Xuddi shu natija, bitta kengaytirish va oddiy qavslar bilan." },
      { cmd: "echo Five divided by two equals $((5/2))", izoh: "Butun sonli bo‘lish: kasr qismi tashlab yuboriladi." },
      { cmd: "echo with $((5%2)) left over.", izoh: "% — bo‘linmaning qoldig‘i." },
    ],
  },
  qavs: {
    nom: "Qavsli { }",
    misollar: [
      { cmd: "echo Front-{A,B,C}-Back", izoh: "Preambula + ro‘yxatning har bir elementi + postskript." },
      { cmd: "echo Number_{1..5}", izoh: "Butun sonlar oralig‘i." },
      { cmd: "echo {01..15}", izoh: "Nol bilan to‘ldirish (bash 4.0+)." },
      { cmd: "echo {Z..A}", izoh: "Harflar oralig‘i, teskari tartibda." },
      { cmd: "echo a{A{1,2},B{3,4}}b", izoh: "Ichma-ich qavslar." },
      { cmd: "mkdir {2007..2009}-{01..12}", izoh: "Ikki qavs — 3 × 12 = 36 ta katalog nomi bitta buyruqda." },
    ],
  },
  parametr: {
    nom: "Parametr",
    misollar: [
      { cmd: "echo $USER", izoh: "USER o‘zgaruvchisining qiymati." },
      { cmd: "echo $SUER", izoh: "Nomi xato yozilgan o‘zgaruvchi bo‘sh satrga kengayadi — echo argumentsiz qoladi." },
      { cmd: "echo $HOME $SHELL", izoh: "Bir nechta o‘zgaruvchi." },
    ],
  },
  buyruq: {
    nom: "Buyruq almashtirish",
    misollar: [
      { cmd: "echo $(ls)", izoh: "ls natijasi argumentlarga aylandi (yangi qatorlar so‘z ajratuvchi sifatida yo‘qoldi)." },
      { cmd: "ls -l $(which cp)", izoh: "which cp natijasi ls ga argument bo‘ldi." },
      { cmd: "ls -l `which cp`", izoh: "Eski sintaksis: teskari apostroflar." },
      { cmd: "echo $(echo $((6*7)))", izoh: "Almashtirishlar ichma-ich bo‘lishi mumkin." },
    ],
  },
  qoshtirnoq: {
    nom: "Qo‘shtirnoqlar",
    misollar: [
      { cmd: "echo this is a     test", izoh: "So‘zlarni bo‘lish ortiqcha bo‘shliqlarni “yeb” yubordi: 4 ta argument." },
      { cmd: 'echo "this is a     test"', izoh: "Qo‘sh qo‘shtirnoq: bitta argument, bo‘shliqlar saqlandi." },
      { cmd: "echo The total is $100.00", izoh: "$1 — aniqlanmagan parametr, u bo‘sh satrga almashdi." },
      { cmd: "ls -l two words.txt", izoh: "Fayl nomi ikkita argumentga bo‘linib ketdi." },
      { cmd: 'ls -l "two words.txt"', izoh: "Qo‘shtirnoq bilan — bitta argument." },
      { cmd: "echo $(cal)", izoh: "Qo‘shtirnoqsiz: 38 ta argument, hammasi bir qatorda." },
      { cmd: 'echo "$(cal)"', izoh: "Qo‘shtirnoq ichida: bitta argument, yangi qatorlar saqlandi." },
      { cmd: "echo text ~/*.txt {a,b} $(echo foo) $((2+2)) $USER", izoh: "Qo‘shtirnoqsiz: barcha kengaytirishlar ishlaydi." },
      { cmd: 'echo "text ~/*.txt {a,b} $(echo foo) $((2+2)) $USER"', izoh: "Qo‘sh qo‘shtirnoq: faqat $ bilan boshlanadiganlar ishlaydi." },
      { cmd: "echo 'text ~/*.txt {a,b} $(echo foo) $((2+2)) $USER'", izoh: "Yagona qo‘shtirnoq: hech qanday kengaytirish yo‘q." },
      { cmd: 'echo "The balance for user $USER is: \\$5.00"', izoh: "\\ faqat bitta belgini — $ ni himoya qiladi." },
      { cmd: "echo -e \"Time's up\\a\"", izoh: "-e bilan echo \\a ni “qo‘ng‘iroq” boshqaruv belgisiga aylantiradi (␇)." },
      { cmd: "echo \"Time's up\" $'\\a'", izoh: "$'...' ichidagi \\a ni shellning o‘zi almashtiradi." },
    ],
  },
};

export default function ExpansionLab({
  boshlangich = "echo Front-{A,B,C}-Back",
  guruhlar = Object.keys(GURUHLAR),
}: {
  boshlangich?: string;
  guruhlar?: string[];
}) {
  const [cmd, setCmd] = useState(boshlangich);
  const firstGroup =
    guruhlar.find((g) => GURUHLAR[g]?.misollar.some((m) => m.cmd === boshlangich)) ?? guruhlar[0];
  const [guruh, setGuruh] = useState(firstGroup);

  const result = useMemo(() => {
    try {
      const words = tokenize(cmd);
      if (!words.length) return { stages: [] as Stage[], args: [] as string[], out: null as string | null, err: null };
      const stages = expandAll(words);
      const args = finalArgs(stages.at(-1)!.words);
      return { stages, args, out: args.length ? exec(args) : "", err: null };
    } catch (e) {
      return { stages: [] as Stage[], args: [] as string[], out: null, err: e instanceof Error ? e.message : String(e) };
    }
  }, [cmd]);

  const all = guruhlar.flatMap((g) => GURUHLAR[g]?.misollar ?? []);
  const izoh = all.find((m) => m.cmd === cmd)?.izoh;
  const final = result.stages.at(-1);

  return (
    <div className="not-prose p-4 font-sans">
      {guruhlar.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1 text-xs">
          {guruhlar.map((g) => (
            <button
              key={g}
              onClick={() => setGuruh(g)}
              className={`rounded-full px-2.5 py-0.5 transition ${
                g === guruh ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-ink"
              }`}
            >
              {GURUHLAR[g].nom}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {(GURUHLAR[guruh]?.misollar ?? []).map((m) => (
          <button
            key={m.cmd}
            onClick={() => setCmd(m.cmd)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              m.cmd === cmd ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {m.cmd}
          </button>
        ))}
      </div>

      <label className="mt-3 flex items-center gap-2 rounded-md bg-term px-3 py-2 font-mono text-sm text-term-text">
        <span className="shrink-0 text-term-green">[me@linuxbox ~]$</span>
        <input
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          spellCheck={false}
          aria-label="Buyruq satri"
          className="min-w-0 flex-1 bg-transparent text-term-text caret-term-green outline-none"
        />
      </label>
      <p className="mt-1.5 min-h-[1.25rem] text-xs text-muted">
        {izoh ?? "O‘zingiz yozib ko‘ring: echo, ls, mkdir … va istalgan kengaytirishlar."}
      </p>

      {result.err ? (
        <p className="mt-3 rounded-md border border-danger bg-danger-soft px-3 py-2 text-sm text-danger">{result.err}</p>
      ) : (
        <>
          <ol className="mt-3 space-y-1.5">
            {result.stages.map((s, i) => (
              <motion.li
                key={cmd + s.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: s.changed || i === 0 ? 1 : 0.45, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.25 }}
                className={`rounded-md border px-2.5 py-1.5 ${
                  s.changed && i > 0 ? "border-accent bg-accent-soft/40" : "border-line bg-surface"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold">
                    {i + 1}. {s.nom}
                  </span>
                  <span className="shrink-0 text-muted">
                    {i === 0 ? `${s.words.length} so‘z` : s.changed ? `o‘zgardi → ${s.words.length} so‘z` : "o‘zgarish yo‘q"}
                  </span>
                </div>
                {(s.changed || i === 0) && (
                  <div className="mt-1 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                    {s.words.map((w, k) => (
                      <WordChip key={k} w={w} />
                    ))}
                  </div>
                )}
                {s.note && <p className="mt-1 text-xs text-amber">{s.note}</p>}
              </motion.li>
            ))}
            {final && (
              <motion.li
                key={cmd + "quote"}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: result.stages.length * 0.08, duration: 0.25 }}
                className="rounded-md border border-line bg-surface px-2.5 py-1.5"
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold">{result.stages.length + 1}. Qo‘shtirnoqlarni olib tashlash → argumentlar</span>
                  <span className="shrink-0 text-muted">
                    {result.args[0] ?? "—"} + {Math.max(result.args.length - 1, 0)} ta argument
                  </span>
                </div>
                <div className="mt-1 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                  {final.words.map((w, k) => (
                    <span key={k} className="inline-flex items-center gap-1">
                      <span className="font-mono text-[0.6rem] text-muted">{k === 0 ? "cmd" : k}</span>
                      <WordChip w={w} plain />
                    </span>
                  ))}
                </div>
              </motion.li>
            )}
          </ol>

          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
            {result.out === null
              ? `(${result.args[0]} buyrug‘ining natijasi bu yerda simulyatsiya qilinmaydi — muhimi, u yuqoridagi argumentlarni oladi)`
              : result.out.replace(/\u0007/g, "␇") || " "}
          </pre>
        </>
      )}

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-muted">
        <span>
          <span className="rounded-sm bg-amber-soft px-1 font-mono text-amber">a</span> {"\"…\""} ichida
        </span>
        <span>
          <span className="rounded-sm bg-info-soft px-1 font-mono text-info">a</span> {"'…'"} yoki \ bilan himoyalangan
        </span>
        <span>
          <span className="rounded-sm bg-accent-soft px-1 font-mono text-accent">$(…)</span> hali kengaytirilmagan
        </span>
        <span>
          <span className="font-mono text-accent underline decoration-accent/40 underline-offset-2">abc</span> kengaytirish natijasi
        </span>
      </div>
    </div>
  );
}
