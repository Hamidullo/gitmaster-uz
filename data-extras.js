// ==========================================================================
// GitMaster UZ — Cheat Sheet, Rescue Guide, Intervyu Savollari va Missiyalar
// ==========================================================================

window.GIT_CHEATSHEET = [
  {
    category: 'Asoslar',
    icon: '◈',
    items: [
      { cmd: 'git init', desc: 'Joriy papkada yangi Git repozitoriy yaratish' },
      { cmd: 'git clone <url>', desc: 'Remote repozitoriyni lokalga nusxalash' },
      { cmd: 'git status', desc: 'O‘zgargan, staged va untracked fayllar holati' },
      { cmd: 'git add .', desc: 'Barcha o‘zgarishlarni Staging Area ga qo‘shish' },
      { cmd: 'git add -p', desc: 'Fayl ichidagi qatorlarni bo‘laklab (patch) tanlab qo‘shish' },
      { cmd: 'git commit -m "xabar"', desc: 'Staged o‘zgarishlarni commit qilib saqlash' },
      { cmd: 'git diff --staged', desc: 'Commitga tayyor (staged) o‘zgarishlar farqini ko‘rish' }
    ]
  },
  {
    category: 'Branch & Merge',
    icon: '⎇',
    items: [
      { cmd: 'git branch -a', desc: 'Barcha lokal va remote branchlar ro‘yxati' },
      { cmd: 'git switch -c feat/name', desc: 'Yangi branch yaratish va unga o‘tish' },
      { cmd: 'git switch -', desc: 'Oldingi branchga tezkor qaytish' },
      { cmd: 'git merge feat/name', desc: 'Ko‘rsatilgan branchni joriy branchga birlashtirish' },
      { cmd: 'git merge --no-ff feat/name', desc: 'Doim alohida merge commit bilan birlashtirish' },
      { cmd: 'git merge --abort', desc: 'Konfliktli mergeni bekor qilish' },
      { cmd: 'git branch -d feat/name', desc: 'Merge qilingan branchni xavfsiz o‘chirish' }
    ]
  },
  {
    category: 'Remote & Jamoa',
    icon: '⇄',
    items: [
      { cmd: 'git remote -v', desc: 'Ulangan remote serverlar manzilini ko‘rish' },
      { cmd: 'git fetch origin', desc: 'Remote yangiliklarini kodingizga tegmasdan yuklash' },
      { cmd: 'git pull --rebase', desc: 'Yangiliklarni ortiqcha merge commitsiz tortib olish' },
      { cmd: 'git push -u origin <branch>', desc: 'Yangi branchni push qilib upstream bog‘lash' },
      { cmd: 'git push --force-with-lease', desc: 'Rebase dan keyin xavfsiz force push qilish' }
    ]
  },
  {
    category: 'Bekor qilish & Qutqarish',
    icon: '↺',
    items: [
      { cmd: 'git restore <file>', desc: 'Commit qilinmagan o‘zgarishlarni bekor qilish' },
      { cmd: 'git restore --staged <file>', desc: 'Faylni stagingdan chiqarish (kod saqlanadi)' },
      { cmd: 'git reset --soft HEAD~1', desc: 'Oxirgi commitni bekor qilish, kod staged qoladi' },
      { cmd: 'git reset --hard HEAD~1', desc: 'Oxirgi commit va barcha o‘zgarishlarni o‘chirish' },
      { cmd: 'git revert <hash>', desc: 'Push qilingan commitni teskari qiluvchi yangi commit' },
      { cmd: 'git reflog', desc: 'Yo‘qolgan commit va branchlarni topish jurnali' }
    ]
  },
  {
    category: 'Middle & Senior',
    icon: '⚡',
    items: [
      { cmd: 'git stash push -u -m "wip"', desc: 'Tugallanmagan ishni nom bilan saqlash' },
      { cmd: 'git stash pop', desc: 'Oxirgi stashni qaytarish va o‘chirish' },
      { cmd: 'git rebase -i HEAD~4', desc: 'Oxirgi 4 commitni squash/reword/drop qilish' },
      { cmd: 'git cherry-pick <hash>', desc: 'Bitta commitni joriy branchga ko‘chirib olish' },
      { cmd: 'git bisect start', desc: 'Bug keltirgan commitni binary search bilan topish' },
      { cmd: 'git worktree add ../fix hotfix', desc: 'Boshqa branchni alohida papkada ochish' },
      { cmd: 'git log --oneline --graph --all', desc: 'Commit daraxtini ixcham graf qilib ko‘rish' }
    ]
  },
  {
    category: 'Tekshiruv & Internals',
    icon: '◎',
    items: [
      { cmd: 'git show <hash>', desc: 'Bitta commitning to‘liq o‘zgarishlarini ko‘rish' },
      { cmd: 'git blame -L 10,25 <file>', desc: 'Qatorlarni kim va qachon yozganini topish' },
      { cmd: 'git log -S "kalit_soz"', desc: 'So‘z qo‘shilgan/o‘chirilgan commitni izlash' },
      { cmd: 'git cat-file -p HEAD', desc: 'HEAD commit obyektining ichki tuzilishi' },
      { cmd: 'git tag -a v1.0.0 -m "Release"', desc: 'Annotated reliz tagini yaratish' }
    ]
  }
];

window.GIT_RESCUE = [
  {
    title: 'Oxirgi commit xabarida imlo xatosi qildim (hali push qilmadim)',
    severity: 'safe',
    severityLabel: 'Xavfsiz',
    solution: 'Agar commit hali push qilinmagan bo‘lsa, <code>--amend</code> bilan xabarni 1 soniyada o‘zgartirasiz.',
    commands: `git commit --amend -m "feat(auth): to‘g‘ri yozilgan xabar"`
  },
  {
    title: 'Commitga bitta faylni qo‘shishni unutibman (hali push qilmadim)',
    severity: 'safe',
    severityLabel: 'Xavfsiz',
    solution: 'Unutilgan faylni stage qiling va <code>--no-edit</code> bilan oxirgi commitga birlashtirib qo‘ying.',
    commands: `git add unutilgan-fayl.js\ngit commit --amend --no-edit`
  },
  {
    title: 'Noto‘g‘ri branchda (masalan, main da) commit qilib qo‘ydim',
    severity: 'warn',
    severityLabel: 'Ehtiyot',
    solution: 'Avval shu commit bilan yangi branch oching, keyin <code>main</code> ni bitta commit orqaga suring. Kodingiz 100% saqlanadi!',
    commands: `# 1. Yangi branch yaratish (hozirgi commit shu yerda qoladi)\ngit branch feat/my-work\n# 2. main ni 1 commit orqaga qaytarish\ngit reset --hard HEAD~1\n# 3. Yangi branchga o‘tish\ngit switch feat/my-work`
  },
  {
    title: 'Allaqachon PUSH qilingan commitni bekor qilmoqchiman',
    severity: 'warn',
    severityLabel: 'Jamoa uchun',
    solution: 'Umumiy branchda hech qachon <code>reset --hard</code> qilmang! <code>git revert</code> bilan xavfsiz teskari commit yarating.',
    commands: `git revert <commit-hash>\ngit push origin main`
  },
  {
    title: 'Tasodifan git reset --hard yoki git branch -D qilib yubordim!',
    severity: 'high',
    severityLabel: 'Qutqarish',
    solution: 'Vahima qilmang! Commit qilingan kodlar <code>git reflog</code> da 30+ kun saqlanadi.',
    commands: `git reflog\n# Yo‘qolgan commit hashini topib, masalan a1b2c3d:\ngit switch -c qutqarilgan-branch a1b2c3d`
  },
  {
    title: 'Detached HEAD holatiga tushib qoldim',
    severity: 'safe',
    severityLabel: 'Xavfsiz',
    solution: 'Agar yangi commit qilmagan bo‘lsangiz shunchaki <code>main</code> ga qayting. Qilgan bo‘lsangiz yangi branch oching.',
    commands: `# Ishingizni saqlab chiqish:\ngit switch -c saved-work\n# Yoki shunchaki main ga qaytish:\ngit switch main`
  },
  {
    title: '.env yoki maxfiy faylni adashib commit qilib qo‘ydim',
    severity: 'high',
    severityLabel: 'Xavfsizlik',
    solution: 'Faylni kuzatuvdan chiqaring va .gitignore ga qo‘shing. <strong>MUHIM:</strong> agar u allaqachon GitHubga push qilingan bo‘lsa, darhol o‘sha API kalit / parolni almashtiring (rotate)!',
    commands: `git rm --cached .env\necho ".env" >> .gitignore\ngit add .gitignore\ngit commit -m "chore: .env faylini kuzatuvdan chiqarish"`
  }
];

window.GIT_INTERVIEW = [
  {
    level: 'Junior',
    q: 'Git va GitHub o‘rtasidagi farq nima?',
    a: 'Git — lokal kompyuteringizda ishlaydigan taqsimlangan versiyalarni boshqarish tizimi (DVCS). GitHub esa Git repozitoriylarini bulutda saqlaydigan, Pull Request, Issues va CI/CD imkoniyatlarini beradigan platforma.'
  },
  {
    level: 'Junior',
    q: 'git fetch va git pull o‘rtasida qanday farq bor?',
    a: 'git fetch faqat remote serverdagi yangi commit va branch ma’lumotlarini lokalga yuklaydi, working treega tegmaydi. git pull esa fetch + merge (yoki --rebase) ni birdan bajarib, kodingizni darhol yangilaydi.'
  },
  {
    level: 'Junior',
    q: 'Gitning 3 ta asosiy zonasini sanab bering.',
    a: '1) Working Directory (tahrirlanayotgan fayllar), 2) Staging Area / Index (commitga tayyorlangan o‘zgarishlar), 3) Repository (.git papkasi — doimiy commitlar tarixi).'
  },
  {
    level: 'Middle',
    q: 'git merge va git rebase farqi nima? Qachon qaysi birini ishlatasiz?',
    a: 'merge ikki branchni birlashtirib, tarixni boricha saqlaydi (ko‘pincha merge commit bilan). rebase esa commitlarni boshqa branch uchiga qaytadan qo‘llab, toza chiziqli tarix yaratadi va hashlarini o‘zgartiradi. Qoida: shaxsiy branchda main ni tortishda rebase yaxshi, umumiy push qilingan branchlarni esa hech qachon rebase qilmaslik kerak.'
  },
  {
    level: 'Middle',
    q: 'git reset (--soft, --mixed, --hard) va git revert farqi nima?',
    a: 'reset HEAD pointerini orqaga surib tarixni o‘zgartiradi (--soft: staged saqlanadi; --mixed: unstaged saqlanadi; --hard: hamma o‘zgarish o‘chiriladi). revert esa eski commitni o‘chirmaydi, uning teskarisi bo‘lgan yangi commit yaratadi — shuning uchun push qilingan umumiy branchlarda faqat revert ishlatiladi.'
  },
  {
    level: 'Middle',
    q: 'git stash pop va git stash apply farqi?',
    a: 'Ikkalasi ham stashdagi o‘zgarishlarni working treega qaytaradi. Farqi: pop muvaffaqiyatli qo‘llansa stashni ro‘yxatdan o‘chiradi, apply esa ro‘yxatda qoldiradi.'
  },
  {
    level: 'Senior',
    q: 'Git ichida fayl va commitlar qanday saqlanadi (Object Model)?',
    a: 'Git — content-addressable filesystem. 4 ta asosiy obyekt bor: blob (fayl mazmuni, nomsiz), tree (papka tuzilishi va fayl nomlari), commit (tree hashi, parentlar, muallif, xabar), annotated tag (commitga ko‘rsatkich va reliz metadata). Barchasi SHA-1/SHA-256 hash bilan manzillanadi va zlib bilan siqiladi.'
  },
  {
    level: 'Senior',
    q: 'git push --force o‘rniga nima uchun --force-with-lease ishlatiladi?',
    a: '--force remote branchdagi boshqa dasturchilarning commitlarini ko‘r-ko‘rona o‘chirib yuboradi. --force-with-lease esa avval remote ref sizning oxirgi fetch qilgan holatingiz bilan bir xilligini tekshiradi; agar kimdir yangi commit push qilgan bo‘lsa, xatolik berib ma’lumot yo‘qolishining oldini oladi.'
  },
  {
    level: 'Senior',
    q: 'git reflog qachon qutqaradi va qachon qutqara olmaydi?',
    a: 'reflog lokal HEAD ning barcha harakatlarini yozib boradi — shuning uchun reset --hard, noto‘g‘ri rebase yoki branch -D dan keyin commit qilingan ishlarni qaytarishga yordam beradi (odatda 30–90 kun ichida). Lekin hali commit qilinmagan o‘zgarishlar va boshqa birovning kompyuteridagi harakatlarni qutqara olmaydi.'
  },
  {
    level: 'Senior',
    q: 'Katta jamoada Trunk-Based Development vs GitFlow ni qanday tanlaysiz?',
    a: 'Agar loyiha doimiy CI/CD bilan kuniga bir necha marta deploy qilinsa — Trunk-Based Development (yoki GitHub Flow) + Feature Flags tez va kam konfliktli ishlaydi. Agar bir vaqtda bir nechta production versiyasini (v1.x, v2.x) uzoq qo‘llab-quvvatlash kerak bo‘lsa — GitFlow yoki release branch modeli mos keladi.'
  }
];

window.GIT_MISSIONS = [
  {
    id: 'm-commit',
    title: '1. Birinchi yangi commit',
    desc: 'Fayl yarating, stage qiling va yangi commit yozing.',
    hint: 'touch app.js → git add . → git commit -m "feat: app"',
    check: (state) => state.commits.some(c => !c.remote && c.parents.length) // boshlang‘ich, clone, hamkasb va pull commitlari hisobga olinmaydi
  },
  {
    id: 'm-branch',
    title: '2. Branch yarating',
    desc: 'main dan tashqari yangi branch ochib unga o‘ting.',
    hint: 'git switch -c feat/login',
    check: (state) => Object.keys(state.branches).length >= 2
  },
  {
    id: 'm-branch-commit',
    title: '3. Branchda commit',
    desc: 'Yangi branchda turib kamida 1 ta commit yarating.',
    hint: 'touch login.js → git add . → git commit -m "feat: login"',
    check: (state) => state.commits.some(c => !c.remote && c.branch !== 'main' && c.id !== state.commits[0]?.id)
  },
  {
    id: 'm-merge',
    title: '4. Merge amaliyoti',
    desc: 'main branchga qaytib feature branchni merge qiling.',
    hint: 'git switch main → git merge feat/login',
    check: (state) => state.commits.some(c => !c.remote && c.parents && c.parents.length >= 2)
      || state.reflog.some(r => /^merge .*: Fast-forward$/.test(r.action))
  },
  {
    id: 'm-stash',
    title: '5. Stash ishlatish',
    desc: 'O‘zgarishni git stash bilan vaqtincha saqlab ko‘ring.',
    hint: 'touch wip.js → git stash',
    check: (state) => state.stashCount > 0 || state.stashes.length > 0
  }
];
