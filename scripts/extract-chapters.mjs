// Kitob PDF faylidan har bir bob matnini docs/source/<slug>.txt ga ajratadi.
// Ishlatish: npm run extract            (hammasi)
//            npm run extract -- 05      (faqat bitta bob)
// Talab: poppler-utils (pdftotext).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

const PDF = "docs/thelinuxcommandline.pdf";
const OUT = "docs/source";
const src = readFileSync("src/content/chapters.ts", "utf8");
const re = /c\((\d+),\s*\d+,\s*"([^"]+)",\s*"[^"]+",\s*\[(\d+),\s*(\d+)\]/g;
const only = process.argv[2];

mkdirSync(OUT, { recursive: true });
for (const [, num, title, from, to] of src.matchAll(re)) {
  const slug = num === "0" ? "kirish" : num.padStart(2, "0");
  if (only && only !== slug) continue;
  const text = execFileSync(
    "pdftotext",
    ["-f", from, "-l", to, "-layout", PDF, "-"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const header = `# ${num}. ${title}  (PDF ${from}-${to})\n\n`;
  writeFileSync(`${OUT}/${slug}.txt`, header + text);
  console.log(`${slug}.txt  <- PDF ${from}-${to}  ${title}`);
}
