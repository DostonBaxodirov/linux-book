/** 13-bob: ANSI ranglari va ekranlash ketma-ketliklarini tushuntirish uchun umumiy ma’lumotlar. */

import type { CSSProperties } from "react";

export const ANSI_NORMAL = ["#2e3436", "#cc3333", "#4e9a06", "#c4a000", "#3465a4", "#75507b", "#06989a", "#d3d7cf"];
export const ANSI_BRIGHT = ["#6b6f6a", "#ef2929", "#8ae234", "#fce94f", "#729fcf", "#ad7fa8", "#34e2e2", "#ffffff"];

/** Kitobdagi 13.2-jadval nomlari: [oddiy (0), qalin (1)] */
export const FG_NAMES: [string, string][] = [
  ["Qora", "To‘q kulrang"],
  ["Qizil", "Och qizil"],
  ["Yashil", "Och yashil"],
  ["Jigarrang", "Sariq"],
  ["Ko‘k", "Och ko‘k"],
  ["Binafsha", "Och binafsha"],
  ["Moviy", "Och moviy"],
  ["Och kulrang", "Oq"],
];
export const BG_NAMES = ["Qora", "Qizil", "Yashil", "Jigarrang", "Ko‘k", "Binafsha", "Moviy", "Och kulrang"];

export type Attr = { fg: number | null; bg: number | null; bold: boolean; ul: boolean; blink: boolean; inv: boolean };
export const DEFAULT_ATTR: Attr = { fg: null, bg: null, bold: false, ul: false, blink: false, inv: false };

/** SGR parametrlarini (masalan [0, 31]) atributga qo‘llaydi. */
export function applySgr(a: Attr, params: number[]): Attr {
  let r = { ...a };
  if (!params.length) params = [0];
  for (const p of params) {
    if (p === 0) r = { ...DEFAULT_ATTR };
    else if (p === 1) r.bold = true;
    else if (p === 22) r.bold = false;
    else if (p === 4) r.ul = true;
    else if (p === 24) r.ul = false;
    else if (p === 5) r.blink = true;
    else if (p === 25) r.blink = false;
    else if (p === 7) r.inv = true;
    else if (p === 27) r.inv = false;
    else if (p >= 30 && p <= 37) r.fg = p - 30;
    else if (p === 39) r.fg = null;
    else if (p >= 90 && p <= 97) r.fg = p - 90 + 8;
    else if (p >= 40 && p <= 47) r.bg = p - 40;
    else if (p === 49) r.bg = null;
    else if (p >= 100 && p <= 107) r.bg = p - 100 + 8;
  }
  return r;
}

const col = (i: number) => (i >= 8 ? ANSI_BRIGHT[i - 8] : ANSI_NORMAL[i]);

/** Atributni inline CSS uslubiga aylantiradi (qalin + rang = yorqin rang, kitobdagidek). */
export function attrStyle(a: Attr): CSSProperties {
  let fg: string | undefined = a.fg === null ? undefined : a.bold && a.fg < 8 ? ANSI_BRIGHT[a.fg] : col(a.fg);
  let bg: string | undefined = a.bg === null ? undefined : col(a.bg);
  if (a.inv) {
    const f = fg ?? "var(--color-term-text)";
    const b = bg ?? "var(--color-term)";
    fg = b;
    bg = f;
  }
  return {
    color: fg,
    backgroundColor: bg,
    fontWeight: a.bold ? 700 : undefined,
    textDecoration: a.ul ? "underline" : undefined,
  };
}

/** ESC [ … harf ketma-ketligining o‘zbekcha tavsifi. */
export function describeCsi(params: string, letter: string): string {
  const nums = params === "" ? [] : params.split(";").map((x) => parseInt(x || "0"));
  switch (letter) {
    case "m": {
      if (!nums.length) return "atributlarni tiklash";
      return nums
        .map((p) => {
          if (p === 0) return "oddiy (tiklash)";
          if (p === 1) return "qalin/yorqin";
          if (p === 4) return "tagiga chizilgan";
          if (p === 5) return "miltillovchi";
          if (p === 7) return "teskari ranglar";
          if (p >= 30 && p <= 37) return `${FG_NAMES[p - 30][0].toLowerCase()} matn`;
          if (p >= 40 && p <= 47) return `${BG_NAMES[p - 40].toLowerCase()} fon`;
          if (p >= 90 && p <= 97) return `yorqin ${FG_NAMES[p - 90][0].toLowerCase()} matn`;
          return `SGR ${p}`;
        })
        .join(", ");
    }
    case "H":
    case "f":
      return `kursorni ${nums[0] ?? 0}-qator, ${nums[1] ?? 0}-ustunga ko‘chirish`;
    case "A":
      return `kursorni ${nums[0] || 1} qator yuqoriga`;
    case "B":
      return `kursorni ${nums[0] || 1} qator pastga`;
    case "C":
      return `kursorni ${nums[0] || 1} belgi oldinga`;
    case "D":
      return `kursorni ${nums[0] || 1} belgi orqaga`;
    case "J":
      return nums[0] === 2 ? "ekranni tozalash" : "ekranning bir qismini tozalash";
    case "K":
      return "kursordan qator oxirigacha tozalash";
    case "s":
      return "kursor o‘rnini saqlash";
    case "u":
      return "saqlangan o‘ringa qaytish";
  }
  return "boshqaruv ketma-ketligi";
}
