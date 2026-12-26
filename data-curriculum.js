// ==========================================================================
// GitMaster UZ — 0 dan Senior gacha batafsil o‘quv dasturi
// (5 bosqich, 20 ta chuqur dars, rasmlar, SVG sxemalar va boy misollar)
// ==========================================================================

window.GIT_CURRICULUM = [
  {
    id: 'tier-1',
    level: 'Bosqich 1',
    title: 'Asoslar (0 → Junior)',
    shortTitle: '1. Asoslar',
    color: '#10b981',
    badgeBg: 'rgba(16, 185, 129, 0.14)',
    description: 'Git nima, qanday o‘rnatiladi, Working Tree → Staging → Commit hayot sikli, .gitignore naqshlari va tarix bilan chuqur ishlash.',
    lessons: [
      {
        id: '1-1',
        title: 'Git nima va nega har bir dasturchiga kerak?',
        duration: '9 daqiqa',
        lead: 'Git — bu loyihangizdagi har bir o‘zgarishni "vaqt mashinasi" kabi eslab qoladigan va jamoa bilan xavfsiz, parallel ishlash imkonini beradigan taqsimlangan versiyalarni boshqarish tizimi (DVCS).',
        sections: [
          {
            heading: 'Amaliy muammo: nega ZIP arxivlar ishlamaydi?',
            text: `Tasavvur qiling, onlayn-do‘kon loyihasida 4 ta dasturchi ishlayapti: biri to‘lov tizimini, ikkinchisi savatchani, uchinchisi dizaynni, to‘rtinchisi API ni yozmoqda. Agar fayllarni Telegram yoki <span class="inline-code">loyiha_final_v3_oxirgi_REAL.zip</span> orqali almashsangiz, 2 kundan keyin quyidagi muammolar boshlanadi:`,
            bullets: [
              '<strong>Kim va qachon o‘zgartirdi?</strong> Bug chiqsa, qaysi o‘zgarish tufayli sayt ishlamay qolganini topib bo‘lmaydi.',
              '<strong>Bir-birining kodini o‘chirib yuborish:</strong> Ikki kishi bitta faylni tahrirlasa, oxirgi saqlagan odam oldingi dasturchining mehnatini bosib yuboradi.',
              '<strong>Orqaga qaytishning imkonsizligi:</strong> Kecha ishlab turgan versiyaga 1 soniyada qaytish mumkin emas.',
              '<strong>Eksperiment qo‘rquvi:</strong> Yangi g‘oyani sinab ko‘rish uchun butun loyihani nusxalab yurishga to‘g‘ri keladi.'
            ],
            callout: {
              type: 'scenario',
              title: 'Real loyiha ssenariysi',
              body: 'Juma kuni kechqurun production serverda xato chiqdi. Git ishlatadigan jamoa <code>git log</code> bilan oxirgi o‘zgarishni 10 soniyada ko‘radi va <code>git revert</code> bilan saytni 1 daqiqada tiklaydi.'
            }
          },
          {
            heading: 'Git qanday ishlaydi? Snapshot (surat) modeli',
            text: `Eski VCS tizimlari (masalan, SVN) faqat fayllar orasidagi qator farqlarini (delta) saqlagan. <strong>Git</strong> esa boshqacha yondashadi: har bir commitda loyihangizning to‘liq <em>suratini (snapshot)</em> saqlaydi. O‘zgarmagan fayllarni qayta nusxalamaydi — shunchaki oldingi saqlangan versiyaga havola (link) beradi.`,
            image: {
              src: 'assets/git-three-zones.jpg',
              alt: 'Gitning 4 ta asosiy zonasi: Working Directory, Staging Area, Local Repository va Remote GitHub',
              caption: 'Rasm 1. Git ishlash siklining to‘liq xaritasi: lokal kompyuteringizdan GitHub/GitLab serverigacha.'
            },
            bullets: [
              '<strong>Taqsimlangan (Distributed):</strong> Har bir dasturchining kompyuterida loyihaning 100% to‘liq tarixi saqlanadi. Server o‘chib qolsa ham ish to‘xtamaydi.',
              '<strong>Tezkor va offline:</strong> Commit, branch, diff, log kabi deyarli barcha amallar internetsiz millisekundlarda ishlaydi.',
              '<strong>Yaxlitlik (SHA-1/SHA-256 hash):</strong> Har bir commit va fayl kriptografik hash bilan himoyalangan — biror bayt yashirincha o‘zgarsa, Git buni darhol sezadi.'
            ]
          },
          {
            heading: 'Git vs GitHub / GitLab / Bitbucket',
            table: {
              headers: ['Xususiyat', 'Git', 'GitHub / GitLab / Bitbucket'],
              rows: [
                ['Bu nima?', 'Kompyuteringizda ishlaydigan CLI dastur (VCS)', 'Git repozitoriylarini saqlaydigan bulutli platforma'],
                ['Internet kerakmi?', 'Yo‘q, 100% lokal ishlaydi', 'Ha, push/pull/PR uchun kerak'],
                ['Asosiy vazifa', 'Tarix, branch, merge, rollback, diff', 'Jamoa hamkorligi, Pull Request, Code Review, CI/CD'],
                ['Ishlash joyi', 'Terminal, VS Code, IntelliJ, GitKraken', 'Brauzer + Git CLI/API'],
                ['Narxi', 'Bepul va open-source', 'Asosiy funksiyalari bepul (jamoa tariflari bor)']
              ]
            },
            callout: {
              type: 'tip',
              title: 'Eslab qolish uchun oddiy o‘xshatish',
              body: '<strong>Git</strong> — bu kamera (suratlarni telefoningizda saqlaydi). <strong>GitHub</strong> esa Google Photos yoki bulutli albom (suratlarni internetga yuklash va do‘stlaringiz bilan ulashish joyi).'
            }
          }
        ],
        quiz: {
          question: 'Quyidagilardan qaysi biri Git va GitHub o‘rtasidagi to‘g‘ri farqni bildiradi?',
          options: [
            'Git faqat internet bilan ishlaydi, GitHub esa internetsiz ishlaydi',
            'Git — lokal versiya nazorat tizimi, GitHub — uni bulutda saqlash va hamkorlik platformasi',
            'Git va GitHub bir xil dasturning ikki xil nomi',
            'GitHub faqat Windows uchun, Git faqat Linux uchun'
          ],
          correct: 1,
          explanation: 'Git kompyuteringizda lokal ishlaydi, GitHub/GitLab esa shu Git repolarini internetda saqlash, Code Review (PR) va CI/CD uchun ishlatiladi.'
        }
      },
      {
        id: '1-2',
        title: 'O‘rnatish, git config, SSH kalit va .gitignore',
        duration: '12 daqiqa',
        lead: 'Loyihani to‘g‘ri sozlash — yarim muvaffaqiyat. Senior dasturchilar birinchi kuniyoq global konfiguratsiya, qulay aliaslar, SSH kalit va xavfsiz .gitignore sozlab qo‘yadi.',
        sections: [
          {
            heading: '3 xil konfiguratsiya darajasi (Scope)',
            text: `Git sozlamalari 3 darajada saqlanadi va quyi daraja yuqori darajani ustiga yozadi (override):`,
            bullets: [
              '<span class="inline-code">--system</span> — butun kompyuterdagi barcha foydalanuvchilar uchun.',
              '<span class="inline-code">--global</span> — sizning foydalanuvchingiz uchun barcha loyihalarda (<span class="inline-code">~/.gitconfig</span>).',
              '<span class="inline-code">--local</span> — faqat bitta joriy loyiha uchun (<span class="inline-code">.git/config</span>). Masalan, ish loyihasida ish emailingizni, shaxsiy loyihada shaxsiy emailingizni ishlatish!'
            ],
            codes: [
              {
                lang: 'bash',
                title: '1. Global boshlang‘ich sozlash',
                content: `git --version
git config --global user.name "Ali Valiyev"
git config --global user.email "ali@personal.uz"
git config --global init.defaultBranch main
git config --global core.editor "code --wait"
git config --global core.autocrlf input   # Windowsda: true
git config --global pull.rebase false`,
                output: `git version 2.45.0`
              },
              {
                lang: 'bash',
                title: '2. Ish loyihasi uchun alohida lokal email va aliaslar',
                content: `# Faqat ish loyihasi papkasida:
git config --local user.email "ali@company.uz"

# Vaqt tejaydigan Senior aliaslar:
git config --global alias.st "status -sb"
git config --global alias.lg "log --oneline --graph --decorate --all"
git config --global alias.cm "commit -m"
git config --global alias.unstage "restore --staged"

# Hamma sozlamalarni qayerdan o‘qilayotgani bilan tekshirish:
git config --list --show-origin`,
                output: `file:C:/Users/ali/.gitconfig  user.name=Ali Valiyev
file:C:/Users/ali/.gitconfig  alias.lg=log --oneline --graph --decorate --all
file:.git/config              user.email=ali@company.uz`
              }
            ]
          },
          {
            heading: 'SSH kalit orqali parolsiz va xavfsiz ulanish',
            text: `GitHub 2021-yildan beri HTTPS da oddiy parolni qabul qilmaydi. Eng qulay va xavfsiz usul — zamonaviy <span class="inline-code">ed25519</span> SSH kalit juftligidir.`,
            steps: [
              'Terminalda <span class="inline-code">ssh-keygen</span> bilan shaxsiy (private) va ommaviy (public) kalit yarating.',
              '<strong>Public</strong> (<span class="inline-code">.pub</span>) kalitni nusxa olib GitHub → Settings → SSH and GPG keys bo‘limiga qo‘shing. <strong>Private</strong> kalitni HECH KIMGA bermang!',
              '<span class="inline-code">ssh -T git@github.com</span> buyrug‘i bilan ulanishni tekshiring.'
            ],
            code: {
              lang: 'bash',
              title: 'SSH kalit yaratish va tekshirish',
              content: `ssh-keygen -t ed25519 -C "ali@example.com"
# SSH agentni ishga tushirish va kalitni qo‘shish:
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519

# Public kalitni ko‘rish (nusxa olish uchun):
cat ~/.ssh/id_ed25519.pub

# GitHub bilan ulanishni sinash:
ssh -T git@github.com`,
              output: `Hi alivaliyev! You've successfully authenticated, but GitHub does not provide shell access.`
            }
          },
          {
            heading: '.gitignore — naqshlar (patterns) va qoidalar',
            text: `<span class="inline-code">.gitignore</span> fayli keraksiz build fayllar, bog‘liqliklar va eng muhimi — <strong>maxfiy kalitlar (.env)</strong> Gitga tushishining oldini oladi.`,
            codes: [
              {
                lang: 'gitignore',
                title: 'Kengaytirilgan .gitignore namunasi',
                content: `# Dependencies
node_modules/
.venv/
__pycache__/

# Secrets & Env (HECH QACHON COMMIT QILMANG!)
.env
.env.*
!.env.example      # "!" belgisi istisno — namunaviy fayl commit qilinadi
*.pem
*.key

# Build & Cache
dist/
build/
.next/
coverage/

# Logs (barcha papkalardagi .log fayllar)
**/*.log

# OS & IDE
.DS_Store
Thumbs.db
.idea/
.vscode/*
!.vscode/extensions.json`
              },
              {
                lang: 'bash',
                title: 'Fayl nega ignore bo‘layotganini tekshirish',
                content: `# Qaysi .gitignore qoidasi faylni bloklayotganini ko‘rish:
git check-ignore -v .env

# Agar fayl OLDIN commit qilingan bo‘lsa:
git rm --cached .env
git commit -m "chore: .env faylini Git kuzatuvidan chiqarish"`,
                output: `.gitignore:8:.env    .env`
              }
            ],
            callout: {
              type: 'warn',
              title: 'Keng tarqalgan xato!',
              body: 'Fayl allaqachon Gitda kuzatilayotgan (tracked) bo‘lsa, uni <code>.gitignore</code> ga yozish hech narsani o‘zgartirmaydi. Avval <code>git rm --cached &lt;fayl&gt;</code> bilan indeksdan olib tashlash shart.'
            }
          }
        ],
        quiz: {
          question: '.gitignore faylida "!.env.example" qatori nimani anglatadi?',
          options: [
            '.env.example faylini majburiy o‘chirib tashlash',
            'Oldingi ".env.*" qoidasiga istisno qo‘yib, .env.example faylini Gitga qo‘shishga ruxsat berish',
            'Faqat Windows tizimida ishlatish',
            'Bu qator xato sintaksis hisoblanadi'
          ],
          correct: 1,
          explanation: '.gitignore da "!" belgisi istisno (negation) bildiradi. Shu sababli .env va .env.local yashiriladi, ammo jamoa uchun namunaviy .env.example commit qilinadi.'
        }
      },
      {
        id: '1-3',
        title: 'Gitning 3 zonasi: Working Tree, Staging, Repository',
        duration: '12 daqiqa',
        lead: 'Gitni chindan tushunish — bu 3 ta zona orasida fayllar qanday harakatlanishini va har bir buyruq qaysi zonaga ta’sir qilishini bilishdir.',
        sections: [
          {
            heading: 'Nima uchun Staging Area (Index) yaratilgan?',
            text: `Ko‘p boshlovchilar har doim <span class="inline-code">git add .</span> deb barcha fayllarni bitta commitga tiqib yuboradi. Natijada "fix button + add login API + update README" kabi aralash, tekshirish qiyin bo‘lgan commitlar paydo bo‘ladi. <strong>Staging Area</strong> sizga o‘zgarishlarni <em>atomar (mantiqiy bo‘lingan)</em> commitlarga ajratish imkonini beradi.`,
            image: {
              src: 'assets/git-three-zones.jpg',
              alt: 'Working Directory, Staging Area, Local Repository, Remote',
              caption: 'Rasm 2. git add — Working Directory → Staging Area; git commit — Staging Area → Local Repository.'
            },
            bullets: [
              '<strong>Working Directory:</strong> Siz hozir IDE da tahrirlayotgan fayllar. Yangi fayllar <em>untracked</em>, o‘zgartirilganlari <em>modified</em> deyiladi.',
              '<strong>Staging Area (Index):</strong> Keyingi commitga aniq kiradigan fayllar/qatorlar ro‘yxati. Aslida <span class="inline-code">.git/index</span> binary fayli.',
              '<strong>Local Repository:</strong> Doimiy saqlangan commitlar tarixi (<span class="inline-code">.git/objects</span>).'
            ]
          },
          {
            heading: 'Boy amaliy misol: atomar commit va git add -p',
            text: `Tasavvur qiling, <span class="inline-code">app.js</span> faylida bir vaqtda ham <strong>login bugini tuzatdingiz</strong>, ham <strong>yangi header funksiyasi</strong> yozdingiz. Ularni ikkita alohida commit qilib ajratish uchun <span class="inline-code">git add -p</span> (patch mode) ishlating:`,
            codes: [
              {
                lang: 'bash',
                title: 'Asosiy kunlik ish sikli',
                content: `mkdir mening-loyiham && cd mening-loyiham
git init
git status -s            # Qisqa holat: ?? = untracked, M = modified, A = added

# Fayl yaratib stage qilish:
git add index.html styles.css
git commit -m "feat: boshlang‘ich sahifa va stillar"`,
                output: `[main (root-commit) a1b2c3d] feat: boshlang‘ich sahifa va stillar
 2 files changed, 84 insertions(+)`
              },
              {
                lang: 'bash',
                title: 'Pro usul: bitta fayl ichidan qatorlarni tanlab stage qilish',
                content: `git add -p app.js
# Terminal har bir bo‘lak (hunk) uchun so‘raydi:
# y - ha, bu bo‘lakni stage qil
# n - yo‘q, buni o‘tkazib yubor
# s - bo‘lakni yanada kichikroq bo‘laklarga bo‘l
# q - chiqish

git commit -m "fix: login validatsiya xatosi"
# Endi qolgan qismini ikkinchi commit qilamiz:
git add app.js
git commit -m "feat: yangi header komponenti"`,
                output: `(1/2) Stage this hunk [y,n,q,a,d,s,e,?]? y
(2/2) Stage this hunk [y,n,q,a,d,s,e,?]? n`
              }
            ]
          },
          {
            heading: 'git diff — commitdan oldin o‘z kodingizni tekshiring',
            code: {
              lang: 'bash',
              title: 'git diff ning eng kerakli variantlari',
              content: `# 1. Hali add qilinmagan o‘zgarishlar (Working Tree vs Staging)
git diff

# 2. Add qilingan, commitga tayyor o‘zgarishlar (Staging vs HEAD)
git diff --staged

# 3. Faqat qaysi fayllar va nechta qator o‘zgarganini qisqa ko‘rish
git diff --stat

# 4. Ikki branch orasidagi farqni ko‘rish
git diff main..feat/payment`,
              output: ` app.js   | 14 +++++++-------
 auth.js  | 32 ++++++++++++++++++++++++++++++++
 2 files changed, 39 insertions(+), 7 deletions(-)`
            },
            callout: {
              type: 'tip',
              title: 'Senior odati',
              body: 'Har doim <code>git commit</code> dan oldin <code>git diff --staged</code> qiling. Bu tasodifiy <code>console.log()</code>, komentariyaga olingan keraksiz kod yoki parol commitga kirib qolishini 90% kamaytiradi.'
            }
          }
        ],
        quiz: {
          question: 'Bitta fayl ichida 2 ta har xil o‘zgarish qildingiz va ularni 2 ta alohida commitga bo‘lmoqchisiz. Qaysi buyruq yordam beradi?',
          options: [
            'git add .',
            'git add -p <fayl>',
            'git commit --split',
            'git diff --force'
          ],
          correct: 1,
          explanation: 'git add -p (patch mode) fayldagi o‘zgarishlarni kichik bo‘laklarga (hunk) ajratib ko‘rsatadi va siz har birini alohida stage qila olasiz.'
        }
      },
      {
        id: '1-4',
        title: 'Tarixni chuqur o‘rganish: log, show, blame, rm, mv',
        duration: '10 daqiqa',
        lead: 'Katta loyihada 5000+ commit bo‘lsa ham, "bu funksiya qachon qo‘shilgan, bu qatorni kim yozgan?" degan savolga 5 soniyada javob toping.',
        sections: [
          {
            heading: 'git log ni kuchli qidiruv vositasi sifatida ishlatish',
            codes: [
              {
                lang: 'bash',
                title: 'Vizual va vaqt bo‘yicha filtrlash',
                content: `# Graf ko‘rinishida barcha branchlar tarixi
git log --oneline --graph --decorate --all

# Faqat oxirgi 5 ta commit
git log -n 5 --oneline

# Oxirgi 2 hafta ichidagi ma’lum muallif commitlari
git log --since="2 weeks ago" --author="Ali" --oneline

# Fayl nomi o‘zgargan bo‘lsa ham uning to‘liq tarixini ko‘rish
git log --follow -p src/services/auth.js`,
                output: `*   f9e1a2b (HEAD -> main) Merge branch 'feat/login'
|\\
| * 4c8d2a1 (feat/login) feat: JWT token refresh qo‘shildi
|/
* 9a3f110 chore: eslint sozlamalari`
              },
              {
                lang: 'bash',
                title: 'Kod ichidan qidirish (Pickaxe va Regex)',
                content: `# Qaysi commitda "STRIPE_KEY" matni qo‘shilgan yoki o‘chirilgan?
git log -S "STRIPE_KEY" --oneline

# Commit xabari ichidan "hotfix" so‘zini qidirish
git log --grep="hotfix" --oneline

# Muayyan funksiya tarixini ko‘rish (masalan, calculateTotal)
git log -L :calculateTotal:src/cart.js`
              }
            ]
          },
          {
            heading: 'git show, git blame va tarixni saqlab fayl boshqarish',
            code: {
              lang: 'bash',
              title: 'Bitta commit va qator muallifini tekshirish',
              content: `# Bitta commit ichidagi barcha o‘zgarishlar
git show 4c8d2a1

# Fayldan faqat qaysi fayllar o‘zgarganini ko‘rish
git show --stat 4c8d2a1

# 10–25 qatorlarni kim, qaysi commitda va qachon o‘zgartirgan
# (-w flagi bo‘shliq/indentation o‘zgarishlarini e’tiborsiz qoldiradi!)
git blame -w -L 10,25 src/auth.js

# Fayl nomini Git tarixi saqlangan holda o‘zgartirish
git mv old-utils.js helpers.js`
            },
            callout: {
              type: 'tip',
              title: 'git blame ning maqsadi aybdorni topish emas!',
              body: 'Senior muhandislar <code>git blame</code> ni "kim buzdi?" deb emas, "bu qatorning biznes-mantiqini va tarixini kimdan so‘rab aniqlashtirsam bo‘ladi?" deb ishlatadi.'
            }
          }
        ],
        quiz: {
          question: 'Kod ichida "JWT_SECRET" so‘zi qaysi commitda qo‘shilgan yoki o‘chirilganini topish uchun qaysi buyruq ishlatiladi?',
          options: [
            'git log -S "JWT_SECRET"',
            'git status --find JWT_SECRET',
            'git blame "JWT_SECRET"',
            'git grep -n'
          ],
          correct: 0,
          explanation: 'git log -S "<matn>" (pickaxe search) ko‘rsatilgan matnning uchralish soni o‘zgargan barcha commitlarni topib beradi.'
        }
      }
    ]
  },
  {
    id: 'tier-2',
    level: 'Bosqich 2',
    title: 'Branching va Jamoaviy Ish',
    shortTitle: '2. Branch & Remote',
    color: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    description: 'Branch mexanizmi, merge turlari, konfliktlarni qo‘rqmasdan hal qilish va GitHub/GitLab bilan professional ishlash.',
    lessons: [
      {
        id: '2-1',
        title: 'Branch nima? Pointer, HEAD, branch va switch',
        duration: '10 daqiqa',
        lead: 'Gitda branch ochish 1 millisekund vaqt oladi — chunki u fayllarning nusxasi emas, shunchaki bitta commitga qaratilgan 41 baytlik yengil ko‘rsatkich (pointer).',
        sections: [
          {
            heading: 'Branch va HEAD qanday ishlaydi?',
            text: `Yangi branch yaratganingizda Git hech qanday papkani nusxalamaydi. U shunchaki <span class="inline-code">.git/refs/heads/&lt;nom&gt;</span> faylini yaratib, ichiga joriy commitning SHA-1 hashini yozib qo‘yadi. <strong>HEAD</strong> esa "siz hozir qaysi branchdasiz?" degan maxsus ko‘rsatkich.`,
            diagram: 'branch-pointer',
            callout: {
              type: 'deep',
              title: 'O‘zingiz tekshirib ko‘ring!',
              body: 'Har qanday Git loyihada terminalda <code>cat .git/refs/heads/main</code> yozing — ichida shunchaki 40 ta belgidan iborat commit hash turganini ko‘rasiz!'
            }
          },
          {
            heading: 'Branch bilan ishlash (zamonaviy switch vs eski checkout)',
            text: `Git 2.23+ versiyasida chalkash <span class="inline-code">git checkout</span> ikkiga ajratilgan: branchlar uchun <strong>git switch</strong>, fayllarni tiklash uchun <strong>git restore</strong>.`,
            code: {
              lang: 'bash',
              title: 'Kundalik branch buyruqlari',
              content: `# Barcha lokal branchlar (* — hozirgi aktiv branch)
git branch
# Lokal + remote branchlar + oxirgi commit xabari:
git branch -avv

# Yangi branch yaratish va darhol unga o‘tish
git switch -c feat/payment-uzcard

# Eski branchga qaytish (juda qulay!)
git switch -

# Branch nomini o‘zgartirish
git branch -m eski-nom yangi-nom

# Merge qilingan branchni xavfsiz o‘chirish
git branch -d feat/payment-uzcard
# Merge qilinmagan bo‘lsa ham majburiy o‘chirish:
git branch -D temp-experiment`,
              output: `Switched to a new branch 'feat/payment-uzcard'`
            }
          },
          {
            heading: 'Jamoalarda branch nomlash standarti',
            table: {
              headers: ['Prefix', 'Maqsadi', 'Misol'],
              rows: [
                ['feat/', 'Yangi funksiya qo‘shish', 'feat/user-profile-avatar'],
                ['fix/', 'Bug/xatoni tuzatish', 'fix/cart-discount-calc'],
                ['hotfix/', 'Productiondagi shoshilinch tuzatish', 'hotfix/payment-500-error'],
                ['refactor/', 'Kod tuzilmasini yaxshilash (logika o‘zgarmaydi)', 'refactor/auth-service'],
                ['chore/', 'Konfiguratsiya, kutubxona, CI yangilash', 'chore/upgrade-node-22']
              ]
            }
          }
        ],
        quiz: {
          question: 'Texnik jihatdan Gitda branch nima?',
          options: [
            'Loyihaning butun papkasidan olingan alohida nusxa',
            'Ma’lum bir commitga qaratilgan yengil ko‘rsatkich (pointer/ref)',
            'Faqat GitHub serverida saqlanadigan ZIP arxiv',
            'O‘zgartirilgan fayllarning alohida jadvali'
          ],
          correct: 1,
          explanation: 'Gitda branch shunchaki commit SHA-1 hashini saqlaydigan 41 baytlik fayl (.git/refs/heads/...). Shu sababli branch ochish juda tez.'
        }
      },
      {
        id: '2-2',
        title: 'Merge turlari: Fast-Forward, 3-Way va Squash',
        duration: '11 daqiqa',
        lead: 'Branchlarni birlashtirish usulingiz loyiha tarixining toza yoki chalkash bo‘lishini belgilaydi.',
        sections: [
          {
            heading: '3 ta asosiy merge strategiyasi (vizual)',
            diagram: 'merge-types',
            table: {
              headers: ['Strategiya', 'Qachon sodir bo‘ladi?', 'Afzalligi', 'Buyruq'],
              rows: [
                ['Fast-Forward', 'main da yangi commit bo‘lmasa', 'To‘g‘ri chiziqli, sodda tarix', 'git merge feat'],
                ['3-Way Merge', 'Ikkala branch ham oldinga ketgan bo‘lsa', 'Feature qayerda boshlanib tugagani aniq ko‘rinadi', 'git merge --no-ff feat'],
                ['Squash Merge', 'Feature ichidagi barcha commitlarni 1 taga jamlash', 'main da 1 feature = 1 toza commit', 'git merge --squash feat']
              ]
            }
          },
          {
            heading: 'Amaliy misollar: qaysi holatda qaysi biri?',
            codes: [
              {
                lang: 'bash',
                title: '1. Feature tarixini saqlab merge qilish (--no-ff)',
                content: `git switch main
git merge --no-ff feat/payment -m "Merge feat/payment: Payme va Click qo‘shildi"`,
                output: `Merge made by the 'ort' strategy.
 payment/payme.js | 64 ++++++++++++++++++++++++++++++++++++++
 payment/click.js | 58 ++++++++++++++++++++++++++++++++++
 2 files changed, 122 insertions(+)`
              },
              {
                lang: 'bash',
                title: '2. 15 ta mayda commitni bitta toza commitga jamlash (--squash)',
                content: `git switch main
git merge --squash feat/dark-mode
# Hamma o‘zgarishlar stagingda turadi, endi 1 ta chiroyli commit qilasiz:
git commit -m "feat(ui): qorong‘i va yorug‘ rejim qo‘shildi"`,
                output: `Squash commit -- not updating HEAD
[main 8e3d1a2] feat(ui): qorong‘i va yorug‘ rejim qo‘shildi`
              }
            ],
            callout: {
              type: 'tip',
              title: 'GitHub / GitLab Pull Request da',
              body: 'Ko‘pchilik zamonaviy jamoalar <strong>Squash and Merge</strong> tugmasini default qilib qo‘yadi. Shunda dasturchi feature branchda "wip", "typo", "test" deb bemalol 20 ta commit qilsa ham, <code>main</code> ga atigi 1 ta toza commit tushadi.'
            }
          }
        ],
        quiz: {
          question: 'Feature branchdagi 10 ta mayda commitni main branchga bitta toza commit qilib qo‘shish uchun qaysi buyruq ishlatiladi?',
          options: [
            'git merge --fast feat',
            'git merge --squash feat',
            'git merge --abort feat',
            'git rebase --hard feat'
          ],
          correct: 1,
          explanation: 'git merge --squash barcha o‘zgarishlarni staging areaga olib keladi, keyin siz bitta chiroyli commit qilasiz.'
        }
      },
      {
        id: '2-3',
        title: 'Merge Conflict — qo‘rqmasdan hal qilish strategiyasi',
        duration: '12 daqiqa',
        lead: 'Konflikt — falokat emas! Bu Git sizdan inson sifatida qaror qabul qilishni so‘rayotgan oddiy holat.',
        sections: [
          {
            heading: 'Konflikt qachon va nega chiqadi?',
            text: `Agar siz <span class="inline-code">auth.js</span> faylining 10-qatorini o‘zgartirsangiz, jamoadoshingiz esa 45-qatorini — Git buni <strong>avtomatik</strong> birlashtiradi (konflikt yo‘q). Konflikt faqat ikki branch <strong>bitta faylning bir xil qatorini</strong> turlicha o‘zgartirganda yoki biri tahrirlab, ikkinchisi o‘chirib tashlaganda yuzaga keladi.`,
            codes: [
              {
                lang: 'text',
                title: 'Konflikt markerlari (oddiy 2 tomonlama ko‘rinish)',
                content: `<<<<<<< HEAD (siz turgan branch — "ours")
const API_TIMEOUT = 5000;
=======
const API_TIMEOUT = 15000;
>>>>>>> feat/slow-network (kelayotgan branch — "theirs")`
              },
              {
                lang: 'bash',
                title: 'Senior maslahat: diff3 rejimini yoqib qo‘ying!',
                content: `# diff3 yoki zdiff3 umumiy asosiy kodni (base) ham ko‘rsatadi!
git config --global merge.conflictstyle zdiff3`,
                output: `<<<<<<< HEAD
const API_TIMEOUT = 5000;
||||||| parent of feat/slow-network
const API_TIMEOUT = 3000;
=======
const API_TIMEOUT = 15000;
>>>>>>> feat/slow-network`
              }
            ]
          },
          {
            heading: 'Qadam-baqadam xavfsiz hal qilish',
            steps: [
              '<span class="inline-code">git status</span> yozib <em>both modified</em> bo‘lgan barcha fayllar ro‘yxatini ko‘ring.',
              'Har bir faylni VS Code da oching (unda "Accept Current / Incoming / Both" tugmalari bor) yoki qo‘lda to‘g‘ri kodni qoldiring.',
              'Barcha <span class="inline-code">&lt;&lt;&lt;&lt;&lt;&lt;&lt;</span>, <span class="inline-code">=======</span>, <span class="inline-code">&gt;&gt;&gt;&gt;&gt;&gt;&gt;</span> markerlarini o‘chirganingizga ishonch hosil qiling.',
              'Loyihani ishga tushiring / testlarni o‘tkazing!',
              '<span class="inline-code">git add &lt;fayl&gt;</span> va <span class="inline-code">git commit</span> bilan mergeni yakunlang.'
            ],
            code: {
              lang: 'bash',
              title: 'Foydali buyruqlar va bekor qilish',
              content: `# Faqat konfliktli fayllar ro‘yxati:
git diff --name-only --diff-filter=U

# Butun faylda bizning (ours) yoki ularning (theirs) variantini tanlash:
git checkout --ours config.json
git checkout --theirs config.json

# Agar hammasi chalkashib ketsa — merge boshlanishidan oldingi holatga qaytish:
git merge --abort`
            }
          }
        ],
        quiz: {
          question: 'Merge konflikti chiqib, uni hozir hal qilmasdan merge jarayonini butunlay bekor qilish uchun nima qilinadi?',
          options: [
            'git reset --soft HEAD',
            'git merge --abort',
            'git branch -D HEAD',
            'git stash clear'
          ],
          correct: 1,
          explanation: 'git merge --abort merge jarayonini to‘xtatadi va fayllarni merge boshlanishidan oldingi toza holatiga qaytaradi.'
        }
      },
      {
        id: '2-4',
        title: 'Remote repozitoriylar: clone, fetch, pull, push',
        duration: '12 daqiqa',
        lead: 'fetch va pull farqini, upstream bog‘lanishini va force-with-lease qoidasini bilish sizni jamoaviy ishda ko‘p noqulay vaziyatlardan asraydi.',
        sections: [
          {
            heading: 'fetch vs pull — asosiy mexanizm',
            diagram: 'fetch-vs-pull',
            text: `<span class="inline-code">git fetch</span> faqat serverdagi yangiliklarni lokal <span class="inline-code">.git</span> bazangizga yuklaydi va <span class="inline-code">origin/main</span> ko‘rsatkichini yangilaydi. Sizning ishlayotgan fayllaringizga umuman tegmaydi! <span class="inline-code">git pull</span> esa aslida <strong>fetch + merge</strong> (yoki <span class="inline-code">fetch + rebase</span>).`,
            codes: [
              {
                lang: 'bash',
                title: 'Kundalik xavfsiz jamoa sikli',
                content: `# Remote manzillarni ko‘rish
git remote -v

# 1. Serverdagi yangiliklarni tekshirish (kodingizga tegmaydi!)
git fetch origin --prune

# 2. Serverda sizda yo‘q qaysi commitlar borligini ko‘rish:
git log HEAD..origin/main --oneline

# 3. Yangiliklarni rebase bilan tortish (ortiqcha merge commitlarsiz):
git pull --rebase origin main

# 4. Yangi branchni birinchi marta push qilish va upstream (-u) ulash:
git push -u origin feat/payment`
              },
              {
                lang: 'bash',
                title: 'Remote branch bilan ishlash (qo‘shimcha misollar)',
                content: `# Kichik/tez clone qilish (CI yoki katta repo uchun faqat oxirgi commit):
git clone --depth 1 git@github.com:org/big-repo.git

# O‘chirilgan remote branchni serverdan o‘chirish:
git push origin --delete feat/old-feature

# Rebase qilingan SHAXSIY branch uchun xavfsiz force push:
git push --force-with-lease origin feat/payment`
              }
            ],
            callout: {
              type: 'danger',
              title: 'Oltin xavfsizlik qoidasi',
              body: 'Umumiy <code>main</code> yoki <code>develop</code> branchga HECH QACHON <code>git push --force</code> qilmang! Shaxsiy branchda rebase dan keyin ham doim <code>--force-with-lease</code> ishlating — u jamoadoshingizning yangi commitini tasodifan bosib yuborishdan himoya qiladi.'
            }
          }
        ],
        quiz: {
          question: 'git push --force o‘rniga nima uchun git push --force-with-lease tavsiya etiladi?',
          options: [
            'U tezroq ishlaydi',
            'Agar boshqa birov remote branchga yangi commit push qilgan bo‘lsa, uni tasodifan o‘chirib yuborishdan saqlaydi',
            'U .gitignore faylini ham push qiladi',
            'U SSH kalitsiz ishlaydi'
          ],
          correct: 1,
          explanation: '--force-with-lease faqat remote branch siz oxirgi marta fetch qilgan holatda bo‘lsagina push qiladi.'
        }
      }
    ]
  },
  {
    id: 'tier-3',
    level: 'Bosqich 3',
    title: 'Kuchli Vositalar (Middle)',
    shortTitle: '3. Middle Tools',
    color: '#6366f1',
    badgeBg: 'rgba(99, 102, 241, 0.14)',
    description: 'Stash stek, reset vs revert, interactive rebase, cherry-pick va Semantic Versioning (reliz taglar).',
    lessons: [
      {
        id: '3-1',
        title: 'git stash — tugallanmagan ishni xavfsiz saqlash',
        duration: '9 daqiqa',
        lead: 'Yarim tayyor kod ustida ishlayotganingizda zudlik bilan boshqa branchga o‘tib hotfix qilish kerak bo‘ldimi? "WIP" commit qilmasdan stash ishlating.',
        sections: [
          {
            heading: 'Stash qanday ishlaydi? (LIFO Stack)',
            diagram: 'stash-stack',
            callout: {
              type: 'scenario',
              title: 'Real ssenariy',
              body: 'Siz <code>feat/profile</code> branchda yarim soatdan beri avatar yuklashni yozayapsiz (kod hali xato beradi). Shu payt jamoa rahbari: "main da zudlik bilan tugma rangini tuzat!" dedi. Stash hamma o‘zgarishingizni 1 soniyada "cho‘ntakka" solib, working treeni tozalab beradi.'
            }
          },
          {
            heading: 'Stash buyruqlari — barcha foydali variantlar',
            code: {
              lang: 'bash',
              title: 'Stash to‘liq amaliyoti',
              content: `# Nom bilan saqlash (-u: yangi/untracked fayllarni ham qo‘shadi!)
git stash push -u -m "wip: avatar upload validation"

# Faqat bitta faylni stash qilish:
git stash push -m "css only" src/styles.css

# Ro‘yxatni ko‘rish
git stash list

# Stash ichida nima borligini qo‘llamasdan ko‘rish
git stash show -p stash@{0}

# Oxirgi stashni qaytarish VA ro‘yxatdan o‘chirish
git stash pop

# Qaytarish, lekin stashni ro‘yxatda qoldirish
git stash apply stash@{0}

# Stashdan to‘g‘ridan-to‘g‘ri yangi branch yaratish (konfliktsiz!)
git stash branch feat/avatar-continued stash@{0}

# Bitta stashni yoki hammasini o‘chirish
git stash drop stash@{0}
git stash clear`,
              output: `stash@{0}: On feat/profile: wip: avatar upload validation`
            },
            callout: {
              type: 'warn',
              title: 'Muhim detal',
              body: 'Oddiy <code>git stash</code> yangi yaratilgan (<strong>untracked</strong>) fayllarni saqlamaydi! Doim <code>-u</code> (<code>--include-untracked</code>) flagini qo‘shishga odatlaning.'
            }
          }
        ],
        quiz: {
          question: 'Yangi yaratilgan (untracked) fayllarni ham stashga qo‘shish uchun qaysi flag ishlatiladi?',
          options: ['-a', '-u (--include-untracked)', '-f', '-r'],
          correct: 1,
          explanation: 'git stash push -u (yoki --include-untracked) tracked va untracked fayllarning barchasini xavfsiz saqlaydi.'
        }
      },
      {
        id: '3-2',
        title: 'Bekor qilish san’ati: restore, reset va revert',
        duration: '13 daqiqa',
        lead: 'Senior intervyularida eng ko‘p so‘raladigan mavzulardan biri: reset (--soft, --mixed, --hard) va revert orasidagi farq.',
        sections: [
          {
            heading: 'Vizual taqqoslash: reset vs revert',
            image: {
              src: 'assets/git-reset-revert.jpg',
              alt: 'git reset --soft, --mixed, --hard va git revert farqi',
              caption: 'Rasm 3. Uchala reset rejimi va push qilingan branchlar uchun xavfsiz git revert.'
            },
            table: {
              headers: ['Buyruq', 'HEAD', 'Staging (Index)', 'Working Tree', 'Xavfsizlik'],
              rows: [
                ['git reset --soft HEAD~1', 'Orqaga suriladi', 'Saqlanadi', 'Saqlanadi', '✅ Juda xavfsiz'],
                ['git reset --mixed HEAD~1 (default)', 'Orqaga suriladi', 'Tozalanadi', 'Saqlanadi', '✅ Xavfsiz'],
                ['git reset --hard HEAD~1', 'Orqaga suriladi', 'Tozalanadi', 'O‘CHIRILADI!', '⚠️ Ma’lumot yo‘qolishi mumkin'],
                ['git revert <hash>', 'Oldinga yuradi (yangi commit)', 'Saqlanadi', 'Saqlanadi', '🛡️ Jamoa uchun ENG XAVFSIZ']
              ]
            }
          },
          {
            heading: 'Amaliy misollar: har bir vaziyat uchun to‘g‘ri buyruq',
            codes: [
              {
                lang: 'bash',
                title: '1. Commit qilinmagan o‘zgarishlarni bekor qilish (restore)',
                content: `# Bitta fayldagi saqlanmagan o‘zgarishni o‘chirib oxirgi commitga qaytarish
git restore app.js

# Staging dan chiqarish (fayldagi kodingiz O‘CHMAYDI!)
git restore --staged app.js

# Faylni oldingi biror commit holatiga qaytarish
git restore --source=a1b2c3d app.js`
              },
              {
                lang: 'bash',
                title: '2. Oxirgi LOKAL commitni bekor qilish (reset)',
                content: `# Oxirgi 2 ta mayda commitni bitta qilib qayta commit qilish uchun:
git reset --soft HEAD~2
git commit -m "feat: bitta toza commit"`
              },
              {
                lang: 'bash',
                title: '3. ALLAQACHON PUSH qilingan commitni bekor qilish (revert)',
                content: `# Tarixni buzmasdan teskari commit yaratish:
git revert a1b2c3d
git push origin main

# Agar bir nechta commitni bitta revert commit bilan qaytarmoqchi bo‘lsangiz:
git revert --no-commit a1b2c3d..f9e1a2b
git commit -m "revert: noto‘g‘ri release o‘zgarishlari qaytarildi"`
              }
            ],
            callout: {
              type: 'danger',
              title: 'Oltin qoida',
              body: 'Commit <strong>faqat sizning kompyuteringizda</strong> bo‘lsa → <code>reset</code> ishlating. Commit <strong>GitHub/GitLab ga push qilingan</strong> va boshqalar undan foydalanayotgan bo‘lsa → faqat <code>revert</code> ishlating!'
            }
          }
        ],
        quiz: {
          question: 'Jamoadoshingiz bilan ishlayotgan main branchga noto‘g‘ri commit push qilindi. Eng to‘g‘ri yechim qaysi?',
          options: [
            'git reset --hard HEAD~1 va git push --force',
            'git revert <commit-hash> va git push',
            'git rebase -i bilan o‘chirish',
            'Yangi repo ochish'
          ],
          correct: 1,
          explanation: 'git revert tarixni buzmaydi, noto‘g‘ri commitni teskari qiluvchi yangi commit qo‘shadi va barcha jamoadoshlar uchun xavfsiz.'
        }
      },
      {
        id: '3-3',
        title: 'git rebase va Interaktiv Rebase (-i)',
        duration: '14 daqiqa',
        lead: 'Tarixni chiziqli, o‘qishga oson va professional ko‘rinishga keltirish uchun rebase — Middle/Senior dasturchining eng muhim quroli.',
        sections: [
          {
            heading: 'git merge vs git rebase (vizual solishtirma)',
            image: {
              src: 'assets/git-merge-rebase.jpg',
              alt: 'git merge va git rebase vizual taqqoslanishi',
              caption: 'Rasm 4. Merge — ikki tarixni diamond commit bilan birlashtiradi; Rebase — feature commitlarni main uchiga to‘g‘ri chiziqda qayta qo‘llaydi.'
            },
            text: `<strong>Rebase nima qiladi?</strong> U sizning feature branchdagi commitlaringizni vaqtincha chetga olib, branch asosini <span class="inline-code">main</span> ning eng oxirgi commitiga ko‘chiradi va commitlaringizni birma-bir qaytadan qo‘llaydi. <em>Eslatma:</em> commitlarning mazmuni o‘xshash bo‘lsa ham, ularning <strong>SHA hash lari yangidan yaratiladi!</strong>`
          },
          {
            heading: 'Interaktiv Rebase (-i) buyruqlari',
            table: {
              headers: ['Buyruq', 'Qisqartma', 'Nima qiladi?'],
              rows: [
                ['pick', 'p', 'Commitni o‘zgartirmasdan qoldiradi'],
                ['reword', 'r', 'Commit xabarini o‘zgartiradi'],
                ['edit', 'e', 'To‘xtab, commit ichidagi fayllarni tahrirlash imkonini beradi'],
                ['squash', 's', 'Oldingi commitga qo‘shadi va xabarlarni birlashtiradi'],
                ['fixup', 'f', 'Oldingi commitga qo‘shadi, lekin bu commit xabarini tashlaydi'],
                ['drop', 'd', 'Commitni butunlay o‘chirib tashlaydi']
              ]
            },
            codes: [
              {
                lang: 'bash',
                title: '1. Feature branchni main dagi yangiliklar bilan yangilash',
                content: `git fetch origin
git switch feat/profile
git rebase origin/main

# Agar konflikt chiqsa hal qiling, keyin:
git add .
git rebase --continue
# Yoki rebase ni butunlay bekor qilish:
git rebase --abort`
              },
              {
                lang: 'bash',
                title: '2. PR ochishdan oldin oxirgi 4 commitni tozalash',
                content: `git rebase -i HEAD~4`,
                output: `pick   1a2b3c4 feat: profile sahifa layout
fixup  5d6e7f8 wip: css typo
reword 9a0b1c2 fix api
drop   2c3d4e5 temp console.log`
              }
            ],
            callout: {
              type: 'warn',
              title: 'Rebase ning Oltin Qoidasi',
              body: 'Hech qachon boshqa dasturchilar asos qilib olgan umumiy branchlarni (<code>main</code>, <code>develop</code>) rebase qilmang! Faqat o‘zingizning shaxsiy branchda ishlating.'
            }
          }
        ],
        quiz: {
          question: 'Interactive rebase (git rebase -i) da commitni oldingi commitga qo‘shib, uning "wip" xabarini tashlab yuborish uchun qaysi buyruq ishlatiladi?',
          options: ['drop', 'fixup', 'reword', 'pick'],
          correct: 1,
          explanation: 'fixup commit o‘zgarishlarini oldingi commitga birlashtiradi va ikkinchi commitning xabarini avtomatik tashlab yuboradi.'
        }
      },
      {
        id: '3-4',
        title: 'cherry-pick, tag va Semantic Versioning (SemVer)',
        duration: '10 daqiqa',
        lead: 'Butun branchni emas, faqat bitta kerakli commitni ko‘chirish va loyiha relizlarini xalqaro standart bo‘yicha versiyalash.',
        sections: [
          {
            heading: 'git cherry-pick — jarrohlik darajasida ko‘chirish',
            diagram: 'cherry-pick',
            code: {
              lang: 'bash',
              title: 'Bitta yoki bir nechta commitni olish',
              content: `git switch main
# Bitta commitni olish:
git cherry-pick 7f8e9d0

# Commit qilmasdan faqat o‘zgarishlarni stagingga olib kelish:
git cherry-pick -n 7f8e9d0

# Konflikt chiqsa:
git add .
git cherry-pick --continue
# Yoki bekor qilish:
git cherry-pick --abort`
            }
          },
          {
            heading: 'Tag turlari va SemVer (MAJOR.MINOR.PATCH)',
            bullets: [
              '<strong>Lightweight tag:</strong> Oddiy pointer (<span class="inline-code">git tag v1.0.0</span>). Faqat lokal sinov uchun.',
              '<strong>Annotated tag (Tavsiya etiladi):</strong> Alohida Git obyekti — muallif, sana va reliz xabarini saqlaydi (<span class="inline-code">git tag -a</span>).',
              '<strong>MAJOR (v2.0.0):</strong> Eski API/kodni buzadigan katta o‘zgarish (breaking change).',
              '<strong>MINOR (v1.4.0):</strong> Orqaga mos (backward-compatible) yangi funksiya.',
              '<strong>PATCH (v1.4.2):</strong> Kichik xatolarni tuzatish (bugfix).'
            ],
            code: {
              lang: 'bash',
              title: 'Reliz taglarini boshqarish',
              content: `git tag -a v1.4.0 -m "Release v1.4.0: To‘lov va profil yangilandi"
git show v1.4.0
git push origin v1.4.0

# Tagni o‘chirish (lokal va remote):
git tag -d v1.4.0
git push origin --delete v1.4.0`
            }
          }
        ],
        quiz: {
          question: 'Semantic Versioning (SemVer) da API ni buzmaydigan yangi funksiya qo‘shilsa, v1.2.3 versiyasi qaysi versiyaga o‘zgaradi?',
          options: ['v2.0.0', 'v1.3.0', 'v1.2.4', 'v1.2.3-beta'],
          correct: 1,
          explanation: 'Yangi backward-compatible funksiya MINOR raqamini oshiradi va PATCH ni 0 ga tushiradi: v1.3.0.'
        }
      }
    ]
  },
  {
    id: 'tier-4',
    level: 'Bosqich 4',
    title: 'Git Ichki Tuzilishi (Internals)',
    shortTitle: '4. Internals',
    color: '#f59e0b',
    badgeBg: 'rgba(245, 158, 11, 0.14)',
    description: '.git papkasi, Object Model (blob, tree, commit, tag), Detached HEAD, reflog bilan qutqarish va bisect binary search.',
    lessons: [
      {
        id: '4-1',
        title: '.git papkasi va Git Object Model',
        duration: '12 daqiqa',
        lead: 'Git aslida tagida oddiy va juda chiroyli content-addressable filesystem (kalit-qiymat bazasi). Buni bilgan dasturchi Gitdan hech qachon qo‘rqmaydi.',
        sections: [
          {
            heading: '4 ta asosiy Git obyekti (vizual arxitektura)',
            image: {
              src: 'assets/git-object-model.jpg',
              alt: 'Git Internals Object Model: HEAD, branch, commit, tree, blob, annotated tag',
              caption: 'Rasm 5. Gitning ichki obyektlar grafigi: HEAD → main → commit → tree → blob.'
            },
            table: {
              headers: ['Obyekt', 'Nima saqlaydi?', 'Muhim xususiyati'],
              rows: [
                ['blob', 'Faylning faqat ichki mazmuni (baytlar)', 'Fayl nomi saqlanmaydi!'],
                ['tree', 'Papka tuzilishi (fayl nomi, ruxsati, blob/tree hashi)', 'Directory snapshot'],
                ['commit', 'Root tree hashi, parent commit(lar), muallif, vaqt, xabar', 'Tarixdagi o‘zgarmas (immutable) nuqta'],
                ['annotated tag', 'Commitga ishora, teg nomi, muallif, reliz xabari', 'Reliz metadata']
              ]
            },
            code: {
              lang: 'bash',
              title: 'Plumbing (ichki) buyruqlar bilan tekshirish',
              content: `# Commit obyektining turi, hajmi va haqiqiy ichki matni:
git cat-file -t HEAD
git cat-file -s HEAD
git cat-file -p HEAD

# Root papkadagi barcha tree va blob obyektlari:
git ls-tree HEAD

# .git/objects papkasida siqilgan fayllarni ko‘rish:
ls .git/objects`,
              output: `commit
248
tree 9c3e2b1d4f...
parent 4a1b7c8d2e...
author Ali Valiyev <ali@example.com> 1734590000 +0500

feat: asosiy sahifa qo‘shildi`
            },
            callout: {
              type: 'deep',
              title: 'Nega bir xil faylni 10 ta papkaga nusxalasangiz ham Git hajmi oshmaydi?',
              body: 'Chunki <code>blob</code> hashi faqat fayl mazmunidan hisoblanadi. 10 ta bir xil fayl bitta SHA hashga ega bo‘ladi va Git uni <code>.git/objects</code> da atigi 1 marta zlib bilan siqib saqlaydi!'
            }
          }
        ],
        quiz: {
          question: 'Gitda faylning nomi va papka tuzilishi qaysi obyekt ichida saqlanadi?',
          options: ['blob', 'tree', 'commit xabari', '.gitignore'],
          correct: 1,
          explanation: 'blob faqat fayl mazmunini saqlaydi. Fayl nomi, mode (ruxsatlar) va papka ierarxiyasi tree obyektida saqlanadi.'
        }
      },
      {
        id: '4-2',
        title: 'HEAD, refs va Detached HEAD holati',
        duration: '9 daqiqa',
        lead: 'Detached HEAD — xato emas! Bu shunchaki HEAD branch nomi o‘rniga to‘g‘ridan-to‘g‘ri bitta commit hashiga ishora qilayotgan holat.',
        sections: [
          {
            heading: 'HEAD va refs papkasi',
            text: `Odatda <span class="inline-code">.git/HEAD</span> fayli ichida <span class="inline-code">ref: refs/heads/main</span> yozuvi turadi. Siz <span class="inline-code">git checkout a1b2c3d</span> yoki <span class="inline-code">git switch --detach v1.2.0</span> qilsangiz, HEAD ichiga to‘g‘ridan-to‘g‘ri 40 belgilik hash yoziladi — bu <strong>Detached HEAD</strong>.`,
            code: {
              lang: 'bash',
              title: 'Detached HEAD bilan xavfsiz ishlash',
              content: `# HEAD nimaga qaratilganini ko‘rish:
cat .git/HEAD
# Oddiy holatda: ref: refs/heads/main
# Detached holatda: a1b2c3d4e5f6...

# Detached HEAD da tajriba qilib, uni saqlab qolishga qaror qilsangiz:
git switch -c saved-experiment

# Tajriba kerak bo‘lmasa, shunchaki mainga qaytish:
git switch main`
            },
            callout: {
              type: 'warn',
              title: 'Diqqat!',
              body: 'Detached HEAD da yangi commitlar qilib, keyin branch yaratmasdan <code>git switch main</code> qilsangiz, o‘sha commitlar yetim (dangling) bo‘lib qoladi. Ularni faqat <code>git reflog</code> bilan qaytarish mumkin!'
            }
          }
        ],
        quiz: {
          question: 'Detached HEAD holatida qilgan commitlaringizni yo‘qotmaslik uchun nima qilish kerak?',
          options: [
            'Yangi branch yaratish: git switch -c <yangi-branch>',
            'git init qayta ishga tushirish',
            'git push --force qilish',
            'Fayllarni o‘chirib qayta yozish'
          ],
          correct: 0,
          explanation: 'Yangi branch yaratish hozirgi commitga nom beradi va uni garbage collector tozalashidan saqlaydi.'
        }
      },
      {
        id: '4-3',
        title: 'reflog — yo‘qolgan commit va branchlarni qutqarish',
        duration: '11 daqiqa',
        lead: 'Tasodifan git reset --hard, noto‘g‘ri rebase yoki git branch -D qilib yubordingizmi? Git commit qilingan ishingizni o‘chirib yubormaydi — reflog sizni qutqaradi!',
        sections: [
          {
            heading: 'Qutqarish ssenariysi: o‘chirilgan branch va reset --hard',
            text: `<span class="inline-code">git reflog</span> — lokal kompyuteringizda <span class="inline-code">HEAD</span> borgan barcha nuqtalarning xronologik jurnali (odatda 30–90 kun saqlanadi).`,
            codes: [
              {
                lang: 'bash',
                title: '1. Noto‘g‘ri reset --hard dan keyin tiklash',
                content: `git reflog
# Yo‘qolgan commitni topamiz (masalan HEAD@{2} — 4c8d2a1):
git reset --hard HEAD@{2}
# Yoki xavfsizroq — alohida branch ochib tiklash:
git switch -c recovery-branch HEAD@{2}`,
                output: `9a3f110 HEAD@{0}: reset: moving to HEAD~2
4c8d2a1 HEAD@{1}: commit: feat: muhim to‘lov integratsiyasi
a1b2c3d HEAD@{2}: commit: feat: baza migratsiyasi`
              },
              {
                lang: 'bash',
                title: '2. O‘chirib yuborilgan branchni qaytarish (branch -D)',
                content: `git reflog | grep "checkout"
# Branch oxirgi commit hashini topib:
git branch feat/lost-feature 4c8d2a1`
              }
            ],
            callout: {
              type: 'tip',
              title: 'reflog ning chegarasi',
              body: '<code>reflog</code> faqat <strong>commit qilingan</strong> ishlarni va <strong>lokal</strong> kompyuteringizda qutqaradi. Hech qachon <code>git commit</code> qilinmagan o‘zgarishlar reflogda bo‘lmaydi!'
            }
          }
        ],
        quiz: {
          question: 'Tasodifan git branch -D feat/important qilib o‘chirilgan branchni tiklash uchun qaysi buyruqdan boshlaysiz?',
          options: ['git status', 'git reflog', 'git blame', 'git clean -fd'],
          correct: 1,
          explanation: 'git reflog o‘chirilgan branch uchidagi commit hashini topishga yordam beradi.'
        }
      },
      {
        id: '4-4',
        title: 'git bisect — bagni binary search bilan topish',
        duration: '10 daqiqa',
        lead: '1000+ commit orasida qaysi biri bug keltirganini qo‘lda qidirish soatlar oladi. git bisect uni O(log n) — atigi 10 qadamda avtomatik topib beradi.',
        sections: [
          {
            heading: 'Ikkilik qidiruv (Binary Search) mexanizmi',
            diagram: 'bisect-search',
            codes: [
              {
                lang: 'bash',
                title: 'Qo‘lda bisect qilish',
                content: `git bisect start
git bisect bad HEAD            # Hozirgi kod buzilgan
git bisect good v1.2.0         # v1.2.0 da aniq ishlar edi

# Git avtomatik o‘rtadagi commitga o‘tadi.
# Siz ilovani tekshirib javob berasiz:
git bisect good                # agar ishlasa
git bisect bad                 # agar buzilgan bo‘lsa

# Natija chiqqach, asl branchga qaytish:
git bisect reset`,
                output: `4c8d2a1b2c3d... is the first bad commit
author: Ali Valiyev
feat: checkout narx hisoblash formulasi o‘zgartirildi`
              },
              {
                lang: 'bash',
                title: 'PRO usul: avtomatik test skript bilan!',
                content: `git bisect start HEAD v1.2.0
git bisect run npm test
# Git o‘zi testni qayta-qayta ishlatib 100% aniq aybdor commitni chiqaradi!
git bisect reset`
              }
            ]
          }
        ],
        quiz: {
          question: '1024 ta commit orasida bitta bug commit bo‘lsa, git bisect uni taxminan nechta qadamda topadi?',
          options: ['512 qadam', '102 qadam', '10 qadam (log2(1024))', '1024 qadam'],
          correct: 2,
          explanation: 'Binary search har qadamda oraliqni 2 ga bo‘ladi: log2(1024) = 10.'
        }
      }
    ]
  },
  {
    id: 'tier-5',
    level: 'Bosqich 5',
    title: 'Senior Daraja va Best Practices',
    shortTitle: '5. Senior & Scale',
    color: '#f05032',
    badgeBg: 'rgba(240, 80, 50, 0.14)',
    description: 'Workflow arxitekturasi, PR madaniyati, Conventional Commits, Git Hooks va katta loyihalarda kengayish.',
    lessons: [
      {
        id: '5-1',
        title: 'Workflow strategiyalari: GitFlow vs GitHub Flow vs Trunk-Based',
        duration: '12 daqiqa',
        lead: 'Senior muhandis jamoa hajmi, deployment tezligi va mahsulot turiga qarab eng optimal branching strategiyasini tanlaydi.',
        sections: [
          {
            heading: '3 ta asosiy strategiya (vizual taqqoslash)',
            image: {
              src: 'assets/git-workflows.jpg',
              alt: 'GitFlow vs GitHub Flow vs Trunk-Based Development vizual sxemasi',
              caption: 'Rasm 6. Jamoa hajmi va CI/CD yetukligiga qarab Git workflow tanlash.'
            },
            table: {
              headers: ['Strategiya', 'Branchlar', 'Eng mos loyiha', 'Asosiy xavf'],
              rows: [
                ['GitFlow', 'main, develop, release/*, hotfix/*, feature/*', 'Bir nechta versiyali dasturlar (mobil, enterprise)', 'Og‘ir jarayon, uzoq merge konfliktlari'],
                ['GitHub Flow', 'main + qisqa muddatli feature/*', 'Web SaaS, ko‘pchilik startaplar', 'Parallel v1/v2 versiyalarni saqlash qiyin'],
                ['Trunk-Based Dev', 'Barcha main ga kuniga bir necha marta', 'High-velocity CI/CD jamoalar', 'Kuchli test + Feature Flags shart']
              ]
            },
            callout: {
              type: 'tip',
              title: 'Senior tavsiya',
              body: 'Yangi web loyiha boshlasangiz <strong>GitHub Flow</strong> dan boshlang. Jamoa kattalashib, kuchli CI testlar paydo bo‘lganda <strong>Trunk-Based Development + Feature Flags</strong> ga o‘ting.'
            }
          }
        ],
        quiz: {
          question: 'Kuniga 10+ marta productionga deploy qiladigan zamonaviy CI/CD jamoasi uchun qaysi strategiya eng mos?',
          options: [
            'Murakkab GitFlow',
            'Trunk-Based Development (yoki GitHub Flow) + Feature Flags',
            'Umuman Git ishlatmaslik',
            'Har bir dasturchiga alohida abadiy branch'
          ],
          correct: 1,
          explanation: 'Trunk-Based Development qisqa branchlar va Feature Flags orqali merge konfliktlarini kamaytiradi.'
        }
      },
      {
        id: '5-2',
        title: 'Pull Request madaniyati va Conventional Commits',
        duration: '10 daqiqa',
        lead: 'Yaxshi commit xabari va kichik, tushunarli PR — jamoa tezligini 2 barobar oshiradi.',
        sections: [
          {
            heading: 'Conventional Commits standarti',
            code: {
              lang: 'text',
              title: 'Format: <type>(<scope>): <qisqa ta’rif>',
              content: `feat(auth): OAuth2 Google orqali kirish qo‘shildi
fix(cart): chegirma 0% bo‘lganda NaN chiqishi tuzatildi
perf(api): mahsulotlar so‘roviga Redis cache qo‘shildi
refactor(ui): Button komponenti Tailwind variantlarga o‘tkazildi
docs(readme): lokal ishga tushirish qadamlari yangilandi
test(payment): refund holati uchun unit testlar
chore(deps): vite 5.4 ga yangilandi
feat(api)!: v2 autentifikatsiya sarlavhasi o‘zgartirildi  # BREAKING CHANGE`
            },
            bullets: [
              '<strong>Kichik PR (100–300 qator):</strong> Review qiluvchi uni 10 daqiqada chuqur tahlil qiladi.',
              '<strong>"Nima" emas, "Nega":</strong> Kod qanday ishlashini o‘zi aytadi; commit body da <em>nega</em> shu yechim tanlanganini yozing.',
              '<strong>Avtomatik changelog:</strong> Conventional Commits + <code>semantic-release</code> avtomatik SemVer versiya chiqaradi.'
            ]
          }
        ],
        quiz: {
          question: 'Conventional Commits bo‘yicha to‘g‘ri yozilgan commit xabarini toping:',
          options: [
            'updated files',
            'fix bug please work now',
            'fix(auth): token muddati tugaganda qayta yo‘naltirish tuzatildi',
            'FINAL_COMMIT_v3'
          ],
          correct: 2,
          explanation: 'fix(scope): ta’rif formati commit turini va qaysi modulga tegishli ekanini aniq bildiradi.'
        }
      },
      {
        id: '5-3',
        title: 'Git Hooks (pre-commit, commit-msg) va avtomatizatsiya',
        duration: '10 daqiqa',
        lead: 'Xatolarni CI ga borishidan oldin, lokal commit paytida avtomatik ushlab qolish va sifatni kafolatlash.',
        sections: [
          {
            heading: 'Eng foydali hooklar va jamoa sozlamasi',
            bullets: [
              '<span class="inline-code">pre-commit</span> — ESLint, Prettier, type-check va secret scanner.',
              '<span class="inline-code">commit-msg</span> — Conventional Commits formatini tekshiradi (<span class="inline-code">commitlint</span>).',
              '<span class="inline-code">pre-push</span> — unit testlarni ishga tushirib, buzilgan kod push bo‘lishini to‘xtatadi.'
            ],
            codes: [
              {
                lang: 'bash',
                title: '1. .git/hooks/pre-commit (lokal shell hook)',
                content: `#!/bin/sh
echo "🔍 Linter tekshirilmoqda..."
npm run lint || exit 1
echo "🔒 Maxfiy kalitlar tekshirilmoqda..."
git diff --cached | grep -E "(PRIVATE KEY|SECRET_KEY=)" && exit 1
exit 0`
              },
              {
                lang: 'bash',
                title: '2. Jamoa bilan ulashish (core.hooksPath)',
                content: `# Repo ichida .githooks papkasini yaratib commit qilasiz, so‘ng:
git config core.hooksPath .githooks
# JS/TS loyihalarda esa Husky + lint-staged standart hisoblanadi!`
              }
            ]
          }
        ],
        quiz: {
          question: 'Nega .git/hooks ichidagi skriptlar avtomatik jamoadoshlaringizga o‘tmaydi?',
          options: [
            'Ular juda katta fayllar',
            '.git papkasining o‘zi versiya nazoratiga olinmaydi (push qilinmaydi)',
            'GitHub ularni bloklaydi',
            'Faqat Windowsda ishlaydi'
          ],
          correct: 1,
          explanation: '.git ichidagi sozlamalar faqat lokal. Shu sababli jamoa uchun Husky yoki .githooks + core.hooksPath ishlatiladi.'
        }
      },
      {
        id: '5-4',
        title: 'Kengayish: worktree, sparse-checkout, rebase --onto va xavfsizlik',
        duration: '13 daqiqa',
        lead: 'Katta monorepolar, parallel hotfixlar va korporativ xavfsizlik uchun Senior darajadagi Git texnikalari.',
        sections: [
          {
            heading: 'git worktree — stash qilmasdan 2 branchda parallel ishlash',
            text: `Katta loyihada branch almashtirish uchun <span class="inline-code">node_modules</span> qayta o‘rnatish yoki <span class="inline-code">git stash</span> qilish o‘rniga, bitta <span class="inline-code">.git</span> bazasini bo‘lishadigan alohida ishchi papka oching:`,
            code: {
              lang: 'bash',
              title: 'Bir repozitoriy, bir nechta papka',
              content: `# Asosiy papkangizga tegmasdan hotfix uchun alohida papka ochish
git worktree add ../my-app-hotfix hotfix/urgent-bug

# Barcha worktreelar ro‘yxati
git worktree list

# Ish tugagach o‘chirish
git worktree remove ../my-app-hotfix`
            }
          },
          {
            heading: 'rebase --onto, sparse-checkout va Signed Commits',
            code: {
              lang: 'bash',
              title: 'Ilg‘or Senior buyruqlar',
              content: `# Branch asosini old-feature dan to‘g‘ridan-to‘g‘ri mainga ko‘chirish
git rebase --onto main old-feature my-subfeature

# Katta monorepodan faqat packages/frontend papkasini yuklab olish
git clone --filter=blob:none --sparse git@github.com:org/monorepo.git
git sparse-checkout set packages/frontend

# Commitlarni SSH kalit bilan imzolash (GitHubda "Verified" yashil belgisi!)
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true`
            },
            callout: {
              type: 'deep',
              title: 'Tabriklaymiz — Senior yo‘li! 🚀',
              body: 'Siz 0 dan boshlab Gitning ichki obyekt modeli, reflog qutqarishi, bisect va Senior workflow arxitekturasigacha yetib keldingiz. Endi <strong>Git Simulyator</strong> va <strong>Intervyu savollari</strong> bo‘limida bilimingizni mustahkamlang!'
            }
          }
        ],
        quiz: {
          question: 'Stash yoki qayta clone qilmasdan bir repozitoriyning ikki branchini ikki xil papkada bir vaqtda ochish uchun qaysi buyruq ishlatiladi?',
          options: ['git worktree add', 'git submodule init', 'git stash branch', 'git bisect start'],
          correct: 0,
          explanation: 'git worktree bitta .git bazasini bo‘lishib, alohida papkada boshqa branchni ochib ishlash imkonini beradi.'
        }
      }
    ]
  },
  {
    id: 'tier-6',
    level: 'Bosqich 6',
    title: 'CI/CD va Loyiha Boshqaruvi',
    shortTitle: '6. CI/CD & Roadmap',
    color: '#14b8a6',
    badgeBg: 'rgba(20, 184, 166, 0.14)',
    description: 'Continuous Integration/Delivery/Deployment, GitHub Actions YAML, bitta loyihani 0 dan Production gacha boshqarish roadmapi, DevSecOps va monitoring.',
    lessons: [
      {
        id: '6-1',
        title: 'CI/CD nima? Integration, Delivery va Deployment',
        duration: '10 daqiqa',
        lead: 'CI/CD — kodni git push qilganingizdan boshlab, uni avtomatik tekshirish, yig‘ish va production serverga xavfsiz chiqarishgacha bo‘lgan jarayonni avtomatlashtirish.',
        sections: [
          {
            heading: 'Zamonaviy CI/CD Pipeline oqimi',
            diagram: 'cicd-pipeline',
            table: {
              headers: ['Qism', 'To‘liq nomi', 'Asosiy vazifasi'],
              rows: [
                ['CI', 'Continuous Integration', 'Har bir push/PR da avtomatik lint, type-check, test va build'],
                ['CD (1)', 'Continuous Delivery', 'Staging ga avtomatik chiqish; production ga inson tasdig‘i bilan'],
                ['CD (2)', 'Continuous Deployment', 'Barcha testlardan o‘tgan kod qo‘l aralashuvisiz production ga chiqadi']
              ]
            },
            callout: {
              type: 'tip',
              title: 'Nega CI/CD shart?',
              body: 'CI/CD qo‘lda SSH qilib fayl yuklash xatolarini yo‘qotadi, release tezligini oshiradi va har bir o‘zgarish testdan o‘tganini kafolatlaydi.'
            }
          },
          {
            heading: 'Mashhur CI/CD platformalari',
            bullets: [
              '<strong>GitHub Actions:</strong> GitHub ichida tayyor, yangi loyihalar uchun eng qulay va tez start.',
              '<strong>GitLab CI/CD:</strong> Kuchli o‘rnatilgan runnerlar va enterprise imkoniyatlar.',
              '<strong>Jenkins / CircleCI / Bitbucket Pipelines:</strong> Korporativ yoki maxsus self-hosted infratuzilmalar uchun.'
            ]
          }
        ],
        quiz: {
          question: 'Continuous Delivery va Continuous Deployment o‘rtasidagi asosiy farq nima?',
          options: [
            'Continuous Delivery test ishlatmaydi',
            'Delivery da production ga chiqarish inson tasdig‘i bilan, Deployment da esa 100% avtomatik bajariladi',
            'Deployment faqat lokal kompyuterda ishlaydi',
            'Hech qanday farqi yo‘q'
          ],
          correct: 1,
          explanation: 'Continuous Delivery kodni productionga tayyor holda stagingga chiqaradi; Continuous Deployment esa avtomatik ravishda productionga ham deploy qiladi.'
        }
      },
      {
        id: '6-2',
        title: 'GitHub Actions: real ci-cd.yml pipeline',
        duration: '12 daqiqa',
        lead: 'Bitta YAML fayli bilan har bir Pull Request ni avtomatik tekshiring va main ga merge bo‘lganda production ga deploy qiling.',
        sections: [
          {
            heading: 'Tayyor .github/workflows/ci-cd.yml namunasi',
            code: {
              lang: 'yaml',
              title: '.github/workflows/ci-cd.yml',
              content: `name: CI/CD Pipeline

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build

  deploy:
    needs: ci
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Deploy to Production
        env:
          API_KEY: \${{ secrets.API_KEY }}
        run: echo "Build & Docker image productionga deploy qilinmoqda..."`
            },
            callout: {
              type: 'danger',
              title: 'Secrets xavfsizligi',
              body: 'Parollar, SSH kalitlar va API tokenlarni hech qachon YAML fayl ichiga yozmang! Faqat <strong>GitHub → Settings → Secrets and variables → Actions</strong> da saqlang.'
            }
          }
        ],
        quiz: {
          question: 'GitHub Actions YAML faylida deploy jobi faqat CI jobi muvaffaqiyatli tugagach ishlashi uchun qaysi kalit ishlatiladi?',
          options: ['after: ci', 'needs: ci', 'wait: ci', 'depends: ci'],
          correct: 1,
          explanation: 'needs: ci ko‘rsatilganda deploy jobi ci jobi yashil bo‘lib tugamaguncha boshlanmaydi.'
        }
      },
      {
        id: '6-3',
        title: 'Loyihani 0 dan Production gacha boshqarish Roadmapi',
        duration: '13 daqiqa',
        lead: 'Bitta loyihani boshidan oxirigacha tartibli, xavfsiz va jamoaga qulay boshqarishning 7 bosqichli yo‘l xaritasi.',
        sections: [
          {
            heading: 'End-to-End 7 bosqichli Roadmap',
            diagram: 'project-roadmap',
            steps: [
              '<strong>Reja va Repo:</strong> GitHub Issues/Projects bilan vazifalarni boshqaring; <code>README.md</code>, <code>.gitignore</code>, <code>.env.example</code> yarating.',
              '<strong>Lokal kod sifati:</strong> ESLint/Prettier (yoki Ruff/Black), Husky/pre-commit hooks va Conventional Commits.',
              '<strong>Branching & PR:</strong> GitHub Flow (yoki Trunk-Based) + <code>main</code> da Branch Protection (Code Review + yashil CI majburiy).',
              '<strong>CI Pipeline:</strong> har bir PR da <code>install → lint → test → build</code> (cache bilan 2–5 daqiqa).',
              '<strong>CD & Muhitlar:</strong> Docker bilan qadoqlang va <code>dev → staging → production</code> muhitlarini ajrating.',
              '<strong>DevSecOps:</strong> Secret scanning (<code>gitleaks</code>), Dependabot/Renovate, minimal token ruxsatlari.',
              '<strong>Monitoring & Rollback:</strong> Sentry, <code>/health</code>, Prometheus/Grafana va 1–2 daqiqada orqaga qaytish rejasi.'
            ]
          }
        ],
        quiz: {
          question: 'main branch uchun eng muhim Branch Protection qoidasi qaysi?',
          options: [
            'Hamma to‘g‘ridan-to‘g‘ri force push qila olishi',
            'Code Review approve + CI status checks yashil bo‘lmasdan merge ni bloklash',
            'Testlarni o‘chirib qo‘yish',
            'Barcha parollarni README ga yozish'
          ],
          correct: 1,
          explanation: 'Branch Protection buzilgan yoki tekshirilmagan kod main ga tushib qolishining oldini oladi.'
        }
      },
      {
        id: '6-4',
        title: 'DevSecOps, Monitoring, Logging va Tezkor Rollback',
        duration: '10 daqiqa',
        lead: 'Deploy — ishning oxiri emas. Xavfsizlik, alertlar va sinovdan o‘tgan rollback rejasi tizim barqarorligini ta’minlaydi.',
        sections: [
          {
            heading: 'Production barqarorligi uchun checklist',
            bullets: [
              '<strong>Secret scanning:</strong> <code>gitleaks</code> yoki GitHub Secret Scanning orqali token chiqib ketishini avtomatik ushlang.',
              '<strong>Dependabot / Renovate:</strong> zaif kutubxonalarni avtomatik PR bilan yangilab turing.',
              '<strong>Xatolarni ushlash:</strong> Sentry orqali frontend/backend crash alertlari.',
              '<strong>Uptime & Loglar:</strong> <code>/health</code> endpoint, Prometheus + Grafana va strukturalangan JSON loglar.',
              '<strong>Tezkor Rollback:</strong> Blue-Green/Canary deploy yoki oldingi Docker image / <code>git revert</code> ga 1–2 daqiqada qaytish.'
            ],
            callout: {
              type: 'warn',
              title: 'Senior ogohlantirish',
              body: '<strong>Testlarsiz CD</strong> — bu xatolarni tezroq productionga chiqarish xolos. Har doim avval stagingda tekshiring va rollback jarayonini oldindan sinab qo‘ying!'
            }
          }
        ],
        quiz: {
          question: 'Productionga chiqqan yangi versiya xato bersa, eng xavfsiz va tezkor tiklash yondashuvi qaysi?',
          options: [
            'Serverda qo‘lda fayllarni tahrirlash',
            'Oldingi barqaror Docker image / release ga rollback yoki git revert qilish',
            'Git tarixini butunlay o‘chirish',
            'Foydalanuvchilarni kutishga undash'
          ],
          correct: 1,
          explanation: 'Avvaldan sinovdan o‘tgan rollback (oldingi barqaror image yoki git revert) xizmatni 1–2 daqiqada tiklaydi.'
        }
      },
      {
        id: '6-5',
        title: 'Real Case Study: 0 dan Production & Hotfix gacha (10 qadam)',
        duration: '18 daqiqa',
        lead: 'Bitta real loyiha ("shop-api") misolida birinchi mkdir dan boshlab Pull Request, Docker, CI/CD deploy, monitoring, Hotfix va Rollback gacha to‘liq qadam-baqadam amaliy qo‘llanma.',
        sections: [
          {
            heading: '1–3 qadam: Loyihani boshlash, Git sozlash va Feature branch',
            codes: [
              {
                lang: 'bash',
                title: '1-qadam: Repo yaratish, .gitignore va birinchi commit',
                content: `mkdir shop-api && cd shop-api
git init -b main
npm init -y

# Keraksiz va maxfiy fayllarni yashirish
printf "node_modules/\n.env\ndist/\n*.log\n" > .gitignore
printf "PORT=3000\nDATABASE_URL=postgres://user:pass@localhost:5432/shop\n" > .env.example

git add .
git commit -m "chore: initial project setup"
git remote add origin git@github.com:org/shop-api.git
git push -u origin main`,
                output: `[main (root-commit) 1a2b3c4] chore: initial project setup
 * [new branch]      main -> main`
              },
              {
                lang: 'text',
                title: '2-qadam: GitHub sozlamalari (Bir marta)',
                content: `1. Settings → Branches → Add branch protection rule (main):
   ✅ Require a pull request before merging (1 approval)
   ✅ Require status checks to pass before merging (ci)
   ✅ Block force pushes
2. Issues → New Issue: "#1 Products API endpoint qo‘shish"`
              },
              {
                lang: 'bash',
                title: '3-qadam: Issue #1 uchun alohida branch ochish',
                content: `git switch -c feat/products-api
# src/products.js va test fayllarini yozasiz
git status -s`,
                output: `Switched to a new branch 'feat/products-api'
?? src/products.js
?? tests/products.test.js`
              }
            ]
          },
          {
            heading: '4–5 qadam: Lokal tekshiruv, Commit va Pull Request',
            codes: [
              {
                lang: 'bash',
                title: '4-qadam: Lint, test va commitdan oldin diff ko‘rish',
                content: `npm run lint
npm test
git add src/products.js tests/products.test.js
git diff --staged --stat
git commit -m "feat(products): GET /api/products endpoint qo‘shildi"`,
                output: `PASS tests/products.test.js (12 ms)
[feat/products-api 7c8d9e0] feat(products): GET /api/products endpoint qo‘shildi`
              },
              {
                lang: 'bash',
                title: '5-qadam: Push qilish va PR ochish',
                content: `git push -u origin feat/products-api
# GitHub CLI bilan to‘g‘ridan-to‘g‘ri terminaldan PR ochish:
gh pr create --title "feat(products): GET /api/products" --body "Closes #1"`
              }
            ]
          },
          {
            heading: '6–8 qadam: Docker, CI/CD Pipeline, Merge va v1.0.0 Reliz',
            codes: [
              {
                lang: 'dockerfile',
                title: '6-qadam: Dockerfile (har qayerda bir xil ishlashi uchun)',
                content: `FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "src/index.js"]`
              },
              {
                lang: 'yaml',
                title: '7-qadam: .github/workflows/ci-cd.yml (CI + Staging + Prod)',
                content: `name: Shop API CI/CD
on:
  pull_request: { branches: [main] }
  push: { branches: [main] }
jobs:
  test-and-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'npm' }
      - run: npm ci && npm run lint && npm test
  deploy-prod:
    needs: test-and-lint
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t shop-api:\${{ github.sha }} .
      - run: echo "Zero-downtime deploy → https://api.shop.uz/health"`
              },
              {
                lang: 'bash',
                title: '8-qadam: PR ni Squash Merge qilib v1.0.0 tag qo‘yish',
                content: `# GitHub da CI yashil bo‘lib Approve olingach: "Squash and merge"
git switch main
git pull --rebase origin main
git tag -a v1.0.0 -m "Release v1.0.0: Products API ishga tushdi"
git push origin v1.0.0`,
                output: `curl https://api.shop.uz/health -> {"status":"ok","version":"1.0.0"}`
              }
            ]
          },
          {
            heading: '9–10 qadam: Productionda bug chiqdi — Rollback, Hotfix va v1.0.1!',
            codes: [
              {
                lang: 'bash',
                title: '9-qadam: Sentry alert berdi! 1 daqiqada xavfsiz Rollback',
                content: `# Darhol oxirgi buzuq commitni tarixni buzmasdan qaytarish:
git log -n 3 --oneline
git revert HEAD --no-edit
git push origin main
# CI/CD avtomatik eski ishlaydigan versiyani productionga chiqaradi!`,
                output: `[main 9f8e7d6] Revert "feat(products): ..."
Deploy → https://api.shop.uz/health -> OK`
              },
              {
                lang: 'bash',
                title: '10-qadam: Xatoni hotfix branchda tuzatib v1.0.1 chiqarish va tozalash',
                content: `git switch -c hotfix/price-null-check
# Xatoni tuzatamiz va REGRESSION TEST yozamiz!
npm test
git add .
git commit -m "fix(products): narx null bo‘lganda 500 xato tuzatildi"
git push -u origin hotfix/price-null-check
# PR → CI yashil → Approve → Merge → main ga!

git switch main && git pull --rebase origin main
git tag -a v1.0.1 -m "Hotfix v1.0.1: price null check"
git push origin v1.0.1

# Eski lokal branchlarni tozalash:
git branch -d feat/products-api hotfix/price-null-check`,
                output: `To github.com:org/shop-api.git
 * [new tag]         v1.0.1 -> v1.0.1`
              }
            ],
            callout: {
              type: 'tip',
              title: 'Butun sikl 1 ta zanjirda!',
              body: '<code>Issue → Branch → Lokal Test → Commit → PR → Review → CI → Merge → CD (Staging/Prod) → Tag v1.0.0 → Monitoring → Revert/Hotfix → v1.0.1 → Cleanup</code>. Mana shu Senior muhandisning haqiqiy kundalik hayot sikli!'
            }
          }
        ],
        quiz: {
          question: 'Productionda v1.0.0 dan keyin kritik xato chiqqanda, 10-qadamda hotfix bilan birga yana nima yozish SHART?',
          options: [
            'Hech narsa, faqat qo‘lda o‘zgartirish',
            'Shu xato qayta takrorlanmasligi uchun regression unit test',
            'Barcha eski taglarni o‘chirish',
            'Linter ni o‘chirish'
          ],
          correct: 1,
          explanation: 'Har bir production bug uchun regression test yoziladi — shunda kelajakdagi CI tekshiruvlari o‘sha xatoni qaytadan o‘tkazib yubormaydi.'
        }
      }
    ]
  }
];
