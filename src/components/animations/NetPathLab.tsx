"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 16-bob: ping va traceroute — paketlar marshrutizatorlar orqali qanday yuradi.
 * ping: ECHO_REQUEST → ECHO_REPLY; traceroute: TTL=1,2,3… bilan “Time exceeded” javoblari.
 */

type Node = { short: string; host: string; ip: string; ms: number; kind: "pc" | "router" | "server" };

const ROUTE: Node[] = [
  { short: "linuxbox", host: "linuxbox", ip: "192.168.1.14", ms: 0, kind: "pc" },
  { short: "ipcop", host: "ipcop.localdomain", ip: "192.168.1.1", ms: 1.3, kind: "router" },
  { short: "comcast?", host: "", ip: "?", ms: 9, kind: "router" },
  { short: "rockville", host: "ge-4-13-ur01.rockville.md.bad.comcast.net", ip: "68.87.130.9", ms: 14.9, kind: "router" },
  { short: "newyork", host: "pos-0-8-0-0-cr01.newyork.ny.ibone.comcast.net", ip: "68.86.85.10", ms: 22.3, kind: "router" },
  { short: "chicago", host: "cr2-pos-0-7-3-0.chicago.savvis.net", ip: "204.70.192.109", ms: 42.5, kind: "router" },
  { short: "slashdot.org", host: "slashdot.org", ip: "216.34.181.45", ms: 42.1, kind: "server" },
];
const LAST = ROUTE.length - 1;
const SILENT = 2; // kitobdagi 2-hop: * * *

type Line = { t: string; cmd?: boolean; err?: boolean; dim?: boolean };
type Pkt = { id: number; from: number; to: number; label: string; tone: "req" | "exceeded" | "reply" };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pct = (i: number) => `${(i / LAST) * 100}%`;
const jitter = (base: number) => (base * (0.92 + Math.random() * 0.16)).toFixed(3);

export default function NetPathLab() {
  const [silent, setSilent] = useState(true);
  const [blockPing, setBlockPing] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [pkt, setPkt] = useState<Pkt | null>(null);
  const [drop, setDrop] = useState<number | null>(null);
  const [note, setNote] = useState("Buyruqni tanlang: ping yoki traceroute.");
  const [busy, setBusy] = useState<"ping" | "trace" | null>(null);
  const run = useRef(0);
  const stopPing = useRef(false);
  const termRef = useRef<HTMLDivElement>(null);
  const pid = useRef(0);

  useEffect(() => {
    const el = termRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => () => void (run.current += 1), []);

  const add = (...ls: Line[]) => setLines((l) => [...l, ...ls].slice(-80));

  /** Paketni from → to bo‘ylab bir hopdan bir hopga yuritadi; label har hopda o‘zgarishi mumkin. */
  const travel = async (token: number, from: number, to: number, tone: Pkt["tone"], label: (pos: number) => string) => {
    const step = from < to ? 1 : -1;
    for (let p = from; p !== to; p += step) {
      if (run.current !== token) return false;
      pid.current += 1;
      setPkt({ id: pid.current, from: p, to: p + step, label: label(p), tone });
      await sleep(330);
    }
    return run.current === token;
  };

  const ping = async () => {
    const token = ++run.current;
    stopPing.current = false;
    setBusy("ping");
    setDrop(null);
    const dest = ROUTE[LAST];
    add({ t: `[me@linuxbox ~]$ ping ${dest.host}`, cmd: true }, { t: `PING ${dest.host} (${dest.ip}) 56(84) bytes of data.` });
    let sent = 0;
    const times: number[] = [];
    const t0 = Date.now();
    while (!stopPing.current && run.current === token && sent < 30) {
      sent += 1;
      setNote(`icmp_seq=${sent}: ECHO_REQUEST paketi ${dest.host} ga yo‘l oldi…`);
      if (!(await travel(token, 0, LAST, "req", () => "ECHO_REQUEST"))) return;
      if (blockPing) {
        setPkt(null);
        setDrop(LAST);
        setNote(`icmp_seq=${sent}: server (yoki uning firewall’i) ICMP’ni e’tiborsiz qoldirdi — javob yo‘q, ping jim kutadi.`);
        await sleep(900);
        setDrop(null);
      } else {
        setNote(`icmp_seq=${sent}: server ECHO_REPLY bilan javob berdi — paket qaytmoqda.`);
        if (!(await travel(token, LAST, 0, "reply", () => "ECHO_REPLY"))) return;
        setPkt(null);
        const ms = 2 * dest.ms + 22 + Math.random() * 3;
        times.push(ms);
        add({ t: `64 bytes from ${dest.host} (${dest.ip}): icmp_seq=${sent} ttl=43 time=${ms.toFixed(0)} ms` });
        setNote(`icmp_seq=${sent}: borib-kelish vaqti ≈ ${ms.toFixed(0)} ms. Keyingi paket 1 soniyadan keyin (to‘xtatish — Ctrl-C).`);
        await sleep(450);
      }
    }
    if (run.current !== token) return;
    const recv = times.length;
    const loss = Math.round(((sent - recv) / sent) * 100);
    const out: Line[] = [{ t: "^C" }, { t: `--- ${dest.host} ping statistics ---` }, { t: `${sent} packets transmitted, ${recv} received, ${loss}% packet loss, time ${Date.now() - t0}ms` }];
    if (recv) {
      const min = Math.min(...times), max = Math.max(...times), avg = times.reduce((a, b) => a + b, 0) / recv;
      const mdev = Math.sqrt(times.reduce((a, b) => a + (b - avg) ** 2, 0) / recv);
      out.push({ t: `rtt min/avg/max/mdev = ${min.toFixed(3)}/${avg.toFixed(3)}/${max.toFixed(3)}/${mdev.toFixed(3)} ms` });
    }
    add(...out.map((l, i) => (i === 2 && loss > 0 ? { ...l, err: true } : l)));
    setNote(loss === 0 ? "0% yo‘qotish — tarmoq kartasi, kabellar, marshrutlash va shlyuzlar ishlayapti." : "100% yo‘qotish har doim ham “tarmoq ishlamayapti” degani emas: server ICMP’ni bloklagan bo‘lishi mumkin.");
    setBusy(null);
  };

  const trace = async () => {
    const token = ++run.current;
    setBusy("trace");
    setDrop(null);
    const dest = ROUTE[LAST];
    add({ t: `[me@linuxbox ~]$ traceroute ${dest.host}`, cmd: true }, { t: `traceroute to ${dest.host} (${dest.ip}), 30 hops max, 40 byte packets` });
    for (let ttl = 1; ttl <= LAST; ttl++) {
      setNote(`TTL=${ttl}: har bir marshrutizator TTL ni 1 ga kamaytiradi. TTL 0 bo‘lgan joyda paket “o‘ladi”.`);
      if (!(await travel(token, 0, ttl, "req", (p) => `TTL=${ttl - p}`))) return;
      const n = ROUTE[ttl];
      const num = String(ttl).padStart(2, " ");
      if (ttl === SILENT && silent) {
        setPkt(null);
        setDrop(ttl);
        setNote(`TTL=${ttl}: paket ${ttl}-marshrutizatorda o‘ldi, lekin u “Time exceeded” yubormaydi (sozlamasi, tirbandlik yoki firewall) → * * *`);
        await sleep(1000);
        setDrop(null);
        add({ t: `${num}  * * *`, dim: true });
        continue;
      }
      const isDest = ttl === LAST;
      setNote(isDest ? `TTL=${ttl}: paket manzilga yetdi — server javob qaytaradi, traceroute tugaydi.` : `TTL=${ttl}: TTL 0 ga tushdi → ${n.short} “ICMP Time exceeded” qaytaradi va o‘zini tanitadi.`);
      if (!(await travel(token, ttl, 0, isDest ? "reply" : "exceeded", () => (isDest ? "javob" : "Time exceeded")))) return;
      setPkt(null);
      add({ t: `${num}  ${n.host} (${n.ip})  ${jitter(n.ms)} ms  ${jitter(n.ms)} ms  ${jitter(n.ms)} ms` });
      await sleep(250);
    }
    setNote(`Tayyor: manzilga ${LAST} ta hop. Har qatordagi uchta vaqt — o‘sha marshrutizatorgacha borib-kelishning uchta namunasi.`);
    setBusy(null);
  };

  const reset = () => {
    run.current += 1;
    setBusy(null);
    setPkt(null);
    setDrop(null);
    setLines([]);
    setNote("Buyruqni tanlang: ping yoki traceroute.");
  };

  const tone = pkt?.tone === "reply" ? "bg-accent text-bg" : pkt?.tone === "exceeded" ? "bg-amber text-bg" : "bg-info text-bg";

  return (
    <div className="not-prose p-4 font-sans">
      <div className="overflow-x-auto">
        <div className="relative mx-auto min-w-[560px] overflow-hidden px-10 pb-2 pt-9">
          {/* chiziq */}
          <div className="absolute left-10 right-10 top-[3.35rem] h-0.5 bg-line" />
          {/* tugunlar */}
          <div className="relative h-24">
            {ROUTE.map((n, i) => {
              const off = i === SILENT && silent;
              return (
                <div key={n.short} className="absolute top-0 flex w-20 -translate-x-1/2 flex-col items-center text-center" style={{ left: pct(i) }}>
                  <div
                    className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-base ${
                      n.kind === "pc" ? "border-accent bg-accent-soft" : n.kind === "server" ? "border-info bg-info-soft" : off ? "border-dashed border-muted bg-surface-2" : "border-amber bg-amber-soft"
                    }`}
                  >
                    {n.kind === "pc" ? "💻" : n.kind === "server" ? "🌐" : "⇄"}
                    <AnimatePresence>
                      {drop === i && (
                        <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="absolute -right-2 -top-2 text-sm text-danger">
                          ✕
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="mt-1 text-[0.65rem] font-semibold leading-tight">{i === 0 ? "siz" : `${i}-hop`}</div>
                  <div className="font-mono text-[0.58rem] leading-tight text-muted">{n.short}</div>
                  <div className="font-mono text-[0.55rem] leading-tight text-muted">{off ? "javob bermaydi" : n.ip}</div>
                </div>
              );
            })}
          </div>
          {/* paket: konteyner kengligidagi qatlam x bo‘yicha siljiydi (faqat transform) */}
          <div className="pointer-events-none absolute left-10 right-10 top-1">
            {pkt && (
              <motion.div
                key={pkt.id}
                className="absolute left-0 top-0 w-full"
                initial={{ x: pct(pkt.from) }}
                animate={{ x: pct(pkt.to) }}
                transition={{ duration: 0.3, ease: "linear" }}
              >
                <span className={`absolute left-0 top-0 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[0.6rem] font-semibold shadow ${tone}`}>{pkt.label}</span>
              </motion.div>
            )}
          </div>
        </div>
      </div>
      <p className="mt-1 text-center text-[0.65rem] text-muted">Soddalashtirilgan: kitobdagi marshrut 16 hopdan iborat, bu yerda 6 tasi ko‘rsatilgan.</p>

      <div className="mt-3 min-h-[2.75rem] rounded-md border border-line bg-surface px-3 py-2 text-sm">{note}</div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button disabled={!!busy} onClick={ping} className="rounded border border-line bg-surface px-2 py-1 font-mono text-xs hover:border-accent disabled:opacity-40">
          ping slashdot.org
        </button>
        <button disabled={!!busy} onClick={trace} className="rounded border border-line bg-surface px-2 py-1 font-mono text-xs hover:border-accent disabled:opacity-40">
          traceroute slashdot.org
        </button>
        {busy === "ping" && (
          <button onClick={() => (stopPing.current = true)} className="rounded border border-danger/60 bg-danger-soft px-2 py-1 font-mono text-xs text-danger">
            Ctrl-C
          </button>
        )}
        <label className="ml-2 flex items-center gap-1 text-xs text-muted">
          <input type="checkbox" checked={silent} disabled={!!busy} onChange={(e) => setSilent(e.target.checked)} />
          2-hop jim (* * *)
        </label>
        <label className="flex items-center gap-1 text-xs text-muted">
          <input type="checkbox" checked={blockPing} disabled={!!busy} onChange={(e) => setBlockPing(e.target.checked)} />
          server ICMP’ni bloklaydi
        </label>
        <button onClick={reset} className="ml-auto text-xs text-muted hover:text-ink">
          Qaytadan
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-3 text-[0.65rem] text-muted">
        <span><span className="mr-1 inline-block h-2 w-3 rounded-sm bg-info align-middle" />so‘rov</span>
        <span><span className="mr-1 inline-block h-2 w-3 rounded-sm bg-amber align-middle" />Time exceeded</span>
        <span><span className="mr-1 inline-block h-2 w-3 rounded-sm bg-accent align-middle" />javob</span>
      </div>

      <div ref={termRef} className="mt-2 h-44 overflow-auto rounded-md bg-term px-3 py-2 font-mono text-[0.68rem] leading-relaxed text-term-text">
        {lines.length === 0 && <div className="text-term-text/50">Natija shu yerda chiqadi.</div>}
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre ${l.err ? "text-danger" : l.dim ? "text-term-text/60" : ""}`}>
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
