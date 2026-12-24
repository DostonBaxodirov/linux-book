"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 11-bob: nano bilan ~/.bashrc ni tahrirlash simulyatori.
 * Zaxira nusxa → nano → qatorlar qo‘shish → ^O saqlash → ^X chiqish → source ~/.bashrc → ll.
 */

const ORIGINAL = `# .bashrc

# Source global definitions
if [ -f /etc/bashrc ]; then
        . /etc/bashrc
fi

# User specific aliases and functions
`;

const ADDITION = `
# Change umask to make directory sharing easier
umask 0002

# Ignore duplicates in command history and increase
# history size to 1000 lines
export HISTCONTROL=ignoredups
export HISTSIZE=1000

# Add some helpful aliases
alias l.='ls -d .* --color=auto'
alias ll='ls -l --color=auto'
`;

const LL = `total 24
drwxr-xr-x 2 me me 4096 2018-03-06 14:52 Desktop
drwxr-xr-x 2 me me 4096 2018-03-06 14:52 Documents
-rw-rw-r-- 1 me me    0 2018-03-06 14:58 foo.txt
drwxr-xr-x 2 me me 4096 2018-03-06 14:52 Music
drwxr-xr-x 2 me me 4096 2018-03-06 14:52 Pictures`;

type Mode = "shell" | "nano" | "ask";
type L = { t: string; cmd?: boolean };

export default function NanoLab() {
  const [mode, setMode] = useState<Mode>("shell");
  const [disk, setDisk] = useState(ORIGINAL); // diskdagi fayl
  const [buf, setBuf] = useState(ORIGINAL); // muharrirdagi bufer
  const [backup, setBackup] = useState(false);
  const [loaded, setLoaded] = useState(ORIGINAL); // shell o‘qib olgan versiya
  const [status, setStatus] = useState(`[ Read ${ORIGINAL.split("\n").length - 1} lines ]`);
  const [lines, setLines] = useState<L[]>([]);
  const ta = useRef<HTMLTextAreaElement>(null);
  const termRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = termRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, mode]);

  const modified = buf !== disk;
  const say = (cmd: string, ...out: string[]) => setLines((l) => [...l, { t: cmd, cmd: true }, ...out.map((t) => ({ t }))]);

  const save = () => {
    setDisk(buf);
    setStatus(`[ Wrote ${buf.split("\n").length - (buf.endsWith("\n") ? 1 : 0)} lines ]`);
  };
  const exit = () => {
    if (modified) {
      setMode("ask");
      setStatus("Save modified buffer (ANSWERING \"No\" WILL DESTROY CHANGES) ?");
    } else {
      setMode("shell");
      say("nano .bashrc");
    }
  };
  const answer = (yes: boolean) => {
    if (yes) setDisk(buf);
    else setBuf(disk);
    setMode("shell");
    say("nano .bashrc");
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (mode === "ask" && !e.ctrlKey) {
      const k = e.key.toLowerCase();
      if (k === "y" || k === "n") {
        e.preventDefault();
        answer(k === "y");
      }
      return;
    }
    if (!e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === "o") {
      e.preventDefault();
      save();
    } else if (k === "x") {
      e.preventDefault();
      exit();
    }
  };

  const hasLL = (t: string) => /^alias ll=/m.test(t);

  return (
    <div className="not-prose p-4 font-sans">
      <AnimatePresence mode="wait">
        {mode === "shell" ? (
          <motion.div key="sh" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div ref={termRef} className="h-52 overflow-y-auto rounded-md bg-term px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-term-text">
              {lines.map((l, i) => (
                <div key={i} className="whitespace-pre">
                  {l.cmd ? (
                    <>
                      <span className="text-term-green">[me@linuxbox ~]$</span> {l.t}
                    </>
                  ) : (
                    <span className={l.t.startsWith("bash:") ? "text-danger" : "text-term-text/80"}>{l.t}</span>
                  )}
                </div>
              ))}
              <div>
                <span className="text-term-green">[me@linuxbox ~]$</span> <span className="cursor-blink inline-block w-2 bg-term-green">&nbsp;</span>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Btn
                onClick={() => {
                  setBackup(true);
                  say("cp .bashrc .bashrc.bak");
                }}
                done={backup}
              >
                1. cp .bashrc .bashrc.bak
              </Btn>
              <Btn
                onClick={() => {
                  setBuf(disk);
                  setStatus(`[ Read ${disk.split("\n").length - 1} lines ]`);
                  setMode("nano");
                  setTimeout(() => ta.current?.focus(), 50);
                }}
              >
                2. nano .bashrc
              </Btn>
              <Btn
                onClick={() => {
                  setLoaded(disk);
                  say("source ~/.bashrc");
                }}
                done={loaded === disk && disk !== ORIGINAL}
              >
                3. source ~/.bashrc
              </Btn>
              <Btn onClick={() => say("ll", ...(hasLL(loaded) ? LL.split("\n") : ["bash: ll: command not found"]))}>4. ll</Btn>
              <button
                onClick={() => {
                  setDisk(ORIGINAL);
                  setBuf(ORIGINAL);
                  setLoaded(ORIGINAL);
                  setBackup(false);
                  setLines([]);
                }}
                className="ml-auto rounded px-2 py-0.5 text-xs text-muted hover:text-ink"
              >
                Qaytadan
              </button>
            </div>
            <p className="mt-2 text-xs text-muted">
              {!backup
                ? "Muhim faylni tahrirlashdan oldin zaxira nusxa oling."
                : disk === ORIGINAL
                  ? "Endi nano bilan faylni oching va qatorlarni qo‘shing."
                  : loaded !== disk
                    ? "Fayl saqlandi, lekin joriy shell uni hali o‘qimagan — ll hozircha ishlamaydi. source ~/.bashrc ni bajaring."
                    : "Shell yangi .bashrc ni o‘qidi — endi ll aliasi ishlaydi."}
            </p>
          </motion.div>
        ) : (
          <motion.div key="nano" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="overflow-hidden rounded-md bg-term font-mono text-[0.72rem] text-term-text">
              <div className="flex justify-between bg-term-text px-2 py-0.5 text-term">
                <span>GNU nano 2.0.3</span>
                <span>File: .bashrc</span>
                <span>{modified ? "Modified" : " "}</span>
              </div>
              <textarea
                ref={ta}
                value={buf}
                onChange={(e) => setBuf(e.target.value)}
                onKeyDown={onKey}
                readOnly={mode === "ask"}
                spellCheck={false}
                aria-label="nano muharriri: .bashrc"
                className="block h-56 w-full resize-none bg-transparent px-2 py-1 leading-relaxed text-term-text caret-term-green outline-none"
              />
              <div className={`px-2 py-0.5 text-center ${mode === "ask" ? "bg-amber text-term" : "text-term-text/70"}`}>{status}</div>
              {mode === "ask" ? (
                <div className="grid grid-cols-3 gap-x-2 px-2 pb-1">
                  <button onClick={() => answer(true)} className="text-left hover:text-term-green">
                    <b className="bg-term-text px-0.5 text-term">Y</b> Yes
                  </button>
                  <button onClick={() => answer(false)} className="text-left hover:text-term-green">
                    <b className="bg-term-text px-0.5 text-term">N</b> No
                  </button>
                  <button
                    onClick={() => {
                      setMode("nano");
                      setStatus("[ Cancelled ]");
                    }}
                    className="text-left hover:text-term-green"
                  >
                    <b className="bg-term-text px-0.5 text-term">^C</b> Cancel
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-x-2 px-2 pb-1 sm:grid-cols-6">
                  {[
                    ["^G", "Get Help"],
                    ["^O", "WriteOut"],
                    ["^R", "Read File"],
                    ["^Y", "Prev Page"],
                    ["^K", "Cut Text"],
                    ["^C", "Cur Pos"],
                    ["^X", "Exit"],
                    ["^J", "Justify"],
                    ["^W", "Where Is"],
                    ["^V", "Next Page"],
                    ["^U", "UnCut Text"],
                    ["^T", "To Spell"],
                  ].map(([k, n]) => (
                    <button
                      key={k}
                      onClick={() => (k === "^O" ? save() : k === "^X" ? exit() : setStatus(`[ ${n} — bu simulyatorda faqat ^O va ^X ishlaydi ]`))}
                      className={`truncate text-left ${k === "^O" || k === "^X" ? "text-term-green" : "text-term-text/60"} hover:text-term-green`}
                    >
                      <b className="bg-term-text px-0.5 text-term">{k}</b> {n}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Btn
                onClick={() => {
                  if (!hasLL(buf)) setBuf((b) => b + ADDITION);
                  ta.current?.focus();
                }}
                done={hasLL(buf)}
              >
                Kitobdagi qatorlarni oxiriga qo‘shish
              </Btn>
              <span className="text-xs text-muted">yoki o‘zingiz yozing · <kbd className="font-mono">Ctrl-O</kbd> — saqlash · <kbd className="font-mono">Ctrl-X</kbd> — chiqish</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Btn({ onClick, children, done }: { onClick: () => void; children: React.ReactNode; done?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`rounded border px-2 py-1 font-mono text-xs transition ${done ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface hover:border-accent"}`}
    >
      {done ? "✓ " : ""}
      {children}
    </motion.button>
  );
}
