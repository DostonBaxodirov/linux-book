"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 16-bob: ssh bilan ulanish — host kalitini tasdiqlash, ~/.ssh/known_hosts,
 * “REMOTE HOST IDENTIFICATION HAS CHANGED”, va telnet bilan solishtirish
 * (tarmoqni tinglovchi nimani ko‘radi).
 */

type Server = "orig" | "reinstalled" | "mitm";
type Phase = "local" | "ask-host" | "ask-pass" | "remote";
type Line = { t: string; cmd?: boolean; err?: boolean; dim?: boolean; warn?: boolean };
type Wire = { id: number; dir: "→" | "←"; text: string; plain: boolean; stolen?: boolean };
type Session = { proto: "ssh" | "telnet"; user: string; once?: string };

const FP: Record<Server, string> = {
  orig: "41:ed:7a:df:23:19:bf:3c:a5:17:bc:61:b3:7f:d9:bb",
  reinstalled: "9c:02:e4:11:7b:a8:5d:3f:60:c1:22:9e:fa:47:0d:16",
  mitm: "d3:5a:08:c7:91:4e:2b:f0:6d:aa:13:58:e2:39:7c:05",
};
const KEYTXT: Record<Server, string> = { orig: "AAAAB3NzaC1yc2EAAAABIwAAAQEAq2A7…", reinstalled: "AAAAB3NzaC1yc2EAAAADAQABAAABAQC9…", mitm: "AAAAB3NzaC1yc2EAAAADAQABAAABgQDx…" };
const PASSWORD = "kartoshka42";

const FREE = [
  "             total       used       free     shared    buffers     cached",
  "Mem:        775536     507184     268352          0     110068     154596",
  "-/+ buffers/cache:     242520     533016",
  "Swap:      1572856          0    1572856",
];
const LS = "Desktop  Documents  document.txt  ubuntu-8.04-desktop-i386.iso";

const CHANGED = [
  "@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
  "@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @",
  "@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
  "IT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!",
  "Someone could be eavesdropping on you right now (man-in-the-middle attack)!",
  "It is also possible that the RSA host key has just been changed.",
  "The fingerprint for the RSA key sent by the remote host is",
];

function scramble(s: string) {
  const hex = "0123456789abcdef";
  let h = 0;
  let out = "";
  const n = Math.max(12, Math.min(36, s.length * 2 + 8));
  for (let i = 0; i < n; i++) {
    h = (h * 31 + (s.charCodeAt(i % Math.max(1, s.length)) || 7) + i * 17 + Math.floor(Math.random() * 251)) % 4093;
    out += hex[h % 16];
    if (i % 4 === 3) out += " ";
  }
  return out.trim();
}

export default function SshLab() {
  const [server, setServer] = useState<Server>("orig");
  const [known, setKnown] = useState<{ host: string; key: Server }[]>([]);
  const [phase, setPhase] = useState<Phase>("local");
  const [sess, setSess] = useState<Session | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [wire, setWire] = useState<Wire[]>([]);
  const [offending, setOffending] = useState<number | null>(null);
  const termRef = useRef<HTMLDivElement>(null);
  const wid = useRef(0);

  useEffect(() => {
    const el = termRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const user = sess?.user ?? "me";
  const prompt = phase === "remote" ? `[${user}@remote-sys ~]$` : "[me@linuxbox ~]$";
  const add = (...ls: Line[]) => setLines((l) => [...l, ...ls].slice(-140));
  const cmd = (c: string, p = prompt) => ({ t: `${p} ${c}`, cmd: true });
  const send = (items: { dir: "→" | "←"; text: string; stolen?: boolean }[], proto: "ssh" | "telnet") =>
    setWire((w) =>
      [
        ...w,
        ...items.map((it) => {
          wid.current += 1;
          return { id: wid.current, dir: it.dir, text: proto === "ssh" && !it.stolen ? scramble(it.text) : it.text, plain: proto === "telnet" || !!it.stolen, stolen: it.stolen };
        }),
      ].slice(-9),
    );

  /** ssh/telnet ulanishini boshlash */
  const connect = (s: Session) => {
    setSess(s);
    setOffending(null);
    const target = s.user === "me" ? "remote-sys" : `${s.user}@remote-sys`;
    if (s.proto === "telnet") {
      add(cmd(`telnet remote-sys`), { t: "Trying 192.168.1.4..." }, { t: "Connected to remote-sys." }, { t: "Escape character is '^]'." }, { t: `remote-sys login: ${s.user}` }, { t: "Password:" });
      send([{ dir: "←", text: "remote-sys login:" }, { dir: "→", text: s.user }, { dir: "←", text: "Password:" }], "telnet");
      setPhase("ask-pass");
      return;
    }
    add(cmd(`ssh ${target}${s.once ? ` ${s.once}` : ""}`));
    send([{ dir: "→", text: "SSH-2.0-OpenSSH" }, { dir: "←", text: "host key" }], "ssh");
    const entry = known.findIndex((k) => k.host === "remote-sys");
    if (entry === -1) {
      add(
        { t: "The authenticity of host 'remote-sys (192.168.1.4)' can't be established." },
        { t: `RSA key fingerprint is ${FP[server]}.` },
        { t: "Are you sure you want to continue connecting (yes/no)?" },
      );
      setPhase("ask-host");
    } else if (known[entry].key !== server) {
      add(
        ...CHANGED.map((t, i) => ({ t, warn: i < 3, err: i >= 3 && i <= 4 })),
        { t: `${FP[server]}.` },
        { t: "Please contact your system administrator." },
        { t: "Add correct host key in /home/me/.ssh/known_hosts to get rid of this message." },
        { t: `Offending key in /home/me/.ssh/known_hosts:${entry + 1}`, err: true },
        { t: "RSA host key for remote-sys has changed and you have requested strict checking." },
        { t: "Host key verification failed.", err: true },
      );
      setOffending(entry);
      setSess(null);
      setPhase("local");
    } else {
      add({ t: `${s.user}@remote-sys's password:` });
      setPhase("ask-pass");
    }
  };

  const answerHost = (yes: boolean) => {
    add({ t: yes ? "yes" : "no" });
    if (!yes) {
      add({ t: "Host key verification failed.", err: true });
      setSess(null);
      setPhase("local");
      return;
    }
    setKnown((k) => [...k, { host: "remote-sys", key: server }]);
    add({ t: "Warning: Permanently added 'remote-sys,192.168.1.4' (RSA) to the list of known hosts.", dim: true }, { t: `${user}@remote-sys's password:` });
    setPhase("ask-pass");
  };

  const typePassword = () => {
    if (!sess) return;
    const stolen = server === "mitm";
    if (sess.proto === "telnet") {
      send([{ dir: "→", text: PASSWORD }], "telnet");
    } else {
      send([{ dir: "→", text: PASSWORD }], "ssh");
      if (stolen) send([{ dir: "→", text: `😈 hujumchi o‘z kaliti bilan ochdi: ${PASSWORD}`, stolen: true }], "ssh");
    }
    if (sess.once) {
      const out = sess.once === "free" ? FREE : [LS];
      add(...out.map((t) => ({ t })));
      send([{ dir: "←", text: out.join("\n") }], "ssh");
      setSess(null);
      setPhase("local");
      return;
    }
    add({ t: sess.user === "bob" ? "Last login: Sat Aug 25 13:03:21 2018" : "Last login: Sat Aug 25 13:00:48 2018" });
    send([{ dir: "←", text: "Last login" }], sess.proto);
    setPhase("remote");
  };

  const remote = (c: string) => {
    if (!sess) return;
    add(cmd(c));
    send([{ dir: "→", text: c }], sess.proto);
    if (c === "exit") {
      add({ t: "logout" }, { t: sess.proto === "telnet" ? "Connection closed by foreign host." : "Connection to remote-sys closed." });
      setSess(null);
      setPhase("local");
      return;
    }
    const out = c === "free" ? FREE : c === "ls" ? [LS] : c === "hostname" ? ["remote-sys"] : [];
    add(...out.map((t) => ({ t })));
    send([{ dir: "←", text: out.join(" ") }], sess.proto);
  };

  const catKnown = () => {
    add(cmd("cat ~/.ssh/known_hosts"));
    if (known.length === 0) add({ t: "cat: /home/me/.ssh/known_hosts: No such file or directory", err: true });
    else add(...known.map((k) => ({ t: `remote-sys,192.168.1.4 ssh-rsa ${KEYTXT[k.key]}` })));
  };

  const deleteLine = () => {
    if (offending === null) return;
    add(cmd("vim ~/.ssh/known_hosts"), { t: `(vim: ${offending + 1}-qatorga borib dd, so‘ng :wq)`, dim: true });
    setKnown((k) => k.filter((_, i) => i !== offending));
    setOffending(null);
  };

  const reset = () => {
    setServer("orig");
    setKnown([]);
    setPhase("local");
    setSess(null);
    setLines([]);
    setWire([]);
    setOffending(null);
  };

  type Act = { k: string; label: string; run: () => void; tone?: "danger" | "accent" };
  const acts: Act[] =
    phase === "local"
      ? [
          { k: "ssh", label: "ssh remote-sys", run: () => connect({ proto: "ssh", user: "me" }) },
          { k: "bob", label: "ssh bob@remote-sys", run: () => connect({ proto: "ssh", user: "bob" }) },
          { k: "free", label: "ssh remote-sys free", run: () => connect({ proto: "ssh", user: "me", once: "free" }) },
          { k: "telnet", label: "telnet remote-sys", run: () => connect({ proto: "telnet", user: "me" }) },
          { k: "cat", label: "cat ~/.ssh/known_hosts", run: catKnown },
          ...(offending !== null ? [{ k: "del", label: `vim: known_hosts ${offending + 1}-qatorini o‘chirish`, run: deleteLine, tone: "accent" as const }] : []),
        ]
      : phase === "ask-host"
        ? [
            { k: "yes", label: "yes", run: () => answerHost(true), tone: "accent" },
            { k: "no", label: "no", run: () => answerHost(false) },
          ]
        : phase === "ask-pass"
          ? [{ k: "pw", label: "🔑 parolni kiritish", run: typePassword, tone: "accent" }]
          : ["free", "ls", "hostname", "exit"].map((c) => ({ k: c, label: c, run: () => remote(c) }));

  const proto = sess?.proto ?? (wire.length ? (wire[wire.length - 1].plain && !wire[wire.length - 1].stolen ? "telnet" : "ssh") : null);

  return (
    <div className="not-prose p-4 font-sans">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
        {/* server holati */}
        <div className="rounded-md border border-line bg-surface p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold text-muted">Tarmoq tomonda nima bo‘lyapti</span>
          </div>
          <div className="flex items-center justify-between gap-2 font-mono text-[0.68rem]">
            <div className="rounded border border-accent bg-accent-soft px-2 py-1 text-center">💻 linuxbox</div>
            <div className="relative flex-1 text-center">
              <div className={`h-0.5 w-full ${phase === "remote" || phase === "ask-pass" ? (sess?.proto === "telnet" ? "bg-danger" : "bg-accent") : "bg-line"}`} />
              <AnimatePresence>
                {server === "mitm" && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute left-1/2 top-[-0.9rem] -translate-x-1/2 rounded border border-danger bg-danger-soft px-1 text-danger">
                    😈 o‘rtadagi odam
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="mt-1 text-[0.6rem] text-muted">{sess ? (sess.proto === "ssh" ? "shifrlangan tunnel (22-port)" : "ochiq matn (23-port)") : "ulanish yo‘q"}</div>
            </div>
            <div className={`rounded border px-2 py-1 text-center ${server === "orig" ? "border-info bg-info-soft" : "border-amber bg-amber-soft"}`}>🖥 remote-sys</div>
          </div>
          <div className="mt-2 text-[0.65rem] text-muted">
            Host kaliti barmoq izi: <code className="font-mono text-ink">{FP[server].slice(0, 23)}…</code>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {(
              [
                ["orig", "asl server"],
                ["reinstalled", "🛠 server qayta o‘rnatildi"],
                ["mitm", "😈 hujumchi o‘rtaga tushdi"],
              ] as [Server, string][]
            ).map(([k, l]) => (
              <button
                key={k}
                disabled={phase !== "local"}
                onClick={() => setServer(k)}
                className={`rounded border px-1.5 py-0.5 text-[0.65rem] disabled:opacity-40 ${server === k ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:border-accent"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* known_hosts */}
        <div className="rounded-md border border-line bg-surface p-3">
          <div className="mb-1 text-[0.7rem] font-semibold text-muted">~/.ssh/known_hosts</div>
          <div className="min-h-[3rem] font-mono text-[0.62rem]">
            {known.length === 0 ? (
              <span className="text-muted">(fayl yo‘q — hech bir host hali tanish emas)</span>
            ) : (
              known.map((k, i) => (
                <motion.div key={i + k.key} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className={`truncate ${offending === i ? "rounded bg-danger-soft text-danger" : ""}`}>
                  <span className="mr-1 text-muted">{i + 1}</span>remote-sys,192.168.1.4 ssh-rsa {KEYTXT[k.key]}
                </motion.div>
              ))
            )}
          </div>
          <div className="mt-2 border-t border-line pt-2">
            <div className="mb-1 text-[0.7rem] font-semibold text-muted">
              Tarmoqni tinglovchi (sniffer) ko‘radigan narsa {proto && <span className={proto === "telnet" ? "text-danger" : "text-accent"}>· {proto}</span>}
            </div>
            <div className="flex h-24 flex-col justify-end overflow-hidden font-mono text-[0.6rem] leading-snug">
              {wire.length === 0 && <span className="text-muted">Hali hech narsa yuborilmadi.</span>}
              <AnimatePresence initial={false}>
                {wire.map((w) => (
                  <motion.div key={w.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`truncate ${w.stolen ? "font-semibold text-danger" : w.plain ? "text-danger" : "text-muted"}`}>
                    {w.dir} {w.text.replace(/\n/g, " ⏎ ")}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {acts.map((a) => (
          <motion.button
            key={a.k}
            layout
            whileTap={{ scale: 0.95 }}
            onClick={a.run}
            className={`rounded border px-2 py-1 font-mono text-xs ${a.tone === "accent" ? "border-accent bg-accent-soft" : a.tone === "danger" ? "border-danger/60 bg-danger-soft text-danger" : "border-line bg-surface hover:border-accent"}`}
          >
            {a.label}
          </motion.button>
        ))}
        <button onClick={reset} className="ml-auto text-xs text-muted hover:text-ink">
          Qaytadan
        </button>
      </div>

      <div ref={termRef} className="mt-2 h-52 overflow-auto rounded-md bg-term px-3 py-2 font-mono text-[0.68rem] leading-relaxed text-term-text">
        {lines.length === 0 && <div className="text-term-text/50">ssh remote-sys dan boshlang — birinchi ulanishda host kaliti so‘raladi.</div>}
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre ${l.err ? "text-danger" : l.warn ? "text-amber" : l.dim ? "text-term-text/60" : ""}`}>
            {l.cmd ? (
              <>
                <span className="text-term-green">{l.t.slice(0, l.t.indexOf("$") + 1)}</span>
                {l.t.slice(l.t.indexOf("$") + 1)}
              </>
            ) : (
              l.t
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
