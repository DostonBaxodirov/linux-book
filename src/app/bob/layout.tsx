import { ChapterNav } from "@/components/site/ChapterNav";

export default function BobLayout({ children }: LayoutProps<"/bob">) {
  return (
    <div className="mx-auto flex max-w-7xl gap-10 px-4">
      <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 overflow-y-auto border-r border-line py-8 pr-4 lg:block">
        <ChapterNav />
      </aside>
      <div className="min-w-0 flex-1">
        <details className="mt-4 rounded-lg border border-line bg-surface lg:hidden">
          <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">
            ☰ Mundarija
          </summary>
          <div className="max-h-[60vh] overflow-y-auto border-t border-line p-3">
            <ChapterNav />
          </div>
        </details>
        {children}
      </div>
    </div>
  );
}
