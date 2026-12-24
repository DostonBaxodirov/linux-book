"use client";

import { motion } from "motion/react";
import { useState } from "react";

/**
 * 11-bob: bash ishga tushganda qaysi startup fayllarni qaysi tartibda o‘qiydi.
 * Login va non-login seanslar; foydalanuvchi uy katalogidagi fayllar mavjudligini almashtirish mumkin.
 */

type Kind = "login" | "nonlogin";
type FileKey = "bash_profile" | "bash_login" | "profile";

const SESS: Record<Kind, { nom: string; misol: string }> = {
  login: { nom: "Login shell", misol: "virtual konsol (Ctrl-Alt-F3), ssh orqali kirish, su -, bash -l" },
  nonlogin: { nom: "Non-login shell", misol: "grafik muhitda terminal oynasini ochish, shell ichida yana bash" },
};

const DISTRO: { id: string; nom: string; files: Record<FileKey, boolean> }[] = [
  { id: "ubuntu", nom: "Ubuntu / Debian", files: { bash_profile: false, bash_login: false, profile: true } },
  { id: "centos", nom: "Fedora / CentOS", files: { bash_profile: true, bash_login: false, profile: false } },
];

type Step = { file: string; status: "read" | "skip" | "missing" | "inherit"; izoh: string };

function steps(kind: Kind, f: Record<FileKey, boolean>): Step[] {
  if (kind === "nonlogin") {
    return [
      { file: "(ota jarayon)", status: "inherit", izoh: "Non-login shell muhitni ota jarayondan (odatda login shell yoki grafik seans) meros qilib oladi." },
      { file: "/etc/bash.bashrc", status: "read", izoh: "Barcha foydalanuvchilar uchun umumiy konfiguratsiya skripti." },
      { file: "~/.bashrc", status: "read", izoh: "Foydalanuvchining shaxsiy startup fayli: aliaslar, umask, tarix sozlamalari." },
    ];
  }
  const res: Step[] = [{ file: "/etc/profile", status: "read", izoh: "Barcha foydalanuvchilarga tegishli global konfiguratsiya skripti." }];
  const order: [FileKey, string][] = [
    ["bash_profile", "~/.bash_profile"],
    ["bash_login", "~/.bash_login"],
    ["profile", "~/.profile"],
  ];
  let found = false;
  for (const [k, name] of order) {
    if (found) res.push({ file: name, status: "skip", izoh: f[k] ? "Fayl bor, lekin o‘qilmaydi — undan oldingi fayl allaqachon topildi." : "Tekshirilmaydi ham." });
    else if (f[k]) {
      found = true;
      res.push({ file: name, status: "read", izoh: "Birinchi topilgan shaxsiy fayl — faqat shu biri o‘qiladi." });
      res.push({ file: "  └ ~/.bashrc", status: "read", izoh: `${name} ichidagi “if [ -f ~/.bashrc ]; then . ~/.bashrc; fi” qatori tufayli ~/.bashrc ham o‘qiladi.` });
    } else res.push({ file: name, status: "missing", izoh: "Topilmadi — bash keyingisini qidiradi." });
  }
  return res;
}

const ST = {
  read: { cls: "border-accent bg-accent-soft text-accent", belgi: "✓ o‘qildi" },
  skip: { cls: "border-line bg-surface text-muted", belgi: "— o‘tkazildi" },
  missing: { cls: "border-dashed border-line bg-bg text-muted", belgi: "✕ yo‘q" },
  inherit: { cls: "border-info bg-info-soft text-info", belgi: "↓ meros" },
};

export default function StartupFiles() {
  const [kind, setKind] = useState<Kind>("login");
  const [files, setFiles] = useState<Record<FileKey, boolean>>(DISTRO[0].files);
  const [run, setRun] = useState(0);
  const list = steps(kind, files);
  const distro = DISTRO.find((d) => JSON.stringify(d.files) === JSON.stringify(files));

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap gap-1 text-xs">
        {(Object.keys(SESS) as Kind[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              setKind(k);
              setRun((r) => r + 1);
            }}
            className={`rounded-full px-3 py-1 ${k === kind ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}
          >
            {SESS[k].nom}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">Masalan: {SESS[kind].misol}</p>

      {kind === "login" && (
        <div className="mt-3 rounded-md border border-line bg-surface p-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">Uy katalogida qaysi fayllar bor?</span>
            {DISTRO.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setFiles(d.files);
                  setRun((r) => r + 1);
                }}
                className={`rounded border px-2 py-0.5 ${distro?.id === d.id ? "border-accent text-accent" : "border-line hover:border-accent"}`}
              >
                {d.nom}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-3 font-mono">
            {(["bash_profile", "bash_login", "profile"] as FileKey[]).map((k) => (
              <label key={k} className="flex cursor-pointer items-center gap-1">
                <input
                  type="checkbox"
                  checked={files[k]}
                  onChange={() => {
                    setFiles((f) => ({ ...f, [k]: !f[k] }));
                    setRun((r) => r + 1);
                  }}
                  className="accent-[var(--color-accent)]"
                />
                ~/.{k}
              </label>
            ))}
          </div>
        </div>
      )}

      <ol className="mt-3 space-y-1.5">
        {list.map((s, i) => (
          <motion.li
            key={run + "-" + kind + i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.25 }}
            className={`flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-md border px-2.5 py-1.5 ${ST[s.status].cls}`}
          >
            <span className="w-5 text-xs text-muted">{i + 1}.</span>
            <code className={`whitespace-pre font-mono text-sm font-semibold ${s.status === "skip" ? "line-through" : ""}`}>{s.file}</code>
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide">{ST[s.status].belgi}</span>
            <span className="basis-full pl-8 text-xs text-ink/80">
              {s.izoh}
            </span>
          </motion.li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">
        {kind === "login"
          ? "Login shell uchta shaxsiy fayldan faqat birinchi topilganini o‘qiydi. Fayllarni yoqib-o‘chirib ko‘ring."
          : "~/.bashrc deyarli har doim o‘qiladi — shuning uchun oddiy foydalanuvchi uchun eng muhim startup fayl shu."}
      </p>
    </div>
  );
}
