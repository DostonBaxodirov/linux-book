"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * 5-bob: shell buyruq nomini qanday izlaydi.
 * Tartib: alias → funksiya → builtin → $PATH kataloglari (chapdan o‘ngga).
 * `type` va `which` natijalari yonma-yon ko‘rsatiladi.
 */
const BUILTINS = ["cd", "type", "help", "test", "alias", "unalias", "echo", "pwd"];
const FUNCTIONS: Record<string, string> = {};
const PATH: { dir: string; files: string[] }[] = [
  { dir: "/usr/local/bin", files: [] },
  { dir: "/usr/bin", files: ["ls", "cp", "mv", "mkdir", "which", "man", "less", "info", "test", "python3"] },
  { dir: "/bin", files: [] },
];
const PATH_STR = PATH.map((p) => p.dir).join(":");
const BASE_ALIASES: Record<string, string> = { ls: "ls --color=tty", ll: "ls -l --color=tty" };
const FOO = "cd /usr; ls; cd -";
const PRESETS = ["ls", "cd", "cp", "test", "ll", "foo", "python3", "xyz"];

type Stage = { key: string; nom: string; detail: string };

const STAGES: Stage[] = [
  { key: "alias", nom: "1. Alias", detail: "foydalanuvchi belgilagan taxalluslar" },
  { key: "func", nom: "2. Funksiya", detail: "shell funksiyalari" },
  { key: "builtin", nom: "3. Builtin", detail: "shellning ichki buyruqlari" },
  ...PATH.map((p, i) => ({ key: "path" + i, nom: `4.${i + 1} ${p.dir}`, detail: "$PATH dagi katalog" })),
];

function resolve(name: string, aliases: Record<string, string>) {
  if (!name) return { at: -1, type: "", which: "" };
  const inPath = PATH.findIndex((p) => p.files.includes(name));
  const which =
    inPath >= 0 ? `${PATH[inPath].dir}/${name}` : `/usr/bin/which: no ${name} in (${PATH_STR})`;
  if (aliases[name]) return { at: 0, type: `${name} is aliased to \`${aliases[name]}'`, which };
  if (FUNCTIONS[name]) return { at: 1, type: `${name} is a function`, which };
  if (BUILTINS.includes(name)) return { at: 2, type: `${name} is a shell builtin`, which };
  if (inPath >= 0) return { at: 3 + inPath, type: `${name} is ${PATH[inPath].dir}/${name}`, which };
  return { at: -1, type: `bash: type: ${name}: not found`, which };
}

export default function CommandResolver() {
  const [name, setName] = useState("ls");
  const [foo, setFoo] = useState(false);

  const aliases = foo ? { ...BASE_ALIASES, foo: FOO } : BASE_ALIASES;
  const q = name.trim();
  const r = resolve(q, aliases);

  return (
    <div className="not-prose p-4 font-sans">
      <label className="flex items-center gap-2 rounded-md bg-term px-3 py-2 font-mono text-sm text-term-text">
        <span className="shrink-0 text-term-green">[me@linuxbox ~]$ type</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.replace(/\s/g, ""))}
          spellCheck={false}
          aria-label="Buyruq nomi"
          className="min-w-0 flex-1 bg-transparent caret-term-green outline-none"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setName(p)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
              p === q ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <Lookup key={q + "|" + foo} q={q} r={r} />

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={() => {
            setFoo((f) => !f);
            setName("foo");
          }}
          className="rounded-md bg-accent px-3 py-1.5 font-mono text-xs font-semibold text-bg transition hover:opacity-90"
        >
          {foo ? "unalias foo" : `alias foo='${FOO}'`}
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        <code>which</code> faqat <code>$PATH</code> dagi dasturlarni qidiradi: alias va builtin’larni u “ko‘rmaydi”.
      </p>
    </div>
  );
}

/** Bosqichlarni birin-ketin “tekshirish” animatsiyasi; key o‘zgarsa qaytadan boshlanadi. */
function Lookup({ q, r }: { q: string; r: ReturnType<typeof resolve> }) {
  const last = r.at >= 0 ? r.at : STAGES.length - 1;
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= last) {
          clearInterval(id);
          return s;
        }
        return s + 1;
      });
    }, 380);
    return () => clearInterval(id);
  }, [last]);

  const finished = step >= last;

  return (
    <>
      {/* Qidiruv bosqichlari */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {STAGES.map((s, i) => {
          const checked = i < step || (i === step && finished && r.at !== i);
          const found = finished && r.at === i;
          const pending = i > step;
          const skipped = r.at >= 0 && i > r.at;
          return (
            <motion.div
              key={s.key}
              initial={false}
              animate={{ opacity: skipped ? 0.3 : pending ? 0.55 : 1, scale: found ? 1.04 : 1 }}
              transition={{ duration: 0.2 }}
              className={`rounded-md border px-2.5 py-1.5 ${
                found
                  ? "border-accent bg-accent-soft"
                  : i === step && !finished
                    ? "border-amber bg-amber-soft"
                    : "border-line bg-bg"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-xs font-bold">{s.nom}</span>
                <span className="text-xs">{found ? "✓" : checked ? "✗" : ""}</span>
              </div>
              <div className="text-[0.65rem] text-muted">{s.detail}</div>
            </motion.div>
          );
        })}
      </div>

      <pre className="mt-4 overflow-x-auto rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
        <div className="text-term-green">
          [me@linuxbox ~]$ <span className="text-term-text">type {q}</span>
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: finished ? 1 : 0 }}>
          {r.type || " "}
        </motion.div>
        <div className="text-term-green">
          [me@linuxbox ~]$ <span className="text-term-text">which {q}</span>
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: finished ? 1 : 0 }}>
          {q ? r.which : " "}
        </motion.div>
      </pre>

    </>
  );
}
