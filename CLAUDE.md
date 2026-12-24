@AGENTS.md

# Loyiha: “The Linux Command Line” — o‘zbekcha sayt

> **Har bir yangi sessiya shu fayldan boshlanadi.** Avval “Joriy holat” va
> “Progress jadvali” bo‘limlarini o‘qing, keyingi bajarilmagan bobni oling,
> ishni tugatgach **shu faylni yangilang** (pastdagi “Sessiya yakunida” bo‘limi).

## Maqsad

`docs/thelinuxcommandline.pdf` (William Shotts, *The Linux Command Line*, 2-nashr,
36 bob + Kirish) kitobini bob ma bob Next.js saytiga aylantirish:

1. Har bir bob **to‘liq va akademik** o‘zbek tiliga tarjima qilinadi (qisqartirmasdan).
2. Kerakli joylarda **animatsiyalar, GIF/interaktiv komponentlar, diagrammalar**.
3. Murakkab tushunchalarga **ta’riflar** (`<Tarif>`) va **hayotiy misollar** (`<HayotiyMisol>`).
4. Dizayn: “Qog‘oz va terminal” — yorug‘ rejim iliq kitob qog‘ozi, qorong‘i rejim
   fosfor-yashil terminal. Matn — Source Serif 4, UI — Inter, kod — JetBrains Mono.

## Joriy holat

- **Oxirgi yangilanish:** 2026-12-24
- **Bosqich:** Kirish, 1–16-boblar to‘liq tarjima qilindi. III qism “Kundalik vazifalar va asosiy vositalar” (14-bobdan) davom etmoqda.
- **Keyingi vazifa:** 17-bob — “Fayllarni qidirish” (`docs/source/17.txt`, PDF 227–240): `locate`/`updatedb`, `find` (testlar: `-type`, `-name`, `-size`, `-perm`, `-user`, `-mtime`…; 17.x jadvallar), operatorlar `-and`/`-or`/`-not` va qavslar, oldindan belgilangan amallar (`-delete`, `-ls`, `-print`, `-quit`), `-exec … {} \;` va `+`, `-ok`, `xargs` (`-print0`/`-0`), `touch`, `stat`, playground mashqi. Tavsiya: `find` ifodasi konstruktori (testlar → fayllar ro‘yxatini jonli filtrlash, AND/OR qisqa tutashuv), `-exec \;` va `+` / `xargs` farqi animatsiyasi, `find` buyrug‘i uchun QatorTahlili. Zamonaviy izohlar: `plocate`, `fd`, `find -newer`, `-mmin`, `-iname`, `-maxdepth`, `find … -print0 | xargs -0`, `xargs -P`.
- **Ochiq masalalar:** `npm run dev` da har bir bob sahifasida konsolga `Could not validate \`instant\`… module factory is not available` (client reference proxy, `environmentName: 'Prefetch'`) xatosi chiqadi — 03-bobda ham bor, ya’ni 4-bobga bog‘liq emas. Sahifa to‘g‘ri render bo‘ladi, `npm run build` toza. Loyihada `instant` sozlanmagan; Next 16.5 dev ichki tekshiruvi bo‘lishi mumkin — keyinroq `node_modules/next/dist/docs/` dan tekshirish kerak.

## Progress jadvali

Holat belgilari: ⬜ boshlanmagan · 🟨 jarayonda · ✅ tugallangan

| Bob | Nomi (uz) | PDF sahifa | Holat | Izoh |
| --- | --- | --- | --- | --- |
| Kirish | Kirish | 27–34 | ✅ | GuiVsCli animatsiyasi, VaqtChizigi (tarix), Qatlamlar (distributiv), Mermaid (4 qism); zamonaviy izohlar (VM, WSL, bash 5) |
| 1 | Shell nima? | 35–38 | ✅ | Namuna bob: ShellFlow, VirtualConsoles animatsiyalari, 2 ta Mermaid |
| 2 | Fayl tizimida harakatlanish | 39–44 | ✅ | FsExplorer (interaktiv daraxt + terminal, absolyut va nisbiy yo‘l solishtiruvi), DrivesVsTree (mount), Mermaid (. va ..); 2-1 rasm interaktiv komponent bilan almashtirildi |
| 3 | Tizimni o‘rganish | 45–54 | ✅ | QatorTahlili (buyruq tuzilishi, ls -l maydonlari), LessPager (klaviatura bilan less simulyatori), AsciiText (matn → kodlar, UTF-8), FhsMap (kataloglar xaritasi), SymlinkDemo; zamonaviy izohlar: usrmerge, journalctl, grub.cfg |
| 4 | Fayl va kataloglar bilan ishlash | 55–70 | ✅ | WildcardLab (shablon laboratoriyasi, 4.3-jadval misollari), RmTrap (`rm * .html` tuzog‘i), LinksLab (inode, havolalar soni, uzilgan havola — qadamma-qadam), 2 ta Mermaid (`cp -r`/`mv` dir2 mavjudligi; nisbiy symlink `../fun`); zamonaviy izohlar: `mkdir -p`, `rm -I`, `gio trash`, `readlink`, lokal va `[a-z]` |
| 5 | Buyruqlar bilan ishlash | 71–80 | ✅ | CommandResolver (alias → funksiya → builtin → PATH qidiruvi, `type`/`which`, `alias foo` yaratish), QatorTahlili ×2 (`cd [-L\|[-P [-e]]] [dir]` sintaksis yozuvi; `alias nom='satr'`), Mermaid (qaysi hujjat qayerdan); zamonaviy izohlar: `type -a`, `command -v`, `mandb`, `tldr`, `\ls` |
| 6 | Yo‘naltirish | 81–92 | ✅ | RedirectLab (fd 0/1/2, `>`/`>>`/`2>`/`2>&1`/`&>`/`/dev/null`, tartib muhimligi — yozish mumkin), PipelineLab (sort/uniq/uniq -d/grep/wc bosqichlari, sort’siz uniq ogohlantirishi), 2 ta Mermaid (`>` va `\|` farqi; `tee`); zamonaviy izohlar: `sort f > f` tuzog‘i, `noclobber`, `cat -A`, usrmerge va `uniq -d`, `journalctl -f`, `sudo tee` |
| 7 | Dunyoga shell ko‘zi bilan qarash | 93–104 | ✅ | ExpansionLab ×2 (kichik bash simulyatori: tokenlash → `{}` → `~` → `$`/`$(( ))`/`$( )` → so‘zlarni bo‘lish → globbing → qo‘shtirnoqlarni olib tashlash, argumentlar va `echo` natijasi; guruhlangan misollar, 2-chi nusxa faqat qo‘shtirnoqlar), QatorTahlili (preambula/qavs/postskript), Mermaid (kengaytirish tartibi, 2 qator); qo‘shimcha jadval (qo‘shtirnoqlar × kengaytirishlar); zamonaviy izohlar: `globskipdots`/`dotglob`/`nullglob`, `bc`/`$[ ]`, `{0..20..5}`, `cp f{,.bak}`, `set -u`, `$( )` afzalligi, `printf`, `{1..$n}` ishlamasligi |
| 8 | Klaviatura bilan ilg‘or usullar | 105–112 | ✅ | ReadlineLab (8.1–8.3-jadvallar tugmalari, kill-ring, klaviatura bilan ham), CompletionLab (Tab/Tab-Tab: fayl, buyruq, `$`, `~`, `@`), HistoryLab (Ctrl-R qidiruvi + `!!`/`!n`/`!satr`/`!?satr` xavfi), Mermaid (Ctrl-R oqimi); Terminal’ga `yakuniy={false}` qo‘shildi; zamonaviy izohlar: Esc=meta, Ctrl-W/Ctrl-_/Alt-./Ctrl-X Ctrl-E, `bash-completion`, `histverify`, `!$`, `^a^b`, `HISTCONTROL`, Ctrl-S/Ctrl-Q, `scriptreplay` |
| 9 | Ruxsatlar | 113–130 | ✅ | ChmodLab (rwx bitlari + setuid/setgid/sticky, sakkizlik/simvolik, `chmod` argumentini qo‘llash, 9.3-jadval namunalari, fayl/katalog semantikasi), UmaskLab (fayl 666 / katalog 777 dan niqob bitlari), NumberBases (“Sakkizlik nima?” — 24 bitli rang 3/4 bitdan), QatorTahlili ×3 (`/etc/passwd` qatori, `su [-[l]] [user]`, `chown [owner][:[group]]`), Mermaid (su va sudo); kitobdagi 9-1, 9-2 GUI skrinshotlari o‘rniga matn/Eslatma; zamonaviy izohlar: `sudo`/`wheel` guruhi, `getent`, `chmod -R X`, `stat -c %a`, `umask -S`, `find -perm -4000`, `visudo`, `groupadd`/`usermod -aG`, pwquality, ACL/capabilities/SELinux |
| 10 | Jarayonlar | 131–146 | ✅ | ProcessTree (yuklanishdan `ps` gacha ota/bola jarayonlar, 6 qadam), JobControlLab (xlogo, `&`, Ctrl-C/Ctrl-Z, `jobs`, `fg`/`bg`/`kill`, `ps`, `killall`, xlogo oynalari), SignalLab (kill → yadro → jarayon; KILL/STOP ushlab bo‘lmaydi; xlogo, muharrir, qaysar dastur, demon), QatorTahlili (top birinchi qatori), Mermaid (ish holatlari); kitobdagi 10-1 (xlogo) rasmi o‘rniga matn; zamonaviy izohlar: systemd PID 1, `ps -ef`/`--sort`, `pgrep`/`pkill`, `htop`/`btop`, load average va `nproc`, `x11-apps`/`sleep 1000`, `nohup`/`disown`/`tmux`, signal raqamlari arxitekturaga bog‘liq, Solaris `killall` xavfi, `shutdown +10`/`-c`, `systemctl poweroff` |
| 11 | Muhit | 147–158 | ✅ | StartupFiles (login/non-login, Ubuntu/CentOS, uy katalogidagi fayllarni yoqib-o‘chirish — o‘qish tartibi), ExportLab (ota/bola shell, `export`, SHLVL, foo demo, `printenv`/`echo`), NanoLab (zaxira → nano → ^O/^X, “Save modified buffer?” → `source ~/.bashrc` → `ll`), QatorTahlili (`PATH=$PATH:$HOME/bin`); 11.1–11.4-jadvallar; zamonaviy izohlar: `declare -p`, `env VAR=… cmd`, `(set -o posix; set)`, Wayland/`WAYLAND_DISPLAY`, `VISUAL`/`EDITOR`, `shopt login_shell`, `/etc/bashrc` (Fedora), `~/.local/bin`, `export -n`/`unset`, `/etc/profile.d`, `environment.d`, GNOME Text Editor/micro, nano 5+ tugmalari, `ignoreboth`/`HISTFILESIZE`, `~/.bash_aliases`, `bash --norc`/`bash -n` |
| 12 | vi muharririga yengil kirish | 159–176 | ✅ | ViLab ×4 (to‘liq vi simulyatori: normal/insert/ex rejimlari, harakatlar + sonlar, `d`/`y` operatorlari, `p`/`P`, `J`, `u`/Ctrl-R, `f`/`;`, `/`/`n`, `:%s…/gc` tasdiqlash, `:w`/`:q`/`:wq`/`ZZ`, E37/E13/E486/E492 xatolari, `:buffers`/`:bn`/`:bp`/`:buffer`/`:e`/`:r`; klaviatura yoki tugmalar maydoni; har bir mashqda topshiriqlar ro‘yxati — `yangi`, `tahrir`, `qidiruv`, `fayllar`), VaqtChizigi (ed → vi → Vim → Neovim), Mermaid (rejimlar), QatorTahlili (`:%s/Line/line/g`); 12.1–12.6-jadvallar; zamonaviy izohlar: `vim-tiny`, `defaults.vim`, `vimtutor`, `.`/Ctrl-R/`e`/`cw`/`v`, `hlsearch`/`:noh`/`*`/`smartcase`, `:ls`/`:set hidden`/`:split`, `:x`/`ZQ`/`sudoedit`/`EDITOR` |
| 13 | Taklif satrini sozlash | 177–186 | ✅ | PromptLab (PS1 konstruktori: qo‘shtirnoqni qayta ishlash → bash kodlarini kengaytirish → mini terminal emulyatori: ANSI ranglar, `\033[s/u/H/K`, OSC sarlavha, qo‘ng‘iroq; 12 namuna, jonli soat, root/katalog, `\[ \]` siz kodlar ogohlantirishi, kod chiplari), AnsiPalette (13.2/13.3-jadvallar: rang/fon/atribut → kod va PS1), Mermaid (bash → baytlar → terminal), QatorTahlili (soatli panel PS1); `ansi.ts` — umumiy ranglar/SGR; zamonaviy izohlar: qo‘sh qo‘shtirnoqda `\$` → `$`, 256/RGB ranglar, `90–97`, `\e`, `tput`, `PROMPT_COMMAND`/`PS0`, `__git_ps1`/Starship, Ubuntu `force_color_prompt` |
| 14 | Paketlarni boshqarish | 187–196 | ✅ | PackageLab (Debian/Red Hat simulyatori: 12/10 buyruq — qidirish, `update`, `install`, `dpkg -i`/`rpm -i` bog‘liqlik xatolari, `apt-get -f install`, `remove`, `autoremove` (yetim paketlar hisobi), `upgrade`/`yum update`, `rpm -U`, `-l`/`-qa`, `-s`/`-q`, `show`/`info`, `-S`/`-qf`; emacs bog‘liqliklar daraxti jonli; har buyruqqa zamonaviy `apt`/`dnf` shakli), Mermaid (muallif → maintainer → repozitoriy → apt → dpkg), Qatlamlar (yuqori/quyi daraja vositalari); 14.1–14.12-jadvallar; zamonaviy izohlar: Raspberry Pi OS, CentOS o‘rniga Alma/Rocky/Stream, pacman/zypper, Flatpak/Snap/AppImage, `dnf`/`dnf5`, `apt` vs `apt-get`, `sudo`, `update` ≠ `upgrade`, `dpkg` iU holati, `apt install ./fayl.deb`, `purge`/`autoremove`, alternativlar va `dpkg -S`, `apt-file`/`dnf provides`, `dpkg -L`/`rpm -ql` |
| 15 | Saqlash qurilmalari | 197–212 | ✅ | MountLab (USB ulash → kernel log → `mount` → `cp` RAM buferiga → `sync`/`umount`, `cd` bilan “device is busy”, umount’siz sug‘urish → buzilish → `mount` xatosi → `fsck`), FdiskLab (fdisk simulyatori: m/p/l/t/d/n/w/q, xotiradagi va diskdagi jadval, Id ≠ fayl tizimi; `mkfs -t ext4\|vfat`, `fsck`), QatorTahlili ×3 (`/etc/fstab` qatori, `dd`, md5sum+dd DVD buyrug‘i), Qatlamlar (jadval → bo‘lim → fayl tizimi → ulanish nuqtasi); 15.1–15.2-jadvallar; zamonaviy izohlar: optik disklar tarixiy, `/dev/hdc` xatosi, `fuser`/`lsof`/`target is busy`, `nvme0n1p1`/`mmcblk0p1`/`lsblk -f`/`by-uuid`, `dmesg -w`/`journalctl -kf`, GPT/`gdisk`/`parted`/`mkfs.ext4 -L`/exfat, `fsck` ulangan FS’da emas, `dd status=progress bs=4M conv=fsync`, loop qurilma va Snap, `sha256sum -c` |
| 16 | Tarmoq bilan ishlash | 213–226 | ✅ | NetPathLab (ping: ECHO_REQUEST/REPLY, Ctrl-C statistikasi, ICMP bloklash → 100% yo‘qotish; traceroute: TTL har hopda kamayadi, “Time exceeded”, jim hop → `* * *`), SshLab (birinchi ulanish fingerprint → `yes` → `known_hosts`, parol, masofaviy `free`/`ls`/`exit`, `ssh bob@`, `ssh remote-sys free`; server qayta o‘rnatilgan / o‘rtadagi odam → “HOST IDENTIFICATION HAS CHANGED”, `Offending key` qatorini o‘chirish; telnet bilan sniffer solishtiruvi), QatorTahlili ×3 (ping javob qatori, `ip a` inet qatori, `scp` manzili), Mermaid ×2 (marshrutlash jadvali qarori; `ssh 'ls *' > f` qayerda bajariladi); 16.1-jadval; zamonaviy izohlar: `tracepath`/`mtr`/`ping -c`, `ip -br a`/`ip route`/`nmcli`, `net-tools` eskirgani va `ss -tulpn`, `lcd`/`lls`, brauzerlarda FTP yo‘q, `wget -c`/`curl`, `openssh-server`/`ufw`, `ssh-keygen -R`, SHA256 fingerprint, `me@twin4` kitob xatosi, `ssh -L`/`-D`, `ssh-keygen -t ed25519`/`ssh-copy-id`/`~/.ssh/config`/`rsync`, Windows OpenSSH |
| 17 | Fayllarni qidirish | 227–240 | ⬜ | |
| 18 | Arxivlash va zaxira nusxa | 241–256 | ⬜ | |
| 19 | Muntazam ifodalar | 257–276 | ⬜ | |
| 20 | Matnni qayta ishlash | 277–310 | ⬜ | Katta bob — 2 sessiyaga bo‘lish mumkin |
| 21 | Chiqishni formatlash | 311–328 | ⬜ | |
| 22 | Chop etish | 329–340 | ⬜ | |
| 23 | Dasturlarni kompilyatsiya qilish | 341–354 | ⬜ | |
| 24 | Birinchi skriptni yozish | 355–360 | ⬜ | |
| 25 | Loyihani boshlash | 361–370 | ⬜ | |
| 26 | Yuqoridan pastga loyihalash | 371–380 | ⬜ | |
| 27 | Oqimni boshqarish: if | 381–394 | ⬜ | |
| 28 | Klaviaturadan kiritishni o‘qish | 395–406 | ⬜ | |
| 29 | Oqimni boshqarish: while/until | 407–414 | ⬜ | |
| 30 | Xatolarni topish va tuzatish | 415–426 | ⬜ | |
| 31 | Oqimni boshqarish: case | 427–432 | ⬜ | |
| 32 | Pozitsion parametrlar | 433–444 | ⬜ | |
| 33 | Oqimni boshqarish: for | 445–450 | ⬜ | |
| 34 | Satrlar va sonlar | 451–468 | ⬜ | |
| 35 | Massivlar | 469–478 | ⬜ | |
| 36 | Ekzotika | 479–490 | ⬜ | |

**Umumiy:** 16 / 36 bob (+ Kirish ✅)

## Sessiya ish tartibi (bitta bob uchun)

1. **Manbani o‘qing:** `docs/source/<slug>.txt` (masalan `docs/source/02.txt`).
   Yo‘q bo‘lsa: `npm run extract` (hammasi) yoki `npm run extract -- 02`.
   Rasmlar/jadvallar kerak bo‘lsa PDF’ning o‘zini sahifa raqami bo‘yicha oching.
2. **Holatni belgilang:** `src/content/chapters.ts` da bob `status` ini `"in-progress"`
   qiling, shu fayldagi jadvalda 🟨 qo‘ying.
3. **Tarjima:** `src/content/boblar/<slug>.mdx` yarating. Namuna — `01.mdx`.
   - Sarlavha (h1) yozilmaydi — sahifa uni `chapters.ts` dan chiqaradi. Bo‘limlar `##`, kichik bo‘limlar `###`.
   - Kitobdagi har bir abzats, yon lavha (sidebar), jadval va buyruq misoli tarjima qilinadi.
   - Buyruq misollari `<Terminal session={`...`} />` orqali (`$ ` bilan boshlangan satr — buyruq).
     Buyruq nomlari, parametrlar va natija (output) **inglizcha qoladi**.
   - Har bir yangi murakkab atama: birinchi uchraganda `<Atama en="...">`, muhimlari uchun `<Tarif>`.
   - Har bir asosiy tushunchaga kamida bitta `<HayotiyMisol>`.
   - Har bobda kamida 1–2 vizual: `<Mermaid>` diagramma yoki `src/components/animations/` dagi
     maxsus animatsiya (motion kutubxonasi). Murakkab boblarda ko‘proq.
   - Bob oxirida: “Xulosa”, “Bobda o‘rganilgan buyruqlar” jadvali, “O‘zingizni tekshiring” (`<Savol>`, 3–5 ta).
   - Muallifning izohidan tashqari qo‘shimcha (zamonaviy) ma’lumot `<Eslatma>` ichida beriladi,
     asl matn bilan aralashtirilmaydi.
4. **Tekshiring:** `npm run build` va `npm run lint` xatosiz o‘tishi shart.
   Iloji bo‘lsa sahifani brauzerda ko‘ring (`npm run dev` → `/bob/<slug>`), yorug‘ va qorong‘i rejimda.
5. **Yakunlang:** `chapters.ts` da `status: "done"`, so‘ng pastdagi “Sessiya yakunida” bandlari.

## Sessiya yakunida (MAJBURIY)

Har bir sessiya ishni tugatgach shu faylni yangilaydi:

- [ ] “Progress jadvali”da bob holati (✅/🟨) va “Izoh” ustuni (qanday animatsiya/diagramma qo‘shildi, nima qoldi).
- [ ] “Umumiy” qatoridagi son.
- [ ] “Joriy holat”: sana, bosqich, keyingi vazifa, ochiq masalalar (yarim qolgan bob bo‘lsa — qaysi bo‘limgacha bajarilgani).
- [ ] Yangi komponent qo‘shilgan bo‘lsa — “Komponentlar” bo‘limiga qo‘shing.
- [ ] Yangi atama tarjimasi kelishilgan bo‘lsa — “Atamalar lug‘ati”ga qo‘shing.
- [ ] `src/content/chapters.ts` dagi `status` jadval bilan mos bo‘lsin.

## Tarjima qoidalari

- **Imlo:** o‘zbek lotin alifbosi. `o‘`, `g‘` uchun **‘** (U+2018), tutuq belgisi uchun **’** (U+2019):
  `o‘rganish`, `ta’rif`, `ma’lumot`. Oddiy `'` ishlatilmaydi. Qo‘shtirnoq: “...”.
- **Uslub:** akademik, lekin jonli; muallif ohangi (“biz”) saqlanadi. Murojaat — “siz”.
- **Saqlanadi (tarjima qilinmaydi):** buyruqlar, parametrlar, fayl yo‘llari, kod, terminal natijalari,
  dastur nomlari (bash, GNOME, KDE). Prompt: `[me@linuxbox ~]$`.
- **Rasm raqamlash:** `<bob>.<tartib>-rasm.` (masalan, “2.3-rasm.”).
- Media fayllar: `public/media/<slug>/`.

## Atamalar lug‘ati (izchillik uchun)

| English | O‘zbekcha |
| --- | --- |
| shell | shell (qobiq) |
| command line | buyruqlar qatori |
| terminal emulator | terminal emulyatori |
| shell prompt | shell taklif satri |
| superuser | superfoydalanuvchi |
| command history | buyruqlar tarixi |
| virtual console | virtual konsol |
| kernel | yadro |
| distribution | distributiv |
| directory | katalog |
| working directory | ishchi katalog |
| home directory | uy katalogi |
| file system | fayl tizimi |
| option / argument | parametr (opsiya) / argument |
| redirection | yo‘naltirish |
| pipeline | konveyer (pipeline) |
| expansion | kengaytirish |
| permissions | ruxsatlar |
| process | jarayon |
| environment variable | muhit o‘zgaruvchisi |
| regular expression | muntazam ifoda |
| script | skript |
| package | paket |
| mount / mount point | ulash (mount) / ulanish nuqtasi |
| graphical user interface (GUI) | grafik foydalanuvchi interfeysi (GUI) |
| command line interface (CLI) | buyruqlar qatori interfeysi (CLI) |
| free software | erkin dasturiy ta’minot |
| open source | ochiq manbali |
| system administration | tizim ma’murchiligi |
| power user | tajribali foydalanuvchi |
| live CD / live system | jonli CD / jonli tizim |
| Unix-like | Unix’ga o‘xshash |
| hierarchical directory structure | ierarxik katalog tuzilmasi |
| root directory | ildiz katalog |
| parent directory / subdirectory | ota katalog / quyi katalog |
| current working directory | joriy ishchi katalog |
| pathname (absolute / relative) | yo‘l nomi (absolyut / nisbiy) |
| hidden file | yashirin fayl |
| case sensitive | katta-kichik harflarni farqlaydi |
| file extension | fayl kengaytmasi |
| tab completion | Tab bilan to‘ldirish |
| option / long option | parametr / uzun parametr |
| long format | uzun format |
| hard link / symbolic (soft) link | qattiq havola / simvolik (yumshoq) havola |
| pager | peyjer (sahifalovchi dastur) |
| configuration file | konfiguratsiya fayli |
| shared library | umumiy kutubxona |
| device node | qurilma tuguni |
| log file | jurnal (log) fayli |
| boot loader | yuklovchi |
| wildcard / globbing | wildcard (shablon belgisi) / globbing |
| character class | belgilar sinfi |
| recursive | rekursiv |
| verbose / interactive | batafsil (verbose) / interaktiv |
| inode | inode (indeks tuguni) |
| directory entry | katalog yozuvi |
| broken (dangling) link | uzilgan havola |
| playground | o‘yin maydonchasi |
| shell builtin | shellning ichki buyrug‘i (builtin) |
| shell function | shell funksiyasi |
| alias | alias (taxallus) |
| executable program | bajariladigan dastur |
| manual / man page | qo‘llanma / man sahifa |
| synopsis | qisqacha tavsif (synopsis) |
| hyperlink / node (info) | giperhavola / tugun |
| I/O redirection | kiritish-chiqarishni yo‘naltirish |
| standard input / output / error | standart kirish / chiqish / xato (stdin / stdout / stderr) |
| file descriptor | fayl deskriptori |
| truncate | kesib tashlash (tozalash) |
| append | oxiriga qo‘shish |
| bit bucket | bit chelak |
| end of file (EOF) | fayl oxiri (EOF) |
| filter | filtr |
| pathname / tilde / arithmetic expansion | yo‘l nomi / tilda / arifmetik kengaytirish |
| brace expansion | qavsli kengaytirish |
| parameter expansion / variable | parametr kengaytirish / o‘zgaruvchi |
| command substitution | buyruq almashtirish |
| quoting / double / single quotes | qo‘shtirnoqqa olish / qo‘sh / yagona qo‘shtirnoq |
| word splitting | so‘zlarni bo‘lish |
| escape character / escape sequence | ekranlash belgisi / ekranlash ketma-ketligi |
| control code | boshqaruv kodi |
| preamble / postscript | preambula / postskript |
| integer | butun son |
| command line editing | buyruq satrini tahrirlash |
| library | kutubxona |
| kill / yank | kesish (kill) / qo‘yish (yank) |
| kill-ring / buffer | kill-ring / bufer |
| meta key | meta tugmasi |
| completion / programmable completion | to‘ldirish / dasturlanadigan to‘ldirish |
| history expansion | tarix kengaytirish |
| incremental search | inkremental qidiruv |
| multiuser / multitasking | ko‘p foydalanuvchili / ko‘p vazifali |
| owner / group / world (others) | ega / guruh / dunyo (boshqalar) |
| user ID / group ID | foydalanuvchi identifikatori (uid) / guruh identifikatori (gid) |
| file mode / file attributes | fayl rejimi / fayl atributlari |
| octal / hexadecimal / binary | sakkizlik / o‘n oltilik / ikkilik |
| symbolic notation | simvolik yozuv |
| mask | niqob |
| setuid / setgid / sticky bit | setuid / setgid / sticky (yopishqoq) bit |
| effective user ID | samarali foydalanuvchi identifikatori |
| login shell | login shell |
| process / process ID (PID) | jarayon / jarayon identifikatori (PID) |
| parent / child process | ota / bola jarayon |
| daemon | demon (fon xizmati) |
| init scripts | init skriptlari |
| controlling terminal | boshqaruvchi terminal |
| process state / zombie | jarayon holati / zombi jarayon |
| niceness / priority | niceness (“yoqimtoylik”) / ustuvorlik |
| uptime / load average | uptime (uzluksiz ishlash vaqti) / o‘rtacha yuklama |
| swap space / virtual memory | almashtirish maydoni (swap) / virtual xotira |
| job control / jobspec | ishlarni boshqarish / jobspec (ish ko‘rsatkichi) |
| foreground / background | oldingi plan / orqa plan |
| signal / interrupt | signal / uzish |
| environment | muhit |
| shell variable | shell o‘zgaruvchisi |
| startup file | ishga tushirish (startup) fayli |
| login / non-login shell | login / non-login shell |
| text editor | matn muharriri |
| comment / comment out / uncomment | izoh / izohga olish / izohdan chiqarish |
| backup copy | zaxira nusxa |
| compound command | murakkab buyruq |
| source (a file) | source (faylni joriy shellda o‘qish) |
| line editor / visual editor | qator muharriri / vizual muharrir |
| modal editor | rejimli muharrir |
| command (normal) mode / insert mode | buyruq (normal) rejimi / kiritish rejimi |
| ex command | ex buyrug‘i |
| operator / motion | operator / harakat |
| yank / paste buffer | nusxalash (yank) / qo‘yish buferi |
| substitution | almashtirish |
| buffer (vim) | bufer |
| prompt string | taklif satri shabloni (PS1) |
| escape code (prompt) | ekranlash kodi |
| non-printing characters | bosilmaydigan belgilar |
| ANSI escape sequence | ANSI ekranlash ketma-ketligi |
| character attribute (bold, underline, blink, inverse) | belgi atributi (qalin, tagiga chizilgan, miltillovchi, teskari) |
| foreground / background color | matn rangi / fon rangi |
| package management / packaging system | paketlarni boshqarish / paketlash tizimi |
| package file / package maintainer | paket fayli / paket qo‘llab-quvvatlovchisi (maintainer) |
| upstream provider | yuqori oqim manbasi (upstream, dastur muallifi) |
| repository | repozitoriy |
| dependency / dependency resolution | bog‘liqlik / bog‘liqliklarni yechish |
| high-level / low-level tools | yuqori darajali / quyi darajali vositalar |
| metadata | metama’lumotlar |
| storage device / media | saqlash qurilmasi / saqlash vositasi |
| unmount | uzish (umount) |
| hot pluggable | issiq ulanadigan |
| label / UUID | yorliq / UUID (universal noyob identifikator) |
| partition / partition table / partition layout | bo‘lim / bo‘limlar jadvali / bo‘limlar tuzilishi |
| file system check | fayl tizimini tekshirish |
| buffer / buffering | bufer / buferlash |
| device name | qurilma nomi |
| raw data / block | xom ma’lumot / blok |
| image file (ISO image) | tasvir fayli (ISO tasvir) |
| loop device | loop qurilma |
| blank (a disc) | tozalash (diskni) |
| checksum | nazorat yig‘indisi |
| network / networking | tarmoq / tarmoq bilan ishlash |
| host / domain name | host / domen nomi |
| firewall / router / gateway | tarmoqlararo ekran (firewall) / marshrutizator / shlyuz |
| network interface / loopback interface | tarmoq interfeysi / loopback interfeysi |
| routing table / route | marshrutlash jadvali / marshrut |
| hop | hop (oraliq bosqich) |
| packet / packet loss | paket / paket yo‘qotish |
| round-trip time | borib-kelish vaqti |
| local area network (LAN) | lokal tarmoq (LAN) |
| cleartext | ochiq matn |
| anonymous FTP server | anonim FTP serveri |
| remote host / remote login | masofaviy host / masofaviy tizimga kirish |
| authentication / encryption | autentifikatsiya / shifrlash |
| man-in-the-middle attack | “o‘rtadagi odam” hujumi |
| host key / fingerprint | host kaliti / barmoq izi |
| tunnel / VPN | tunnel / virtual xususiy tarmoq (VPN) |
| port | port |

## Loyiha tuzilmasi

```
docs/thelinuxcommandline.pdf     asl kitob
docs/source/<slug>.txt           boblarning inglizcha matni (npm run extract)
scripts/extract-chapters.mjs     PDF → txt ajratuvchi
src/content/chapters.ts          bob ro‘yxati, PDF sahifalari, status (saytdagi belgilar shundan)
src/content/boblar/<slug>.mdx    tarjima qilingan boblar (slug: kirish, 01 … 36)
src/app/bob/[slug]/page.tsx      bob sahifasi (status "todo" bo‘lsa — “tayyorlanmoqda”)
src/app/bob/layout.tsx           yon menyu bilan layout
src/mdx-components.tsx           MDX’da import’siz ishlaydigan komponentlar
src/components/mdx/              umumiy MDX komponentlari
src/components/animations/       bobga xos animatsiyalar (MDX ichida import qilinadi)
src/components/site/             sayt qismlari (menyu, mavzu, progress)
src/app/globals.css              dizayn tokenlari va .prose-book uslublari
```

## Komponentlar (MDX)

| Komponent | Vazifasi | Misol |
| --- | --- | --- |
| `<Terminal>` | Animatsiyali terminal seansi | `<Terminal session={`\n$ ls\nfile.txt\n`} />`; `animate={false}`, `root`, `prompt`, `title`. Prompt o‘zgarsa (`cd` dan keyin) satrni to‘liq prompt bilan yozing: `[me@linuxbox bin]$ pwd`; buyruqsiz oxirgi `[me@linuxbox bin]$` satri — yakuniy prompt; `yakuniy={false}` — oxirida yangi prompt chiqmaydi (Enter bosilmagan holat, `(reverse-i-search)` kabi satrlar) |
| `<Tarif>` | Akademik ta’rif | `<Tarif atama="Shell" asl="shell">...</Tarif>` |
| `<HayotiyMisol>` | Hayotiy o‘xshatish | `<HayotiyMisol sarlavha="...">...</HayotiyMisol>` |
| `<Eslatma>` | Eslatma/maslahat/diqqat | `tur="eslatma" \| "maslahat" \| "ogohlantirish"` |
| `<YonLavha>` | Kitobdagi sidebar | `<YonLavha sarlavha="..." asl="English title">` |
| `<Atama>` | Matn ichidagi atama + asli | `<Atama en="pipeline">konveyer</Atama>` |
| `<Klavish>` | Klaviatura tugmalari | `<Klavish k="Ctrl+Alt+F1" />` |
| `<Mermaid>` | Diagramma | `chart={`flowchart LR ...`}`, `izoh="..."`. Faqat `<br/>` ishlating, boshqa HTML teglar ishlamaydi |
| `<Rasm>` | Rasm/GIF yoki animatsiya ramkasi | `<Rasm src="/media/02/x.gif" izoh="..." />` yoki ichiga komponent |
| `<Savol>` | O‘zini tekshirish savoli | `<Savol s="Savol?">Javob</Savol>` |
| `<VaqtChizigi>` | Tarixiy voqealar (vertikal, animatsiyali) | `voqealar={[{ sana: "1991", sarlavha: "...", matn: "..." }]}`, `izoh` |
| `<QatorTahlili>` | Buyruq/natija satrini qismlarga ajratib tushuntirish (interaktiv) | `qismlar={[{ matn: "ls", nom: "buyruq", izoh: "..." }]}`, `prompt`, `izoh`; ranglar avtomatik, `rang` (0–6) ixtiyoriy |
| `<Qatlamlar>` | Ustma-ust tizim qatlamlari | `qatlamlar={[{ nom, misol, urgu }]}`, `ramka="..."`, `tashqi={{ nom, misol }}`, `izoh` |

Bobga xos animatsiyalar: `ShellFlow` (1-bob, buyruq yo‘li), `VirtualConsoles` (1-bob, interaktiv), `GuiVsCli` (Kirish, GUI va CLI solishtiruvi), `FsExplorer` (2-bob, interaktiv fayl tizimi daraxti va terminal), `DrivesVsTree` (2-bob, Windows disklari va Linux yagona daraxti, USB ulash), `LessPager` (3-bob, less simulyatori — klaviatura bilan), `AsciiText` (3-bob, belgilar va kodlar), `FhsMap` (3-bob, FHS kataloglar xaritasi), `SymlinkDemo` (3-bob, havola orqali versiya almashtirish), `WildcardLab` (4-bob, shablon yozib fayllarni tanlash), `RmTrap` (4-bob, `rm *.html` va `rm * .html` farqi), `LinksLab` (4-bob, qattiq/simvolik havolalar inode darajasida), `CommandResolver` (5-bob, shell buyruq nomini izlash tartibi, `type`/`which`, alias), `RedirectLab` (6-bob, standart oqimlar va yo‘naltirish operatorlari), `PipelineLab` (6-bob, konveyer bosqichlari konstruktori), `ExpansionLab` (7-bob, kengaytirish bosqichlari simulyatori; `boshlangich="echo *"`, `guruhlar={["qoshtirnoq"]}` — guruhlar: yol, tilda, arifmetik, qavs, parametr, buyruq, qoshtirnoq), `ReadlineLab` (8-bob, Readline tahrirlash tugmalari va kill-ring), `CompletionLab` (8-bob, Tab bilan to‘ldirish), `HistoryLab` (8-bob, Ctrl-R qidiruvi va `!` tarix kengaytirish), `ChmodLab` (9-bob, fayl rejimi bitlari va `chmod`), `UmaskLab` (9-bob, umask niqobi), `NumberBases` (9-bob, ikkilik/sakkizlik/o‘n oltilik), `ProcessTree` (10-bob, jarayonlar daraxti qadamma-qadam), `JobControlLab` (10-bob, ishlarni boshqarish simulyatori), `SignalLab` (10-bob, signallar yetkazilishi va dasturlar javobi), `StartupFiles` (11-bob, bash startup fayllarini o‘qish tartibi), `ExportLab` (11-bob, shell/muhit o‘zgaruvchilari va `export`, bola shell), `NanoLab` (11-bob, nano bilan `.bashrc` tahrirlash va `source`), `ViLab` (12-bob, vi simulyatori; `mashq="yangi" | "tahrir" | "qidiruv" | "fayllar"` — boshlang‘ich fayllar va topshiriqlar; tugmalar maydonida `<Esc>`, `<CR>`, `<BS>`, `<C-r>` tokenlari), `PromptLab` (13-bob, PS1 konstruktori va terminal emulyatori), `AnsiPalette` (13-bob, ANSI rang kodlari palitrasi); umumiy ANSI yordamchilari — `src/components/animations/ansi.ts`; `PackageLab` (14-bob, apt-get/dpkg va yum/rpm simulyatori, bog‘liqliklar daraxti), `MountLab` (15-bob, ulash/uzish, RAM buferi, busy, buzilish va fsck), `FdiskLab` (15-bob, fdisk/mkfs/fsck simulyatori, disk bo‘limlari diagrammasi), `NetPathLab` (16-bob, ping/traceroute paketlari marshrutizatorlar orqali, TTL), `SshLab` (16-bob, ssh host kaliti, known_hosts, MITM ogohlantirishi, telnet bilan sniffer solishtiruvi).

Mermaid’da 6+ tugunli bir qatorli `flowchart LR` ham mayda chiqadi — `subgraph … direction LR` bilan ikki qatorga bo‘ling (07.mdx, 7.3-rasm). Mermaid `timeline` va tor vertikal `flowchart TB` diagrammalar mayda va o‘qilishi qiyin chiqadi — ularning o‘rniga `<VaqtChizigi>` / `<Qatlamlar>` ishlating.

## Texnik eslatmalar

- Next.js 16.5 (App Router, Turbopack, `cacheComponents: true`), React 19, Tailwind v4, `@next/mdx`.
  Next API’lari o‘zgargan — kod yozishdan oldin `node_modules/next/dist/docs/` ni ko‘ring.
- MDX plaginlari `next.config.ts` da **satr** ko‘rinishida beriladi (Turbopack talabi):
  remark-gfm, rehype-slug, rehype-pretty-code.
- Server komponentlardan `"use client"` fayldagi oddiy funksiyalarni chaqirib bo‘lmaydi —
  umumiy yordamchilar `src/content/chapters.ts` da.
- Animatsiyalarda faqat `transform` (x, y, scale, scaleX) va `opacity` ni animatsiya qiling, `width`/`height`/`left` kabi layout xususiyatlarini emas: aks holda brauzer skrinshot vositasi osilib qoladi va unumdorlik pasayadi.
- `.prose-book` ro‘yxat uslublari `.not-prose` ichidagi elementlarga ta’sir qilmaydi — maxsus komponentlarning ildiziga `not-prose` qo‘ying.
- Buyruqlar: `npm run dev`, `npm run build`, `npm run lint`, `npm run extract`.
