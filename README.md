# GitMaster UZ

Git'ni 0 dan Senior darajagacha o'rgatadigan interaktiv sayt. Darslar o'zbek, rus va ingliz tillarida.

**Sayt:** https://hamidullo.github.io/gitmaster-uz/

## Nimalar bor

- **25 ta dars, 6 bosqich:** asoslardan Git ichki tuzilishi, CI/CD va real loyiha misoligacha. Har bir dars oxirida test savoli bor.
- **Git simulyator:** buyruqlar brauzerdagi terminalda bajariladi, commit grafigi shu zahoti yangilanadi.
- **5 ta missiya:** commit, branch, merge va stash bo'yicha amaliy topshiriqlar.
- **Xatolarni tuzatish:** 7 ta tipik vaziyat va ularning yechimi.
- **Cheat sheet va 10 ta intervyu savoli.**
- Qidiruv (`Ctrl K`), dark/light tema, telefonga mos ko'rinish.

O'quv natijasi, til va tema brauzerning `localStorage` xotirasida saqlanadi. Server va ro'yxatdan o'tish kerak emas.

## Ishga tushirish

O'rnatish va build kerak emas: `index.html` faylini brauzerda oching.

Lokal server orqali ochish uchun:

```bash
python -m http.server 8000
```

Keyin brauzerda `http://localhost:8000` manziliga kiring.

## Simulyator

Qo'llab-quvvatlanadigan buyruqlar:

| Guruh | Buyruqlar |
|---|---|
| Fayllar | `touch`, `echo "matn" > fayl`, `ls`, `cd`, `clear`, `help` |
| Asosiy | `git init`, `status`, `add`, `diff`, `restore`, `rm`, `commit`, `check-ignore` |
| Branch | `git branch`, `switch`, `checkout`, `merge`, `rebase`, `cherry-pick`, `worktree` |
| Bekor qilish | `git reset`, `revert`, `stash`, `clean` |
| Remote | `git clone`, `remote`, `fetch`, `pull`, `push`, `submodule`, `teammate` |
| Tarix | `git log`, `show`, `notes`, `blame`, `grep`, `archive`, `reflog`, `tag`, `describe`, `bisect` |

`merge`, `rebase`, `revert` va `cherry-pick` conflictda to'xtaydi. Faylni to'g'rilab `git add` qiling, keyin `--continue` bilan davom eting yoki `--abort` bilan bekor qiling.

`git revert -n <commit>` (yoki `--no-commit`) teskari o'zgarishni index va ishchi papkaga yozadi, commit qilmaydi: bir nechta revertni bitta commitga yig'ish mumkin. Bekor qilish: `git revert --abort`. Cheklovlar: rename aniqlanmaydi; bir nechta commitdan biri saqlanmagan o'zgarishga tegsa, hech biri qo'llanmaydi; bir nechta commitli revert conflictda to'xtab turganda `git reset --hard` yoki `checkout` qolgan commitlarni unutadi.

`git commit --amend -m "..."` yoki `--amend --no-edit` oxirgi commitni qayta yozadi: branch yangi commitga o'tadi, eskisi `git reflog` orqali topiladi. `git commit -am "..."` kuzatuvdagi o'zgarish va o'chirishlarni stage qilib commit qiladi, yangi fayllarni olmaydi.

`origin` serveri ham simulyatsiya qilingan: u brauzer ichida turadi va internetga hech narsa yuborilmaydi. `teammate [fayl] ["matn"] [--branch nom]` Git buyrug'i emas, u hamkasb nomidan to'g'ridan-to'g'ri `origin` ga commit yozadi. Shundan keyin `git fetch`, `git pull` va rad etilgan `git push` ni sinab ko'rish mumkin.

`git clone <url>` yangi papkada alohida repozitoriy ochadi, `cd <papka>` esa repozitoriylar orasida o'tkazadi. Notanish URL uchun simulyator kichik namuna loyiha yaratadi. `git remote add` bilan qo'shilgan yangi URL esa endi ochilgan bo'sh server hisoblanadi: unga `git push -u <nom> main` bilan commit yuboring.

`git worktree add ../<papka> <branch>` shu repozitoriyning boshqa branchini yonidagi papkada ochadi. Commitlar, branchlar va stash barcha worktreelar uchun umumiy, fayllar, staging va HEAD esa har birida alohida.

`git submodule add <url> <yo'l>` boshqa repozitoriyni loyiha ichidagi papkaga ulaydi. Asosiy repozitoriy uning fayllarini emas, faqat commitini eslab qoladi, shuning uchun `git switch` yoki `git pull` dan keyin `git submodule update` kerak bo'ladi. `cd libs/ui` submodule ichiga kiradi, `cd ..` qaytaradi. Mashq uchun: submodule ichida commit qiling-u, uni push qilmang. Asosiy repozitoriyni push qilib, `git clone --recurse-submodules` bilan boshqa papkaga oling: Git bunday commitni topa olmaydi. Submodule ichidagi `teammate` va asosiy repozitoriydagi `git submodule update --remote` yangi versiyaga o'tishni ko'rsatadi.

Haqiqiy Git'dan farqlari:

- Conflict qator emas, butun fayl bo'yicha aniqlanadi.
- `git commit --amend` va `git commit -a` faqat bir-biri, `-m "xabar"` (bitta), `--no-edit` va `--allow-empty` bilan ishlaydi: muharrir ochilmaydi, `--author`, `--reset-author`, `--date`, `-C`, `--fixup` rad etiladi.
- `git add` dan keyin fayl yana o'zgartirilsa, commitga oxirgi matn tushadi.
- Faqat ildizdagi `.gitignore` o'qiladi (`*`, `?`, `[abc]`, `**`, `papka/`, `/yo'l`, `!istisno`). Papka ichidagi `.gitignore` va `.git/info/exclude` hisobga olinmaydi. Ignore qilingan fayl ustidan yozib yuboradigan `switch`, `merge` va `pull` rad etiladi, haqiqiy Git esa uni ogohlantirmasdan almashtiradi.
- Merge commitda `git show` birlashgan (`diff --cc`) ko'rinish o'rniga birinchi parentga nisbatan diffni chiqaradi.
- Faylda bir xil qatorlar takrorlansa, `git show` va `git blame` o'zgarish chegarasini haqiqiy Git'dan boshqa qatorda ko'rsatishi mumkin.
- `git fetch` va `git pull` taglarni olib kelmaydi, ular faqat `git clone` bilan keladi. `git show` annotated tagning xabarini chiqarmaydi, `git describe --all` esa `stash` va `bisect` reflarini hisobga olmaydi.
- `git grep` da backreference (`\1`), `--and`, `--or`, `--not`, `--all-match` va `rev:papka` yo'q, juda og'ir namuna esa rad etiladi. `--recurse-submodules` faqat ishchi papka va `--cached` bilan ishlaydi.
- `git archive` yozgan fayl haqiqiy zip/tar emas, nomlar ro'yxati yozilgan matn: uni faqat `tar -tf` va `unzip -l` bilan ko'rish mumkin, ochib bo'lmaydi. `export-subst`, `[attr]` makrolari, `--remote`, `--exec`, `--mtime`, `--add-virtual-file`, `:!` kabi yo'l sehri va `^{tree}` yo'q.
- `git notes` da muharrir (`-e`, `-c`, xabarsiz `add`/`edit`), `merge`, `--stdin`, `--separator`, `--no-stripspace` va `-F -` yo'q, `-C` faqat note blob id sini oladi. Note faqat commitga qo'yiladi (annotated tag obyekti, blob va tree ga emas). `refs/notes/*` ni `push`, `fetch`, `pull` qilib bo'lmaydi. Note tarixi alohida commit sifatida saqlanmaydi, shuning uchun `git log --all` uni ko'rsatmaydi.
- `git log` va grafik tashlab ketilgan commitlarni ham ko'rsatadi. Grafikda ular xira va uzuq chiziqli.
- `git clone` yangi papkani joriy papka ichida emas, uning yonida ochadi. Bo'sh repozitoriyni clone qilib bo'lmaydi.
- `git worktree` ham papkani faqat yonma-yon ochadi. Bitta branchni ikki worktreeda ochib bo'lmaydi (`-f` va `--ignore-other-worktrees` yo'q), turgan papkangizni o'chirish uchun avval `cd` bilan undan chiqing.
- `git submodule` da `set-url`, `set-branch`, `summary` va `absorbgitdirs` yo'q, `foreach` bir vaqtda faqat bitta simulyator buyrug'ini bajaradi. Submodule ichida `git worktree` ochilmaydi. Submodulelar 10 qavatdan chuqur, papkalar jami 200 tadan ko'p bo'lmaydi.
- Submodule papkasi turgan yo'lga oddiy fayl yozadigan `switch` va `reset --hard` doim rad etiladi. Submodule serverida yozilgan commit topilmasa, papka bo'sh qolmaydi: unda serverdagi asosiy branch turadi.
- `git bisect run` haqiqiy testni (masalan, `npm test`) ishga tushirmaydi. Shart fayl bo'yicha yoziladi: `git bisect run test ! -f bug.js` yoki `git bisect run grep -q "matn" app.js`.

## Loyiha tuzilishi

Toza HTML, CSS va JavaScript, framework ishlatilmagan.

| Fayl | Vazifasi |
|---|---|
| `index.html` | Sahifa karkasi |
| `styles.css` | Dizayn va temalar |
| `app.js` | Sahifalar, navigatsiya, qidiruv, natijalar |
| `git-sim.js` | Git simulyator va commit grafigi |
| `i18n.js` | Interfeys matnlari (uz, ru, en) |
| `data-curriculum.js` | Darslar (o'zbekcha) |
| `data-ru.js`, `data-en.js` | Darslar va boshqa kontent tarjimasi |
| `data-extras.js` | Cheat sheet, xatolar, intervyu savollari, missiyalar |
| `data-diagrams.js` | Darslardagi diagrammalar |
| `assets/` | Rasmlar |

Dars qo'shish yoki o'zgartirishda uchala til faylini birga yangilang. Dars `id` si hammasida bir xil bo'lishi kerak.
