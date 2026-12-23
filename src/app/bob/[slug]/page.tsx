import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  chapterLabel,
  chapterSlugs,
  getChapter,
  getNeighbors,
  parts,
  toRoman,
} from "@/content/chapters";
import { ReadingProgress } from "@/components/site/ReadingProgress";

export function generateStaticParams() {
  return chapterSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/bob/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ch = getChapter(slug);
  if (!ch) return {};
  return {
    title: ch.number === 0 ? ch.titleUz : `${chapterLabel(ch)}: ${ch.titleUz}`,
    description: `${ch.titleEn} — o‘zbekcha tarjima va izohlar.`,
  };
}

export default async function ChapterPage({ params }: PageProps<"/bob/[slug]">) {
  const { slug } = await params;
  const ch = getChapter(slug);
  if (!ch) notFound();

  const part = parts.find((p) => p.id === ch.part);
  const { prev, next } = getNeighbors(slug);

  // Faqat tarjimasi boshlangan boblar uchun MDX fayl yuklanadi
  const Content =
    ch.status === "todo"
      ? null
      : (await import(`@/content/boblar/${slug}.mdx`)).default;

  return (
    <>
      <ReadingProgress />
      <article className="mx-auto max-w-3xl py-10">
        <header className="mb-10 border-b border-line pb-8">
          <div className="mb-3 font-mono text-xs uppercase tracking-widest text-accent">
            {part ? `${toRoman(part.id)} qism · ${part.titleUz}` : "Kitob haqida"}
          </div>
          {ch.number > 0 && (
            <div className="text-sm font-semibold text-muted">{chapterLabel(ch)}</div>
          )}
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">
            {ch.titleUz}
          </h1>
          <p className="mt-3 font-serif italic text-muted">
            Asl nomi: “{ch.titleEn}”
          </p>
          {ch.status === "in-progress" && (
            <p className="mt-4 inline-block rounded-md bg-amber-soft px-3 py-1 text-sm text-amber">
              Bu bob tarjimasi hali tugallanmagan.
            </p>
          )}
        </header>

        {Content ? (
          <div className="prose-book">
            <Content />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-surface p-10 text-center">
            <div className="mb-2 font-mono text-3xl text-accent">$ _</div>
            <h2 className="text-xl font-bold">Tarjima tayyorlanmoqda</h2>
            <p className="mt-2 text-muted">
              Bu bob hali o‘zbek tiliga o‘girilmagan. Tez orada qo‘shiladi.
            </p>
          </div>
        )}

        <nav className="mt-16 grid gap-4 border-t border-line pt-8 sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/bob/${prev.slug}`}
              className="rounded-xl border border-line p-4 transition hover:border-accent"
            >
              <div className="text-xs text-muted">← Oldingi · {chapterLabel(prev)}</div>
              <div className="font-semibold">{prev.titleUz}</div>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/bob/${next.slug}`}
              className="rounded-xl border border-line p-4 text-right transition hover:border-accent"
            >
              <div className="text-xs text-muted">{chapterLabel(next)} · Keyingi →</div>
              <div className="font-semibold">{next.titleUz}</div>
            </Link>
          )}
        </nav>
      </article>
    </>
  );
}
