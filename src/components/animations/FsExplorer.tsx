"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 2-bob: interaktiv fayl tizimi daraxti + terminal.
 * Daraxtdagi katalogni bosing — mos `cd` buyrug‘i bajariladi va
 * absolyut hamda nisbiy yo‘llar solishtiriladi.
 */

type Node = { name: string; children?: Node[]; hidden?: string[]; files?: string[] };

const TREE: Node = {
  name: "/",
  children: [
    { name: "bin" },
    { name: "boot" },
    { name: "etc", files: ["passwd", "hostname", "fstab"] },
    {
      name: "home",
      children: [
        {
          name: "me",
          hidden: [".bashrc", ".profile", ".config"],
          children: ["Desktop", "Documents", "Music", "Pictures", "Public", "Templates", "Videos"].map(
            (name) => ({ name }),
          ),
        },
        { name: "bob", children: [{ name: "Documents" }] },
      ],
    },
    { name: "root" },
    { name: "tmp" },
    {
      name: "usr",
      children: [
        { name: "bin", files: ["bash", "cal", "date", "df", "free", "ls", "…"] },
        { name: "lib" },
        { name: "local", children: [{ name: "bin" }] },
        { name: "share" },
      ],
    },
    { name: "var", children: [{ name: "log" }] },
  ],
};

const HOME = ["home", "me"];

type Path = string[]; // ["usr","bin"] = /usr/bin
type Line = { kind: "cmd" | "out" | "note"; text: string; prompt?: string };

const abs = (p: Path) => "/" + p.join("/");
const same = (a: Path, b: Path) => a.length === b.length && a.every((x, i) => x === b[i]);

function nodeAt(p: Path): Node | undefined {
  let n: Node | undefined = TREE;
  for (const seg of p) n = n?.children?.find((c) => c.name === seg);
  return n;
}

function relative(from: Path, to: Path): string {
  let i = 0;
  while (i < from.length && i < to.length && from[i] === to[i]) i++;
  const up = Array(from.length - i).fill("..");
  const down = to.slice(i);
  const parts = [...up, ...down];
  return parts.length ? parts.join("/") : ".";
}

function promptFor(p: Path) {
  const where = same(p, HOME) ? "~" : p.length ? p[p.length - 1] : "/";
  return `[me@linuxbox ${where}]$`;
}

export default function FsExplorer() {
  const [cwd, setCwd] = useState<Path>(HOME);
  const [prev, setPrev] = useState<Path | null>(null);
  const [lines, setLines] = useState<Line[]>([
    { kind: "note", text: "# Daraxtdagi katalogni bosing yoki pastdagi tugmalardan foydalaning" },
  ]);
  const [compare, setCompare] = useState<{ a: string; r: string } | null>(null);
  const termRef = useRef<HTMLPreElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    termRef.current?.scrollTo({ top: termRef.current.scrollHeight });
  }, [lines]);

  // Joriy katalog daraxt oynasida ko‘rinib tursin (sahifaning o‘zi aylanmaydi)
  useEffect(() => {
    const box = treeRef.current;
    const el = box?.querySelector<HTMLElement>("[data-here]");
    if (!box || !el) return;
    const top = el.offsetTop; // box — offsetParent (relative)
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 40) {
      box.scrollTo({ top: top - box.clientHeight / 3, behavior: "smooth" });
    }
  }, [cwd]);

  const push = (...l: Line[]) => setLines((old) => [...old, ...l].slice(-40));

  const go = (target: Path, typed: string, keepCompare = false) => {
    if (!keepCompare) setCompare(null);
    push({ kind: "cmd", text: typed, prompt: promptFor(cwd) });
    if (!same(target, cwd)) setPrev(cwd);
    setCwd(target);
  };

  const clickNode = (target: Path) => {
    const a = abs(target);
    const r = relative(cwd, target);
    setCompare({ a, r });
    const shortest = r.length < a.length ? r : a;
    go(target, `cd ${shortest}`, true);
  };

  const cmd = {
    up: () => cwd.length && go(cwd.slice(0, -1), "cd .."),
    home: () => go(HOME, "cd"),
    back: () => {
      setCompare(null);
      if (!prev) return push({ kind: "cmd", text: "cd -", prompt: promptFor(cwd) }, { kind: "out", text: "bash: cd: OLDPWD not set" });
      push({ kind: "cmd", text: "cd -", prompt: promptFor(cwd) }, { kind: "out", text: abs(prev) });
      setPrev(cwd);
      setCwd(prev);
    },
    bob: () => go(["home", "bob"], "cd ~bob"),
    pwd: () => push({ kind: "cmd", text: "pwd", prompt: promptFor(cwd) }, { kind: "out", text: abs(cwd) }),
    ls: (all: boolean) => {
      const n = nodeAt(cwd);
      const items = [
        ...(all ? [".", "..", ...(n?.hidden ?? [])] : []),
        ...(n?.children?.map((c) => c.name) ?? []),
        ...(n?.files ?? []),
      ];
      push({ kind: "cmd", text: all ? "ls -a" : "ls", prompt: promptFor(cwd) }, { kind: "out", text: items.join("  ") || "" });
    },
  };

  return (
    <div className="not-prose grid gap-3 p-3 font-sans md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      {/* Daraxt */}
      <div
        ref={treeRef}
        className="relative max-h-[26rem] overflow-y-auto rounded-lg border border-line bg-bg p-3 font-mono text-[0.8rem]"
      >
        <TreeNode node={TREE} path={[]} cwd={cwd} onPick={clickNode} />
      </div>

      {/* Terminal */}
      <div className="flex min-w-0 flex-col gap-2">
        <pre
          ref={termRef}
          className="h-56 overflow-y-auto rounded-lg bg-term p-3 font-mono text-[0.78rem] leading-relaxed whitespace-pre-wrap text-term-text"
        >
          {lines.map((l, i) =>
            l.kind === "cmd" ? (
              <div key={i}>
                <span className="text-term-green">{l.prompt}</span> <span className="text-white">{l.text}</span>
              </div>
            ) : (
              <div key={i} className={l.kind === "note" ? "text-white/40" : "text-term-text/85"}>
                {l.text}
              </div>
            ),
          )}
          <div>
            <span className="text-term-green">{promptFor(cwd)}</span>{" "}
            <span className="cursor-blink inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-term-green" />
          </div>
        </pre>

        <div className="flex flex-wrap gap-1.5">
          {[
            ["pwd", cmd.pwd],
            ["ls", () => cmd.ls(false)],
            ["ls -a", () => cmd.ls(true)],
            ["cd ..", cmd.up],
            ["cd", cmd.home],
            ["cd -", cmd.back],
            ["cd ~bob", cmd.bob],
          ].map(([label, fn]) => (
            <button
              key={label as string}
              onClick={fn as () => void}
              className="rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-xs font-semibold transition hover:border-accent hover:text-accent"
            >
              {label as string}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {compare && (
            <motion.div
              key={compare.a + compare.r}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-2 gap-2 text-xs"
            >
              <PathCard label="Absolyut yo‘l" value={compare.a} win={compare.a.length <= compare.r.length} />
              <PathCard label="Nisbiy yo‘l" value={compare.r} win={compare.r.length < compare.a.length} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PathCard({ label, value, win }: { label: string; value: string; win: boolean }) {
  return (
    <div className={`rounded-md border px-2.5 py-2 ${win ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
      <div className="flex justify-between text-muted">
        <span>{label}</span>
        <span>{value.length} belgi</span>
      </div>
      <div className="mt-0.5 truncate font-mono font-semibold">cd {value}</div>
      {win && <div className="mt-0.5 text-[0.7rem] text-accent">✓ qisqaroq — shuni yozdik</div>}
    </div>
  );
}

function TreeNode({
  node,
  path,
  cwd,
  onPick,
}: {
  node: Node;
  path: Path;
  cwd: Path;
  onPick: (p: Path) => void;
}) {
  const here = same(path, cwd);
  // cwd yo‘lidagi (ildizdan joriy katalogacha) tugunlar
  const onRoute = path.length <= cwd.length && path.every((x, i) => x === cwd[i]);
  const isParent = path.length === cwd.length - 1 && onRoute;

  return (
    <div>
      <button
        data-here={here ? "" : undefined}
        onClick={() => onPick(path)}
        className={`relative my-px flex w-full items-center gap-1.5 rounded px-1.5 py-0.5 text-left transition-colors ${
          here ? "bg-accent font-bold text-bg" : onRoute ? "bg-accent-soft text-accent" : "hover:bg-surface-2"
        }`}
      >
        <span aria-hidden>{here ? "📂" : "📁"}</span>
        <span>{node.name}</span>
        {here && (
          <motion.span
            layoutId="you-are-here"
            className="ml-auto rounded bg-bg/20 px-1 font-sans text-[0.65rem] font-semibold"
          >
            📍 siz shu yerdasiz
          </motion.span>
        )}
        {isParent && !here && (
          <span className="ml-auto font-sans text-[0.65rem] text-accent">ota katalog (..)</span>
        )}
      </button>
      {node.children && (
        <div className="ml-3 border-l border-line pl-2">
          {node.children.map((c) => (
            <TreeNode key={c.name} node={c} path={[...path, c.name]} cwd={cwd} onPick={onPick} />
          ))}
          {node.files?.map((f) => (
            <div key={f} className="px-1.5 py-0.5 text-muted">
              📄 {f}
            </div>
          ))}
        </div>
      )}
      {!node.children && node.files && (
        <div className="ml-3 border-l border-line pl-2">
          {node.files.map((f) => (
            <div key={f} className="px-1.5 py-0.5 text-muted">
              📄 {f}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
