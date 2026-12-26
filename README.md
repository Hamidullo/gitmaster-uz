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
| Fayllar | `touch`, `echo "matn" > fayl`, `ls`, `clear`, `help` |
| Asosiy | `git init`, `status`, `add`, `diff`, `restore`, `commit` |
| Branch | `git branch`, `switch`, `checkout`, `merge`, `rebase`, `cherry-pick` |
| Bekor qilish | `git reset`, `revert`, `stash` |
| Tarix | `git log`, `reflog`, `tag`, `bisect` |

`merge`, `rebase`, `revert` va `cherry-pick` conflictda to'xtaydi. Faylni to'g'rilab `git add` qiling, keyin `--continue` bilan davom eting yoki `--abort` bilan bekor qiling.

Haqiqiy Git'dan farqlari:

- Conflict qator emas, butun fayl bo'yicha aniqlanadi.
- `git add` dan keyin fayl yana o'zgartirilsa, commitga oxirgi matn tushadi.
- `git log` va grafik tashlab ketilgan commitlarni ham ko'rsatadi. Grafikda ular xira va uzuq chiziqli.
- `git bisect run` haqiqiy testni (masalan, `npm test`) ishga tushirmaydi. Shart fayl bo'yicha yoziladi: `git bisect run test ! -f bug.js` yoki `git bisect run grep -q "matn" app.js`.
- `push`, `pull` va `fetch` darslarda tushuntiriladi, lekin simulyatorda ishlamaydi.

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
