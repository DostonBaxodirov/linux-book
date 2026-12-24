"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 15-bob: USB fleshkani ulash, mount/umount, "device is busy" va bufer (nega umount muhim).
 */

type Line = { t: string; cmd?: boolean; err?: boolean; dim?: boolean };
type St = {
  plugged: boolean;
  mounted: boolean;
  inFlash: boolean;
  onDisk: string[]; // fleshkaga haqiqatan yozilgan fayllar
  buffer: string[]; // xotirada kutib turgan yozuvlar
  corrupted: boolean;
  copied: number;
};

const INIT: St = { plugged: false, mounted: false, inFlash: false, onDisk: ["photo.jpg"], buffer: [], corrupted: false, copied: 0 };
const NEW_FILES = ["notes.txt", "report.odt", "music.ogg"];

const KLOG = [
  "Jul 23 10:07:53 linuxbox kernel: usb 3-2: new full speed USB device using uhci_hcd and address 2",
  "Jul 23 10:07:53 linuxbox kernel: scsi3 : SCSI emulation for USB Mass Storage devices",
  "Jul 23 10:07:59 linuxbox kernel: sd 3:0:0:0: [sdb] 31263 512-byte hardware sectors (16 MB)",
  "Jul 23 10:07:59 linuxbox kernel: sd 3:0:0:0: [sdb] Write Protect is off",
  "Jul 23 10:07:59 linuxbox kernel: sdb: sdb1",
  "Jul 23 10:07:59 linuxbox kernel: sd 3:0:0:0: [sdb] Attached SCSI removable disk",
];

export default function MountLab() {
  const [s, setS] = useState<St>(INIT);
  const [lines, setLines] = useState<Line[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const prompt = s.inFlash ? "[me@linuxbox flash]$" : "[me@linuxbox ~]$";
  const say = (cmd: string | null, out: Line[] = []) => setLines((l) => [...l, ...(cmd !== null ? [{ t: `${prompt} ${cmd}`, cmd: true }] : []), ...out].slice(-120));
  const o = (t: string, err = false): Line => ({ t, err });

  type Act = { k: string; label: string; on: boolean; run: () => void; danger?: boolean };
  const acts: Act[] = [
    {
      k: "plug",
      label: "🔌 USB fleshkani ulash",
      on: !s.plugged,
      run: () => {
        say("sudo tail -f /var/log/messages", [...KLOG.map((t) => ({ t, dim: true })), o("^C")]);
        setS({ ...s, plugged: true });
      },
    },
    {
      k: "mount",
      label: "sudo mount /dev/sdb1 /mnt/flash",
      on: s.plugged && !s.mounted,
      run: () => {
        say("sudo mount /dev/sdb1 /mnt/flash", s.corrupted ? [o("mount: /mnt/flash: wrong fs type, bad option, bad superblock on /dev/sdb1, missing codepage or helper program, or other error.", true)] : []);
        if (!s.corrupted) setS({ ...s, mounted: true });
      },
    },
    {
      k: "df",
      label: "df",
      on: true,
      run: () =>
        say("df", [
          o("Filesystem           1K-blocks      Used Available Use% Mounted on"),
          o("/dev/sda2             15115452   5186944   9775164  35% /"),
          o("/dev/sda5             59631908  31777376  24776480  57% /home"),
          o("/dev/sda1               147764     17277    122858  13% /boot"),
          o("tmpfs                   776808         0    776808   0% /dev/shm"),
          ...(s.mounted ? [o(`/dev/sdb1                15560  ${String(1200 * (s.onDisk.length + s.buffer.length)).padStart(8)}  ${String(15560 - 1200 * (s.onDisk.length + s.buffer.length)).padStart(8)}  ${String(Math.round((800 * (s.onDisk.length + s.buffer.length)) / 100)).padStart(2)}% /mnt/flash`)] : []),
        ]),
    },
    {
      k: "cp",
      label: `cp ${NEW_FILES[s.copied % NEW_FILES.length]} /mnt/flash`,
      on: s.mounted && s.copied < NEW_FILES.length,
      run: () => {
        const f = NEW_FILES[s.copied];
        say(`cp ${f} /mnt/flash`);
        setS({ ...s, buffer: [...s.buffer, f], copied: s.copied + 1 });
      },
    },
    {
      k: "ls",
      label: "ls /mnt/flash",
      on: true,
      run: () => say("ls /mnt/flash", s.mounted ? [o([...s.onDisk, ...s.buffer].join("  ") || " ")] : []),
    },
    {
      k: "cd",
      label: s.inFlash ? "cd" : "cd /mnt/flash",
      on: true,
      run: () => {
        say(s.inFlash ? "cd" : "cd /mnt/flash");
        setS({ ...s, inFlash: !s.inFlash });
      },
    },
    {
      k: "sync",
      label: "sync",
      on: s.buffer.length > 0,
      run: () => {
        say("sync");
        setS({ ...s, onDisk: [...s.onDisk, ...s.buffer], buffer: [] });
      },
    },
    {
      k: "umount",
      label: "sudo umount /dev/sdb1",
      on: s.mounted,
      run: () => {
        if (s.inFlash) {
          say("sudo umount /dev/sdb1", [o("umount: /mnt/flash: device is busy", true)]);
          return;
        }
        say("sudo umount /dev/sdb1");
        setS({ ...s, mounted: false, onDisk: [...s.onDisk, ...s.buffer], buffer: [] });
      },
    },
    {
      k: "fsck",
      label: "sudo fsck /dev/sdb1",
      on: s.plugged && !s.mounted && s.corrupted,
      run: () => {
        say("sudo fsck /dev/sdb1", [
          o("fsck from util-linux 2.31.1"),
          o("fsck.fat 4.1 (2017-01-24)"),
          o("/dev/sdb1: 1 files, 3/7789 clusters"),
          o("Free cluster summary wrong (7786 vs. really 7785)"),
          o("1) Correct"),
          o("2) Don't correct"),
          o("? 1"),
          o("Perform changes ? (y/n) y"),
        ]);
        setS({ ...s, corrupted: false });
      },
    },
    {
      k: "pull",
      label: "⏏ Fleshkani sug‘urib olish",
      on: s.plugged,
      danger: s.mounted,
      run: () => {
        if (s.mounted && s.buffer.length) {
          say(null, [o(`(fleshka umount qilinmasdan sug‘urildi — ${s.buffer.join(", ")} diskka yozilmay qoldi, katalog yozuvlari buzildi)`, true)]);
          setS({ ...s, plugged: false, mounted: false, buffer: [], corrupted: true, inFlash: false });
        } else {
          if (s.mounted) say(null, [o("(fleshka umount qilinmasdan sug‘urildi — bu safar omad kulib boqdi: buferda yozilmagan ma’lumot yo‘q edi)", true)]);
          setS({ ...s, plugged: false, mounted: false, inFlash: false });
        }
      },
    },
  ];

  return (
    <div className="not-prose p-4 font-sans">
      {/* sxema */}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        {/* fayl tizimi daraxti */}
        <div className="rounded-md border border-line bg-surface p-3 font-mono text-xs">
          <div className="mb-1 font-sans text-[0.7rem] font-semibold text-muted">Yagona fayl tizimi daraxti</div>
          <div>/</div>
          <div className="pl-3">├ bin, etc, home …</div>
          <div className="pl-3">└ mnt</div>
          <div className="flex items-center gap-2 pl-8">
            <span className={s.inFlash ? "rounded bg-accent-soft px-1 text-accent" : ""}>└ flash</span>
            <span className="font-sans text-[0.65rem] text-muted">{s.mounted ? "← /dev/sdb1 ulangan" : "(bo‘sh katalog — ulanish nuqtasi)"}</span>
          </div>
          <AnimatePresence>
            {s.mounted && (
              <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="pl-14">
                {[...s.onDisk, ...s.buffer].map((f) => (
                  <div key={f}>
                    └ {f}
                    {s.buffer.includes(f) && <span className="ml-1 font-sans text-[0.6rem] text-amber">(hali xotirada)</span>}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* bufer */}
        <div className="flex min-w-[8.5rem] flex-col items-center justify-center rounded-md border border-dashed border-amber/60 bg-amber-soft/40 p-2 text-center">
          <div className="text-[0.7rem] font-semibold text-amber">RAM buferi</div>
          <div className="text-[0.6rem] text-muted">yozilishini kutayotgan ma’lumot</div>
          <div className="mt-1 flex min-h-[2.5rem] flex-col gap-1">
            <AnimatePresence>
              {s.buffer.map((f) => (
                <motion.code key={f} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="rounded bg-amber px-1.5 font-mono text-[0.65rem] text-bg">
                  {f}
                </motion.code>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* qurilma */}
        <div className="flex min-w-[9rem] flex-col items-center justify-center rounded-md border border-line bg-surface p-2">
          <AnimatePresence mode="wait">
            {s.plugged ? (
              <motion.div key="usb" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="text-center">
                <div className="mx-auto h-3 w-6 rounded-t-sm bg-muted/50" />
                <div className={`w-28 rounded-md border-2 px-2 py-1.5 ${s.corrupted ? "border-danger" : "border-info"} bg-info-soft`}>
                  <div className="font-mono text-[0.7rem] font-semibold">/dev/sdb</div>
                  <div className="mt-1 rounded border border-info/50 bg-surface px-1 font-mono text-[0.62rem]">sdb1 · vfat</div>
                  <div className="mt-1 text-left font-mono text-[0.6rem] text-muted">
                    {s.corrupted ? <span className="text-danger">fayl tizimi buzilgan!</span> : s.onDisk.map((f) => <div key={f}>{f}</div>)}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center text-xs text-muted">
                USB port bo‘sh
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* tugmalar */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {acts
          .filter((a) => a.on)
          .map((a) => (
            <motion.button
              key={a.k}
              layout
              whileTap={{ scale: 0.95 }}
              onClick={a.run}
              className={`rounded border px-2 py-1 font-mono text-xs transition ${a.danger ? "border-danger/60 bg-danger-soft text-danger" : "border-line bg-surface hover:border-accent"}`}
            >
              {a.label}
            </motion.button>
          ))}
        <button
          onClick={() => {
            setS(INIT);
            setLines([]);
          }}
          className="ml-auto text-xs text-muted hover:text-ink"
        >
          Qaytadan
        </button>
      </div>

      <div ref={ref} className="mt-2 h-48 overflow-auto rounded-md bg-term px-3 py-2 font-mono text-[0.68rem] leading-relaxed text-term-text">
        {lines.length === 0 && <div className="text-term-text/50">Fleshkani ulashdan boshlang.</div>}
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
