"use client";

import { motion } from "motion/react";
import { useState } from "react";

/**
 * 9-bob: umask hisoblagichi. Niqobdagi har bir 1 bit asl rejimdagi mos ruxsatni olib tashlaydi.
 * Fayl uchun asl rejim 0666, katalog uchun 0777.
 */

const PRESETS = [
  { m: "0002", izoh: "Ko‘plab distributivlarda oddiy foydalanuvchilar uchun: boshqalar yoza olmaydi, guruh yoza oladi." },
  { m: "0022", izoh: "Keng tarqalgan yana bir qiymat: guruh ham, boshqalar ham yoza olmaydi." },
  { m: "0000", izoh: "Niqob o‘chirilgan: yangi fayllarga hamma yoza oladi — xavfli!" },
  { m: "0077", izoh: "Yuqori xavfsizlik: yangi fayllarga faqat egasi kira oladi." },
  { m: "0027", izoh: "Guruh faqat o‘qiy oladi, boshqalarda hech qanday ruxsat yo‘q." },
  { m: "0777", izoh: "“Yettiliklar”ni sinab ko‘ring: barcha ruxsatlar olib tashlanadi." },
];

const LABEL = ["s", "s", "t", "r", "w", "x", "r", "w", "x", "r", "w", "x"];

function bits(n: number) {
  return Array.from({ length: 12 }, (_, i) => (n >> (11 - i)) & 1);
}

function Row({ base, mask, title }: { base: number; mask: number; title: string }) {
  const b = bits(base);
  const m = bits(mask);
  const res = base & ~mask;
  const r = bits(res);
  const cell = (on: number, i: number, kind: "base" | "mask" | "res") => {
    const killed = kind === "base" && on && m[i];
    const ch = kind === "mask" ? String(on) : on ? (i < 3 ? "-" : LABEL[i]) : "-";
    return (
      <motion.span
        key={kind + i + on + m[i]}
        initial={{ opacity: 0.3, y: kind === "res" ? -4 : 0 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: kind === "res" ? i * 0.02 : 0 }}
        className={`relative inline-flex h-6 w-5 items-center justify-center rounded-sm font-mono text-xs ${
          kind === "mask" && on ? "bg-danger-soft font-bold text-danger" : ""
        } ${kind === "res" && on ? "font-bold text-accent" : ""} ${killed ? "text-danger line-through" : ""}`}
      >
        {ch}
      </motion.span>
    );
  };
  const line = (arr: number[], kind: "base" | "mask" | "res") => (
    <span className="inline-flex gap-1">
      {[0, 3, 6, 9].map((g) => (
        <span key={g} className={`inline-flex rounded border ${g === 0 ? "border-dashed border-line/60" : "border-line"} px-0.5`}>
          {arr.slice(g, g + 3).map((v, j) => cell(v, g + j, kind))}
        </span>
      ))}
    </span>
  );
  return (
    <div className="rounded-md border border-line bg-surface p-2.5">
      <p className="mb-1.5 text-xs font-semibold">{title}</p>
      <div className="grid grid-cols-[6.5rem_auto_3.5rem] items-center gap-x-2 gap-y-1 text-xs">
        <span className="text-muted">Asl rejim</span>
        {line(b, "base")}
        <span className="font-mono text-muted">{base.toString(8).padStart(4, "0")}</span>
        <span className="text-muted">Niqob (umask)</span>
        {line(m, "mask")}
        <span className="font-mono text-danger">{mask.toString(8).padStart(4, "0")}</span>
        <span className="font-semibold">Natija</span>
        {line(r, "res")}
        <span className="font-mono font-bold text-accent">{res.toString(8).padStart(4, "0")}</span>
      </div>
    </div>
  );
}

export default function UmaskLab() {
  const [m, setM] = useState("0002");
  const valid = /^[0-7]{1,4}$/.test(m);
  const mask = valid ? parseInt(m, 8) : 0;
  const preset = PRESETS.find((p) => p.m === m);

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="flex items-center gap-2 rounded-md bg-term px-3 py-1.5 font-mono text-sm text-term-text">
          <span className="text-term-green">$ umask</span>
          <input
            value={m}
            onChange={(e) => setM(e.target.value)}
            spellCheck={false}
            maxLength={4}
            aria-label="umask qiymati"
            className="w-14 bg-transparent caret-term-green outline-none"
          />
        </label>
        {PRESETS.map((p) => (
          <button
            key={p.m}
            onClick={() => setM(p.m)}
            className={`rounded border px-2 py-0.5 font-mono text-xs ${p.m === m ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent"}`}
          >
            {p.m}
          </button>
        ))}
      </div>
      <p className="mt-1.5 min-h-[1.25rem] text-xs text-muted">
        {!valid ? "umask — 0–7 raqamlaridan iborat sakkizlik son (ko‘pi bilan 4 xona)." : (preset?.izoh ?? "Niqobdagi har bir 1 bit mos ruxsatni olib tashlaydi.")}
      </p>
      <div className="mt-2 grid gap-2">
        <Row base={0o666} mask={mask} title="Yangi fayl ( > foo.txt )" />
        <Row base={0o777} mask={mask} title="Yangi katalog ( mkdir dir )" />
      </div>
      <p className="mt-2 text-xs text-muted">
        Birinchi (punktir) guruh — maxsus bitlar uchun; niqob ularga ta’sir qilmaydi. Fayllar hech qachon bajarish ruxsati bilan yaratilmaydi: asl rejim 666, katalog uchun esa 777.
      </p>
    </div>
  );
}
