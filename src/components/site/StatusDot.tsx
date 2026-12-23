import type { Chapter } from "@/content/chapters";

export function StatusDot({ status }: { status: Chapter["status"] }) {
  const map = {
    done: ["bg-accent", "Tarjima qilingan"],
    "in-progress": ["bg-amber", "Jarayonda"],
    todo: ["bg-line", "Hali tarjima qilinmagan"],
  } as const;
  const [cls, label] = map[status];
  return <span title={label} className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${cls}`} />;
}
