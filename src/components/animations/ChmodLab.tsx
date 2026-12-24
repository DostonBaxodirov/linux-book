"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 9-bob: fayl rejimi (ruxsatlar) laboratoriyasi.
 * Bitlarni bosib almashtirish, chmod argumentini (sakkizlik yoki simvolik) qo‘llash,
 * maxsus bitlar (setuid, setgid, sticky) va har bir sinf nima qila olishini tushuntirish.
 */

type Kind = "-" | "d";
type Cls = "u" | "g" | "o";

const CLS: { c: Cls; nom: string; izoh: string; shift: number; special: number; sNom: string }[] = [
  { c: "u", nom: "Egasi", izoh: "user", shift: 6, special: 0o4000, sNom: "setuid" },
  { c: "g", nom: "Guruh", izoh: "group", shift: 3, special: 0o2000, sNom: "setgid" },
  { c: "o", nom: "Boshqalar", izoh: "others / world", shift: 0, special: 0o1000, sNom: "sticky" },
];
const PERM = [
  { p: "r", bit: 4, nom: "o‘qish" },
  { p: "w", bit: 2, nom: "yozish" },
  { p: "x", bit: 1, nom: "bajarish" },
] as const;

const PRESETS: { kind: Kind; mode: number; izoh: string }[] = [
  { kind: "-", mode: 0o700, izoh: "Faqat egasi o‘qiy, yoza va bajara oladi. Boshqa hech kimda hech qanday ruxsat yo‘q." },
  { kind: "-", mode: 0o600, izoh: "Faqat egasi o‘qiy va yoza oladi (masalan, maxfiy fayllar, ~/.ssh/id_rsa)." },
  { kind: "-", mode: 0o644, izoh: "Egasi o‘qiy va yoza oladi, guruh va qolgan hamma faqat o‘qiy oladi — oddiy hujjat." },
  { kind: "-", mode: 0o755, izoh: "Egasi hammasini qila oladi, qolganlar o‘qiy va bajara oladi — oddiy dastur yoki skript." },
  { kind: "-", mode: 0o660, izoh: "Faqat egasi va guruh a’zolari o‘qiy va yoza oladi." },
  { kind: "d", mode: 0o770, izoh: "Katalog: egasi va guruh a’zolari kira oladi, ichida fayl yaratishi, nomini o‘zgartirishi va o‘chirishi mumkin." },
  { kind: "d", mode: 0o750, izoh: "Katalog: egasi hammasini qila oladi; guruh a’zolari kira oladi, lekin fayl yarata, o‘chira yoki nomini o‘zgartira olmaydi." },
  { kind: "-", mode: 0o4755, izoh: "setuid dastur (masalan, /usr/bin/passwd): kim ishga tushirsa ham, egasi (root) huquqlari bilan ishlaydi." },
  { kind: "d", mode: 0o2775, izoh: "setgid katalog: ichida yaratilgan fayllar yaratuvchining emas, katalogning guruhiga tegishli bo‘ladi." },
  { kind: "d", mode: 0o1777, izoh: "sticky bitli katalog (/tmp kabi): hamma yoza oladi, lekin faqat o‘z fayllarini o‘chira oladi." },
];

export function modeString(kind: Kind, m: number) {
  let s = kind;
  for (const k of CLS) {
    const v = (m >> k.shift) & 7;
    s += v & 4 ? "r" : "-";
    s += v & 2 ? "w" : "-";
    const x = v & 1;
    const sp = m & k.special;
    if (k.c === "o") s += sp ? (x ? "t" : "T") : x ? "x" : "-";
    else s += sp ? (x ? "s" : "S") : x ? "x" : "-";
  }
  return s;
}

const oct = (m: number) => (m > 0o777 ? m.toString(8).padStart(4, "0") : m.toString(8).padStart(3, "0"));

/** chmod argumentini joriy rejimga qo‘llaydi. */
function applyChmod(arg: string, m: number): number | string {
  const a = arg.trim();
  if (!a) return "Argument bo‘sh";
  if (/^[0-7]{1,4}$/.test(a)) return parseInt(a, 8);
  if (/^\d+$/.test(a)) return `chmod: invalid mode: '${a}' — sakkizlik sonda faqat 0–7 raqamlari bo‘ladi`;
  let r = m;
  for (const cl of a.split(",")) {
    const mm = /^([ugoa]*)([-+=])([rwxst]*)$/.exec(cl);
    if (!mm) return `chmod: invalid mode: '${a}'`;
    const who: Cls[] = !mm[1] || mm[1].includes("a") ? ["u", "g", "o"] : ([...new Set(mm[1].split(""))] as Cls[]);
    let bits = 0;
    let clear = 0;
    for (const w of who) {
      const k = CLS.find((x) => x.c === w)!;
      clear |= (7 << k.shift) | k.special;
      for (const p of mm[3]) {
        if (p === "r") bits |= 4 << k.shift;
        if (p === "w") bits |= 2 << k.shift;
        if (p === "x") bits |= 1 << k.shift;
        if (p === "s" && w !== "o") bits |= k.special;
        if (p === "t" && w === "o") bits |= 0o1000;
      }
    }
    if (mm[2] === "+") r |= bits;
    else if (mm[2] === "-") r &= ~bits;
    else r = (r & ~clear) | bits;
  }
  return r & 0o7777;
}

function canDo(kind: Kind, v: number): string {
  const r = v & 4,
    w = v & 2,
    x = v & 1;
  if (kind === "-") {
    const l = [r && "o‘qiy oladi", w && "yoza (o‘zgartira) oladi", x && "dastur sifatida bajara oladi"].filter(Boolean);
    let s = l.length ? l.join(", ") : "hech narsa qila olmaydi";
    if (x && !r) s += " (skript bo‘lsa — o‘qish ruxsatisiz bajarib bo‘lmaydi)";
    return s;
  }
  const l = [r && x && "ro‘yxatini ko‘ra oladi", w && x && "ichida fayl yarata, o‘chira, nomini o‘zgartira oladi", x && "ichiga kira oladi (cd)"].filter(Boolean);
  let s = l.length ? l.join(", ") : "hech narsa qila olmaydi";
  if (!x && (r || w)) s += " — x bo‘lmagani uchun r/w deyarli foydasiz";
  return s;
}

export default function ChmodLab() {
  const [kind, setKind] = useState<Kind>("-");
  const [mode, setMode] = useState(0o664);
  const [arg, setArg] = useState("u+x,go=rx");
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null);

  const toggle = (bit: number) => {
    setMode((m) => m ^ bit);
    setMsg(null);
  };
  const run = () => {
    const r = applyChmod(arg, mode);
    if (typeof r === "string") setMsg({ t: r, err: true });
    else {
      setMsg({ t: `chmod ${arg.trim()} → ${oct(mode)} dan ${oct(r)} ga` });
      setMode(r);
    }
  };
  const preset = PRESETS.find((p) => p.kind === kind && p.mode === mode);
  const name = kind === "d" ? "Music" : "foo.txt";

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.kind + p.mode}
            onClick={() => {
              setKind(p.kind);
              setMode(p.mode);
              setMsg(null);
            }}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              preset === p ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {modeString(p.kind, p.mode)}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs">
        <span className="text-muted">Turi:</span>
        {(["-", "d"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`rounded-full px-2.5 py-0.5 ${k === kind ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}
          >
            {k === "-" ? "- oddiy fayl" : "d katalog"}
          </button>
        ))}
      </div>

      {/* Bitlar jadvali */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {CLS.map((k) => {
          const v = (mode >> k.shift) & 7;
          return (
            <div key={k.c} className="rounded-md border border-line bg-surface p-2">
              <p className="text-xs font-semibold">
                {k.nom} <span className="font-mono font-normal text-muted">({k.c})</span>
              </p>
              <div className="mt-1.5 flex gap-1">
                {PERM.map((p) => {
                  const bit = p.bit << k.shift;
                  const on = (mode & bit) !== 0;
                  return (
                    <motion.button
                      key={p.p}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => toggle(bit)}
                      title={`${k.nom}: ${p.nom}`}
                      className={`flex-1 rounded border py-1 font-mono text-sm font-semibold transition-colors ${
                        on ? "border-accent bg-accent text-bg" : "border-line bg-bg text-muted"
                      }`}
                    >
                      {on ? p.p : "-"}
                    </motion.button>
                  );
                })}
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-xs">
                <span className="text-muted">{v.toString(2).padStart(3, "0")}</span>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={v}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="text-base font-bold text-accent"
                  >
                    {v}
                  </motion.span>
                </AnimatePresence>
              </div>
              <button
                onClick={() => toggle(k.special)}
                className={`mt-1.5 w-full rounded border px-1 py-0.5 text-[0.68rem] transition ${
                  mode & k.special ? "border-amber bg-amber-soft text-amber" : "border-dashed border-line text-muted hover:border-amber"
                }`}
              >
                {k.sNom} {mode & k.special ? "yoqilgan" : "o‘chiq"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Natija */}
      <div className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2">
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted">sakkizlik</p>
            <p className="font-mono text-2xl font-bold text-accent">{oct(mode)}</p>
          </div>
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted">simvolik</p>
            <p className="font-mono text-lg">
              <span className="text-info">{kind}</span>
              {modeString(kind, mode)
                .slice(1)
                .split("")
                .map((c, i) => (
                  <span key={i} className={i % 3 === 2 && /[sStT]/.test(c) ? "text-amber" : ""}>
                    {c}
                  </span>
                ))}
            </p>
          </div>
        </div>
        <pre className="overflow-x-auto rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
          <span className="text-term-green">[me@linuxbox ~]$</span> chmod {oct(mode)} {name}
          {"\n"}
          <span className="text-term-green">[me@linuxbox ~]$</span> ls -l{kind === "d" ? "d" : ""} {name}
          {"\n"}
          {modeString(kind, mode)} {kind === "d" ? "2" : "1"} me   me   {kind === "d" ? "4096" : "   0"} 2018-03-06 14:52 {name}
        </pre>
      </div>

      <ul className="mt-2 space-y-0.5 text-xs">
        {CLS.map((k) => (
          <li key={k.c}>
            <span className="font-semibold">{k.nom}:</span> {canDo(kind, (mode >> k.shift) & 7)}
          </li>
        ))}
        {mode & 0o4000 && kind === "-" ? <li className="text-amber">setuid: dastur uni ishga tushirgan foydalanuvchi emas, fayl egasi huquqlari bilan ishlaydi.</li> : null}
        {mode & 0o2000 ? (
          <li className="text-amber">
            setgid: {kind === "d" ? "katalogda yaratilgan yangi fayllar katalogning guruhini oladi." : "dastur fayl guruhining huquqlari bilan ishlaydi."}
          </li>
        ) : null}
        {mode & 0o1000 ? (
          <li className="text-amber">
            sticky: {kind === "d" ? "katalogdagi faylni faqat uning egasi, katalog egasi yoki root o‘chira oladi." : "Linux oddiy fayllarda sticky bitga e’tibor bermaydi."}
          </li>
        ) : null}
      </ul>
      {preset && <p className="mt-1.5 text-xs text-muted">{preset.izoh}</p>}

      {/* chmod argumenti */}
      <div className="mt-3 rounded-md border border-line bg-surface p-2">
        <label className="flex items-center gap-2 rounded bg-term px-2 py-1.5 font-mono text-sm text-term-text">
          <span className="shrink-0 text-term-green">$ chmod</span>
          <input
            value={arg}
            onChange={(e) => setArg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            spellCheck={false}
            aria-label="chmod argumenti"
            className="min-w-0 flex-1 bg-transparent caret-term-green outline-none"
          />
          <span className="shrink-0 text-term-text/60">{name}</span>
        </label>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {["600", "755", "u+x", "u-x", "+x", "o-rw", "go=rw", "u+x,go=rx", "g+s", "+t", "a="].map((x) => (
            <button
              key={x}
              onClick={() => setArg(x)}
              className={`rounded border px-1.5 py-0.5 font-mono text-[0.7rem] ${x === arg ? "border-accent text-accent" : "border-line hover:border-accent"}`}
            >
              {x}
            </button>
          ))}
          <button onClick={run} className="ml-auto rounded bg-accent px-3 py-0.5 text-xs text-bg">
            Bajarish ↵
          </button>
        </div>
        {msg && <p className={`mt-1.5 text-xs ${msg.err ? "text-danger" : "text-muted"}`}>{msg.t}</p>}
      </div>
    </div>
  );
}
