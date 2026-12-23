"use client";

import { useMemo, useRef, useState } from "react";

/**
 * 3-bob: `less /etc/passwd` simulyatori.
 * Ekrandagi tugmalar yoki (oyna tanlangan bo‘lsa) haqiqiy klaviatura bilan boshqariladi.
 */
const USERS = [
  "root:x:0:0:root:/root:/bin/bash",
  "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin",
  "bin:x:2:2:bin:/bin:/usr/sbin/nologin",
  "sys:x:3:3:sys:/dev:/usr/sbin/nologin",
  "sync:x:4:65534:sync:/bin:/bin/sync",
  "games:x:5:60:games:/usr/games:/usr/sbin/nologin",
  "man:x:6:12:man:/var/cache/man:/usr/sbin/nologin",
  "lp:x:7:7:lp:/var/spool/lpd:/usr/sbin/nologin",
  "mail:x:8:8:mail:/var/mail:/usr/sbin/nologin",
  "news:x:9:9:news:/var/spool/news:/usr/sbin/nologin",
  "uucp:x:10:10:uucp:/var/spool/uucp:/usr/sbin/nologin",
  "proxy:x:13:13:proxy:/bin:/usr/sbin/nologin",
  "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
  "backup:x:34:34:backup:/var/backups:/usr/sbin/nologin",
  "list:x:38:38:Mailing List Manager:/var/list:/usr/sbin/nologin",
  "irc:x:39:39:ircd:/run/ircd:/usr/sbin/nologin",
  "nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin",
  "systemd-network:x:100:102:systemd Network Management:/run/systemd:/usr/sbin/nologin",
  "systemd-resolve:x:101:103:systemd Resolver:/run/systemd:/usr/sbin/nologin",
  "messagebus:x:102:105::/nonexistent:/usr/sbin/nologin",
  "syslog:x:104:111::/home/syslog:/usr/sbin/nologin",
  "avahi:x:110:116:Avahi mDNS daemon:/var/run/avahi-daemon:/usr/sbin/nologin",
  "cups-pk-helper:x:111:117:user for cups-pk-helper service:/home/cups-pk-helper:/usr/sbin/nologin",
  "sshd:x:115:65534::/run/sshd:/usr/sbin/nologin",
  "gdm:x:120:125:Gnome Display Manager:/var/lib/gdm3:/bin/false",
  "me:x:1000:1000:Me,,,:/home/me:/bin/bash",
  "bob:x:1001:1001:Bob,,,:/home/bob:/bin/bash",
  "postgres:x:121:127:PostgreSQL administrator:/var/lib/postgresql:/bin/bash",
];

const ROWS = 9;

export default function LessPager() {
  const lines = USERS;
  const max = Math.max(0, lines.length - ROWS);
  const [top, setTop] = useState(0);
  const [quit, setQuit] = useState(false);
  const [search, setSearch] = useState<string | null>(null); // yozilayotgan qidiruv
  const [term, setTerm] = useState(""); // oxirgi qidiruv
  const [msg, setMsg] = useState("");
  const [last, setLast] = useState("");
  const [match, setMatch] = useState(-1); // oxirgi topilgan qator
  const boxRef = useRef<HTMLDivElement>(null);

  const clamp = (n: number) => Math.max(0, Math.min(max, n));

  const find = (t: string, from: number) => {
    for (let i = from; i < lines.length; i++) if (lines[i].includes(t)) return i;
    return -1;
  };

  const doSearch = (t: string, from: number) => {
    const i = find(t, from);
    if (i < 0) return setMsg("Pattern not found  (press RETURN)");
    setMsg("");
    setMatch(i);
    setTop(clamp(i));
  };

  const act = (key: string) => {
    setLast(key);
    if (quit) {
      if (key === "restart") {
        setQuit(false);
        setTop(0);
      }
      return;
    }
    setMsg("");
    switch (key) {
      case " ":
      case "PageDown":
        return setTop((t) => clamp(t + ROWS));
      case "b":
      case "PageUp":
        return setTop((t) => clamp(t - ROWS));
      case "ArrowDown":
        return setTop((t) => clamp(t + 1));
      case "ArrowUp":
        return setTop((t) => clamp(t - 1));
      case "G":
        return setTop(max);
      case "g":
        return setTop(0);
      case "/":
        return setSearch("");
      case "n":
        return term ? doSearch(term, match + 1) : setMsg("No previous regular expression");
      case "h":
        return setMsg("Yordam ekrani: SUMMARY OF LESS COMMANDS… (simulyatorda qisqartirilgan)");
      case "q":
        return setQuit(true);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (search !== null) {
      e.preventDefault();
      if (e.key === "Enter") {
        setTerm(search);
        setSearch(null);
        doSearch(search, top);
      } else if (e.key === "Escape") setSearch(null);
      else if (e.key === "Backspace") setSearch((s) => (s ?? "").slice(0, -1));
      else if (e.key.length === 1) setSearch((s) => (s ?? "") + e.key);
      return;
    }
    const k = e.key;
    if ([" ", "b", "ArrowDown", "ArrowUp", "G", "g", "/", "n", "h", "q", "PageUp", "PageDown"].includes(k)) {
      e.preventDefault();
      act(k);
    }
  };

  const visible = useMemo(() => lines.slice(top, top + ROWS), [lines, top]);
  const pct = Math.round(((top + ROWS) / lines.length) * 100);
  const atEnd = top >= max;

  const hl = (s: string) => {
    if (!term || !s.includes(term)) return s;
    const parts = s.split(term);
    return parts.flatMap((p, i) =>
      i === 0 ? [p] : [<mark key={i} className="bg-term-text text-term">{term}</mark>, p],
    );
  };

  const keys: [string, string, string][] = [
    ["Space", " ", "bir sahifa oldinga"],
    ["b", "b", "bir sahifa orqaga"],
    ["↓", "ArrowDown", "bir qator pastga"],
    ["↑", "ArrowUp", "bir qator yuqoriga"],
    ["G", "G", "fayl oxiriga"],
    ["g", "g", "fayl boshiga"],
    ["/", "/", "qidirish"],
    ["n", "n", "keyingi topilgan"],
    ["q", "q", "chiqish"],
  ];

  return (
    <div className="not-prose p-3 font-sans">
      <div
        ref={boxRef}
        tabIndex={0}
        onKeyDown={onKey}
        onClick={() => boxRef.current?.focus()}
        className="overflow-hidden rounded-lg border border-black/40 bg-term font-mono text-[0.75rem] leading-[1.55] text-term-text outline-none focus:ring-2 focus:ring-accent sm:text-[0.8rem]"
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3 py-1.5 font-sans text-[0.7rem] text-white/50">
          <span>[me@linuxbox ~]$ less /etc/passwd</span>
          <span>bu yerni bosib, klaviaturadan ham boshqaring</span>
        </div>
        <div className="h-[calc(10*1.55em+1.4rem)] overflow-x-auto overflow-y-hidden px-3 pt-2 whitespace-pre">
          {quit ? (
            <div>
              <span className="text-term-green">[me@linuxbox ~]$</span>{" "}
              <span className="cursor-blink inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-term-green" />
              <div className="mt-3 font-sans text-xs text-white/50">
                less dasturidan chiqdingiz.{" "}
                <button onClick={() => act("restart")} className="text-term-green underline">
                  Qaytadan ochish
                </button>
              </div>
            </div>
          ) : (
            <>
              {visible.map((l, i) => (
                <div key={top + i}>{hl(l)}</div>
              ))}
              <div className="mt-0.5 inline-block bg-term-text px-1 text-term">
                {search !== null
                  ? `/${search}▌`
                  : msg || (atEnd ? "(END)" : top === 0 ? "/etc/passwd" : `:  ${pct}%`)}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-9">
        {keys.map(([label, k, desc]) => (
          <button
            key={k}
            onClick={() => (k === "/" ? (boxRef.current?.focus(), act("/")) : act(k))}
            className={`flex flex-col items-center rounded-md border px-1 py-1.5 transition ${
              last === k ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-accent"
            }`}
          >
            <kbd className="font-mono text-sm font-bold">{label}</kbd>
            <span className="text-center text-[0.62rem] leading-tight text-muted">{desc}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        Qidirish uchun <b>/</b> ni bosing, so‘ng terminal oynasida masalan <code>bash</code> deb yozib Enter bosing; keyingisi uchun <b>n</b>.
      </p>
    </div>
  );
}
