import type { Metadata } from "next";
import Link from "next/link";
import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import "./globals.css";

const serif = Source_Serif_4({
  variable: "--font-serif-body",
  subsets: ["latin", "latin-ext"],
});
const ui = Inter({ variable: "--font-ui", subsets: ["latin", "latin-ext"] });
const code = JetBrains_Mono({
  variable: "--font-code",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    default: "Linux buyruqlar qatori — o‘zbek tilida",
    template: "%s · Linux buyruqlar qatori",
  },
  description:
    "William Shottsning “The Linux Command Line” kitobining bob ma bob o‘zbekcha tarjimasi: ta’riflar, hayotiy misollar, animatsiyalar va diagrammalar bilan.",
};

// Sahifa chizilishidan oldin mavzuni qo‘llash (miltillashning oldini oladi)
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uz"
      suppressHydrationWarning
      className={`${serif.variable} ${ui.variable} ${code.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="rounded bg-term px-1.5 py-0.5 font-mono text-sm text-term-green">
                $_
              </span>
              <span>Linux buyruqlar qatori</span>
            </Link>
            <nav className="ml-auto flex items-center gap-1 text-sm">
              <Link
                href="/bob/01"
                className="rounded-md px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-ink"
              >
                O‘qishni boshlash
              </Link>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line py-6 text-center text-sm text-muted">
          Asl manba: William E. Shotts, Jr. — <em>The Linux Command Line</em>,
          2-nashr (No Starch Press, 2019). O‘zbekcha tarjima va izohlar —
          o‘quv maqsadlarida.
        </footer>
      </body>
    </html>
  );
}
