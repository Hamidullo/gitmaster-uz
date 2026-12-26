// ==========================================================================
// GitMaster UZ — Mavzular uchun aniq inline SVG sxemalar (Dark & Light mos)
// ==========================================================================

window.GIT_DIAGRAMS = {
  'branch-pointer': {
    caption: 'Branch — fayllarning nusxasi emas, shunchaki ma’lum bir commitga qaratilgan 41 baytlik yengil ko‘rsatkich (pointer).',
    svg: `
      <svg viewBox="0 0 680 185" width="680" height="185" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <!-- Commit chain -->
        <line x1="80" y1="120" x2="210" y2="120" stroke="#64748b" stroke-width="2.5"/>
        <line x1="210" y1="120" x2="340" y2="120" stroke="#64748b" stroke-width="2.5"/>
        <path d="M 340 120 C 390 120, 410 70, 460 70" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        <line x1="460" y1="70" x2="580" y2="70" stroke="#38bdf8" stroke-width="2.5"/>

        <!-- Nodes -->
        <circle cx="80" cy="120" r="18" fill="#1e293b" stroke="#f05032" stroke-width="3"/>
        <text x="80" y="124" text-anchor="middle" fill="#f8fafc" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">C1</text>

        <circle cx="210" cy="120" r="18" fill="#1e293b" stroke="#f05032" stroke-width="3"/>
        <text x="210" y="124" text-anchor="middle" fill="#f8fafc" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">C2</text>

        <circle cx="340" cy="120" r="18" fill="#1e293b" stroke="#f05032" stroke-width="3"/>
        <text x="340" y="124" text-anchor="middle" fill="#f8fafc" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">C3</text>

        <circle cx="460" cy="70" r="18" fill="#1e293b" stroke="#38bdf8" stroke-width="3"/>
        <text x="460" y="74" text-anchor="middle" fill="#f8fafc" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">C4</text>

        <circle cx="580" cy="70" r="18" fill="#1e293b" stroke="#38bdf8" stroke-width="3"/>
        <text x="580" y="74" text-anchor="middle" fill="#f8fafc" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">C5</text>

        <!-- main badge -->
        <rect x="304" y="148" width="72" height="24" rx="6" fill="rgba(240,80,50,0.18)" stroke="#f05032" stroke-width="1.5"/>
        <text x="340" y="164" text-anchor="middle" fill="#f05032" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">main</text>
        <line x1="340" y1="148" x2="340" y2="138" stroke="#f05032" stroke-width="1.5"/>

        <!-- feat/login badge -->
        <rect x="528" y="20" width="104" height="24" rx="6" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.5"/>
        <text x="580" y="36" text-anchor="middle" fill="#38bdf8" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">feat/login</text>
        <line x1="580" y1="44" x2="580" y2="52" stroke="#38bdf8" stroke-width="1.5"/>

        <!-- HEAD badge -->
        <rect x="430" y="20" width="72" height="24" rx="6" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="1.5"/>
        <text x="466" y="36" text-anchor="middle" fill="#10b981" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">HEAD</text>
        <line x1="502" y1="32" x2="526" y2="32" stroke="#10b981" stroke-width="2" marker-end="url(#arrG)"/>
        <defs>
          <marker id="arrG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981"/>
          </marker>
        </defs>
      </svg>
    `
  },

  'merge-types': {
    caption: 'Fast-Forward (to‘g‘ri chiziq), 3-Way Merge (yangi merge commit) va Squash Merge (bitta toza commit) taqqoslanishi.',
    svg: `
      <svg viewBox="0 0 700 220" width="700" height="220" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <!-- Panel 1: Fast-Forward -->
        <rect x="10" y="10" width="215" height="200" rx="12" fill="rgba(148,163,184,0.06)" stroke="rgba(148,163,184,0.22)"/>
        <text x="117" y="34" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="700" font-family="Inter, sans-serif">1. Fast-Forward</text>
        <line x1="42" y1="115" x2="192" y2="115" stroke="#10b981" stroke-width="3"/>
        <circle cx="42" cy="115" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="92" cy="115" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="142" cy="115" r="12" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="192" cy="115" r="12" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="42" y="119" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">A</text>
        <text x="92" y="119" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">B</text>
        <text x="142" y="119" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">C</text>
        <text x="192" y="119" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">D</text>
        <text x="117" y="176" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="Inter, sans-serif">Merge commit yo‘q</text>
        <text x="117" y="193" text-anchor="middle" fill="#10b981" font-size="10.5" font-family="JetBrains Mono, monospace">main → D</text>

        <!-- Panel 2: 3-Way Merge -->
        <rect x="242" y="10" width="215" height="200" rx="12" fill="rgba(148,163,184,0.06)" stroke="rgba(148,163,184,0.22)"/>
        <text x="350" y="34" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="700" font-family="Inter, sans-serif">2. 3-Way Merge</text>
        <line x1="274" y1="130" x2="424" y2="130" stroke="#f05032" stroke-width="2.5"/>
        <path d="M 314 130 C 330 130, 332 82, 354 82 L 384 82 C 402 82, 412 130, 424 130" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="274" cy="130" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="314" cy="130" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="364" cy="130" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="354" cy="82" r="11" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="384" cy="82" r="11" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
        <rect x="412" y="118" width="24" height="24" rx="4" transform="rotate(45 424 130)" fill="#1e293b" stroke="#10b981" stroke-width="2.5"/>
        <text x="424" y="134" text-anchor="middle" fill="#10b981" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">M</text>
        <text x="350" y="176" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="Inter, sans-serif">2 parentli merge commit</text>
        <text x="350" y="193" text-anchor="middle" fill="#f05032" font-size="10.5" font-family="JetBrains Mono, monospace">--no-ff</text>

        <!-- Panel 3: Squash Merge -->
        <rect x="474" y="10" width="215" height="200" rx="12" fill="rgba(148,163,184,0.06)" stroke="rgba(148,163,184,0.22)"/>
        <text x="582" y="34" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="700" font-family="Inter, sans-serif">3. Squash Merge</text>
        <line x1="510" y1="115" x2="652" y2="115" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="510" cy="115" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="562" cy="115" r="12" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="640" cy="115" r="16" fill="rgba(99,102,241,0.25)" stroke="#6366f1" stroke-width="3"/>
        <text x="640" y="119" text-anchor="middle" fill="#c7d2fe" font-size="8.5" font-weight="700" font-family="JetBrains Mono, monospace">C+D</text>
        <text x="510" y="119" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">A</text>
        <text x="562" y="119" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">B</text>
        <text x="582" y="176" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="Inter, sans-serif">Hamma feature = 1 commit</text>
        <text x="582" y="193" text-anchor="middle" fill="#6366f1" font-size="10.5" font-family="JetBrains Mono, monospace">--squash</text>
      </svg>
    `
  },

  'fetch-vs-pull': {
    caption: 'git fetch faqat origin/main ni yangilaydi (kodingizga tegmaydi). git pull esa darhol main bilan birlashtiradi.',
    svg: `
      <svg viewBox="0 0 680 190" width="680" height="190" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <!-- Remote box -->
        <rect x="20" y="25" width="160" height="140" rx="14" fill="rgba(99,102,241,0.12)" stroke="#6366f1" stroke-width="2"/>
        <text x="100" y="55" text-anchor="middle" fill="#a5b4fc" font-size="13" font-weight="700" font-family="Inter, sans-serif">GitHub / GitLab</text>
        <text x="100" y="80" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="JetBrains Mono, monospace">origin/main</text>
        <circle cx="70" cy="118" r="10" fill="#6366f1"/>
        <line x1="80" y1="118" x2="120" y2="118" stroke="#6366f1" stroke-width="2"/>
        <circle cx="130" cy="118" r="10" fill="#10b981"/>
        <text x="130" y="146" text-anchor="middle" fill="#10b981" font-size="10" font-family="Inter, sans-serif">Yangi commit</text>

        <!-- Local Repo -->
        <rect x="275" y="25" width="165" height="140" rx="14" fill="rgba(56,189,248,0.10)" stroke="#38bdf8" stroke-width="2"/>
        <text x="357" y="55" text-anchor="middle" fill="#7dd3fc" font-size="13" font-weight="700" font-family="Inter, sans-serif">Lokal .git</text>
        <text x="357" y="80" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="JetBrains Mono, monospace">origin/main (cache)</text>
        <rect x="295" y="102" width="125" height="40" rx="8" fill="rgba(15,23,42,0.5)" stroke="rgba(148,163,184,0.25)"/>
        <text x="357" y="126" text-anchor="middle" fill="#e2e8f0" font-size="11" font-family="JetBrains Mono, monospace">Xavfsiz ko‘rib chiq</text>

        <!-- Working Tree -->
        <rect x="500" y="25" width="160" height="140" rx="14" fill="rgba(240,80,50,0.10)" stroke="#f05032" stroke-width="2"/>
        <text x="580" y="55" text-anchor="middle" fill="#fdba74" font-size="13" font-weight="700" font-family="Inter, sans-serif">Working Tree</text>
        <text x="580" y="80" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="JetBrains Mono, monospace">Sizning kodingiz</text>
        <text x="580" y="122" text-anchor="middle" fill="currentColor" font-size="12" font-family="JetBrains Mono, monospace">main branch</text>

        <!-- Arrows -->
        <line x1="184" y1="88" x2="270" y2="88" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#arrB)"/>
        <text x="227" y="79" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">git fetch</text>

        <line x1="444" y1="88" x2="496" y2="88" stroke="#f05032" stroke-width="2.5" marker-end="url(#arrO)"/>
        <text x="470" y="79" text-anchor="middle" fill="#f05032" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">merge</text>

        <!-- Pull direct arrow -->
        <path d="M 184 148 Q 342 188 496 148" fill="none" stroke="#10b981" stroke-width="2.5" stroke-dasharray="6,4" marker-end="url(#arrP)"/>
        <text x="342" y="182" text-anchor="middle" fill="#10b981" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">git pull = fetch + merge (yoki rebase)</text>

        <defs>
          <marker id="arrB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#38bdf8"/></marker>
          <marker id="arrO" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#f05032"/></marker>
          <marker id="arrP" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#10b981"/></marker>
        </defs>
      </svg>
    `
  },

  'stash-stack': {
    caption: 'git stash LIFO (Last In, First Out) stek kabi ishlaydi: oxirgi saqlangan o‘zgarish birinchi qaytadi.',
    svg: `
      <svg viewBox="0 0 640 165" width="640" height="165" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <rect x="28" y="38" width="165" height="90" rx="12" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="2"/>
        <text x="110" y="74" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="700" font-family="Inter, sans-serif">Working Tree</text>
        <text x="110" y="96" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="JetBrains Mono, monospace">yarim tayyor kod</text>

        <line x1="196" y1="68" x2="292" y2="68" stroke="#10b981" stroke-width="2.5" marker-end="url(#sG)"/>
        <text x="244" y="59" text-anchor="middle" fill="#10b981" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">stash push</text>

        <line x1="292" y1="102" x2="196" y2="102" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#sB)"/>
        <text x="244" y="119" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">pop / apply</text>

        <!-- Stack -->
        <rect x="300" y="20" width="300" height="125" rx="12" fill="rgba(148,163,184,0.06)" stroke="rgba(148,163,184,0.3)"/>
        <text x="450" y="39" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">STASH STACK (LIFO)</text>

        <rect x="320" y="48" width="260" height="26" rx="6" fill="rgba(16,185,129,0.22)" stroke="#10b981"/>
        <text x="332" y="65" fill="#10b981" font-size="11" font-family="JetBrains Mono, monospace" font-weight="700">stash@{0}: wip login validation (ENG YANGI)</text>

        <rect x="320" y="80" width="260" height="26" rx="6" fill="rgba(99,102,241,0.16)" stroke="#6366f1"/>
        <text x="332" y="97" fill="#a5b4fc" font-size="11" font-family="JetBrains Mono, monospace">stash@{1}: navbar css fix</text>

        <rect x="320" y="112" width="260" height="26" rx="6" fill="rgba(148,163,184,0.12)" stroke="#64748b"/>
        <text x="332" y="129" fill="#94a3b8" font-size="11" font-family="JetBrains Mono, monospace">stash@{2}: api mock data</text>

        <defs>
          <marker id="sG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#10b981"/></marker>
          <marker id="sB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#38bdf8"/></marker>
        </defs>
      </svg>
    `
  },

  'bisect-search': {
    caption: 'git bisect 1024 ta commit orasida bugni atigi ~10 qadamda ikkilik qidiruv (binary search) orqali topadi.',
    svg: `
      <svg viewBox="0 0 680 155" width="680" height="155" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <line x1="60" y1="70" x2="620" y2="70" stroke="#64748b" stroke-width="3"/>
        <!-- 9 commits -->
        <circle cx="60" cy="70" r="14" fill="#10b981"/><text x="60" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">1</text>
        <circle cx="130" cy="70" r="14" fill="#10b981"/><text x="130" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">2</text>
        <circle cx="200" cy="70" r="14" fill="#10b981"/><text x="200" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">3</text>
        <circle cx="270" cy="70" r="14" fill="#10b981"/><text x="270" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">4</text>
        <circle cx="340" cy="70" r="18" fill="#f59e0b" stroke="#fff" stroke-width="2"/><text x="340" y="74" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="800" font-family="JetBrains Mono, monospace">5</text>
        <circle cx="410" cy="70" r="14" fill="#f43f5e"/><text x="410" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">6</text>
        <circle cx="480" cy="70" r="14" fill="#f43f5e"/><text x="480" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">7</text>
        <circle cx="550" cy="70" r="14" fill="#f43f5e"/><text x="550" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">8</text>
        <circle cx="620" cy="70" r="14" fill="#f43f5e"/><text x="620" y="74" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">9</text>

        <text x="60" y="108" text-anchor="middle" fill="#10b981" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">GOOD</text>
        <text x="340" y="34" text-anchor="middle" fill="#f59e0b" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">1-qadam: o‘rtasini tekshirish</text>
        <text x="410" y="110" text-anchor="middle" fill="#f43f5e" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Birinchi BAD!</text>
        <text x="620" y="108" text-anchor="middle" fill="#f43f5e" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">BAD (HEAD)</text>
        <text x="340" y="140" text-anchor="middle" fill="#94a3b8" font-size="11.5" font-family="Inter, sans-serif">Har safar qidiruv oralig‘i 2 barobar qisqaradi → O(log n)</text>
      </svg>
    `
  },

  'cherry-pick': {
    caption: 'git cherry-pick butun branchni emas, faqat bitta kerakli commitni (masalan, muhim hotfixni) boshqa branchga nusxalab oladi.',
    svg: `
      <svg viewBox="0 0 660 155" width="660" height="155" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <!-- main line -->
        <line x1="70" y1="110" x2="540" y2="110" stroke="#f05032" stroke-width="2.5"/>
        <circle cx="70" cy="110" r="14" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/><text x="70" y="114" text-anchor="middle" fill="#fff" font-size="10" font-family="JetBrains Mono, monospace">A</text>
        <circle cx="190" cy="110" r="14" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/><text x="190" y="114" text-anchor="middle" fill="#fff" font-size="10" font-family="JetBrains Mono, monospace">B</text>
        <circle cx="330" cy="110" r="14" fill="#1e293b" stroke="#f05032" stroke-width="2.5"/><text x="330" y="114" text-anchor="middle" fill="#fff" font-size="10" font-family="JetBrains Mono, monospace">C</text>
        <circle cx="480" cy="110" r="16" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="3"/><text x="480" y="114" text-anchor="middle" fill="#10b981" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">E'</text>
        <text x="580" y="114" fill="#f05032" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">main</text>

        <!-- feat branch -->
        <path d="M 190 110 C 230 110, 230 50, 270 50 L 490 50" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="290" cy="50" r="13" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/><text x="290" y="54" text-anchor="middle" fill="#fff" font-size="10" font-family="JetBrains Mono, monospace">D</text>
        <circle cx="390" cy="50" r="15" fill="rgba(16,185,129,0.25)" stroke="#10b981" stroke-width="3"/><text x="390" y="54" text-anchor="middle" fill="#10b981" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">E</text>
        <circle cx="490" cy="50" r="13" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/><text x="490" y="54" text-anchor="middle" fill="#fff" font-size="10" font-family="JetBrains Mono, monospace">F</text>
        <text x="580" y="54" fill="#38bdf8" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">feat</text>

        <!-- cherry-pick dashed arrow -->
        <path d="M 398 63 Q 445 76 472 95" fill="none" stroke="#10b981" stroke-width="2.5" stroke-dasharray="5,4" marker-end="url(#cpG)"/>
        <text x="462" y="75" fill="#10b981" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">cherry-pick</text>
        <defs>
          <marker id="cpG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#10b981"/></marker>
        </defs>
      </svg>
    `
  },

  'cicd-pipeline': {
    caption: 'Zamonaviy CI/CD Pipeline: kod push qilingandan boshlab avtomatik tekshiruv, staging, production va monitoringgacha.',
    svg: `
      <svg viewBox="0 0 740 165" width="740" height="165" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <defs>
          <marker id="ciArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#64748b"/></marker>
        </defs>
        <!-- CI Group -->
        <rect x="10" y="16" width="350" height="132" rx="12" fill="rgba(56,189,248,0.07)" stroke="rgba(56,189,248,0.35)" stroke-dasharray="5,4"/>
        <text x="185" y="36" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">CI — Continuous Integration</text>

        <!-- CD Group -->
        <rect x="378" y="16" width="352" height="132" rx="12" fill="rgba(16,185,129,0.07)" stroke="rgba(16,185,129,0.35)" stroke-dasharray="5,4"/>
        <text x="554" y="36" text-anchor="middle" fill="#10b981" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">CD — Continuous Delivery / Deployment</text>

        <!-- Nodes -->
        <rect x="24" y="64" width="74" height="46" rx="8" fill="#1e293b" stroke="#f05032" stroke-width="2"/>
        <text x="61" y="84" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">git push</text>
        <text x="61" y="99" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">/ PR</text>

        <rect x="114" y="64" width="74" height="46" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
        <text x="151" y="84" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Lint</text>
        <text x="151" y="99" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">&amp; Types</text>

        <rect x="204" y="64" width="68" height="46" rx="8" fill="#1e293b" stroke="#6366f1" stroke-width="2"/>
        <text x="238" y="84" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Tests</text>
        <text x="238" y="99" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">Unit/E2E</text>

        <rect x="286" y="64" width="64" height="46" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
        <text x="318" y="84" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Build</text>
        <text x="318" y="99" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">Docker</text>

        <rect x="394" y="64" width="74" height="46" rx="8" fill="#1e293b" stroke="#f43f5e" stroke-width="2"/>
        <text x="431" y="84" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Security</text>
        <text x="431" y="99" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">Scan</text>

        <rect x="484" y="64" width="72" height="46" rx="8" fill="#1e293b" stroke="#a78bfa" stroke-width="2"/>
        <text x="520" y="84" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Staging</text>
        <text x="520" y="99" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">QA test</text>

        <rect x="572" y="64" width="72" height="46" rx="8" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="2.5"/>
        <text x="608" y="84" text-anchor="middle" fill="#10b981" font-size="10.5" font-weight="800" font-family="Inter, sans-serif">Prod</text>
        <text x="608" y="99" text-anchor="middle" fill="#6ee7b7" font-size="9.5" font-family="JetBrains Mono, monospace">Live 🚀</text>

        <rect x="658" y="64" width="60" height="46" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
        <text x="688" y="84" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="Inter, sans-serif">Monitor</text>
        <text x="688" y="99" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="JetBrains Mono, monospace">Sentry</text>

        <!-- Arrows -->
        <line x1="98" y1="87" x2="112" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>
        <line x1="188" y1="87" x2="202" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>
        <line x1="272" y1="87" x2="284" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>
        <line x1="350" y1="87" x2="392" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>
        <line x1="468" y1="87" x2="482" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>
        <line x1="556" y1="87" x2="570" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>
        <line x1="644" y1="87" x2="656" y2="87" stroke="#64748b" stroke-width="2" marker-end="url(#ciArr)"/>

        <text x="370" y="138" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-family="Inter, sans-serif">Har bir bosqich xato bersa, pipeline to‘xtaydi va buzilgan kod productionga chiqmaydi</text>
      </svg>
    `
  },

  'project-roadmap': {
    caption: 'Bitta loyihani 0 dan Production gacha to‘liq boshqarishning 7 bosqichli hayot sikli (End-to-End Roadmap).',
    svg: `
      <svg viewBox="0 0 740 190" width="740" height="190" xmlns="http://www.w3.org/2000/svg" style="color:var(--text)">
        <!-- Row 1: 1 -> 2 -> 3 -> 4 -->
        <rect x="20" y="20" width="155" height="58" rx="10" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="2"/>
        <text x="97" y="44" text-anchor="middle" fill="#10b981" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">1. Reja va Repo</text>
        <text x="97" y="62" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">Issues · README · .env</text>

        <rect x="202" y="20" width="155" height="58" rx="10" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2"/>
        <text x="279" y="44" text-anchor="middle" fill="#38bdf8" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">2. Lokal sifat</text>
        <text x="279" y="62" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">Lint · Hooks · Commits</text>

        <rect x="384" y="20" width="155" height="58" rx="10" fill="rgba(99,102,241,0.12)" stroke="#6366f1" stroke-width="2"/>
        <text x="461" y="44" text-anchor="middle" fill="#a5b4fc" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">3. Branch &amp; PR</text>
        <text x="461" y="62" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">Review · Branch Protect</text>

        <rect x="566" y="20" width="154" height="58" rx="10" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="2"/>
        <text x="643" y="44" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">4. CI Pipeline</text>
        <text x="643" y="62" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">Auto Test · Build</text>

        <!-- Row 2: 7 <- 6 <- 5 -->
        <rect x="490" y="112" width="180" height="58" rx="10" fill="rgba(240,80,50,0.12)" stroke="#f05032" stroke-width="2"/>
        <text x="580" y="136" text-anchor="middle" fill="#fb923c" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">5. CD &amp; Muhitlar</text>
        <text x="580" y="154" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">Docker · Stage → Prod</text>

        <rect x="280" y="112" width="180" height="58" rx="10" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="2"/>
        <text x="370" y="136" text-anchor="middle" fill="#fda4af" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">6. DevSecOps</text>
        <text x="370" y="154" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">Secrets · Dependabot</text>

        <rect x="70" y="112" width="180" height="58" rx="10" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="2.5"/>
        <text x="160" y="136" text-anchor="middle" fill="#10b981" font-size="11.5" font-weight="800" font-family="Inter, sans-serif">7. Monitor &amp; Rollback</text>
        <text x="160" y="154" text-anchor="middle" fill="#6ee7b7" font-size="10" font-family="JetBrains Mono, monospace">Sentry · Logs · Revert</text>

        <!-- Connectors -->
        <line x1="175" y1="49" x2="200" y2="49" stroke="#64748b" stroke-width="2"/>
        <line x1="357" y1="49" x2="382" y2="49" stroke="#64748b" stroke-width="2"/>
        <line x1="539" y1="49" x2="564" y2="49" stroke="#64748b" stroke-width="2"/>
        <path d="M 643 78 L 643 96 L 580 96 L 580 110" fill="none" stroke="#64748b" stroke-width="2"/>
        <line x1="490" y1="141" x2="462" y2="141" stroke="#64748b" stroke-width="2"/>
        <line x1="280" y1="141" x2="252" y2="141" stroke="#64748b" stroke-width="2"/>
      </svg>
    `
  }
};
