import Link from "next/link";
import { chapterLabel, chapters, parts, toRoman } from "@/content/chapters";
import { StatusDot } from "@/components/site/StatusDot";

export default function Home() {
  const real = chapters.filter((c) => c.number > 0);
  const done = real.filter((c) => c.status === "done").length;
  const pct = Math.round((done / real.length) * 100);

  return (
    <main>
      {/* Muqova */}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-24">
          <div>
            <div className="mb-4 font-mono text-sm text-accent">
              William E. Shotts · 2-nashr
            </div>
            <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Linux buyruqlar
              <br />
              qatori
            </h1>
            <p className="mt-6 max-w-xl font-serif text-xl leading-relaxed text-muted">
              “The Linux Command Line” kitobining to‘liq akademik o‘zbekcha
              tarjimasi — har bir murakkab tushuncha ta’rif, hayotiy misol,
              animatsiya va diagrammalar bilan tushuntirilgan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/bob/01"
                className="rounded-lg bg-accent px-5 py-3 font-semibold text-bg transition hover:opacity-90"
              >
                1-bobdan boshlash →
              </Link>
              <Link
                href="#mundarija"
                className="rounded-lg border border-line px-5 py-3 font-semibold transition hover:border-accent"
              >
                Mundarija
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-black/40 bg-term font-mono text-sm text-term-text shadow-2xl">
            <div className="flex gap-2 border-b border-white/10 bg-white/5 px-4 py-2.5">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
              <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
              <span className="h-3 w-3 rounded-full bg-[#28c840]" />
            </div>
            <pre className="p-5 leading-relaxed">
              <span className="text-term-green">[me@linuxbox ~]$</span> whoami{"\n"}
              me{"\n"}
              <span className="text-term-green">[me@linuxbox ~]$</span> echo &quot;Salom, Linux!&quot;{"\n"}
              Salom, Linux!{"\n"}
              <span className="text-term-green">[me@linuxbox ~]$</span> ls ~/kitob{"\n"}
              <span className="text-[#7cb7ff]">1-qism  2-qism  3-qism  4-qism</span>{"\n"}
              <span className="text-term-green">[me@linuxbox ~]$</span>{" "}
              <span className="cursor-blink inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-green" />
            </pre>
          </div>
        </div>
      </section>

      {/* Jarayon */}
      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="rounded-xl border border-line bg-surface p-6">
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">Tarjima jarayoni</span>
            <span className="font-mono text-sm text-muted">
              {done} / {real.length} bob · {pct}%
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      {/* Mundarija */}
      <section id="mundarija" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <h2 className="mb-8 text-3xl font-bold">Mundarija</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {parts.map((p) => (
            <div key={p.id} className="rounded-xl border border-line bg-surface p-6">
              <div className="font-mono text-xs uppercase tracking-widest text-accent">
                {toRoman(p.id)} qism
              </div>
              <h3 className="mt-1 text-xl font-bold">{p.titleUz}</h3>
              <p className="text-sm italic text-muted">{p.titleEn}</p>
              <ul className="mt-4 space-y-1">
                {chapters
                  .filter((c) => c.part === p.id)
                  .map((ch) => (
                    <li key={ch.slug}>
                      <Link
                        href={`/bob/${ch.slug}`}
                        className="flex items-start gap-3 rounded-md px-2 py-1.5 hover:bg-surface-2"
                      >
                        <span className="w-14 shrink-0 font-mono text-xs leading-6 text-muted">
                          {chapterLabel(ch)}
                        </span>
                        <span className="flex-1">{ch.titleUz}</span>
                        <StatusDot status={ch.status} />
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
