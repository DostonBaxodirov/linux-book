"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";

/**
 * 4-bob: wildcard (globbing) laboratoriyasi.
 * Foydalanuvchi shablon yozadi — mos keladigan fayl nomlari yoritiladi,
 * pastda esa `ls <shablon>` natijasi ko‘rsatiladi.
 */
const FILES = [
  ".bashrc",
  "123log",
  "BACKUP.001",
  "BACKUP.1",
  "BACKUP.txt",
  "Data001",
  "Data12",
  "DataXYZ",
  "Readme",
  "about.html",
  "apple",
  "baza.txt",
  "bob.md",
  "cherry2",
  "go",
  "grafik.png",
  "index.html",
  "zeta3",
];

const PRESETS: { p: string; izoh: string }[] = [
  { p: "*", izoh: "Barcha fayllar (nomi nuqta bilan boshlanadigan yashirin fayllardan tashqari)" },
  { p: "g*", izoh: "g bilan boshlanadigan istalgan fayl" },
  { p: "b*.txt", izoh: "b bilan boshlanib, istalgan belgilardan keyin .txt bilan tugaydigan fayl" },
  { p: "Data???", izoh: "Data dan keyin aynan uchta belgi keladigan fayl" },
  { p: "[abc]*", izoh: "a, b yoki c harfi bilan boshlanadigan fayl" },
  { p: "BACKUP.[0-9][0-9][0-9]", izoh: "BACKUP. dan keyin aynan uchta raqam keladigan fayl" },
  { p: "[[:upper:]]*", izoh: "Katta harf bilan boshlanadigan fayl" },
  { p: "[![:digit:]]*", izoh: "Raqam bilan boshlanmaydigan fayl" },
  { p: "*[[:lower:]123]", izoh: "Kichik harf yoki 1, 2, 3 raqamlaridan biri bilan tugaydigan fayl" },
];

const CLASSES: Record<string, string> = {
  alnum: "a-zA-Z0-9",
  alpha: "a-zA-Z",
  digit: "0-9",
  lower: "a-z",
  upper: "A-Z",
  space: "\\s",
  punct: "!-\\/:-@\\[-`{-~",
};

/** Glob shablonini muntazam ifodaga aylantiradi (xato bo‘lsa — null). */
function globToRegex(glob: string): RegExp | null {
  let re = "";
  let i = 0;
  while (i < glob.length) {
    const ch = glob[i];
    if (ch === "*") {
      re += ".*";
      i++;
    } else if (ch === "?") {
      re += ".";
      i++;
    } else if (ch === "[") {
      let j = i + 1;
      let neg = false;
      if (glob[j] === "!" || glob[j] === "^") {
        neg = true;
        j++;
      }
      let body = "";
      let first = true;
      let closed = false;
      while (j < glob.length) {
        const c = glob[j];
        if (c === "]" && !first) {
          closed = true;
          break;
        }
        if (c === "[" && glob[j + 1] === ":") {
          const end = glob.indexOf(":]", j + 2);
          if (end === -1) return null;
          const name = glob.slice(j + 2, end);
          if (!(name in CLASSES)) return null;
          body += CLASSES[name];
          j = end + 2;
        } else {
          body += c === "\\" || c === "]" || c === "^" ? "\\" + c : c;
          j++;
        }
        first = false;
      }
      if (!closed) {
        re += "\\[";
        i++;
      } else {
        re += `[${neg ? "^" : ""}${body}]`;
        i = j + 1;
      }
    } else {
      re += ch.replace(/[.+^${}()|\\/]/g, "\\$&");
      i++;
    }
  }
  try {
    return new RegExp(`^${re}$`);
  } catch {
    return null;
  }
}

function matches(glob: string, name: string, re: RegExp | null) {
  if (!re) return false;
  // Yashirin fayllar faqat shablon ham nuqta bilan boshlansa mos keladi
  if (name.startsWith(".") && !glob.startsWith(".")) return false;
  return re.test(name);
}

export default function WildcardLab() {
  const [glob, setGlob] = useState("b*.txt");
  const re = useMemo(() => globToRegex(glob.trim()), [glob]);
  const g = glob.trim();
  const hits = FILES.filter((f) => matches(g, f, re));
  const preset = PRESETS.find((x) => x.p === g);

  return (
    <div className="not-prose p-4 font-sans">
      <label className="flex items-center gap-2 rounded-md bg-term px-3 py-2 font-mono text-sm text-term-text">
        <span className="shrink-0 text-term-green">[me@linuxbox ~]$ ls</span>
        <input
          value={glob}
          onChange={(e) => setGlob(e.target.value)}
          spellCheck={false}
          aria-label="Wildcard shabloni"
          className="min-w-0 flex-1 bg-transparent text-term-text caret-term-green outline-none"
        />
      </label>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {PRESETS.map((x) => (
          <button
            key={x.p}
            onClick={() => setGlob(x.p)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              x.p === g ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {x.p}
          </button>
        ))}
      </div>

      <p className="mt-2 min-h-[1.25rem] text-xs text-muted">
        {!g
          ? "Shablon yozing yoki yuqoridagi tayyor misollardan birini tanlang."
          : !re
            ? "Shablonda xato bor (masalan, noma’lum belgilar sinfi)."
            : preset
              ? preset.izoh
              : `Mos keldi: ${hits.length} ta fayl`}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {FILES.map((f) => {
          const on = matches(g, f, re);
          return (
            <motion.div
              key={f}
              initial={false}
              animate={{ opacity: on ? 1 : 0.4, scale: on ? 1 : 0.97 }}
              transition={{ duration: 0.2 }}
              className={`rounded border px-2 py-1 font-mono text-xs ${
                on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line bg-bg"
              }`}
            >
              {f}
            </motion.div>
          );
        })}
      </div>

      <pre className="mt-3 overflow-x-auto rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
        {g && hits.length > 0
          ? hits.join("  ")
          : g
            ? `ls: cannot access '${g}': No such file or directory`
            : " "}
      </pre>
      <p className="mt-2 text-center text-xs text-muted">
        Eslatma: shablonni <code>ls</code> emas, shell kengaytiradi — <code>ls</code> tayyor fayl nomlari ro‘yxatini oladi.
      </p>
    </div>
  );
}
