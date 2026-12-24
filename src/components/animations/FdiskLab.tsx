"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 15-bob: fdisk seansi (m, p, l, t, n, d, w, q) va undan keyin mkfs / fsck.
 * O‘zgarishlar w bosilgunicha faqat xotirada turadi; bo‘lim turi (Id) fayl tizimini o‘zgartirmaydi.
 */

type Part = { start: number; end: number; id: string };
type Mode = "shell" | "cmd" | "hex" | "n-num" | "n-first" | "n-last";
type Line = { t: string; cmd?: boolean; err?: boolean };

const TYPES: Record<string, string> = { b: "W95 FAT32", c: "W95 FAT32 (LBA)", "7": "HPFS/NTFS", "82": "Linux swap / Solaris", "83": "Linux", "8e": "Linux LVM", ef: "EFI (FAT-12/16/32)" };
const MENU = [
  "Command action",
  "   a   toggle a bootable flag",
  "   b   edit bsd disklabel",
  "   c   toggle the dos compatibility flag",
  "   d   delete a partition",
  "   l   list known partition types",
  "   m   print this menu",
  "   n   add a new partition",
  "   o   create a new empty DOS partition table",
  "   p   print the partition table",
  "   q   quit without saving changes",
  "   s   create a new empty Sun disklabel",
  "   t   change a partition's system id",
  "   u   change display/entry units",
  "   v   verify the partition table",
  "   w   write table to disk and exit",
  "   x   extra functionality (experts only)",
];
const MKFS_EXT4 = [
  "mke2fs 1.42.9 (28-Dec-2013)",
  "Filesystem label=",
  "OS type: Linux",
  "Block size=1024 (log=0)",
  "Fragment size=1024 (log=0)",
  "3904 inodes, 15608 blocks",
  "780 blocks (5.00%) reserved for the super user",
  "First data block=1",
  "2 block groups",
  "8192 blocks per group, 8192 fragments per group",
  "1952 inodes per group",
  "Superblock backups stored on blocks:",
  "    8193",
  "",
  "Writing inode tables: done",
  "Creating journal (1024 blocks): done",
  "Writing superblocks and filesystem accounting information: done",
];

export default function FdiskLab() {
  const [disk, setDisk] = useState<Part[]>([{ start: 2, end: 1008, id: "b" }]); // diskdagi jadval
  const [mem, setMem] = useState<Part[]>(disk); // fdisk xotirasidagi jadval
  const [fs, setFs] = useState<string | null>("vfat"); // sdb1 dagi fayl tizimi
  const [mode, setMode] = useState<Mode>("shell");
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [draft, setDraft] = useState<{ first: number }>({ first: 2 });
  const ref = useRef<HTMLDivElement>(null);
  const inp = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const add = (...l: Line[]) => setLines((x) => [...x, ...l].slice(-160));
  const o = (t: string, err = false): Line => ({ t, err });
  const promptOf = (m: Mode) =>
    m === "shell" ? "[me@linuxbox ~]$ " : m === "cmd" ? "Command (m for help): " : m === "hex" ? "Hex code (type L to list codes): " : m === "n-num" ? "Partition number (1-4, default 1): " : m === "n-first" ? `First cylinder (2-1008, default 2): ` : `Last cylinder, +cylinders or +size{K,M,G} (${draft.first}-1008, default 1008): `;
  const dirty = JSON.stringify(mem) !== JSON.stringify(disk);

  const printTable = (t: Part[]) => [
    o(""),
    o("Disk /dev/sdb: 16 MB, 16006656 bytes"),
    o("1 heads, 31 sectors/track, 1008 cylinders"),
    o("Units = cylinders of 31 * 512 = 15872 bytes"),
    o(""),
    o("   Device Boot      Start         End      Blocks   Id  System"),
    ...t.map((p, i) => o(`/dev/sdb${i + 1}${" ".repeat(13)}${String(p.start).padStart(5)}${String(p.end).padStart(12)}${(String(Math.floor(((p.end - p.start + 1) * 15872) / 1024)) + "+").padStart(12)}${p.id.padStart(5)}  ${TYPES[p.id] ?? "Unknown"}`)),
    o(""),
  ];

  const exec = (raw: string) => {
    const v = raw.trim();
    add({ t: promptOf(mode) + raw, cmd: true });
    if (mode === "shell") {
      if (/^sudo fdisk \/dev\/sdb$/.test(v)) {
        setMem(disk);
        setMode("cmd");
        add(o(""), o("Welcome to fdisk (util-linux 2.23.2)."), o("Changes will remain in memory only, until you decide to write them."), o("Be careful before using the write command."), o(""));
      } else if (/^sudo fdisk \/dev\/sdb1$/.test(v)) {
        add(o("(fdisk butun qurilmani talab qiladi: /dev/sdb, bo‘lim emas)", true));
      } else if (/^sudo mkfs -t (ext4|vfat) \/dev\/sdb1$/.test(v)) {
        if (!disk.length) return add(o("mke2fs: The file /dev/sdb1 does not exist and no size was specified.", true));
        const t = v.includes("ext4") ? "ext4" : "vfat";
        add(...(t === "ext4" ? MKFS_EXT4.map((x) => o(x)) : [o("mkfs.fat 3.0.20 (12 Jun 2013)")]));
        setFs(t);
      } else if (/^sudo fsck \/dev\/sdb1$/.test(v)) {
        if (!disk.length) return add(o("fsck.ext2: No such file or directory while trying to open /dev/sdb1", true));
        if (fs === "ext4") add(o("fsck from util-linux 2.23.2"), o("e2fsck 1.42.9 (28-Dec-2013)"), o("/dev/sdb1: clean, 11/3904 files, 1661/15608 blocks"));
        else if (fs === "vfat") add(o("fsck from util-linux 2.23.2"), o("fsck.fat 3.0.20 (12 Jun 2013)"), o("/dev/sdb1: 0 files, 0/7789 clusters"));
        else add(o("fsck.ext2: Bad magic number in super-block while trying to open /dev/sdb1", true));
      } else if (v) add(o("(simulyator: quyidagi tayyor buyruqlardan birini yozing)", true));
      return;
    }
    if (mode === "hex") {
      const code = v.toLowerCase();
      if (code === "l") {
        add(...Object.entries(TYPES).map(([k, n]) => o(` ${k.padStart(2)}  ${n}`)));
        return;
      }
      if (!TYPES[code]) {
        add(o(`Type ${v} is not supported (simulyatorda: b, c, 7, 82, 83, 8e, ef)`, true));
        setMode("cmd");
        return;
      }
      setMem(mem.map((p, i) => (i === 0 ? { ...p, id: code } : p)));
      add(o(`Changed system type of partition 1 to ${code} (${TYPES[code]})`), o(""));
      setMode("cmd");
      return;
    }
    if (mode === "n-num") {
      setMode("n-first");
      return;
    }
    if (mode === "n-first") {
      const f = v ? parseInt(v) : 2;
      if (Number.isNaN(f) || f < 2 || f > 1008) {
        add(o("Value out of range.", true));
        return;
      }
      setDraft({ first: f });
      setMode("n-last");
      return;
    }
    if (mode === "n-last") {
      const l = v ? parseInt(v) : 1008;
      if (Number.isNaN(l) || l < draft.first || l > 1008) {
        add(o("Value out of range.", true));
        return;
      }
      setMem([{ start: draft.first, end: l, id: "83" }]);
      add(o(`Partition 1 of type Linux and of size ${Math.round(((l - draft.first + 1) * 15872) / 1048576)} MiB is set`), o(""));
      setMode("cmd");
      return;
    }
    // cmd
    switch (v) {
      case "m":
        add(...MENU.map((x) => o(x)), o(""));
        break;
      case "p":
        add(...printTable(mem));
        break;
      case "l":
        add(...Object.entries(TYPES).map(([k, n]) => o(` ${k.padStart(2)}  ${n}`)), o(""));
        break;
      case "t":
        if (!mem.length) {
          add(o("No partition is defined yet!", true), o(""));
          break;
        }
        add(o("Selected partition 1"));
        setMode("hex");
        break;
      case "d":
        if (!mem.length) {
          add(o("No partition is defined yet!", true), o(""));
          break;
        }
        add(o("Selected partition 1"), o("Partition 1 is deleted"), o(""));
        setMem([]);
        break;
      case "n":
        if (mem.length) {
          add(o("(simulyatorda faqat bitta bo‘lim: avval d bilan o‘chiring)", true), o(""));
          break;
        }
        add(o("Partition type:"), o("   p   primary (0 primary, 0 extended, 4 free)"), o("   e   extended"), o("Select (default p): p"));
        setMode("n-num");
        break;
      case "w":
        add(o("The partition table has been altered!"), o(""), o("Calling ioctl() to re-read partition table."), o(""), o("WARNING: If you have created or modified any DOS 6.x"), o("partitions, please see the fdisk manual page for additional"), o("information."), o("Syncing disks."));
        if (JSON.stringify(mem.map((p) => [p.start, p.end])) !== JSON.stringify(disk.map((p) => [p.start, p.end]))) setFs(null);
        setDisk(mem);
        setMode("shell");
        break;
      case "q":
        setMem(disk);
        setMode("shell");
        break;
      case "":
        break;
      default:
        add(o(`${v}: unknown command`, true));
    }
  };

  const submit = (t: string) => {
    exec(t);
    setInput("");
    inp.current?.focus();
  };

  const chips = mode === "shell" ? ["sudo fdisk /dev/sdb", "sudo mkfs -t ext4 /dev/sdb1", "sudo mkfs -t vfat /dev/sdb1", "sudo fsck /dev/sdb1"] : mode === "cmd" ? ["m", "p", "l", "t", "d", "n", "w", "q"] : mode === "hex" ? ["83", "b", "L"] : ["(Enter — sukut qiymati)"];

  const table = mode === "shell" ? disk : mem;
  const p1 = table[0];

  return (
    <div className="not-prose p-4 font-sans">
      {/* disk ko‘rinishi */}
      <div className="rounded-md border border-line bg-surface p-3">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono font-semibold">/dev/sdb · 16 MB</span>
          {mode !== "shell" && (
            <motion.span key={String(dirty)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`rounded px-1.5 text-[0.65rem] ${dirty ? "bg-amber-soft text-amber" : "bg-surface-2 text-muted"}`}>
              {dirty ? "o‘zgarishlar faqat xotirada — w bosilmaguncha diskka yozilmaydi" : "xotiradagi jadval = diskdagi jadval"}
            </motion.span>
          )}
        </div>
        <div className="relative flex h-12 overflow-hidden rounded border border-line bg-surface-2">
          <div className="w-[0.2%] bg-muted/40" title="MBR" />
          {p1 ? (
            <motion.div
              key={`${p1.id}-${p1.start}-${p1.end}`}
              initial={{ opacity: 0, scaleX: 0.9 }}
              animate={{ opacity: 1, scaleX: 1 }}
              style={{ width: `${((p1.end - p1.start + 1) / 1007) * 99.8}%`, transformOrigin: "left" }}
              className={`flex flex-col justify-center px-2 font-mono text-[0.68rem] ${p1.id === "83" ? "bg-accent-soft text-accent" : "bg-info-soft text-info"}`}
            >
              <span className="font-semibold">sdb1 · Id {p1.id} ({TYPES[p1.id]})</span>
              <span className="text-ink">fayl tizimi: {mode === "shell" || !dirty ? (fs ?? "yo‘q (mkfs kerak)") : `${fs ?? "yo‘q"} (o‘zgarmaydi)`}</span>
            </motion.div>
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-muted">ajratilmagan bo‘sh joy</div>
          )}
        </div>
        <p className="mt-1 text-[0.68rem] text-muted">Bo‘lim turi (Id) — jadvaldagi “yorliq”. Fayl tizimini faqat mkfs yaratadi: Id ni 83 ga almashtirish fleshkadagi vfat ni ext4 ga aylantirmaydi.</p>
      </div>

      {/* terminal */}
      <div ref={ref} onClick={() => inp.current?.focus()} className="mt-2 h-64 overflow-auto rounded-md bg-term px-3 py-2 font-mono text-[0.68rem] leading-relaxed text-term-text">
        {lines.length === 0 && <div className="text-term-text/50">“sudo fdisk /dev/sdb” dan boshlang (yozing yoki pastdagi tugmani bosing). Fleshka allaqachon umount qilingan.</div>}
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre ${l.err ? "text-danger" : ""}`}>
            {l.cmd ? <span className="text-term-green">{l.t}</span> : l.t}
          </div>
        ))}
        <form
          className="flex"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <span className="whitespace-pre text-term-green">{promptOf(mode)}</span>
          <input ref={inp} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} aria-label="fdisk buyrug‘i" className="min-w-0 flex-1 bg-transparent text-term-text caret-term-green outline-none" />
        </form>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <button key={c} disabled={c.startsWith("(")} onClick={() => submit(c.startsWith("(") ? "" : c)} className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-xs hover:border-accent disabled:opacity-60">
            {c}
          </button>
        ))}
        {mode.startsWith("n-") && (
          <button onClick={() => submit("")} className="rounded border border-accent bg-accent-soft px-2 py-0.5 font-mono text-xs text-accent">
            Enter
          </button>
        )}
        <button
          onClick={() => {
            setDisk([{ start: 2, end: 1008, id: "b" }]);
            setMem([{ start: 2, end: 1008, id: "b" }]);
            setFs("vfat");
            setMode("shell");
            setLines([]);
          }}
          className="ml-auto text-xs text-muted hover:text-ink"
        >
          Qaytadan
        </button>
      </div>
    </div>
  );
}
