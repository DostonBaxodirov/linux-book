/**
 * Kitob tuzilmasi: "The Linux Command Line" (2-nashr, William Shotts).
 *
 * MUHIM: bob tarjimasi tugagach, shu fayldagi `status` maydonini
 * "done" ga o'zgartiring va CLAUDE.md dagi progress jadvalini yangilang.
 *
 * pdf: PDF fayldagi sahifa raqamlari (kitob sahifasi + 32).
 */

export type ChapterStatus = "todo" | "in-progress" | "done";

export type Part = {
  id: number;
  titleEn: string;
  titleUz: string;
};

export type Chapter = {
  slug: string; // URL: /bob/<slug>, fayl: src/content/boblar/<slug>.mdx
  number: number; // 0 = Kirish
  part: number; // 0 = qismga tegishli emas
  titleEn: string;
  titleUz: string;
  pdf: [from: number, to: number];
  status: ChapterStatus;
};

export const parts: Part[] = [
  { id: 1, titleEn: "Learning the Shell", titleUz: "Shellni o‘rganish" },
  {
    id: 2,
    titleEn: "Configuration and the Environment",
    titleUz: "Sozlash va muhit",
  },
  {
    id: 3,
    titleEn: "Common Tasks and Essential Tools",
    titleUz: "Kundalik vazifalar va asosiy vositalar",
  },
  { id: 4, titleEn: "Writing Shell Scripts", titleUz: "Shell skriptlar yozish" },
];

const c = (
  number: number,
  part: number,
  titleEn: string,
  titleUz: string,
  pdf: [number, number],
  status: ChapterStatus = "todo",
): Chapter => ({
  slug: number === 0 ? "kirish" : String(number).padStart(2, "0"),
  number,
  part,
  titleEn,
  titleUz,
  pdf,
  status,
});

export const chapters: Chapter[] = [
  c(0, 0, "Introduction", "Kirish", [27, 34], "done"),
  // I qism
  c(1, 1, "What Is the Shell?", "Shell nima?", [35, 38], "done"),
  c(2, 1, "Navigation", "Fayl tizimida harakatlanish", [39, 44], "done"),
  c(3, 1, "Exploring the System", "Tizimni o‘rganish", [45, 54], "done"),
  c(4, 1, "Manipulating Files and Directories", "Fayl va kataloglar bilan ishlash", [55, 70], "done"),
  c(5, 1, "Working with Commands", "Buyruqlar bilan ishlash", [71, 80], "done"),
  c(6, 1, "Redirection", "Yo‘naltirish", [81, 92], "done"),
  c(7, 1, "Seeing the World as the Shell Sees It", "Dunyoga shell ko‘zi bilan qarash", [93, 104], "done"),
  c(8, 1, "Advanced Keyboard Tricks", "Klaviatura bilan ilg‘or usullar", [105, 112], "done"),
  c(9, 1, "Permissions", "Ruxsatlar", [113, 130], "done"),
  c(10, 1, "Processes", "Jarayonlar", [131, 146], "done"),
  // II qism
  c(11, 2, "The Environment", "Muhit", [147, 158], "done"),
  c(12, 2, "A Gentle Introduction to vi", "vi muharririga yengil kirish", [159, 176], "done"),
  c(13, 2, "Customizing the Prompt", "Taklif satrini sozlash", [177, 186], "done"),
  // III qism
  c(14, 3, "Package Management", "Paketlarni boshqarish", [187, 196], "done"),
  c(15, 3, "Storage Media", "Saqlash qurilmalari", [197, 212], "done"),
  c(16, 3, "Networking", "Tarmoq bilan ishlash", [213, 226], "done"),
  c(17, 3, "Searching for Files", "Fayllarni qidirish", [227, 240]),
  c(18, 3, "Archiving and Backup", "Arxivlash va zaxira nusxa", [241, 256]),
  c(19, 3, "Regular Expressions", "Muntazam ifodalar", [257, 276]),
  c(20, 3, "Text Processing", "Matnni qayta ishlash", [277, 310]),
  c(21, 3, "Formatting Output", "Chiqishni formatlash", [311, 328]),
  c(22, 3, "Printing", "Chop etish", [329, 340]),
  c(23, 3, "Compiling Programs", "Dasturlarni kompilyatsiya qilish", [341, 354]),
  // IV qism
  c(24, 4, "Writing Your First Script", "Birinchi skriptni yozish", [355, 360]),
  c(25, 4, "Starting a Project", "Loyihani boshlash", [361, 370]),
  c(26, 4, "Top-Down Design", "Yuqoridan pastga loyihalash", [371, 380]),
  c(27, 4, "Flow Control: Branching with if", "Oqimni boshqarish: if bilan tarmoqlanish", [381, 394]),
  c(28, 4, "Reading Keyboard Input", "Klaviaturadan kiritishni o‘qish", [395, 406]),
  c(29, 4, "Flow Control: Looping with while/until", "Oqimni boshqarish: while/until sikllari", [407, 414]),
  c(30, 4, "Troubleshooting", "Xatolarni topish va tuzatish", [415, 426]),
  c(31, 4, "Flow Control: Branching with case", "Oqimni boshqarish: case bilan tarmoqlanish", [427, 432]),
  c(32, 4, "Positional Parameters", "Pozitsion parametrlar", [433, 444]),
  c(33, 4, "Flow Control: Looping with for", "Oqimni boshqarish: for sikli", [445, 450]),
  c(34, 4, "Strings and Numbers", "Satrlar va sonlar", [451, 468]),
  c(35, 4, "Arrays", "Massivlar", [469, 478]),
  c(36, 4, "Exotica", "Ekzotika: kam uchraydigan imkoniyatlar", [479, 490]),
];

export const chapterSlugs = chapters.map((ch) => ch.slug);

export function getChapter(slug: string) {
  return chapters.find((ch) => ch.slug === slug);
}

export function getNeighbors(slug: string) {
  const i = chapters.findIndex((ch) => ch.slug === slug);
  return {
    prev: i > 0 ? chapters[i - 1] : undefined,
    next: i >= 0 && i < chapters.length - 1 ? chapters[i + 1] : undefined,
  };
}

export function chapterLabel(ch: Chapter) {
  return ch.number === 0 ? "Kirish" : `${ch.number}-bob`;
}

export function toRoman(n: number) {
  return ["", "I", "II", "III", "IV"][n] ?? String(n);
}
