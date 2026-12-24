"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 10-bob: signallar laboratoriyasi. kill → yadro → jarayon yo‘li;
 * KILL va STOP dasturga yetkazilmaydi — yadro o‘zi bajaradi.
 * Turli dasturlar (oddiy, ishni saqlaydigan, qaysar, demon) signalga turlicha javob beradi.
 */

type Sig = { n: number; name: string; def: "term" | "core" | "stop" | "cont" | "ign"; catchable: boolean; msg: string };

const SIGS: Sig[] = [
  { n: 1, name: "HUP", def: "term", catchable: true, msg: "Hangup" },
  { n: 2, name: "INT", def: "term", catchable: true, msg: "Interrupt" },
  { n: 3, name: "QUIT", def: "core", catchable: true, msg: "Quit (core dumped)" },
  { n: 9, name: "KILL", def: "term", catchable: false, msg: "Killed" },
  { n: 11, name: "SEGV", def: "core", catchable: true, msg: "Segmentation fault (core dumped)" },
  { n: 15, name: "TERM", def: "term", catchable: true, msg: "Terminated" },
  { n: 18, name: "CONT", def: "cont", catchable: true, msg: "" },
  { n: 19, name: "STOP", def: "stop", catchable: false, msg: "Stopped (signal)" },
  { n: 20, name: "TSTP", def: "stop", catchable: true, msg: "Stopped" },
  { n: 28, name: "WINCH", def: "ign", catchable: true, msg: "" },
];

type Prog = {
  id: string;
  nom: string;
  cmd: string;
  izoh: string;
  handle: Partial<Record<string, { act: "ignore" | "save-exit" | "reload" | "redraw"; text: string }>>;
};

const PROGS: Prog[] = [
  { id: "xlogo", nom: "xlogo", cmd: "xlogo", izoh: "Hech qanday signalni o‘zi qayta ishlamaydi — hammasida standart amal bajariladi.", handle: {} },
  {
    id: "edit",
    nom: "Matn muharriri",
    cmd: "editor",
    izoh: "TERM, HUP va INT ni “eshitadi”: chiqishdan oldin ishni saqlaydi.",
    handle: {
      TERM: { act: "save-exit", text: "Muharrir signalni ushladi: ochiq hujjatni saqlab, keyin o‘zi chiqdi." },
      HUP: { act: "save-exit", text: "Terminal “go‘shakni qo‘ydi”: muharrir zaxira nusxa saqlab, chiqdi." },
      INT: { act: "save-exit", text: "Muharrir Ctrl-C ni ushladi: o‘zgarishlarni saqlab, chiqdi." },
      WINCH: { act: "redraw", text: "Oyna o‘lchami o‘zgardi: muharrir ekranni yangi o‘lchamga moslab qayta chizdi." },
    },
  },
  {
    id: "stubborn",
    nom: "Qaysar dastur",
    cmd: "stubborn",
    izoh: "INT, TERM, HUP va TSTP ni e’tiborsiz qoldiradi. Uni faqat KILL (yoki STOP) bilan to‘xtatish mumkin.",
    handle: {
      INT: { act: "ignore", text: "Dastur INT ni e’tiborsiz qoldirdi — ishlashda davom etmoqda." },
      TERM: { act: "ignore", text: "Dastur TERM ni e’tiborsiz qoldirdi. Endi oxirgi chora — kill -9." },
      HUP: { act: "ignore", text: "Dastur HUP ni e’tiborsiz qoldirdi." },
      TSTP: { act: "ignore", text: "Dastur TSTP ni e’tiborsiz qoldirdi — Ctrl-Z ishlamadi. STOP esa baribir to‘xtatadi." },
    },
  },
  {
    id: "daemon",
    nom: "Veb-server demoni",
    cmd: "httpd",
    izoh: "Apache kabi: HUP olganda to‘xtamaydi, konfiguratsiya faylini qayta o‘qiydi.",
    handle: {
      HUP: { act: "reload", text: "Demon HUP ni qayta ishga tushish buyrug‘i deb tushundi: konfiguratsiyani qayta o‘qib, ishlashda davom etmoqda." },
      TERM: { act: "save-exit", text: "Demon joriy so‘rovlarga javob berib bo‘lib, tartib bilan to‘xtadi." },
    },
  },
];

type State = "run" | "stop" | "dead";

export default function SignalLab() {
  const [prog, setProg] = useState<Prog>(PROGS[0]);
  const [state, setState] = useState<State>("run");
  const [sig, setSig] = useState<Sig>(SIGS[5]);
  const [shot, setShot] = useState(0);
  const [res, setRes] = useState<{ text: string; shell: string; direct: boolean } | null>(null);
  const pid = 13546;

  const send = (g: Sig) => {
    setSig(g);
    setShot((x) => x + 1);
    if (state === "dead") {
      setRes({ text: "Bunday jarayon yo‘q.", shell: `bash: kill: (${pid}) - No such process`, direct: false });
      return;
    }
    const h = g.catchable ? prog.handle[g.name] : undefined;
    const direct = !g.catchable;
    let next: State = state;
    let text = "";
    let shell = "";
    if (h) {
      text = h.text;
      if (h.act === "save-exit") {
        next = "dead";
        shell = `[1]+  Done                    ${prog.cmd}`;
      }
    } else if (g.def === "term" || g.def === "core") {
      if (state === "stop" && g.catchable) {
        text = `Jarayon to‘xtatilgan: ${g.name} navbatda turadi va jarayon davom ettirilgach (CONT) yetkaziladi.`;
      } else {
        next = "dead";
        text = direct
          ? "KILL dasturga yetkazilmadi — yadro jarayonni darhol yo‘q qildi. Dastur hech narsani saqlashga ulgurmadi."
          : `Dastur ${g.name} uchun maxsus ishlov bermagan — standart amal: tugatish${g.def === "core" ? " va xotira nusxasini (core) yozish" : ""}.`;
        shell = `[1]+  ${g.msg.padEnd(24)}${prog.cmd}`;
      }
    } else if (g.def === "stop") {
      next = "stop";
      text = direct ? "STOP dasturga yetkazilmadi — yadro jarayonni majburan to‘xtatdi (pauza)." : "Dastur TSTP ni oldi va standart amal — to‘xtash bajarildi.";
      shell = `[1]+  ${g.msg.padEnd(24)}${prog.cmd}`;
    } else if (g.def === "cont") {
      if (state === "stop") {
        next = "run";
        text = "Jarayon davom ettirildi (bg va fg ham aynan CONT yuboradi).";
      } else text = "Jarayon allaqachon ishlab turibdi — CONT hech narsani o‘zgartirmadi.";
    } else {
      text = "WINCH ning standart amali — e’tiborsiz qoldirish. top va less kabi dasturlar esa uni ushlab, ekranni qayta chizadi.";
    }
    setState(next);
    setRes({ text, shell, direct });
  };

  const reset = (p: Prog = prog) => {
    setProg(p);
    setState("run");
    setRes(null);
  };

  return (
    <div className="not-prose p-4 font-sans">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-muted">Dastur:</span>
        {PROGS.map((p) => (
          <button
            key={p.id}
            onClick={() => reset(p)}
            className={`rounded-full px-2.5 py-0.5 ${p.id === prog.id ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}
          >
            {p.nom}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{prog.izoh}</p>

      {/* Yo‘l: kill → yadro → jarayon */}
      <div className="mt-3 flex items-stretch gap-0">
        <div className="w-24 shrink-0 rounded-md border border-line bg-surface p-2 text-center">
          <p className="text-[0.65rem] uppercase tracking-wide text-muted">yuboruvchi</p>
          <p className="font-mono text-xs font-semibold">kill -{sig.name}</p>
          <p className="font-mono text-[0.65rem] text-muted">{pid}</p>
        </div>
        <Wire key={"a" + shot} active={shot > 0} color={sig.catchable ? "accent" : "danger"} />
        <div className="w-24 shrink-0 rounded-md border border-line bg-surface-2 p-2 text-center">
          <p className="text-[0.65rem] uppercase tracking-wide text-muted">yadro</p>
          <p className="text-xs font-semibold">{shot > 0 && res?.direct ? "o‘zi bajaradi" : "yetkazadi"}</p>
        </div>
        <Wire key={"b" + shot} active={shot > 0} delay={0.45} color={sig.catchable ? "accent" : "danger"} forced={shot > 0 && !!res?.direct} />
        <motion.div
          key={"p" + shot}
          animate={shot > 0 ? { x: [0, -4, 4, -2, 0] } : {}}
          transition={{ delay: 0.9, duration: 0.35 }}
          className={`min-w-0 flex-1 rounded-md border p-2 text-center ${
            state === "dead" ? "border-danger bg-danger-soft" : state === "stop" ? "border-amber bg-amber-soft" : "border-accent bg-accent-soft"
          }`}
        >
          <p className="text-[0.65rem] uppercase tracking-wide text-muted">jarayon · PID {pid}</p>
          <p className="font-mono text-xs font-semibold">{prog.cmd}</p>
          <p className={`text-xs font-semibold ${state === "dead" ? "text-danger" : state === "stop" ? "text-amber" : "text-accent"}`}>
            {state === "dead" ? "✕ tugatilgan" : state === "stop" ? "⏸ to‘xtatilgan (T)" : "▶ ishlamoqda"}
          </p>
        </motion.div>
      </div>

      {/* Signallar */}
      <div className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-5">
        {SIGS.map((g) => (
          <motion.button
            key={g.name}
            whileTap={{ scale: 0.94 }}
            onClick={() => send(g)}
            className={`rounded border px-1.5 py-1 text-left transition hover:border-accent ${g === sig && shot > 0 ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}
          >
            <span className="font-mono text-xs font-semibold">
              {g.n} {g.name}
            </span>
            {!g.catchable && <span className="ml-1 rounded bg-danger-soft px-1 text-[0.6rem] text-danger">ushlab bo‘lmaydi</span>}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {res && (
          <motion.div
            key={shot}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-3 space-y-1.5"
          >
            <p className="text-sm">{res.text}</p>
            <pre className="rounded-md bg-term px-3 py-1.5 font-mono text-[0.72rem] text-term-text">
              <span className="text-term-green">[me@linuxbox ~]$</span> kill -{sig.name} {pid}
              {res.shell ? "\n" + res.shell : ""}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>

      {state === "dead" && (
        <button onClick={() => reset()} className="mt-2 rounded border border-line px-3 py-1 text-xs hover:border-accent">
          ↻ {prog.cmd} &amp; ni qayta ishga tushirish
        </button>
      )}
    </div>
  );
}

function Wire({ active, delay = 0, color, forced }: { active: boolean; delay?: number; color: "accent" | "danger"; forced?: boolean }) {
  return (
    <div className="relative mx-1 flex min-w-6 flex-1 items-center overflow-hidden">
      <div className={`h-px w-full ${forced ? "border-t-2 border-dashed border-danger" : "bg-line"}`} />
      {active && (
        <motion.div
          className="absolute inset-y-0 left-0 flex w-full items-center"
          initial={{ x: "-10%", opacity: 0 }}
          animate={{ x: "100%", opacity: [0, 1, 1, 0] }}
          transition={{ delay, duration: 0.45, ease: "easeIn" }}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${color === "danger" ? "bg-danger" : "bg-accent"}`} />
        </motion.div>
      )}
    </div>
  );
}
