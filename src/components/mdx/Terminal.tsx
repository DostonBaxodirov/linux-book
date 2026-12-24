"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "motion/react";

type Line = { kind: "cmd" | "out"; text: string; prompt?: string };

/**
 * Animatsiyali terminal seansi.
 *
 * MDX'da ishlatish:
 *   <Terminal session={`
 *   $ date
 *   Fri Feb 2 15:09:41 EST 2018
 *   `} />
 *
 * "$ " bilan boshlangan satrlar — buyruq (yozilayotgandek animatsiya bilan),
 * qolganlari — buyruq natijasi. `#` prompt uchun root={true} bering.
 *
 * Har bir buyruqqa alohida prompt berish (masalan, `cd` dan keyin):
 *   [me@linuxbox ~]$ cd /usr/bin
 *   [me@linuxbox bin]$ pwd
 *   /usr/bin
 *   [me@linuxbox bin]$          <- buyruqsiz oxirgi satr = yakuniy prompt
 * Oxirgi bo‘sh prompt berilmasa, yakuniy prompt oxirgi buyruqnikidek bo‘ladi.
 */
export function Terminal({
  session,
  title = "Terminal",
  prompt = "[me@linuxbox ~]$",
  root = false,
  animate = true,
  speed = 45,
  yakuniy = true,
}: {
  session: string;
  title?: string;
  prompt?: string;
  root?: boolean;
  animate?: boolean;
  speed?: number;
  /** false — oxirida yangi prompt chiqmaydi, kursor oxirgi satrda qoladi (Enter bosilmagan holat). */
  yakuniy?: boolean;
}) {
  const lines = useMemo(() => parse(session), [session]);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [run, setRun] = useState(0);
  const [lineIdx, setLineIdx] = useState(animate ? 0 : lines.length);
  const [charIdx, setCharIdx] = useState(0);

  const p = root ? prompt.replace(/\$$/, "#") : prompt;
  const done = lineIdx >= lines.length;
  const endPrompt = useMemo(() => {
    const m = session.trimEnd().split("\n").pop()?.trim().match(PROMPT_ONLY);
    if (m) return m[1];
    const cmds = lines.filter((l) => l.kind === "cmd");
    return cmds[cmds.length - 1]?.prompt ?? p;
  }, [session, lines, p]);

  useEffect(() => {
    if (!animate || !inView || done) return;
    const line = lines[lineIdx];
    if (line.kind === "cmd" && charIdx < line.text.length) {
      const t = setTimeout(() => setCharIdx((c) => c + 1), speed);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      () => {
        setLineIdx((i) => i + 1);
        setCharIdx(0);
      },
      line.kind === "cmd" ? 350 : 60,
    );
    return () => clearTimeout(t);
  }, [animate, inView, done, lineIdx, charIdx, lines, speed, run]);

  const replay = () => {
    setLineIdx(0);
    setCharIdx(0);
    setRun((r) => r + 1);
  };

  return (
    <div
      ref={ref}
      className="not-prose my-6 overflow-hidden rounded-xl border border-black/30 bg-term font-mono text-[0.85rem] leading-relaxed text-term-text shadow-lg"
    >
      <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-2">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-2 font-sans text-xs text-white/50">{title}</span>
        {animate && (
          <button
            onClick={replay}
            className="ml-auto rounded px-2 py-0.5 font-sans text-xs text-white/50 hover:bg-white/10 hover:text-white"
            aria-label="Qayta ko‘rsatish"
          >
            ↻ qayta
          </button>
        )}
      </div>
      <pre className="overflow-x-auto p-4 whitespace-pre">
        {lines.slice(0, Math.min(lineIdx + 1, lines.length)).map((l, i) => {
          const current = i === lineIdx && !done;
          if (l.kind === "out") {
            return current ? null : (
              <div key={i} className="text-term-text/80">
                {l.text || " "}
                {done && !yakuniy && i === lines.length - 1 && <Cursor />}
              </div>
            );
          }
          const shown = current ? l.text.slice(0, charIdx) : l.text;
          return (
            <div key={i}>
              <span className="text-term-green">{l.prompt ?? p}</span>{" "}
              <span className="text-white">{shown}</span>
              {(current || (done && !yakuniy && i === lines.length - 1)) && <Cursor />}
            </div>
          );
        })}
        {done && yakuniy && (
          <div>
            <span className="text-term-green">{endPrompt}</span> <Cursor />
          </div>
        )}
      </pre>
    </div>
  );
}

function Cursor() {
  return (
    <span className="cursor-blink ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-green" />
  );
}

const PROMPT_CMD = /^(\[[^\]]+\][$#]) (.*)$/;
const PROMPT_ONLY = /^(\[[^\]]+\][$#])$/;

function parse(session: string): Line[] {
  if (!session.trim()) return [];
  const raw = session
    .replace(/^\n+|\s+$/g, "")
    .split("\n")
    .filter((l, i, all) => !(i === all.length - 1 && PROMPT_ONLY.test(l.trim())));
  const indent = Math.min(
    ...raw.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length),
  );
  return raw.map((l) => {
    const s = l.slice(indent);
    const m = s.match(PROMPT_CMD);
    if (m) return { kind: "cmd", text: m[2], prompt: m[1] };
    return s.startsWith("$ ")
      ? { kind: "cmd", text: s.slice(2) }
      : { kind: "out", text: s };
  });
}
