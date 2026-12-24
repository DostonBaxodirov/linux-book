"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * 14-bob: paketlarni boshqarish simulyatori.
 * Debian (apt-get/dpkg) va Red Hat (yum/rpm) uslubi; yuqori darajali vositalar bog‘liqliklarni yechadi,
 * quyi darajali vositalar (dpkg -i, rpm -i) yechmaydi. emacs bog‘liqliklar daraxti jonli ko‘rsatiladi.
 */

type Style = "deb" | "rpm";
type Pkg = { ver: string; deps: string[]; size: string };

const REPO: Record<Style, Record<string, Pkg>> = {
  deb: {
    emacs: { ver: "47.0", deps: ["emacs25"], size: "1,636 B" },
    emacs25: { ver: "25.2+1-6", deps: ["emacs25-bin-common", "libm17n-0", "libgtk-3-0", "libgnutls30"], size: "3.1 MB" },
    "emacs25-bin-common": { ver: "25.2+1-6", deps: ["emacs25-common"], size: "71 kB" },
    "emacs25-common": { ver: "25.2+1-6", deps: [], size: "12.7 MB" },
    "libm17n-0": { ver: "1.7.0-3build1", deps: ["libotf0", "m17n-db"], size: "236 kB" },
    libotf0: { ver: "0.9.13-3build1", deps: [], size: "57 kB" },
    "m17n-db": { ver: "1.7.0-2", deps: [], size: "1.3 MB" },
    "libgtk-3-0": { ver: "3.22.30-1ubuntu1", deps: [], size: "2.4 MB" },
    libgnutls30: { ver: "3.5.18-1ubuntu1", deps: [], size: "645 kB" },
  },
  rpm: {
    emacs: { ver: "1:24.3-23.el7", deps: ["emacs-common", "libotf", "m17n-lib", "gtk3", "gnutls"], size: "2.9 M" },
    "emacs-common": { ver: "1:24.3-23.el7", deps: [], size: "20 M" },
    libotf: { ver: "0.9.13-4.el7", deps: [], size: "90 k" },
    "m17n-lib": { ver: "1.6.4-14.el7", deps: ["m17n-db"], size: "152 k" },
    "m17n-db": { ver: "1.6.4-4.el7", deps: [], size: "136 k" },
    gtk3: { ver: "3.22.30-3.el7", deps: [], size: "4.4 M" },
    gnutls: { ver: "3.3.29-9.el7_6", deps: [], size: "680 k" },
  },
};

const BASE: Record<Style, Record<string, string>> = {
  deb: { "libgtk-3-0": "3.22.30-1ubuntu1", libgnutls30: "3.5.18-1ubuntu1", bash: "4.4.18-2ubuntu1", coreutils: "8.28-1ubuntu1", libc6: "2.27-3ubuntu1", vim: "2:8.0.1453-1ubuntu1" },
  rpm: { gtk3: "3.22.30-3.el7", gnutls: "3.3.29-9.el7_6", bash: "4.2.46-31.el7", coreutils: "8.22-23.el7", glibc: "2.17-260.el7", "vim-enhanced": "2:7.4.160-5.el7" },
};

const DEB_FILE = "emacs25_25.2+1-6_amd64.deb";
const RPM_FILE = "emacs-22.1-7.fc7-i386.rpm";
const ROOT = "emacs";

type St = {
  inst: Record<string, string>; // nom → versiya
  auto: string[]; // bog‘liqlik sifatida o‘rnatilganlar
  broken: string | null; // dpkg: ochilgan, lekin sozlanmagan paket
  upgraded: boolean;
  fresh: string[]; // oxirgi buyruqda o‘rnatilganlar
};
type Line = { t: string; cmd?: boolean; err?: boolean };

const initSt = (s: Style): St => ({ inst: { ...BASE[s] }, auto: [], broken: null, upgraded: false, fresh: [] });

/** O‘rnatilmagan bog‘liqliklar — bog‘liqlik tartibida (avval eng chuqurlari). */
function missing(style: Style, st: St, name: string, seen = new Set<string>()): string[] {
  if (seen.has(name)) return [];
  seen.add(name);
  const p = REPO[style][name];
  const out: string[] = [];
  for (const d of p.deps) out.push(...missing(style, st, d, seen));
  if (!(name in st.inst) || st.broken === name) out.push(name);
  return out;
}

/** Avtomatik o‘rnatilgan, lekin qo‘lda o‘rnatilgan hech bir paketga kerak bo‘lmagan paketlar. */
function orphans(style: Style, st: St): string[] {
  const need = new Set<string>();
  const walk = (n: string) => {
    if (need.has(n)) return;
    need.add(n);
    for (const d of REPO[style][n]?.deps ?? []) walk(d);
  };
  for (const n of Object.keys(st.inst)) if (!st.auto.includes(n)) walk(n);
  return st.auto.filter((n) => n in st.inst && !need.has(n));
}

const wrap = (names: string[]) => {
  const lines: string[] = [];
  let cur = " ";
  for (const n of names) {
    if ((cur + " " + n).length > 64) {
      lines.push(cur);
      cur = " ";
    }
    cur += " " + n;
  }
  lines.push(cur);
  return lines;
};

type Cmd = { id: string; cmd: string; modern?: string; jadval: string; nom: string; show?: (st: St) => boolean };

const CMDS: Record<Style, Cmd[]> = {
  deb: [
    { id: "search", cmd: "apt-cache search emacs", modern: "apt search emacs", jadval: "14.3", nom: "Qidirish" },
    { id: "update", cmd: "apt-get update", modern: "apt update", jadval: "14.3", nom: "Ro‘yxatni yangilash" },
    { id: "install", cmd: "apt-get install emacs", modern: "apt install emacs", jadval: "14.4", nom: "Repozitoriydan o‘rnatish" },
    { id: "file", cmd: `dpkg -i ${DEB_FILE}`, modern: `apt install ./${DEB_FILE}`, jadval: "14.5", nom: "Paket faylidan o‘rnatish" },
    { id: "fix", cmd: "apt-get -f install", modern: "apt --fix-broken install", jadval: "—", nom: "Bog‘liqliklarni tuzatish", show: (st) => !!st.broken },
    { id: "remove", cmd: "apt-get remove emacs", modern: "apt remove emacs", jadval: "14.6", nom: "Olib tashlash" },
    { id: "autoremove", cmd: "apt-get autoremove", modern: "apt autoremove", jadval: "—", nom: "Keraksiz bog‘liqliklarni tozalash", show: (st) => orphans("deb", st).length > 0 },
    { id: "upgrade", cmd: "apt-get update; apt-get upgrade", modern: "apt update && apt upgrade", jadval: "14.7", nom: "Tizimni yangilash" },
    { id: "list", cmd: "dpkg -l", modern: "apt list --installed", jadval: "14.9", nom: "O‘rnatilganlar ro‘yxati" },
    { id: "status", cmd: "dpkg -s emacs", jadval: "14.10", nom: "O‘rnatilganmi?" },
    { id: "info", cmd: "apt-cache show emacs", modern: "apt show emacs", jadval: "14.11", nom: "Paket haqida ma’lumot" },
    { id: "owner", cmd: "dpkg -S /bin/ls", jadval: "14.12", nom: "Fayl qaysi paketdan?" },
  ],
  rpm: [
    { id: "search", cmd: "yum search emacs", modern: "dnf search emacs", jadval: "14.3", nom: "Qidirish" },
    { id: "install", cmd: "yum install emacs", modern: "dnf install emacs", jadval: "14.4", nom: "Repozitoriydan o‘rnatish" },
    { id: "file", cmd: `rpm -i ${RPM_FILE}`, modern: `dnf install ./${RPM_FILE}`, jadval: "14.5", nom: "Paket faylidan o‘rnatish" },
    { id: "remove", cmd: "yum erase emacs", modern: "dnf remove emacs", jadval: "14.6", nom: "Olib tashlash" },
    { id: "upgrade", cmd: "yum update", modern: "dnf upgrade", jadval: "14.7", nom: "Tizimni yangilash" },
    { id: "fileU", cmd: `rpm -U ${RPM_FILE}`, jadval: "14.8", nom: "Paket faylidan yangilash" },
    { id: "list", cmd: "rpm -qa", jadval: "14.9", nom: "O‘rnatilganlar ro‘yxati" },
    { id: "status", cmd: "rpm -q emacs", jadval: "14.10", nom: "O‘rnatilganmi?" },
    { id: "info", cmd: "yum info emacs", modern: "dnf info emacs", jadval: "14.11", nom: "Paket haqida ma’lumot" },
    { id: "owner", cmd: "rpm -qf /usr/bin/vim", jadval: "14.12", nom: "Fayl qaysi paketdan?" },
  ],
};

const notUpg = (st: St) => (st.upgraded ? 0 : 5);

const DEB_UPDATE = [
  "Hit:1 http://archive.ubuntu.com/ubuntu bionic InRelease",
  "Get:2 http://archive.ubuntu.com/ubuntu bionic-updates InRelease [88.7 kB]",
  "Get:3 http://security.ubuntu.com/ubuntu bionic-security InRelease [88.7 kB]",
  "Fetched 177 kB in 1s (152 kB/s)",
  "Reading package lists... Done",
];
const DEB_HEAD = ["Reading package lists... Done", "Building dependency tree", "Reading state information... Done"];

/** Buyruqni bajaradi: yangi holat va terminal natijasini qaytaradi. */
function run(style: Style, prev: St, id: string): { st: St; out: Line[] } {
  const st: St = { ...prev, inst: { ...prev.inst }, auto: [...prev.auto], fresh: [] };
  const R = REPO[style];
  const L = (t: string, err = false): Line => ({ t, err });
  const out: Line[] = [];
  const push = (...ts: string[]) => out.push(...ts.map((t) => L(t)));

  if (style === "deb") {
    switch (id) {
      case "search":
        push(
          "emacs - GNU Emacs editor (metapackage)",
          "emacs25 - GNU Emacs editor (with GTK+ GUI support)",
          "emacs25-common - GNU Emacs editor's shared, architecture independent infrastructure",
          "emacs25-nox - GNU Emacs editor (without GUI support)",
          "emacs-goodies-el - Miscellaneous add-ons for Emacs",
        );
        break;
      case "update":
        push(...DEB_UPDATE);
        break;
      case "install":
      case "fix": {
        const target = id === "fix" ? st.broken : ROOT;
        push(...DEB_HEAD);
        if (!target) {
          push(`0 upgraded, 0 newly installed, 0 to remove and ${notUpg(st)} not upgraded.`);
          break;
        }
        if (id === "fix") push("Correcting dependencies... Done");
        const m = missing(style, st, target);
        if (!m.length) {
          push(`emacs is already the newest version (${R.emacs.ver}).`, `0 upgraded, 0 newly installed, 0 to remove and ${notUpg(st)} not upgraded.`);
          break;
        }
        const extra = m.filter((n) => n !== target && n !== st.broken);
        if (extra.length) push("The following additional packages will be installed:", ...wrap(extra));
        const isNew = m.filter((n) => n !== st.broken);
        push("The following NEW packages will be installed:", ...wrap(isNew));
        push(`0 upgraded, ${isNew.length} newly installed, 0 to remove and ${notUpg(st)} not upgraded.`);
        if (st.broken && m.includes(st.broken)) push("1 not fully installed or removed.");
        push("Need to get 17.8 MB of archives.", "After this operation, 93.4 MB of additional disk space will be used.", "Do you want to continue? [Y/n] Y");
        for (const n of isNew) push(`Unpacking ${n} (${R[n].ver}) ...`);
        for (const n of m) {
          push(`Setting up ${n} (${R[n].ver}) ...`);
          st.inst[n] = R[n].ver;
          if (n !== ROOT && n !== st.broken && !st.auto.includes(n)) st.auto.push(n);
        }
        if (st.broken && m.includes(st.broken)) st.broken = null;
        st.fresh = m;
        break;
      }
      case "file": {
        const t = "emacs25";
        push(
          ...(t in st.inst ? [] : [`Selecting previously unselected package ${t}.`]),
          "(Reading database ... 171234 files and directories currently installed.)",
          `Preparing to unpack ${DEB_FILE} ...`,
          `Unpacking ${t} (${R[t].ver}) ...`,
        );
        const miss = R[t].deps.filter((d) => !(d in st.inst));
        st.inst[t] = R[t].ver;
        st.auto = st.auto.filter((x) => x !== t);
        if (miss.length) {
          out.push(L(`dpkg: dependency problems prevent configuration of ${t}:`, true));
          for (const d of miss) out.push(L(` ${t} depends on ${d} (>= ${R[d].ver}); however:`, true), L(`  Package ${d} is not installed.`, true));
          out.push(L(""), L(`dpkg: error processing package ${t} (--install):`, true), L(" dependency problems - leaving unconfigured", true), L("Errors were encountered while processing:", true), L(` ${t}`, true));
          st.broken = t;
        } else {
          push(`Setting up ${t} (${R[t].ver}) ...`);
          if (st.broken === t) st.broken = null;
          st.fresh = [t];
        }
        break;
      }
      case "remove": {
        push(...DEB_HEAD);
        if (!(ROOT in st.inst)) {
          push("Package 'emacs' is not installed, so not removed", `0 upgraded, 0 newly installed, 0 to remove and ${notUpg(st)} not upgraded.`);
          break;
        }
        delete st.inst[ROOT];
        const orph = orphans(style, st);
        st.inst[ROOT] = prev.inst[ROOT];
        if (orph.length) push("The following packages were automatically installed and are no longer required:", ...wrap(orph), "Use 'apt autoremove' to remove them.");
        push("The following packages will be REMOVED:", "  emacs", `0 upgraded, 0 newly installed, 1 to remove and ${notUpg(st)} not upgraded.`, "After this operation, 76.8 kB disk space will be freed.", "Do you want to continue? [Y/n] Y", "Removing emacs (47.0) ...");
        delete st.inst[ROOT];
        break;
      }
      case "autoremove": {
        const orph = orphans(style, st);
        push(...DEB_HEAD);
        if (!orph.length) {
          push(`0 upgraded, 0 newly installed, 0 to remove and ${notUpg(st)} not upgraded.`);
          break;
        }
        push("The following packages will be REMOVED:", ...wrap(orph), `0 upgraded, 0 newly installed, ${orph.length} to remove and ${notUpg(st)} not upgraded.`, "After this operation, 93.3 MB disk space will be freed.", "Do you want to continue? [Y/n] Y");
        for (const n of [...orph].reverse()) {
          push(`Removing ${n} (${R[n].ver}) ...`);
          delete st.inst[n];
        }
        st.auto = st.auto.filter((n) => !orph.includes(n));
        break;
      }
      case "upgrade":
        push(...DEB_UPDATE, ...DEB_HEAD, "Calculating upgrade... Done");
        if (st.upgraded) push("0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.");
        else {
          push("The following packages will be upgraded:", "  bash libc-bin libc6 openssl tzdata", "5 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.", "Need to get 4,215 kB of archives.", "Do you want to continue? [Y/n] Y", "Setting up libc6:amd64 (2.27-3ubuntu1.2) ...", "Setting up bash (4.4.18-2ubuntu1.2) ...", "Setting up tzdata (2018e-0ubuntu0.18.04) ...");
          st.upgraded = true;
        }
        break;
      case "list": {
        push(
          "Desired=Unknown/Install/Remove/Purge/Hold",
          "| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend",
          "|/ Err?=(none)/Reinst-required (Status,Err: uppercase=bad)",
          "||/ Name                  Version              Architecture Description",
          "+++-=====================-====================-============-=================================",
        );
        for (const n of Object.keys(st.inst).sort()) {
          const flag = st.broken === n ? "iU" : "ii";
          push(`${flag}  ${n.padEnd(22)}${st.inst[n].padEnd(21)}${"amd64".padEnd(13)}${n.startsWith("emacs") ? "GNU Emacs editor" : "…"}`);
        }
        break;
      }
      case "status":
        if (ROOT in st.inst)
          push("Package: emacs", "Status: install ok installed", "Priority: optional", "Section: editors", "Installed-Size: 25", "Architecture: all", "Source: emacs-defaults", "Version: 47.0", "Depends: emacs25 | emacs25-lucid | emacs25-nox", "Description: GNU Emacs editor (metapackage)");
        else out.push(L("dpkg-query: package 'emacs' is not installed and no information is available", true), L("Use dpkg --info (= dpkg-deb --info) to examine archive files."));
        break;
      case "info":
        push(
          "Package: emacs",
          "Architecture: all",
          "Version: 47.0",
          "Priority: optional",
          "Section: editors",
          "Source: emacs-defaults",
          "Origin: Ubuntu",
          "Installed-Size: 25",
          "Depends: emacs25 | emacs25-lucid | emacs25-nox",
          "Filename: pool/main/e/emacs-defaults/emacs_47.0_all.deb",
          "Size: 1636",
          "Description: GNU Emacs editor (metapackage)",
          " GNU Emacs is the extensible self-documenting text editor.",
          " This is a metapackage that will always depend on the latest",
          " recommended Emacs release.",
        );
        break;
      case "owner":
        push("coreutils: /bin/ls");
        break;
    }
    return { st, out };
  }

  /* Red Hat uslubi */
  const arch = (n: string) => `${n}.x86_64`;
  switch (id) {
    case "search":
      push(
        "Loaded plugins: fastestmirror",
        "============================ N/S matched: emacs ============================",
        "emacs.x86_64 : GNU Emacs text editor",
        "emacs-common.x86_64 : Emacs common files",
        "emacs-nox.x86_64 : GNU Emacs text editor without X support",
        "emacs-auctex.noarch : Enhanced TeX modes for Emacs",
        "",
        "  Name and summary matches only, use \"search all\" for everything.",
      );
      break;
    case "install": {
      push("Loaded plugins: fastestmirror");
      const m = missing(style, st, ROOT);
      if (!m.length) {
        push(`Package ${R.emacs.ver.split(":")[0]}:emacs-${R.emacs.ver.split(":")[1]}.x86_64 already installed and latest version`, "Nothing to do");
        break;
      }
      push("Resolving Dependencies", "--> Running transaction check");
      push(`---> Package ${arch(ROOT)} ${R[ROOT].ver} will be installed`);
      const deps = m.filter((n) => n !== ROOT);
      for (const d of deps) push(`--> Processing Dependency: ${d === "libotf" ? "libotf.so.0()(64bit)" : d === "m17n-lib" ? "libm17n.so.0()(64bit)" : d} for package: 1:emacs-24.3-23.el7.x86_64`);
      if (deps.length) {
        push("--> Running transaction check");
        for (const d of deps) push(`---> Package ${arch(d)} ${R[d].ver} will be installed`);
      }
      push("--> Finished Dependency Resolution", "", `Install  1 Package${deps.length ? ` (+${deps.length} Dependent package${deps.length > 1 ? "s" : ""})` : ""}`, "", "Total download size: 23 M", "Is this ok [y/d/N]: y", "Downloading packages:", "Running transaction");
      m.forEach((n, i) => push(`  Installing : ${R[n].ver.includes(":") ? R[n].ver.split(":")[0] + ":" : ""}${n}-${R[n].ver.replace(/^\d+:/, "")}.x86_64`.padEnd(60) + `${i + 1}/${m.length}`));
      push("", "Installed:", `  ${arch(ROOT)} ${R[ROOT].ver}`);
      if (deps.length) push("", "Dependency Installed:", ...wrap(deps.map((d) => `${arch(d)} 0:${R[d].ver.replace(/^\d+:/, "")}`)));
      push("", "Complete!");
      for (const n of m) {
        st.inst[n] = R[n].ver;
        if (n !== ROOT && !st.auto.includes(n)) st.auto.push(n);
      }
      st.fresh = m;
      break;
    }
    case "file":
    case "fileU": {
      const fileVer = "1:22.1-7.fc7";
      if (ROOT in st.inst) {
        if (st.inst[ROOT] === fileVer) out.push(L(`\tpackage emacs-${fileVer}.i386 is already installed`, true));
        else out.push(L(`\tpackage emacs-${st.inst[ROOT]}.x86_64 (which is newer than emacs-${fileVer}.i386) is already installed`, true));
        break;
      }
      const miss = ["emacs-common", "libotf", "m17n-lib"].filter((d) => !(d in st.inst));
      if (miss.length) {
        out.push(L("error: Failed dependencies:", true));
        for (const d of miss) out.push(L(`\t${d === "emacs-common" ? `emacs-common = ${fileVer}` : d === "libotf" ? "libotf.so.0" : "libm17n.so.0"} is needed by emacs-${fileVer}.i386`, true));
        break;
      }
      st.inst[ROOT] = fileVer;
      st.fresh = [ROOT];
      break;
    }
    case "remove": {
      push("Loaded plugins: fastestmirror");
      if (!(ROOT in st.inst)) {
        push("No Match for argument: emacs", "No Packages marked for removal");
        break;
      }
      push("Resolving Dependencies", "--> Running transaction check", `---> Package ${arch(ROOT)} ${st.inst[ROOT]} will be erased`, "--> Finished Dependency Resolution", "", "Remove  1 Package", "", "Is this ok [y/N]: y", "Running transaction", `  Erasing    : emacs-${st.inst[ROOT].replace(/^\d+:/, "")}.x86_64`.padEnd(60) + "1/1", "", "Removed:", `  ${arch(ROOT)} ${st.inst[ROOT]}`, "", "Complete!");
      delete st.inst[ROOT];
      break;
    }
    case "upgrade": {
      push("Loaded plugins: fastestmirror", "Resolving Dependencies");
      const oldEmacs = st.inst[ROOT] && st.inst[ROOT] !== R.emacs.ver;
      if (st.upgraded && !oldEmacs) {
        push("No packages marked for update");
        break;
      }
      const ups = [...(st.upgraded ? [] : ["bash", "glibc", "openssl", "tzdata", "kernel"]), ...(oldEmacs ? ["emacs"] : [])];
      push("--> Running transaction check", ...ups.map((n) => `---> Package ${arch(n)} will be updated`), "--> Finished Dependency Resolution", "", `Upgrade  ${ups.length} Package${ups.length > 1 ? "s" : ""}`, "", "Is this ok [y/d/N]: y", "Running transaction", "", "Updated:", ...wrap(ups.map(arch)), "", "Complete!");
      if (oldEmacs) {
        const m = missing(style, { ...st, inst: { ...st.inst, emacs: R.emacs.ver } }, ROOT);
        for (const n of m) st.inst[n] = R[n].ver;
        st.inst[ROOT] = R.emacs.ver;
        st.fresh = [ROOT];
      }
      st.upgraded = true;
      break;
    }
    case "list":
      for (const n of Object.keys(st.inst).sort()) push(`${n}-${st.inst[n].replace(/^\d+:/, "")}.${st.inst[n].includes("fc7") ? "i386" : "x86_64"}`);
      break;
    case "status":
      if (ROOT in st.inst) push(`emacs-${st.inst[ROOT].replace(/^\d+:/, "")}.${st.inst[ROOT].includes("fc7") ? "i386" : "x86_64"}`);
      else push("package emacs is not installed");
      break;
    case "info": {
      const ins = ROOT in st.inst;
      push(
        "Loaded plugins: fastestmirror",
        ins ? "Installed Packages" : "Available Packages",
        "Name        : emacs",
        "Arch        : x86_64",
        "Epoch       : 1",
        "Version     : 24.3",
        "Release     : 23.el7",
        "Size        : 2.9 M",
        `Repo        : ${ins ? "installed" : "base/7/x86_64"}`,
        "Summary     : GNU Emacs text editor",
        "URL         : http://www.gnu.org/software/emacs/",
        "License     : GPLv3+ and CC0",
        "Description : Emacs is a powerful, customizable, self-documenting, modeless text",
        "            : editor. Emacs contains special code editing features, a scripting",
        "            : language (elisp), and the capability to read mail, news, and more",
        "            : without leaving the editor.",
      );
      break;
    }
    case "owner":
      push("vim-enhanced-7.4.160-5.el7.x86_64");
      break;
  }
  return { st, out };
}

/* ---------- bog‘liqliklar daraxti ---------- */

function Tree({ style, st, name, depth = 0, path = [] }: { style: Style; st: St; name: string; depth?: number; path?: string[] }) {
  const p = REPO[style][name];
  const dup = path.includes(name);
  const state = st.broken === name ? "broken" : name in st.inst ? "ok" : "no";
  const isFresh = st.fresh.includes(name);
  const chip =
    state === "ok"
      ? { t: st.auto.includes(name) ? "o‘rnatilgan · avto" : "o‘rnatilgan", c: "border-accent/50 bg-accent-soft text-accent" }
      : state === "broken"
        ? { t: "ochilgan, sozlanmagan (iU)", c: "border-danger/50 bg-danger-soft text-danger" }
        : { t: "o‘rnatilmagan", c: "border-line bg-surface text-muted" };
  return (
    <li>
      <div className="flex items-center gap-2 py-0.5" style={{ paddingLeft: depth * 18 }}>
        {depth > 0 && <span className="text-muted">└</span>}
        <code className="font-mono text-xs text-ink">{name}</code>
        <motion.span
          key={state + (isFresh ? "f" : "")}
          initial={isFresh ? { scale: 1.3, opacity: 0 } : { opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, delay: isFresh ? depth * 0.08 : 0 }}
          className={`rounded border px-1.5 text-[0.65rem] ${chip.c}`}
        >
          {chip.t}
        </motion.span>
        {state === "ok" && st.inst[name] !== p.ver && <span className="font-mono text-[0.65rem] text-amber">{st.inst[name]}</span>}
      </div>
      {!dup && p.deps.length > 0 && (
        <ul>
          {p.deps.map((d) => (
            <Tree key={d} style={style} st={st} name={d} depth={depth + 1} path={[...path, name]} />
          ))}
        </ul>
      )}
    </li>
  );
}

/* ---------- komponent ---------- */

export default function PackageLab() {
  const [style, setStyle] = useState<Style>("deb");
  const [st, setSt] = useState<St>(() => initSt("deb"));
  const [lines, setLines] = useState<Line[]>([]);
  const [last, setLast] = useState<Cmd | null>(null);
  const termRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = termRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const switchStyle = (s: Style) => {
    setStyle(s);
    setSt(initSt(s));
    setLines([]);
    setLast(null);
  };

  const exec = (c: Cmd) => {
    const r = run(style, st, c.id);
    setSt(r.st);
    setLast(c);
    setLines((l) => [...l, { t: c.cmd, cmd: true }, ...r.out].slice(-200));
  };

  const prompt = style === "deb" ? "root@linuxbox:~#" : "[root@linuxbox ~]#";

  return (
    <div className="not-prose p-4 font-sans">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(
          [
            ["deb", "Debian / Ubuntu (.deb)"],
            ["rpm", "Red Hat / CentOS (.rpm)"],
          ] as const
        ).map(([k, t]) => (
          <button key={k} onClick={() => switchStyle(k)} className={`rounded-full border px-3 py-1 text-xs transition ${style === k ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface hover:border-accent"}`}>
            {t}
          </button>
        ))}
        <button onClick={() => switchStyle(style)} className="ml-auto text-xs text-muted hover:text-ink">
          Qaytadan
        </button>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {CMDS[style]
            .filter((c) => !c.show || c.show(st))
            .map((c) => (
              <motion.button
                key={style + c.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => exec(c)}
                className={`rounded border px-2 py-1 text-left transition hover:border-accent ${c.show ? "border-amber bg-amber-soft" : "border-line bg-surface"} ${last?.id === c.id ? "ring-1 ring-accent" : ""}`}
              >
                <span className="block text-[0.68rem] text-muted">
                  {c.nom}
                  {c.jadval !== "—" && <span className="ml-1 opacity-70">· {c.jadval}-jadval</span>}
                </span>
                <code className="block truncate font-mono text-xs text-ink">{c.cmd}</code>
              </motion.button>
            ))}
        </AnimatePresence>
      </div>

      {last?.modern && (
        <p className="mt-2 text-xs text-muted">
          Bugungi qisqa shakl: <code className="rounded bg-surface-2 px-1 font-mono text-ink">{last.modern}</code>
        </p>
      )}

      <div ref={termRef} className="mt-2 h-64 overflow-auto rounded-md bg-term px-3 py-2 font-mono text-[0.7rem] leading-relaxed text-term-text">
        {lines.length === 0 && <div className="text-term-text/50">Yuqoridagi buyruqlardan birini tanlang. Paketlarni o‘rnatish va olib tashlash superfoydalanuvchi huquqini talab qiladi, shuning uchun taklif satri — root.</div>}
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre ${l.err ? "text-danger" : ""}`}>
            {l.cmd ? (
              <>
                <span className="text-term-green">{prompt}</span> {l.t}
              </>
            ) : (
              l.t || " "
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-md border border-line bg-surface p-3">
        <div className="mb-1 text-xs font-semibold text-muted">emacs paketining bog‘liqliklar daraxti</div>
        <ul>
          <Tree style={style} st={st} name={ROOT} />
        </ul>
        <p className="mt-2 text-[0.7rem] text-muted">
          {style === "deb"
            ? "dpkg -i faqat bitta paket faylini ochadi va bog‘liqliklarni o‘zi yuklab olmaydi; apt-get esa butun daraxtni yechib, yetishmayotgan paketlarni repozitoriydan oladi."
            : "rpm -i bog‘liqlik yetishmasa, hech narsa o‘rnatmasdan xato bilan chiqadi; yum esa daraxtni yechib, kerakli paketlarni repozitoriydan oladi."}
        </p>
      </div>
    </div>
  );
}
