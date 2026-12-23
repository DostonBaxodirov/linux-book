"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { chapterLabel, chapters, parts, toRoman, type Chapter } from "@/content/chapters";
import { StatusDot } from "./StatusDot";

/** Yon menyu: qismlar va boblar ro‘yxati, holat belgilari bilan. */
export function ChapterNav() {
  const pathname = usePathname();
  const groups = [
    { id: 0, title: null as string | null, items: chapters.filter((c) => c.part === 0) },
    ...parts.map((p) => ({
      id: p.id,
      title: `${toRoman(p.id)} qism. ${p.titleUz}`,
      items: chapters.filter((c) => c.part === p.id),
    })),
  ];

  return (
    <nav className="space-y-5 text-sm">
      {groups.map((g) => (
        <div key={g.id}>
          {g.title && (
            <div className="mb-1.5 px-2 text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
              {g.title}
            </div>
          )}
          <ul className="space-y-0.5">
            {g.items.map((ch) => (
              <NavItem key={ch.slug} ch={ch} active={pathname === `/bob/${ch.slug}`} />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NavItem({ ch, active }: { ch: Chapter; active: boolean }) {
  const ready = ch.status !== "todo";
  return (
    <li>
      <Link
        href={`/bob/${ch.slug}`}
        className={`flex items-start gap-2 rounded-md px-2 py-1.5 leading-snug transition ${
          active
            ? "bg-accent-soft font-semibold text-accent"
            : ready
              ? "hover:bg-surface-2"
              : "text-muted/70 hover:bg-surface-2"
        }`}
      >
        <span className="w-8 shrink-0 font-mono text-xs leading-5 text-muted">
          {ch.number === 0 ? "—" : chapterLabel(ch).replace("-bob", "")}
        </span>
        <span className="flex-1">{ch.titleUz}</span>
        <StatusDot status={ch.status} />
      </Link>
    </li>
  );
}
