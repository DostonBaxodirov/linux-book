import type { ReactNode } from "react";

/**
 * Ta'rif — murakkab atamaning akademik ta'rifi.
 *   <Tarif atama="Shell" asl="shell">Foydalanuvchi buyruqlarini ...</Tarif>
 */
export function Tarif({
  atama,
  asl,
  children,
}: {
  atama: string;
  asl?: string;
  children: ReactNode;
}) {
  return (
    <aside className="my-7 rounded-xl border border-line border-l-4 border-l-accent bg-surface px-5 py-4 shadow-sm">
      <div className="mb-1 flex flex-wrap items-baseline gap-x-2 font-sans">
        <span className="text-xs font-semibold uppercase tracking-widest text-accent">
          Ta’rif
        </span>
        <span className="text-lg font-bold">{atama}</span>
        {asl && (
          <span className="font-mono text-sm text-muted">(ingl. {asl})</span>
        )}
      </div>
      <div className="[&>*+*]:mt-3">{children}</div>
    </aside>
  );
}

/**
 * Hayotiy misol — tushunchani kundalik hayotdagi o‘xshatish orqali tushuntirish.
 *   <HayotiyMisol sarlavha="Restoran ofitsianti">...</HayotiyMisol>
 */
export function HayotiyMisol({
  sarlavha,
  children,
}: {
  sarlavha?: string;
  children: ReactNode;
}) {
  return (
    <aside className="my-7 rounded-xl border border-amber/40 bg-amber-soft px-5 py-4">
      <div className="mb-1 flex items-center gap-2 font-sans">
        <span aria-hidden className="text-lg">💡</span>
        <span className="text-xs font-semibold uppercase tracking-widest text-amber">
          Hayotiy misol
        </span>
        {sarlavha && <span className="font-semibold">— {sarlavha}</span>}
      </div>
      <div className="[&>*+*]:mt-3">{children}</div>
    </aside>
  );
}

const variants = {
  eslatma: { label: "Eslatma", icon: "ℹ️", cls: "border-info/40 bg-info-soft", text: "text-info" },
  maslahat: { label: "Maslahat", icon: "✅", cls: "border-accent/40 bg-accent-soft", text: "text-accent" },
  ogohlantirish: { label: "Diqqat", icon: "⚠️", cls: "border-danger/40 bg-danger-soft", text: "text-danger" },
} as const;

/**
 * Eslatma / Maslahat / Ogohlantirish bloki.
 *   <Eslatma tur="ogohlantirish">rm -rf / ni hech qachon ...</Eslatma>
 */
export function Eslatma({
  tur = "eslatma",
  children,
}: {
  tur?: keyof typeof variants;
  children: ReactNode;
}) {
  const v = variants[tur];
  return (
    <aside className={`my-6 rounded-xl border px-5 py-4 ${v.cls}`}>
      <div className={`mb-1 font-sans text-xs font-semibold uppercase tracking-widest ${v.text}`}>
        <span aria-hidden className="mr-1.5">{v.icon}</span>
        {v.label}
      </div>
      <div className="[&>*+*]:mt-3">{children}</div>
    </aside>
  );
}

/**
 * Yon lavha — kitobdagi kulrang ramkali qo‘shimcha matnlar (sidebar) tarjimasi.
 *   <YonLavha sarlavha="Parda ortidagi konsol" asl="The Console Behind the Curtain">...</YonLavha>
 */
export function YonLavha({
  sarlavha,
  asl,
  children,
}: {
  sarlavha: string;
  asl?: string;
  children: ReactNode;
}) {
  return (
    <aside className="my-8 rounded-xl border border-line bg-surface-2 px-6 py-5 text-[1.02rem]">
      <div className="mb-3 border-b border-line pb-2 font-sans">
        <div className="text-xs font-semibold uppercase tracking-widest text-muted">
          Yon lavha
        </div>
        <div className="text-lg font-bold">{sarlavha}</div>
        {asl && <div className="text-sm italic text-muted">{asl}</div>}
      </div>
      <div className="[&>*+*]:mt-3">{children}</div>
    </aside>
  );
}

/**
 * Atama — matn ichida o‘zbekcha atama va uning inglizcha asli.
 *   <Atama en="terminal emulator">terminal emulyatori</Atama>
 */
export function Atama({ en, children }: { en: string; children: ReactNode }) {
  return (
    <span>
      <dfn className="font-semibold not-italic">{children}</dfn>
      <span className="ml-1 whitespace-nowrap font-mono text-[0.75em] text-muted">({en})</span>
    </span>
  );
}

/**
 * Klavish — klaviatura tugmalari.
 *   <Klavish k="Ctrl+Alt+F1" />
 */
export function Klavish({ k }: { k: string }) {
  const keys = k.split("+");
  return (
    <span className="inline-flex items-center gap-0.5 whitespace-nowrap align-baseline">
      {keys.map((key, i) => (
        <span key={i} className="inline-flex items-center gap-0.5">
          {i > 0 && <span className="text-xs text-muted">+</span>}
          <kbd className="rounded-md border border-line border-b-2 bg-surface px-1.5 py-px font-mono text-[0.78em] font-semibold shadow-sm">
            {key}
          </kbd>
        </span>
      ))}
    </span>
  );
}

/**
 * Savol — bob oxiridagi o‘zini tekshirish savoli (javob yashirin).
 *   <Savol s="Prompt oxiridagi # nimani bildiradi?">Superfoydalanuvchi ...</Savol>
 */
export function Savol({ s, children }: { s: string; children: ReactNode }) {
  return (
    <details className="group my-3 rounded-lg border border-line bg-surface px-4 py-3 font-sans">
      <summary className="cursor-pointer list-none font-semibold marker:hidden">
        <span className="mr-2 inline-block text-accent transition-transform group-open:rotate-90">
          ▸
        </span>
        {s}
      </summary>
      <div className="mt-2 border-t border-line pt-2 font-serif text-[1.02rem] text-ink/90 [&>*+*]:mt-2">
        {children}
      </div>
    </details>
  );
}
