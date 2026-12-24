"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 6-bob: konveyer (pipeline) konstruktori.
 * `ls /bin /usr/bin | sort | uniq | grep zip | wc -l` — bosqichlarni yoqib-o‘chirib,
 * har bir filtrdan keyin ma’lumot qanday o‘zgarishini ko‘rish.
 */
const BIN = ["bash", "bunzip2", "cat", "cp", "gzip", "ls", "mv", "zcat"];
const USR_BIN = ["awk", "bash", "bzip2", "cat", "gunzip", "gzip", "less", "unzip", "zip", "zipinfo"];

type StageId = "sort" | "uniq" | "uniq-d" | "grep" | "wc";

const STAGES: { id: StageId; cmd: string; izoh: string }[] = [
  { id: "sort", cmd: "sort", izoh: "qatorlarni saralaydi" },
  { id: "uniq", cmd: "uniq", izoh: "ketma-ket takrorlarni olib tashlaydi" },
  { id: "uniq-d", cmd: "uniq -d", izoh: "faqat takrorlanganlarni qoldiradi" },
  { id: "grep", cmd: "grep zip", izoh: "“zip” bor qatorlarni qoldiradi" },
  { id: "wc", cmd: "wc -l", izoh: "qatorlarni sanaydi" },
];

function run(id: StageId, input: string[]): string[] {
  switch (id) {
    case "sort":
      return [...input].sort();
    case "uniq":
      return input.filter((l, i) => l !== input[i - 1]);
    case "uniq-d":
      return input.filter((l, i) => l === input[i - 1] && l !== input[i - 2]);
    case "grep":
      return input.filter((l) => l.includes("zip"));
    case "wc":
      return [String(input.length)];
  }
}

export default function PipelineLab() {
  const [on, setOn] = useState<Record<StageId, boolean>>({
    sort: true,
    uniq: true,
    "uniq-d": false,
    grep: false,
    wc: false,
  });

  const toggle = (id: StageId) =>
    setOn((o) => {
      const n = { ...o, [id]: !o[id] };
      if (id === "uniq" && n.uniq) n["uniq-d"] = false;
      if (id === "uniq-d" && n["uniq-d"]) n.uniq = false;
      return n;
    });

  const cols: { cmd: string; lines: string[] }[] = [{ cmd: "ls /bin /usr/bin", lines: [...BIN, ...USR_BIN] }];
  for (const s of STAGES) {
    if (!on[s.id]) continue;
    cols.push({ cmd: s.cmd, lines: run(s.id, cols[cols.length - 1].lines) });
  }
  const command = cols.map((c) => c.cmd).join(" | ");
  const dupWarn = on.uniq && !on.sort;

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap gap-1.5">
        {STAGES.map((s) => (
          <button
            key={s.id}
            onClick={() => toggle(s.id)}
            title={s.izoh}
            className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition ${
              on[s.id] ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-accent"
            }`}
          >
            {on[s.id] ? "✓ " : "+ "}| {s.cmd}
          </button>
        ))}
      </div>

      <div className="mt-3 overflow-x-auto rounded-md bg-term px-3 py-2 font-mono text-[0.78rem] text-term-text">
        <span className="text-term-green">[me@linuxbox ~]$ </span>
        {command}
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <AnimatePresence initial={false} mode="popLayout">
          {cols.map((c, i) => (
            <motion.div
              key={c.cmd}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex shrink-0 items-start gap-2"
            >
              {i > 0 && <div className="pt-8 font-mono text-lg font-bold text-accent">|</div>}
              <div className="w-28 overflow-hidden rounded-md border border-line">
                <div className="truncate bg-surface-2 px-2 py-1 font-mono text-[0.66rem] font-semibold" title={c.cmd}>
                  {c.cmd}
                </div>
                <div className="bg-bg px-2 py-1 font-mono text-[0.68rem] leading-snug">
                  {c.lines.map((l, k) => {
                    const dup = c.lines.indexOf(l) !== k;
                    return (
                      <div key={k} className={dup ? "text-danger" : l.includes("zip") && on.grep ? "text-accent" : ""}>
                        {l}
                      </div>
                    );
                  })}
                  {c.lines.length === 0 && <div className="text-muted">(bo‘sh)</div>}
                </div>
                <div className="border-t border-line bg-surface px-2 py-0.5 text-[0.6rem] text-muted">
                  {c.lines.length} qator
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <p className="mt-2 text-center text-xs text-muted">
        {dupWarn ? (
          <span className="text-danger">
            sort’siz uniq takrorlarni to‘liq olib tashlay olmaydi: u faqat <b>yonma-yon</b> turgan bir xil qatorlarni
            ko‘radi.
          </span>
        ) : (
          <>Qizil — takrorlangan nomlar (ikkala katalogda ham bor). Har bir “|” chapdagi natijani o‘ngdagining kirishiga uzatadi.</>
        )}
      </p>
    </div>
  );
}
