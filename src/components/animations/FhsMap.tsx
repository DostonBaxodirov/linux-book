"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/**
 * 3-bob: Linux katalog tuzilmasi (FHS) — vazifasiga ko‘ra guruhlangan interaktiv xarita.
 * Har bir katalog uchun: vazifasi, “uy” o‘xshatishi va sinab ko‘rish uchun buyruq.
 */
type Dir = { path: string; vazifa: string; oxshatish: string; buyruq: string };
type Group = { nom: string; rang: string; dirs: Dir[] };

const GROUPS: Group[] = [
  {
    nom: "Dasturlar",
    rang: "border-[#5ee39a] bg-[#5ee39a]/10",
    dirs: [
      { path: "/bin", vazifa: "Tizim yuklanishi va ishlashi uchun zarur dasturlar", oxshatish: "Uydagi asosiy asboblar qutisi: bolg‘a, otvyortka — doim qo‘l ostida", buyruq: "ls /bin | head" },
      { path: "/sbin", vazifa: "Superfoydalanuvchi uchun tizim dasturlari", oxshatish: "Faqat ustaning asboblari: elektr shiti kaliti, payvand apparati", buyruq: "ls /sbin | head" },
      { path: "/usr/bin", vazifa: "Distributiv o‘rnatgan foydalanuvchi dasturlari (minglab)", oxshatish: "Katta ustaxona: deyarli barcha asbob-uskunalar shu yerda", buyruq: "ls /usr/bin | wc -l" },
      { path: "/usr/sbin", vazifa: "Qo‘shimcha tizim ma’murchiligi dasturlari", oxshatish: "Ustaxonaning qulflangan burchagi", buyruq: "ls /usr/sbin | head" },
      { path: "/usr/local", vazifa: "Distributivga kirmagan, o‘zingiz o‘rnatgan dasturlar", oxshatish: "O‘zingiz qurgan qo‘shimcha xona — boshida bo‘sh turadi", buyruq: "ls -l /usr/local" },
      { path: "/opt", vazifa: "“Ixtiyoriy” (ko‘pincha tijoriy) dasturlar", oxshatish: "Ijaraga olingan jihozlar uchun alohida joy", buyruq: "ls /opt" },
    ],
  },
  {
    nom: "Sozlamalar",
    rang: "border-[#f2b84b] bg-[#f2b84b]/10",
    dirs: [
      { path: "/etc", vazifa: "Butun tizim bo‘yicha konfiguratsiya fayllari (matnli)", oxshatish: "Uyning boshqaruv xonasi: elektr, suv, isitish sozlamalari shu yerda", buyruq: "less /etc/fstab" },
    ],
  },
  {
    nom: "Foydalanuvchilar",
    rang: "border-[#7cb7ff] bg-[#7cb7ff]/10",
    dirs: [
      { path: "/home", vazifa: "Har bir foydalanuvchining shaxsiy katalogi", oxshatish: "Oila a’zolarining shaxsiy xonalari", buyruq: "ls /home" },
      { path: "/root", vazifa: "root hisobining uy katalogi", oxshatish: "Uy egasining alohida kabineti", buyruq: "ls -ld /root" },
    ],
  },
  {
    nom: "Kutubxonalar va ma’lumotlar",
    rang: "border-[#c792ea] bg-[#c792ea]/10",
    dirs: [
      { path: "/lib", vazifa: "Asosiy tizim dasturlari uchun umumiy kutubxonalar (Windows’dagi DLL kabi)", oxshatish: "Barcha asboblar uchun umumiy ehtiyot qismlar ombori", buyruq: "ls /lib | head" },
      { path: "/usr/lib", vazifa: "/usr/bin dasturlari uchun kutubxonalar", oxshatish: "Ustaxonaning ehtiyot qismlar javoni", buyruq: "ls /usr/lib | head" },
      { path: "/usr/share", vazifa: "Dasturlar umumiy foydalanadigan ma’lumotlar: ikonkalar, fon rasmlari, tovushlar", oxshatish: "Uydagi umumiy kutubxona va albomlar", buyruq: "ls /usr/share | head" },
      { path: "/usr/share/doc", vazifa: "Paketlar bo‘yicha hujjatlar", oxshatish: "Jihozlarning qo‘llanmalari saqlanadigan papka", buyruq: "ls /usr/share/doc | head" },
    ],
  },
  {
    nom: "O‘zgaruvchan ma’lumotlar",
    rang: "border-[#ff8a7a] bg-[#ff8a7a]/10",
    dirs: [
      { path: "/var", vazifa: "Tez-tez o‘zgaradigan ma’lumotlar: ma’lumotlar bazalari, navbatlar, pochta", oxshatish: "Har kuni to‘lib-bo‘shab turadigan omborxona", buyruq: "ls /var" },
      { path: "/var/log", vazifa: "Jurnal (log) fayllari — tizim faoliyati yozuvlari", oxshatish: "Uyning kundalik daftari: kim keldi, nima buzildi", buyruq: "ls -l /var/log" },
      { path: "/tmp", vazifa: "Dasturlarning vaqtinchalik fayllari", oxshatish: "Qoralama uchun stol — kechqurun tozalanadi", buyruq: "ls -l /tmp" },
    ],
  },
  {
    nom: "Maxsus va virtual",
    rang: "border-[#89ddff] bg-[#89ddff]/10",
    dirs: [
      { path: "/dev", vazifa: "Qurilma tugunlari — yadro taniydigan qurilmalar ro‘yxati", oxshatish: "Devordagi rozetkalar: har bir qurilma uchun alohida ulanish joyi", buyruq: "ls /dev | head" },
      { path: "/proc", vazifa: "Yadro yuritadigan virtual fayl tizimi — yadroga “ko‘zcha”", oxshatish: "Avtomobil asboblar paneli: spidometr, harorat — real vaqtdagi ko‘rsatkichlar", buyruq: "less /proc/cpuinfo" },
      { path: "/boot", vazifa: "Linux yadrosi, boshlang‘ich RAM disk va yuklovchi", oxshatish: "Dvigatelni o‘t oldiruvchi kalit va starter", buyruq: "ls /boot" },
    ],
  },
  {
    nom: "Qurilmalarni ulash",
    rang: "border-[#ffcb6b] bg-[#ffcb6b]/10",
    dirs: [
      { path: "/media", vazifa: "Avtomatik ulanadigan olinadigan qurilmalar (USB, CD) uchun ulanish nuqtalari", oxshatish: "Mehmonlar uchun avtomatik ochiladigan eshik", buyruq: "ls /media" },
      { path: "/mnt", vazifa: "Qo‘lda ulanadigan qurilmalar uchun (eski tizimlarda)", oxshatish: "Kalit bilan qo‘lda ochiladigan eshik", buyruq: "ls /mnt" },
      { path: "/lost+found", vazifa: "Fayl tizimi shikastlanganda tiklangan qismlar uchun", oxshatish: "Topilmalar byurosi — odatda bo‘sh turadi", buyruq: "sudo ls /lost+found" },
    ],
  },
];

export default function FhsMap() {
  const [sel, setSel] = useState<Dir>(GROUPS[1].dirs[0]);

  return (
    <div className="not-prose p-4 font-sans">
      <div className="mb-3 text-center font-mono text-lg font-bold">/</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GROUPS.map((g) => (
          <div key={g.nom} className={`rounded-lg border-l-4 p-2.5 ${g.rang}`}>
            <div className="mb-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted">{g.nom}</div>
            <div className="flex flex-wrap gap-1">
              {g.dirs.map((d) => (
                <button
                  key={d.path}
                  onClick={() => setSel(d)}
                  onMouseEnter={() => setSel(d)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[0.78rem] transition ${
                    sel.path === d.path ? "bg-ink text-bg" : "bg-bg hover:bg-surface-2"
                  }`}
                >
                  {d.path}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={sel.path}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="mt-4 grid gap-3 rounded-lg border border-line bg-bg p-4 sm:grid-cols-[auto_1fr]"
        >
          <div className="font-mono text-2xl font-bold text-accent">{sel.path}</div>
          <div className="space-y-1.5 text-sm">
            <div>{sel.vazifa}</div>
            <div className="text-muted">🏠 {sel.oxshatish}</div>
            <div className="inline-block rounded bg-term px-2 py-1 font-mono text-xs text-term-text">
              <span className="text-term-green">$</span> {sel.buyruq}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
