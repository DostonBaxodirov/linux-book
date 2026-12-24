"use client";

import { motion } from "motion/react";
import { useState } from "react";

/**
 * 12-bob: vi (vim) simulyatori.
 * Buyruq (normal), kiritish va ex rejimlari; harakat buyruqlari, d/y operatorlari, p/P, J, u,
 * f/;, /qidiruv, n, :%s (c bilan tasdiqlash), :w/:q/:wq/ZZ, :buffers/:bn/:bp/:buffer/:e/:r.
 * Klaviatura bilan ham, pastdagi kiritish maydoni orqali ham boshqariladi.
 */

const ROWS = 12;
const FOX = "The quick brown fox jumped over the lazy dog.";
const FOO5 = [FOX + " It was cool.", "Line 2", "Line 3", "Line 4", "Line 5"];
const LS = [
  "total 343700",
  "-rwxr-xr-x 1 root root        31316 2017-12-05 08:58 [",
  "-rwxr-xr-x 1 root root         8240 2017-12-09 13:39 411toppm",
  "-rwxr-xr-x 1 root root       111276 2018-01-31 13:36 a2p",
  "-rwxr-xr-x 1 root root        25368 2017-10-06 20:16 a52dec",
  "-rwxr-xr-x 1 root root        11532 2017-05-04 17:43 aafire",
  "-rwxr-xr-x 1 root root         7292 2017-05-04 17:43 aainfo",
];

type Pos = { r: number; c: number };
type Snap = { lines: string[]; cur: Pos };
type Buf = {
  name: string;
  lines: string[];
  saved: string;
  cur: Pos;
  want: number;
  top: number;
  visited: boolean;
  undo: Snap[];
  redo: Snap[];
};
type Mode = "normal" | "insert" | "cmdline" | "confirm" | "more" | "quit";
type Match = { r: number; c: number; len: number };
type Confirm = { src: string; rep: string; end: number; g: boolean; n: number; rows: number[]; m: Match };
type S = {
  bufs: Buf[];
  bi: number;
  alt: number;
  mode: Mode;
  pending: string;
  cmd: string;
  msg: string[];
  err: boolean;
  reg: { text: string[]; linewise: boolean } | null;
  lastSearch: string;
  lastF: string;
  confirm: Confirm | null;
  vfs: Record<string, string[]>;
  events: string[];
  keys: string[];
  insDirty: boolean;
  number: boolean;
};

export type Mashq = "yangi" | "tahrir" | "qidiruv" | "fayllar";

/* ---------- yordamchilar ---------- */

const stats = (l: string[]) => `${l.length}L, ${l.reduce((a, x) => a + x.length + 1, 0)}C`;
const modified = (b: Buf) => b.lines.join("\n") !== b.saved;
const fnb = (line: string) => {
  const i = line.search(/\S/);
  return i < 0 ? Math.max(0, line.length - 1) : i;
};
const clampN = (lines: string[], p: Pos): Pos => {
  const r = Math.max(0, Math.min(lines.length - 1, p.r));
  return { r, c: Math.max(0, Math.min(Math.max(0, lines[r].length - 1), p.c)) };
};
const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mkRe = (pat: string, flags = "") => {
  try {
    return new RegExp(pat, flags);
  } catch {
    return new RegExp(escapeRe(pat), flags);
  }
};

function mkBuf(name: string, lines: string[], visited = true): Buf {
  return { name, lines: [...lines], saved: lines.join("\n"), cur: { r: 0, c: 0 }, want: 0, top: 0, visited, undo: [], redo: [] };
}

function snapshot(b: Buf) {
  b.undo.push({ lines: [...b.lines], cur: { ...b.cur } });
  b.redo = [];
}

/* so‘z sinflari: 0 — bo‘shliq, 1 — harf/raqam/_, 2 — tinish belgisi */
const cls = (ch: string, big: boolean) => (/\s/.test(ch) ? 0 : big ? 1 : /\w/.test(ch) ? 1 : 2);

function nextWord(L: string[], p: Pos, big: boolean): Pos {
  let { r } = p;
  let line = L[r];
  let i = p.c;
  if (line.length) {
    const k0 = cls(line[i] ?? " ", big);
    if (k0 !== 0) while (i < line.length && cls(line[i], big) === k0) i++;
  }
  for (;;) {
    while (i < line.length && cls(line[i], big) === 0) i++;
    if (i < line.length) return { r, c: i };
    if (r + 1 >= L.length) return { r, c: line.length };
    r++;
    line = L[r];
    i = 0;
    if (line.length === 0) return { r, c: 0 };
  }
}

function prevWord(L: string[], p: Pos, big: boolean): Pos {
  let { r } = p;
  let i = p.c - 1;
  for (;;) {
    const line = L[r];
    while (i >= 0 && cls(line[i], big) === 0) i--;
    if (i >= 0) {
      const k = cls(line[i], big);
      while (i > 0 && cls(line[i - 1], big) === k) i--;
      return { r, c: i };
    }
    if (r === 0) return { r: 0, c: 0 };
    r--;
    i = L[r].length - 1;
    if (L[r].length === 0) return { r, c: 0 };
  }
}

function findFrom(L: string[], src: string, start: Pos, end: number): Match | null {
  for (let r = start.r; r <= end && r < L.length; r++) {
    const g = mkRe(src, "g");
    g.lastIndex = r === start.r ? start.c : 0;
    let m: RegExpExecArray | null;
    while ((m = g.exec(L[r]))) {
      if (m[0] === "") {
        g.lastIndex++;
        continue;
      }
      return { r, c: m.index, len: m[0].length };
    }
  }
  return null;
}

/* ---------- harakatlar ---------- */

const MOTIONS = new Set(["h", "l", "j", "k", "0", "^", "$", "w", "W", "b", "B", "G", "f", ";", " ", "<Left>", "<Right>", "<Up>", "<Down>", "<Home>", "<End>", "<C-f>", "<C-b>", "<PageDown>", "<PageUp>", "<BS>"]);
type Mv = { to: Pos; linewise?: boolean; inclusive?: boolean; vertical?: boolean; eol?: boolean };

function motionOf(s: S, b: Buf, key: string, count: number, hasCount: boolean, fch?: string): Mv | null {
  const L = b.lines;
  const { r, c } = b.cur;
  const last = L.length - 1;
  const vert = (d: number): Mv | null => {
    const rr = Math.max(0, Math.min(last, r + d));
    if (rr === r) return null;
    return { to: { r: rr, c: Math.min(b.want, Math.max(0, L[rr].length - 1)) }, linewise: true, vertical: true };
  };
  switch (key) {
    case "h":
    case "<Left>":
    case "<BS>":
      return c === 0 ? null : { to: { r, c: Math.max(0, c - count) } };
    case "l":
    case "<Right>":
    case " ":
      return { to: { r, c: Math.min(L[r].length, c + count) } };
    case "j":
    case "<Down>":
      return vert(count);
    case "k":
    case "<Up>":
      return vert(-count);
    case "<C-f>":
    case "<PageDown>":
      return vert((ROWS - 2) * count);
    case "<C-b>":
    case "<PageUp>":
      return vert(-(ROWS - 2) * count);
    case "0":
    case "<Home>":
      return { to: { r, c: 0 } };
    case "^":
      return { to: { r, c: fnb(L[r]) } };
    case "$":
    case "<End>": {
      const rr = Math.min(last, r + count - 1);
      return { to: { r: rr, c: Math.max(0, L[rr].length - 1) }, inclusive: true, eol: true };
    }
    case "w":
    case "W": {
      let p = b.cur;
      for (let i = 0; i < count; i++) p = nextWord(L, p, key === "W");
      return { to: p };
    }
    case "b":
    case "B": {
      let p = b.cur;
      for (let i = 0; i < count; i++) p = prevWord(L, p, key === "B");
      return { to: p };
    }
    case "G": {
      const rr = hasCount ? Math.min(last, count - 1) : last;
      return { to: { r: rr, c: fnb(L[rr]) }, linewise: true };
    }
    case "f":
    case ";": {
      const ch = key === "f" ? fch : s.lastF;
      if (!ch) return null;
      let i = c;
      for (let k = 0; k < count; k++) {
        i = L[r].indexOf(ch, i + 1);
        if (i < 0) return null;
      }
      return { to: { r, c: i }, inclusive: true };
    }
  }
  return null;
}

/* ---------- tahrirlash amallari ---------- */

function linesOp(s: S, b: Buf, op: string, r1: number, r2: number, evt: string) {
  const text = b.lines.slice(r1, r2 + 1);
  s.reg = { text, linewise: true };
  if (op === "d") {
    snapshot(b);
    b.lines.splice(r1, r2 - r1 + 1);
    if (!b.lines.length) b.lines = [""];
    const rr = Math.min(r1, b.lines.length - 1);
    b.cur = { r: rr, c: fnb(b.lines[rr]) };
    if (text.length > 2) s.msg = [`${text.length} fewer lines`];
  } else {
    if (b.cur.r !== r1) b.cur = { r: r1, c: fnb(b.lines[r1]) };
    if (text.length > 2) s.msg = [`${text.length} lines yanked`];
  }
  s.events.push(evt);
}

function applyOp(s: S, b: Buf, op: string, mv: Mv, mkey: string) {
  const L = b.lines;
  if (mv.linewise) {
    linesOp(s, b, op, Math.min(b.cur.r, mv.to.r), Math.max(b.cur.r, mv.to.r), op + mkey);
    return;
  }
  const a = b.cur;
  let z = mv.to;
  if ((mkey === "w" || mkey === "W") && z.r > a.r) z = { r: a.r, c: L[a.r].length };
  const fwd = z.r > a.r || (z.r === a.r && z.c >= a.c);
  const p = fwd ? a : z;
  const q = { ...(fwd ? z : a) };
  if (mv.inclusive) q.c += 1;
  if (p.r === q.r && p.c === q.c) return;
  const text = p.r === q.r ? [L[p.r].slice(p.c, q.c)] : [L[p.r].slice(p.c), ...L.slice(p.r + 1, q.r), L[q.r].slice(0, q.c)];
  s.reg = { text, linewise: false };
  if (op === "d") {
    snapshot(b);
    const joined = L[p.r].slice(0, p.c) + L[q.r].slice(q.c);
    L.splice(p.r, q.r - p.r + 1, joined);
    b.cur = clampN(L, p);
  } else {
    b.cur = clampN(L, p);
  }
  b.want = b.cur.c;
  s.events.push(op + mkey);
}

function enterInsert(s: S, b: Buf, col: number, ev: string, already = false) {
  if (!already) snapshot(b);
  s.insDirty = already;
  b.cur = { r: b.cur.r, c: col };
  s.mode = "insert";
  s.msg = [];
  s.err = false;
  s.events.push(ev);
}

function search(s: S, b: Buf, pat: string, dir: 1 | -1) {
  const re = mkRe(pat, "g");
  const all: Pos[] = [];
  b.lines.forEach((line, r) => {
    const g = new RegExp(re.source, "g");
    let m: RegExpExecArray | null;
    while ((m = g.exec(line))) {
      if (m[0] === "") {
        g.lastIndex++;
        continue;
      }
      all.push({ r, c: m.index });
    }
  });
  if (!all.length) {
    s.msg = [`E486: Pattern not found: ${pat}`];
    s.err = true;
    return;
  }
  const { r, c } = b.cur;
  const hit = dir > 0 ? all.find((p) => p.r > r || (p.r === r && p.c > c)) : [...all].reverse().find((p) => p.r < r || (p.r === r && p.c < c));
  if (hit) {
    b.cur = hit;
    s.msg = [(dir > 0 ? "/" : "?") + pat];
    s.err = false;
  } else {
    b.cur = dir > 0 ? all[0] : all[all.length - 1];
    s.msg = [dir > 0 ? "search hit BOTTOM, continuing at TOP" : "search hit TOP, continuing at BOTTOM"];
    s.err = true;
  }
  b.want = b.cur.c;
}

function command(s: S, b: Buf, key: string, count: number) {
  const L = b.lines;
  const { r, c } = b.cur;
  const line = L[r];
  switch (key) {
    case "x":
    case "<Del>": {
      if (!line.length) return;
      const n = Math.min(count, line.length - c);
      s.reg = { text: [line.slice(c, c + n)], linewise: false };
      snapshot(b);
      L[r] = line.slice(0, c) + line.slice(c + n);
      b.cur = clampN(L, b.cur);
      s.events.push("x");
      return;
    }
    case "i":
      return enterInsert(s, b, c, "i");
    case "I":
      return enterInsert(s, b, fnb(line), "I");
    case "a":
      return enterInsert(s, b, line.length ? c + 1 : 0, "a");
    case "A":
      return enterInsert(s, b, line.length, "A");
    case "o":
    case "O": {
      snapshot(b);
      const at = key === "o" ? r + 1 : r;
      L.splice(at, 0, "");
      b.cur = { r: at, c: 0 };
      return enterInsert(s, b, 0, key, true);
    }
    case "p":
    case "P": {
      if (!s.reg) {
        s.msg = ['E353: Nothing in register "'];
        s.err = true;
        return;
      }
      snapshot(b);
      if (s.reg.linewise) {
        const ins: string[] = [];
        for (let k = 0; k < count; k++) ins.push(...s.reg.text);
        const at = key === "p" ? r + 1 : r;
        L.splice(at, 0, ...ins);
        b.cur = { r: at, c: fnb(L[at]) };
        if (ins.length > 2) s.msg = [`${ins.length} more lines`];
      } else {
        const t = s.reg.text;
        const col = key === "p" ? (line.length ? c + 1 : 0) : c;
        if (t.length === 1) {
          const str = t[0].repeat(count);
          L[r] = line.slice(0, col) + str + line.slice(col);
          b.cur = { r, c: col + str.length - 1 };
        } else {
          const pieces = [...t];
          pieces[0] = line.slice(0, col) + pieces[0];
          pieces[pieces.length - 1] += line.slice(col);
          L.splice(r, 1, ...pieces);
          b.cur = { r, c: col };
        }
      }
      b.want = b.cur.c;
      s.events.push(key);
      return;
    }
    case "J": {
      const n = Math.max(2, count);
      if (r >= L.length - 1) return;
      snapshot(b);
      let col = 0;
      for (let k = 1; k < n && r + 1 < L.length; k++) {
        const cur = L[r].replace(/\s+$/, "");
        const next = L[r + 1].replace(/^\s+/, "");
        const sep = next === "" || cur === "" ? "" : " ";
        col = cur.length;
        L.splice(r, 2, cur + sep + next);
      }
      b.cur = { r, c: col };
      s.events.push("J");
      return;
    }
    case "u":
    case "<C-r>": {
      const from = key === "u" ? b.undo : b.redo;
      const to = key === "u" ? b.redo : b.undo;
      for (let k = 0; k < count; k++) {
        const sn = from.pop();
        if (!sn) {
          s.msg = [key === "u" ? "Already at oldest change" : "Already at newest change"];
          s.err = false;
          break;
        }
        to.push({ lines: [...b.lines], cur: { ...b.cur } });
        b.lines = sn.lines;
        b.cur = clampN(b.lines, sn.cur);
        s.msg = [`1 change; ${key === "u" ? "before" : "after"} #${b.undo.length + (key === "u" ? 1 : 0)}`];
      }
      s.events.push(key === "u" ? "u" : "redo");
      return;
    }
    case ":":
    case "/":
    case "?":
      s.mode = "cmdline";
      s.cmd = key;
      s.msg = [];
      s.err = false;
      return;
    case "n":
    case "N":
      if (!s.lastSearch) {
        s.msg = ["E35: No previous regular expression"];
        s.err = true;
        return;
      }
      search(s, b, s.lastSearch, key === "n" ? 1 : -1);
      s.events.push(key);
      return;
  }
}

/* ---------- ex buyruqlari ---------- */

function goBuf(s: S, j: number) {
  if (j !== s.bi) s.alt = s.bi;
  s.bi = j;
  const b = s.bufs[j];
  b.visited = true;
  const pct = Math.round(((b.cur.r + 1) / b.lines.length) * 100);
  s.msg = [`"${b.name}" ${modified(b) ? "[Modified] " : ""}line ${b.cur.r + 1} of ${b.lines.length} --${pct}%-- col ${b.cur.c + 1}`];
  s.err = false;
}

function quit(s: S, force: boolean): boolean {
  if (!force) {
    const b = s.bufs[s.bi];
    if (modified(b)) {
      s.msg = ["E37: No write since last change (add ! to override)"];
      s.err = true;
      return false;
    }
    const o = s.bufs.find(modified);
    if (o) {
      s.msg = [`E162: No write since last change for buffer "${o.name}"`];
      s.err = true;
      return false;
    }
  }
  s.mode = "quit";
  s.events.push(":q");
  return true;
}

function write(s: S, b: Buf, name: string | undefined, bang: boolean): boolean {
  const target = name || b.name;
  const existed = target in s.vfs;
  if (name && name !== b.name && existed && !bang) {
    s.msg = ["E13: File exists (add ! to override)"];
    s.err = true;
    return false;
  }
  s.vfs[target] = [...b.lines];
  if (target === b.name) b.saved = b.lines.join("\n");
  s.msg = [`"${target}" ${existed ? "" : "[New] "}${stats(b.lines)} written`];
  s.err = false;
  s.events.push(target === b.name ? ":w" : ":w-as");
  return true;
}

function ex(s: S, cmd: string) {
  const b = s.bufs[s.bi];
  const last = b.lines.length - 1;
  s.err = false;
  s.msg = [];
  const fail = (m: string) => {
    s.msg = [m];
    s.err = true;
  };
  let m: RegExpMatchArray | null;
  if (cmd === "") return;
  if (/^\d+$/.test(cmd)) {
    const rr = Math.max(0, Math.min(last, parseInt(cmd) - 1));
    b.cur = { r: rr, c: fnb(b.lines[rr]) };
    return;
  }
  if ((m = cmd.match(/^(w|write)(!?)(?:\s+(\S+))?$/))) {
    write(s, b, m[3], m[2] === "!");
    return;
  }
  if ((m = cmd.match(/^(wq|x|xit|exit)(!?)(?:\s+(\S+))?$/))) {
    if (m[1] === "wq" || modified(b) || m[3]) {
      if (!write(s, b, m[3], m[2] === "!")) return;
    }
    quit(s, m[2] === "!");
    return;
  }
  if ((m = cmd.match(/^(q|quit|qa|qall|quitall)(!?)$/))) {
    quit(s, m[2] === "!");
    return;
  }
  if ((m = cmd.match(/^(bn|bnext|bp|bprevious|bN|bNext)(!?)$/))) {
    if (modified(b) && m[2] !== "!") return fail("E37: No write since last change (add ! to override)");
    const n = s.bufs.length;
    const next = m[1].startsWith("bn") ? (s.bi + 1) % n : (s.bi - 1 + n) % n;
    goBuf(s, next);
    s.events.push(m[1].startsWith("bn") ? ":bn" : ":bp");
    return;
  }
  if (/^(buffers|ls|files)$/.test(cmd)) {
    s.msg = s.bufs.map((x, i) => {
      const flags = (i === s.bi ? "%a" : i === s.alt ? "# " : "  ") + (modified(x) ? " +" : "  ");
      const head = `${String(i + 1).padStart(3)} ${flags} "${x.name}"`;
      return `${head.padEnd(40)} line ${x.visited ? x.cur.r + 1 : 0}`;
    });
    s.mode = "more";
    s.events.push(":buffers");
    return;
  }
  if ((m = cmd.match(/^(b|buffer)(!?)\s*(\d+)$/))) {
    const j = parseInt(m[3]) - 1;
    if (!s.bufs[j]) return fail(`E86: Buffer ${m[3]} does not exist`);
    if (j !== s.bi && modified(b) && m[2] !== "!") return fail("E37: No write since last change (add ! to override)");
    goBuf(s, j);
    s.events.push(":buffer");
    return;
  }
  if ((m = cmd.match(/^(e|edit)(!?)(?:\s+(\S+))?$/))) {
    const name = m[3];
    if (!name) {
      if (m[2] === "!") {
        b.lines = b.saved.split("\n");
        b.cur = clampN(b.lines, b.cur);
        s.msg = [`"${b.name}" ${stats(b.lines)}`];
      }
      return;
    }
    const j = s.bufs.findIndex((x) => x.name === name);
    if (j !== s.bi && modified(b) && m[2] !== "!") return fail("E37: No write since last change (add ! to override)");
    if (j >= 0) {
      goBuf(s, j);
    } else {
      const exists = name in s.vfs;
      s.bufs.push(mkBuf(name, exists ? s.vfs[name] : [""]));
      s.alt = s.bi;
      s.bi = s.bufs.length - 1;
      s.msg = [`"${name}" ${exists ? stats(s.vfs[name]) : "[New]"}`];
    }
    s.events.push(":e");
    return;
  }
  if ((m = cmd.match(/^(r|read)\s+(\S+)$/))) {
    const f = s.vfs[m[2]];
    if (!f) return fail(`E484: Can't open file ${m[2]}`);
    snapshot(b);
    b.lines.splice(b.cur.r + 1, 0, ...f);
    b.cur = { r: b.cur.r + 1, c: fnb(b.lines[b.cur.r + 1]) };
    s.events.push(":r");
    return;
  }
  if ((m = cmd.match(/^(%|[.$\d]+(?:,[.$\d]+)?)?s(?:ubstitute)?\/((?:\\.|[^\\/])*)\/((?:\\.|[^\\/])*)(?:\/([gcI]*))?$/))) {
    const addr = (x: string) => (x === "." ? b.cur.r : x === "$" ? last : parseInt(x) - 1);
    let r1 = b.cur.r;
    let r2 = b.cur.r;
    if (m[1] === "%") {
      r1 = 0;
      r2 = last;
    } else if (m[1]) {
      const [a, z] = m[1].split(",");
      r1 = addr(a);
      r2 = z === undefined ? r1 : addr(z);
    }
    if (r1 < 0 || r2 > last || r1 > r2 || Number.isNaN(r1) || Number.isNaN(r2)) return fail("E16: Invalid range");
    const pat = m[2].replace(/\\\//g, "/") || s.lastSearch;
    if (!pat) return fail("E35: No previous regular expression");
    const rep = m[3].replace(/\\\//g, "/");
    const flags = m[4] || "";
    const g = flags.includes("g");
    const src = mkRe(pat).source;
    s.lastSearch = pat;
    if (flags.includes("c")) {
      const first = findFrom(b.lines, src, { r: r1, c: 0 }, r2);
      if (!first) return fail(`E486: Pattern not found: ${pat}`);
      snapshot(b);
      s.confirm = { src, rep, end: r2, g, n: 0, rows: [], m: first };
      b.cur = { r: first.r, c: first.c };
      s.mode = "confirm";
      s.events.push(":sc");
      return;
    }
    snapshot(b);
    let n = 0;
    let lines = 0;
    let lastRow = -1;
    for (let r = r1; r <= r2; r++) {
      let k = 0;
      const out = b.lines[r].replace(mkRe(src, g ? "g" : ""), () => {
        k++;
        return rep;
      });
      if (k) {
        b.lines[r] = out;
        n += k;
        lines++;
        lastRow = r;
      }
    }
    if (!n) {
      b.undo.pop();
      return fail(`E486: Pattern not found: ${pat}`);
    }
    b.cur = { r: lastRow, c: fnb(b.lines[lastRow]) };
    if (n > 2) s.msg = [`${n} substitutions on ${lines} lines`];
    s.events.push(":s");
    return;
  }
  if ((m = cmd.match(/^set?\s+(.*)$/))) {
    const opt = m[1].trim();
    if (opt === "number" || opt === "nu") s.number = true;
    else if (opt === "nonumber" || opt === "nonu") s.number = false;
    return;
  }
  if (/^h(elp)?\b/.test(cmd)) return fail("Simulyatorda :help yo‘q — haqiqiy vim’da sinab ko‘ring");
  fail(`E492: Not an editor command: ${cmd}`);
}

/* ---------- asosiy reduktor ---------- */

function finishConfirm(s: S, b: Buf) {
  const cf = s.confirm!;
  s.mode = "normal";
  if (!cf.n) b.undo.pop();
  s.msg = cf.n > 2 ? [`${cf.n} substitutions on ${cf.rows.length} lines`] : [];
  s.err = false;
  s.confirm = null;
  b.cur = clampN(b.lines, b.cur);
}

function press(prev: S, key: string): S {
  const s: S = structuredClone(prev);
  s.keys = [...s.keys, key].slice(-16);
  const b = s.bufs[s.bi];
  const L = b.lines;

  if (s.mode === "quit") return prev;

  if (s.mode === "more") {
    s.mode = "normal";
    s.msg = [];
    if (key === ":") {
      s.mode = "cmdline";
      s.cmd = ":";
    }
    return s;
  }

  if (s.mode === "confirm") {
    const cf = s.confirm!;
    const here = () => {
      const l = b.lines[cf.m.r];
      b.lines[cf.m.r] = l.slice(0, cf.m.c) + cf.rep + l.slice(cf.m.c + cf.m.len);
      cf.n++;
      if (!cf.rows.includes(cf.m.r)) cf.rows.push(cf.m.r);
      return cf.m.c + cf.rep.length;
    };
    const advance = (col: number) => {
      const start = cf.g ? { r: cf.m.r, c: col } : { r: cf.m.r + 1, c: 0 };
      const nx = findFrom(b.lines, cf.src, start, cf.end);
      if (!nx) return false;
      cf.m = nx;
      b.cur = { r: nx.r, c: nx.c };
      return true;
    };
    if (key === "y") {
      if (!advance(here())) finishConfirm(s, b);
    } else if (key === "n") {
      if (!advance(cf.m.c + Math.max(1, cf.m.len))) finishConfirm(s, b);
    } else if (key === "a") {
      while (advance(here()));
      finishConfirm(s, b);
    } else if (key === "l") {
      here();
      finishConfirm(s, b);
    } else if (key === "q" || key === "<Esc>") {
      finishConfirm(s, b);
    }
    return s;
  }

  if (s.mode === "cmdline") {
    if (key === "<Esc>") {
      s.mode = "normal";
      s.cmd = "";
    } else if (key === "<CR>") {
      const c = s.cmd;
      s.mode = "normal";
      s.cmd = "";
      if (c[0] === ":") ex(s, c.slice(1).trim());
      else {
        const pat = c.slice(1) || s.lastSearch;
        if (!pat) {
          s.msg = ["E35: No previous regular expression"];
          s.err = true;
        } else {
          s.lastSearch = pat;
          search(s, b, pat, c[0] === "/" ? 1 : -1);
          s.events.push("/");
        }
      }
    } else if (key === "<BS>") {
      if (s.cmd.length <= 1) {
        s.mode = "normal";
        s.cmd = "";
      } else s.cmd = s.cmd.slice(0, -1);
    } else if (key.length === 1) s.cmd += key;
    adjustTop(s.bufs[s.bi]);
    return s;
  }

  if (s.mode === "insert") {
    const { r, c } = b.cur;
    const line = L[r];
    if (key === "<Esc>") {
      s.mode = "normal";
      if (!s.insDirty) b.undo.pop();
      b.cur = { r, c: Math.max(0, c - 1) };
      b.want = b.cur.c;
      s.events.push("esc");
    } else if (key === "<CR>") {
      L.splice(r, 1, line.slice(0, c), line.slice(c));
      b.cur = { r: r + 1, c: 0 };
      s.insDirty = true;
    } else if (key === "<BS>") {
      if (c > 0) {
        L[r] = line.slice(0, c - 1) + line.slice(c);
        b.cur = { r, c: c - 1 };
        s.insDirty = true;
      } else if (r > 0) {
        const pl = L[r - 1].length;
        L.splice(r - 1, 2, L[r - 1] + line);
        b.cur = { r: r - 1, c: pl };
        s.insDirty = true;
      }
    } else if (key === "<Del>") {
      if (c < line.length) {
        L[r] = line.slice(0, c) + line.slice(c + 1);
        s.insDirty = true;
      }
    } else if (key === "<Left>") b.cur = { r, c: Math.max(0, c - 1) };
    else if (key === "<Right>") b.cur = { r, c: Math.min(line.length, c + 1) };
    else if (key === "<Up>" || key === "<Down>") {
      const rr = Math.max(0, Math.min(L.length - 1, r + (key === "<Up>" ? -1 : 1)));
      b.cur = { r: rr, c: Math.min(c, L[rr].length) };
    } else if (key === "<Home>") b.cur = { r, c: 0 };
    else if (key === "<End>") b.cur = { r, c: line.length };
    else if (key.length === 1) {
      L[r] = line.slice(0, c) + key + line.slice(c);
      b.cur = { r, c: c + 1 };
      s.insDirty = true;
    }
    adjustTop(b);
    return s;
  }

  /* normal (buyruq) rejimi */
  if (!s.pending) {
    s.msg = [];
    s.err = false;
  }
  normal(s, b, key);
  const nb = s.bufs[s.bi];
  if (s.mode === "normal") nb.cur = clampN(nb.lines, nb.cur);
  adjustTop(nb);
  return s;
}

function normal(s: S, b: Buf, key: string) {
  const pend = s.pending;
  if (key === "<Esc>") {
    s.pending = "";
    return;
  }
  if (pend === "Z") {
    s.pending = "";
    if (key === "Z") {
      ex(s, "x");
      s.events.push("ZZ");
    } else if (key === "Q") quit(s, true);
    return;
  }
  const fm = /^(\d*)([dy]?)(\d*)f$/.test(pend);
  let fch: string | undefined;
  let mkey = key;
  let base = pend;
  if (fm) {
    if (key.length !== 1) {
      s.pending = "";
      return;
    }
    fch = key;
    mkey = "f";
    base = pend.slice(0, -1);
  } else if (/^[1-9]$/.test(key) || (key === "0" && /\d$/.test(pend))) {
    s.pending += key;
    return;
  }
  const pm = base.match(/^(\d*)([dy]?)(\d*)$/);
  if (!pm) {
    s.pending = "";
    return;
  }
  const hasCount = !!(pm[1] || pm[3]);
  const count = parseInt(pm[1] || "1") * parseInt(pm[3] || "1");
  const op = pm[2];
  if (!fm) {
    if (op && key === op) {
      s.pending = "";
      linesOp(s, b, op, b.cur.r, Math.min(b.lines.length - 1, b.cur.r + count - 1), op + op);
      return;
    }
    if (!op && (key === "d" || key === "y")) {
      s.pending += key;
      return;
    }
    if (key === "f") {
      s.pending += "f";
      return;
    }
    if (key === "Z" && !op) {
      s.pending = "Z";
      return;
    }
  }
  s.pending = "";
  if (MOTIONS.has(mkey)) {
    const mv = motionOf(s, b, mkey, count, hasCount, fch);
    if (mkey === "f" && fch) s.lastF = fch;
    if (!mv) return;
    if (mkey === "f" || mkey === ";") s.events.push(mkey);
    if (op) applyOp(s, b, op, mv, mkey);
    else {
      b.cur = clampN(b.lines, mv.to);
      if (mv.eol) b.want = 1e9;
      else if (!mv.vertical) b.want = b.cur.c;
    }
    return;
  }
  if (op) return;
  command(s, b, key, count);
}

function adjustTop(b: Buf) {
  if (b.cur.r < b.top) b.top = b.cur.r;
  if (b.cur.r >= b.top + ROWS) b.top = b.cur.r - ROWS + 1;
}

/* ---------- mashqlar ---------- */

function init(mashq: Mashq): S {
  const vfs: Record<string, string[]> = { "foo.txt": FOO5, "ls-output.txt": LS };
  let bufs: Buf[];
  let msg: string[];
  if (mashq === "yangi") {
    delete vfs["foo.txt"];
    bufs = [mkBuf("foo.txt", [""])];
    msg = ['"foo.txt" [New File]'];
  } else if (mashq === "tahrir") {
    vfs["foo.txt"] = [FOX];
    bufs = [mkBuf("foo.txt", [FOX])];
    msg = [`"foo.txt" ${stats([FOX])}`];
  } else if (mashq === "qidiruv") {
    bufs = [mkBuf("foo.txt", FOO5)];
    msg = [`"foo.txt" ${stats(FOO5)}`];
  } else {
    bufs = [mkBuf("foo.txt", FOO5), mkBuf("ls-output.txt", LS, false)];
    msg = ["2 files to edit"];
  }
  return { bufs, bi: 0, alt: -1, mode: "normal", pending: "", cmd: "", msg, err: false, reg: null, lastSearch: "", lastF: "", confirm: null, vfs, events: [], keys: [], insDirty: false, number: false };
}

type Task = { t: string; ok: (s: S) => boolean };
const ev = (s: S, ...e: string[]) => e.every((x) => s.events.includes(x));
const TASKS: Record<Mashq, Task[]> = {
  yangi: [
    { t: "`i` — kiritish rejimiga o‘ting (pastda `-- INSERT --` chiqadi)", ok: (s) => ev(s, "i") },
    { t: "Matnni yozing: `The quick brown fox jumped over the lazy dog.`", ok: (s) => s.bufs[0].lines.join(" ").includes("quick brown fox") },
    { t: "`Esc` — buyruq rejimiga qayting", ok: (s) => ev(s, "esc") },
    { t: "`:w` va Enter — faylni saqlang", ok: (s) => ev(s, ":w") },
    { t: "`:q` va Enter — vi dan chiqing", ok: (s) => ev(s, ":q") },
  ],
  tahrir: [
    { t: "`$` bilan qator oxiriga boring, `a` bilan ` It was cool.` qo‘shing, `Esc`", ok: (s) => s.bufs[0].lines[0].endsWith("It was cool.") },
    { t: "`0`, so‘ng `A` va Enter bilan `Line 2` … `Line 5` qatorlarini qo‘shing", ok: (s) => s.bufs[0].lines.includes("Line 5") },
    { t: "3-qatorda `o`, `Esc`, `u`; so‘ng `O`, `Esc`, `u`", ok: (s) => ev(s, "o", "O", "u") },
    { t: "“It” so‘zida `x` ni bir necha marta bosing, `u` bilan qaytaring", ok: (s) => ev(s, "x", "u") },
    { t: "“It” so‘zida `dW`, keyin `d$`, `dG`, so‘ng `u` ×3", ok: (s) => ev(s, "dW", "d$", "dG") },
    { t: "1-qatorda `yy`, `G`, `p`; so‘ng `u` va `P`", ok: (s) => ev(s, "yy", "p", "P") },
    { t: "3-qatorda `J` — ikki qatorni birlashtiring", ok: (s) => ev(s, "J") },
  ],
  qidiruv: [
    { t: "`fa` — qatorda “a” harfini toping, `;` bilan takrorlang", ok: (s) => ev(s, "f", ";") },
    { t: "`/Line` va Enter, so‘ng `n` ni bir necha marta bosing", ok: (s) => ev(s, "/", "n") },
    { t: "`:%s/Line/line/g` — butun faylda almashtiring", ok: (s) => ev(s, ":s") },
    { t: "`:%s/line/Line/gc` — har birini `y` / `n` bilan tasdiqlang", ok: (s) => ev(s, ":sc") },
    { t: "`:w foo1.txt` — boshqa nom bilan saqlang", ok: (s) => ev(s, ":w-as") },
  ],
  fayllar: [
    { t: "`:buffers` — tahrirlanayotgan fayllar ro‘yxati", ok: (s) => ev(s, ":buffers") },
    { t: "`:bn` va `:bp` — fayllar orasida o‘ting", ok: (s) => ev(s, ":bn", ":bp") },
    { t: "`:buffer 1` da `yy`, `:buffer 2` da 1-qatorda `p`", ok: (s) => s.bufs[1]?.lines.includes(FOO5[0]) },
    { t: "`u`, so‘ng 3-qatorga borib `:r foo.txt`", ok: (s) => ev(s, ":r") },
    { t: "`:q` ni sinab ko‘ring (E37/E162), keyin `:q!` bilan chiqing", ok: (s) => ev(s, ":q") },
  ],
};

const CMDLINE: Record<Mashq, string> = { yangi: "vi foo.txt", tahrir: "vi foo.txt", qidiruv: "vi foo.txt", fayllar: "vi foo.txt ls-output.txt" };

function Code({ t }: { t: string }) {
  return (
    <>
      {t.split("`").map((p, i) =>
        i % 2 ? (
          <code key={i} className="rounded bg-surface-2 px-1 font-mono text-[0.72rem] text-ink">
            {p}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function keyName(e: React.KeyboardEvent): string | null {
  if (e.metaKey || e.altKey) return null;
  if (e.ctrlKey) {
    const k = e.key.toLowerCase();
    if (k === "[") return "<Esc>";
    if (k.length === 1 && "fbery".includes(k)) return `<C-${k}>`;
    return null;
  }
  const map: Record<string, string> = {
    Escape: "<Esc>",
    Enter: "<CR>",
    Backspace: "<BS>",
    Delete: "<Del>",
    ArrowLeft: "<Left>",
    ArrowRight: "<Right>",
    ArrowUp: "<Up>",
    ArrowDown: "<Down>",
    Home: "<Home>",
    End: "<End>",
    PageUp: "<PageUp>",
    PageDown: "<PageDown>",
  };
  if (map[e.key]) return map[e.key];
  return e.key.length === 1 ? e.key : null;
}

const tokens = (t: string) => t.match(/<(?:Esc|CR|BS|Del|Left|Right|Up|Down|Home|End|PageUp|PageDown|C-[a-z])>|[\s\S]/g) ?? [];

/* ---------- komponent ---------- */

export default function ViLab({ mashq = "yangi" }: { mashq?: Mashq }) {
  const [s, setS] = useState<S>(() => init(mashq));
  const [focus, setFocus] = useState(false);
  const [feed, setFeed] = useState("");
  const [done, setDone] = useState<number[]>([]);
  const b = s.bufs[s.bi];
  const tasks = TASKS[mashq];

  const send = (keys: string[]) => {
    const ns = keys.reduce(press, s);
    setS(ns);
    const now = tasks.map((t, i) => (t.ok(ns) ? i : -1)).filter((i) => i >= 0 && !done.includes(i));
    if (now.length) setDone([...done, ...now]);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const k = keyName(e);
    if (!k || s.mode === "quit") return;
    e.preventDefault();
    send([k]);
  };

  const modeInfo: Record<Mode, { t: string; cls: string }> = {
    normal: { t: "NORMAL · buyruq rejimi", cls: "bg-surface-2 text-ink" },
    insert: { t: "INSERT · kiritish rejimi", cls: "bg-accent text-bg" },
    cmdline: { t: s.cmd.startsWith(":") ? "EX · ex buyrug‘i" : "QIDIRUV", cls: "bg-info text-bg" },
    confirm: { t: "TASDIQLASH · y/n/a/q/l", cls: "bg-amber text-bg" },
    more: { t: "ENTER yoki buyruq", cls: "bg-info text-bg" },
    quit: { t: "vi yopildi", cls: "bg-surface-2 text-muted" },
  };

  const moreLines = s.mode === "more" ? [...s.msg, "Press ENTER or type command to continue"] : [];
  const rows = ROWS - moreLines.length;
  const hl = s.mode === "confirm" && s.confirm ? s.confirm.m : null;
  const total = b.lines.length;
  const pos = total <= ROWS ? "All" : b.top === 0 ? "Top" : b.top + ROWS >= total ? "Bot" : `${Math.round((b.top / (total - ROWS)) * 100)}%`;

  return (
    <div className="not-prose p-4 font-sans">
      {/* fayllar va rejim */}
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        {s.bufs.map((x, i) => (
          <span key={x.name} className={`rounded px-2 py-0.5 font-mono ${i === s.bi ? "bg-accent-soft text-accent" : "text-muted"}`}>
            {i + 1}:{x.name}
            {modified(x) ? " [+]" : ""}
          </span>
        ))}
        <motion.span key={s.mode} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={`ml-auto rounded px-2 py-0.5 font-mono font-semibold ${modeInfo[s.mode].cls}`}>
          {modeInfo[s.mode].t}
        </motion.span>
      </div>

      {/* ekran */}
      <div
        tabIndex={0}
        role="textbox"
        aria-label="vi simulyatori: bosing va klaviaturadan foydalaning"
        onKeyDown={onKey}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        className={`relative cursor-text overflow-x-auto rounded-md bg-term font-mono text-[0.72rem] leading-[1.45] text-term-text outline-none ring-2 transition ${focus ? "ring-accent" : "ring-transparent"}`}
      >
        {s.mode === "quit" ? (
          <div className="px-3 py-2" style={{ minHeight: `${(ROWS + 1) * 1.45}em` }}>
            <div>
              <span className="text-term-green">[me@linuxbox ~]$</span> {CMDLINE[mashq]}
            </div>
            <div>
              <span className="text-term-green">[me@linuxbox ~]$</span> <span className="cursor-blink inline-block w-2 bg-term-green">&nbsp;</span>
            </div>
          </div>
        ) : (
          <div className="min-w-max px-2 pt-1">
            {Array.from({ length: rows }, (_, i) => {
              const r = b.top + i;
              if (r >= total)
                return (
                  <div key={i} className="whitespace-pre text-term-green/50">
                    ~
                  </div>
                );
              const line = b.lines[r];
              const isCur = r === b.cur.r;
              const num = s.number ? <span className="text-amber/70">{String(r + 1).padStart(3)} </span> : null;
              if (!isCur && !(hl && hl.r === r))
                return (
                  <div key={i} className="whitespace-pre">
                    {num}
                    {line || " "}
                  </div>
                );
              const chars = [...line, " "];
              return (
                <div key={i} className="whitespace-pre">
                  {num}
                  {chars.map((ch, ci) => {
                    if (ci === chars.length - 1 && !(isCur && b.cur.c === ci)) return null;
                    const inHl = hl && hl.r === r && ci >= hl.c && ci < hl.c + hl.len;
                    const cur = isCur && ci === b.cur.c && s.mode !== "cmdline" && s.mode !== "more";
                    let cls = "";
                    if (inHl) cls = "bg-amber text-term";
                    if (cur) cls = s.mode === "insert" ? "shadow-[inset_2px_0_0_0_var(--color-term-green)]" : "bg-term-green text-term";
                    return (
                      <span key={ci} className={cls}>
                        {ch}
                      </span>
                    );
                  })}
                </div>
              );
            })}
            {moreLines.map((l, i) => (
              <div key={`m${i}`} className={`whitespace-pre ${i === moreLines.length - 1 ? "text-term-green" : ""}`}>
                {l}
              </div>
            ))}
            {/* holat satri */}
            <div className="flex justify-between gap-4 whitespace-pre pb-1">
              <span>
                {s.mode === "cmdline" ? (
                  <>
                    {s.cmd}
                    <span className="cursor-blink inline-block w-[0.6em] bg-term-green">&nbsp;</span>
                  </>
                ) : s.mode === "confirm" && s.confirm ? (
                  <span className="text-term-green">replace with {s.confirm.rep} (y/n/a/q/l/^E/^Y)?</span>
                ) : s.mode === "insert" ? (
                  <b>-- INSERT --</b>
                ) : s.mode === "more" ? (
                  ""
                ) : s.msg.length ? (
                  <span className={s.err ? "bg-danger px-1 text-white" : ""}>{s.msg[0]}</span>
                ) : (
                  " "
                )}
              </span>
              <span className="text-term-text/60">
                {s.pending.padEnd(4)} {`${b.cur.r + 1},${b.cur.c + 1}`.padEnd(8)}
                {pos}
              </span>
            </div>
          </div>
        )}
        {!focus && s.mode !== "quit" && (
          <div className="pointer-events-none absolute right-2 top-1 rounded bg-term-text/10 px-2 py-0.5 font-sans text-[0.65rem] text-term-text/70">
            ekranni bosing va yozing
          </div>
        )}
      </div>

      {/* boshqaruv */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <form
          className="flex min-w-0 flex-1 gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (feed) send(tokens(feed));
            setFeed("");
          }}
        >
          <input
            value={feed}
            onChange={(e) => setFeed(e.target.value)}
            spellCheck={false}
            aria-label="tugmalar ketma-ketligi"
            placeholder="tugmalar: dW  yoki  :%s/Line/line/g<CR>"
            className="min-w-0 flex-1 rounded border border-line bg-surface px-2 py-1 font-mono text-xs outline-none focus:border-accent"
          />
          <button className="rounded border border-line bg-surface px-2 py-1 text-xs hover:border-accent">Yuborish</button>
        </form>
        {(["<Esc>", "<CR>"] as const).map((k) => (
          <button key={k} onClick={() => send([k])} className="rounded border border-line bg-surface px-2 py-1 font-mono text-xs hover:border-accent">
            {k === "<Esc>" ? "Esc" : "Enter"}
          </button>
        ))}
        <button
          onClick={() => {
            setS(init(mashq));
            setFeed("");
            setDone([]);
          }}
          className="rounded px-2 py-1 text-xs text-muted hover:text-ink"
        >
          {s.mode === "quit" ? "vi ni qayta ochish" : "Qaytadan"}
        </button>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 font-mono text-[0.68rem] text-muted">
        <span>oxirgi tugmalar:</span>
        <span className="text-ink">{s.keys.map((k) => (k === " " ? "␣" : k)).join(" ") || "—"}</span>
      </div>

      {/* topshiriqlar */}
      <ol className="mt-3 space-y-1 text-sm">
        {tasks.map((t, i) => {
          const ok = done.includes(i);
          return (
            <li key={i} className={`flex gap-2 ${ok ? "text-accent" : "text-muted"}`}>
              <span className="w-4 shrink-0 text-center">{ok ? "✓" : `${i + 1}.`}</span>
              <span className={ok ? "" : "text-ink"}>
                <Code t={t.t} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
