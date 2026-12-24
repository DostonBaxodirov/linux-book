"use client";

import { motion } from "motion/react";
import { useState } from "react";

/**
 * 9-bob, “Sakkizlik nima?” yon lavhasi: 24 bitli RGB rangni
 * 4 bitdan (o‘n oltilik) yoki 3 bitdan (sakkizlik) guruhlab o‘qish.
 */

const PRESETS = [0x436fcd, 0xff0000, 0x2e7d32, 0xffffff];

export default function NumberBases() {
  const [val, setVal] = useState(0x436fcd);
  const [g, setG] = useState<3 | 4>(4);
  const bin = val.toString(2).padStart(24, "0");
  const groups = bin.match(new RegExp(`.{${g}}`, "g"))!;
  const hex = val.toString(16).toUpperCase().padStart(6, "0");
  const octal = val.toString(8).padStart(8, "0");
  const comp = [
    { nom: "qizil", bits: bin.slice(0, 8), hex: hex.slice(0, 2), cls: "text-danger" },
    { nom: "yashil", bits: bin.slice(8, 16), hex: hex.slice(2, 4), cls: "text-accent" },
    { nom: "ko‘k", bits: bin.slice(16), hex: hex.slice(4), cls: "text-info" },
  ];

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setVal(p)}
            aria-label={`#${p.toString(16)}`}
            className={`h-7 w-7 rounded-full border-2 ${p === val ? "border-accent" : "border-line"}`}
            style={{ background: `#${p.toString(16).padStart(6, "0")}` }}
          />
        ))}
        <div className="ml-auto flex gap-1 text-xs">
          {([4, 3] as const).map((n) => (
            <button
              key={n}
              onClick={() => setG(n)}
              className={`rounded-full px-2.5 py-0.5 ${g === n ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}
            >
              {n === 4 ? "4 bitdan → o‘n oltilik" : "3 bitdan → sakkizlik"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="h-14 w-14 shrink-0 rounded-md border border-line" style={{ background: `#${hex}` }} />
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div className="flex gap-1 font-mono">
            {groups.map((gr, i) => (
              <motion.div
                key={g + "-" + i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex flex-col items-center rounded border border-line bg-surface px-1 py-0.5"
              >
                <span className="text-[0.7rem] tracking-wider text-muted">{gr}</span>
                <span className="text-base font-bold text-accent">{parseInt(gr, 2).toString(g === 4 ? 16 : 8).toUpperCase()}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-1 text-xs">
        <p>
          <span className="text-muted">Ikkilik (24 xona): </span>
          <code className="break-all font-mono">{bin}</code>
        </p>
        <p>
          <span className="text-muted">O‘n oltilik (6 xona): </span>
          <code className="font-mono font-bold">{hex}</code>
        </p>
        <p>
          <span className="text-muted">Sakkizlik (8 xona): </span>
          <code className="font-mono font-bold">{octal}</code>
        </p>
      </div>
      {g === 4 ? (
        <p className="mt-2 text-xs">
          {comp.map((c) => (
            <span key={c.nom} className="mr-3">
              <span className={c.cls}>{c.nom}</span>: <code className="font-mono">{c.bits}</code> = <b className="font-mono">{c.hex}</b>
            </span>
          ))}
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted">
          Sakkizlikda 24 bit rang komponentlari bilan “tekislanmaydi” (8 bit 3 ga bo‘linmaydi), ammo fayl rejimi uchun aynan 3 bitlik guruhlar kerak: r, w, x.
        </p>
      )}
    </div>
  );
}
