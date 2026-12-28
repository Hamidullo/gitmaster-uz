// ==========================================================================
// GitMaster UZ — Asosiy Ilova Mantig‘i (SPA Router, Progress, UI)
// ==========================================================================

(function () {
  const STORAGE_KEY = 'gitmaster_uz_progress_v1';
  const THEME_KEY = 'gitmaster_uz_theme_v1';
  const LANG_KEY = 'gitmaster_lang_v1';

  let currentLang = (() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved && ['uz', 'ru', 'en'].includes(saved) ? saved : 'uz';
    } catch {
      return 'uz';
    }
  })();

  function t(key, vars = {}) {
    const dict = (window.GIT_I18N && window.GIT_I18N[currentLang]) || window.GIT_I18N.uz;
    let val = dict[key] !== undefined ? dict[key] : (window.GIT_I18N.uz[key] || key);
    if (typeof val === 'string') {
      Object.entries(vars).forEach(([k, v]) => {
        val = val.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
      });
    }
    return val;
  }

  function getCurriculum() {
    if (currentLang === 'ru' && window.GIT_DATA_RU) return window.GIT_DATA_RU.curriculum;
    if (currentLang === 'en' && window.GIT_DATA_EN) return window.GIT_DATA_EN.curriculum;
    return window.GIT_CURRICULUM || [];
  }

  function getFlatLessons() {
    const list = [];
    getCurriculum().forEach(tier => {
      tier.lessons.forEach(lesson => list.push({ ...lesson, tier }));
    });
    return list;
  }

  function getCheatSheet() {
    if (currentLang === 'ru' && window.GIT_DATA_RU) return window.GIT_DATA_RU.cheatsheet;
    if (currentLang === 'en' && window.GIT_DATA_EN) return window.GIT_DATA_EN.cheatsheet;
    return window.GIT_CHEATSHEET || [];
  }

  function getRescue() {
    if (currentLang === 'ru' && window.GIT_DATA_RU) return window.GIT_DATA_RU.rescue;
    if (currentLang === 'en' && window.GIT_DATA_EN) return window.GIT_DATA_EN.rescue;
    return window.GIT_RESCUE || [];
  }

  function getInterview() {
    if (currentLang === 'ru' && window.GIT_DATA_RU) return window.GIT_DATA_RU.interview;
    if (currentLang === 'en' && window.GIT_DATA_EN) return window.GIT_DATA_EN.interview;
    return window.GIT_INTERVIEW || [];
  }

  function getMissions() {
    const base = window.GIT_MISSIONS || [];
    const loc = currentLang === 'ru' ? window.GIT_DATA_RU?.missions : currentLang === 'en' ? window.GIT_DATA_EN?.missions : null;
    if (!loc) return base;
    return base.map(m => {
      const found = loc.find(x => x.id === m.id);
      return found ? { ...m, ...found } : m;
    });
  }

  function getDiagramCaption(key, fallback) {
    if (currentLang === 'ru' && window.GIT_DATA_RU?.diagramCaptions?.[key]) return window.GIT_DATA_RU.diagramCaptions[key];
    if (currentLang === 'en' && window.GIT_DATA_EN?.diagramCaptions?.[key]) return window.GIT_DATA_EN.diagramCaptions[key];
    return fallback;
  }

  // Persistent State
  let completed = new Set(loadProgress());
  let currentView = 'dashboard';
  let currentLessonId = null;
  let collapsedTiers = new Set();
  let cheatFilter = t('filterAll');
  let interviewFilter = t('filterAll');
  let termLog = [];
  let termHistIdx = -1;
  let toastTimer = null;

  const sim = new window.GitSimulator();

  // DOM refs
  const mainContent = document.getElementById('mainContent');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const sidebarCurriculum = document.getElementById('sidebarCurriculum');
  const breadcrumb = document.getElementById('breadcrumb');
  const searchModal = document.getElementById('searchModal');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const toastEl = document.getElementById('toast');
  const themeIcon = document.getElementById('themeIcon');

  // --- Helpers ---
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...completed]));
    } catch {
      // ignore storage errors
    }
  }

  function getRank(pct) {
    const ranks = t('ranks');
    if (pct >= 100) return ranks[5];
    if (pct >= 75) return ranks[4];
    if (pct >= 50) return ranks[3];
    if (pct >= 25) return ranks[2];
    if (pct > 0) return ranks[1];
    return ranks[0];
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('copiedToast'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(t('copiedToast'));
    }
  }

  function applyStaticI18n() {
    document.documentElement.lang = currentLang;
    document.title = t('docTitle');
    const sub = document.querySelector('.brand-sub');
    if (sub) sub.textContent = t('brandSub');
    const progLabel = document.querySelector('.progress-label');
    if (progLabel) progLabel.textContent = t('overallProgress');
    const secLabel = document.querySelector('.sidebar-section-label');
    if (secLabel) secLabel.textContent = t('curriculumLabel');
    const resetBtn = document.getElementById('resetProgressBtn');
    if (resetBtn) resetBtn.textContent = t('resetProgress');
    const sp = document.querySelector('.search-placeholder');
    if (sp) sp.textContent = t('searchPlaceholderShort');
    if (searchInput) searchInput.placeholder = t('searchPlaceholderModal');

    const navMap = {
      dashboard: 'navDashboard',
      playground: 'navPlayground',
      rescue: 'navRescue',
      cheatsheet: 'navCheatsheet',
      interview: 'navInterview'
    };
    document.querySelectorAll('.nav-tool-btn').forEach(btn => {
      const key = navMap[btn.dataset.view];
      const spans = btn.querySelectorAll('span');
      if (key && spans[1]) spans[1].textContent = t(key);
      const pill = btn.querySelector('.nav-pill');
      if (pill) pill.textContent = t('navLive');
    });

    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });
  }

  // --- Theme ---
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'dark';
    applyTheme(saved);
  }

  // --- Sidebar Rendering ---
  function updateProgressUI() {
    const total = getFlatLessons().length;
    const done = completed.size;
    const pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById('sidebarProgressPct').textContent = `${pct}%`;
    document.getElementById('sidebarProgressFill').style.width = `${pct}%`;
    document.getElementById('sidebarProgressCount').textContent = t('lessonsCompleted', { done, total });
    document.getElementById('sidebarRank').textContent = getRank(pct);
  }

  function renderSidebar() {
    updateProgressUI();
    document.querySelectorAll('.nav-tool-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });

    sidebarCurriculum.innerHTML = getCurriculum().map(tier => {
      const doneCount = tier.lessons.filter(l => completed.has(l.id)).length;
      const isCollapsed = collapsedTiers.has(tier.id);
      return `
        <div class="tier-group ${isCollapsed ? 'collapsed' : ''}" data-tier="${tier.id}">
          <button class="tier-header-btn" data-toggle-tier="${tier.id}">
            <span class="tier-header-left">
              <span class="tier-dot" style="background:${tier.color}"></span>
              <span class="tier-title-short">${escapeHtml(tier.shortTitle)}</span>
            </span>
            <span class="tier-count">${doneCount}/${tier.lessons.length}</span>
          </button>
          <div class="tier-lessons">
            ${tier.lessons.map(l => {
              const isDone = completed.has(l.id);
              const isActive = currentView === 'lesson' && currentLessonId === l.id;
              return `
                <button class="lesson-nav-btn ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}" data-open-lesson="${l.id}">
                  <span class="lesson-check">✓</span>
                  <span>${escapeHtml(l.title)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function setBreadcrumb(text) {
    breadcrumb.innerHTML = `
      <span class="crumb-root">GitMaster UZ</span>
      <span class="crumb-sep">/</span>
      <span class="crumb-current">${escapeHtml(text)}</span>
    `;
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
  }

  // --- Navigation ---
  function navigate(view, lessonId = null) {
    currentView = view;
    currentLessonId = lessonId;
    closeMobileSidebar();

    if (view === 'dashboard') {
      setBreadcrumb(t('navDashboard'));
      renderDashboard();
    } else if (view === 'lesson' && lessonId) {
      const item = getFlatLessons().find(l => l.id === lessonId);
      if (item) {
        setBreadcrumb(`${item.tier.level} · ${item.title}`);
        renderLesson(item);
      }
    } else if (view === 'playground') {
      setBreadcrumb(t('navPlayground'));
      renderPlayground();
    } else if (view === 'rescue') {
      setBreadcrumb(t('navRescue'));
      renderRescue();
    } else if (view === 'cheatsheet') {
      setBreadcrumb(t('navCheatsheet'));
      renderCheatSheet();
    } else if (view === 'interview') {
      setBreadcrumb(t('navInterview'));
      renderInterview();
    }

    renderSidebar();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // --- Views ---
  function renderDashboard() {
    const lessons = getFlatLessons();
    const total = lessons.length;
    const done = completed.size;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const nextLesson = lessons.find(l => !completed.has(l.id)) || lessons[0];

    mainContent.innerHTML = `
      <section class="hero">
        <div class="hero-badge">${t('heroBadge')}</div>
        <h1>${t('heroTitle')}</h1>
        <p>${t('heroDesc')}</p>
        <div class="hero-actions">
          <button class="btn btn-primary" data-open-lesson="${nextLesson.id}">
            ${done > 0 && done < total ? t('heroContinue') : done === total ? t('heroRepeat') : t('heroStart')}
          </button>
          <button class="btn btn-secondary" data-go-view="playground">${t('heroOpenSim')}</button>
        </div>
        <div class="hero-stats">
          <div class="stat-card">
            <div class="stat-value">${done}/${total}</div>
            <div class="stat-label">${t('statDone')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${pct}%</div>
            <div class="stat-label">${t('statPct')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${t('statStagesVal')}</div>
            <div class="stat-label">${t('statStages')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${escapeHtml(getRank(pct))}</div>
            <div class="stat-label">${t('statRank')}</div>
          </div>
        </div>
      </section>

      <div class="section-head">
        <div>
          <h2>${t('roadmapTitle')}</h2>
          <p>${t('roadmapSub')}</p>
        </div>
      </div>

      <div class="roadmap-grid">
        ${getCurriculum().map(tier => {
          const tDone = tier.lessons.filter(l => completed.has(l.id)).length;
          const tPct = Math.round((tDone / tier.lessons.length) * 100);
          const firstUnfinished = tier.lessons.find(l => !completed.has(l.id)) || tier.lessons[0];
          return `
            <article class="tier-card" data-open-lesson="${firstUnfinished.id}">
              <div class="tier-card-top">
                <span class="tier-tag" style="background:${tier.badgeBg}; color:${tier.color}">${escapeHtml(tier.level)}</span>
                <span class="tier-card-count">${tDone} / ${tier.lessons.length} ${t('lessonsSuffix')}</span>
              </div>
              <h3>${escapeHtml(tier.title)}</h3>
              <p>${escapeHtml(tier.description)}</p>
              <div class="tier-card-progress">
                <div class="progress-track">
                  <div class="progress-fill" style="width:${tPct}%; background:${tier.color}"></div>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <div class="section-head">
        <div>
          <h2>${t('toolsTitle')}</h2>
          <p>${t('toolsSub')}</p>
        </div>
      </div>

      <div class="tools-grid">
        <button class="tool-card" data-go-view="playground">
          <div class="tool-icon" style="background:var(--emerald-soft); color:var(--emerald)">⌘</div>
          <h4>${t('navPlayground')}</h4>
          <p>${t('toolSimDesc')}</p>
        </button>
        <button class="tool-card" data-go-view="rescue">
          <div class="tool-icon" style="background:var(--rose-soft); color:var(--rose)">↺</div>
          <h4>${t('navRescue')}</h4>
          <p>${t('toolRescueDesc')}</p>
        </button>
        <button class="tool-card" data-go-view="cheatsheet">
          <div class="tool-icon" style="background:var(--sky-soft); color:var(--sky)">☰</div>
          <h4>${t('navCheatsheet')}</h4>
          <p>${t('toolCheatDesc')}</p>
        </button>
        <button class="tool-card" data-go-view="interview">
          <div class="tool-icon" style="background:var(--indigo-soft); color:var(--indigo)">★</div>
          <h4>${t('navInterview')}</h4>
          <p>${t('toolInterviewDesc')}</p>
        </button>
      </div>
    `;
  }

  function renderCodeBlock(codeObj) {
    const id = 'code-' + Math.random().toString(36).slice(2, 9);
    const outHtml = codeObj.output
      ? `<div class="code-output">${escapeHtml(codeObj.output)}</div>`
      : '';
    return `
      <div class="code-block">
        <div class="code-head">
          <span>${escapeHtml(codeObj.title || codeObj.lang || 'bash')}</span>
          <button class="copy-btn" data-copy-target="${id}">${t('copyBtn')}</button>
        </div>
        <pre id="${id}"><code>${escapeHtml(codeObj.content)}</code></pre>
        ${outHtml}
      </div>
    `;
  }

  function renderLesson(lesson) {
    const lessons = getFlatLessons();
    const idx = lessons.findIndex(l => l.id === lesson.id);
    const prev = idx > 0 ? lessons[idx - 1] : null;
    const next = idx < lessons.length - 1 ? lessons[idx + 1] : null;
    const isDone = completed.has(lesson.id);

    const sectionsHtml = lesson.sections.map(sec => {
      const tableHtml = sec.table ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>${sec.table.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${sec.table.rows.map(row => `<tr>${row.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      ` : '';

      const calloutIcons = { tip: '💡', warn: '⚠️', deep: '🧠', danger: '🛑', scenario: '🎯' };
      const calloutHtml = sec.callout ? `
        <div class="callout ${sec.callout.type}">
          <div class="callout-icon">${calloutIcons[sec.callout.type] || 'ℹ️'}</div>
          <div>
            <div class="callout-title">${escapeHtml(sec.callout.title)}</div>
            <div class="callout-body">${sec.callout.body}</div>
          </div>
        </div>
      ` : '';

      const stepsHtml = sec.steps ? `
        <ol class="step-list">${sec.steps.map(st => `<li><div>${st}</div></li>`).join('')}</ol>
      ` : '';

      const imageHtml = sec.image ? `
        <figure class="lesson-figure">
          <img src="${escapeHtml(sec.image.src)}" alt="${escapeHtml(sec.image.alt || sec.heading)}" data-lightbox-src="${escapeHtml(sec.image.src)}" data-lightbox-caption="${escapeHtml(sec.image.caption || sec.heading)}" loading="lazy" />
          <figcaption>
            <span>${escapeHtml(sec.image.caption || '')}</span>
            <span class="zoom-hint">${t('zoomHint')}</span>
          </figcaption>
        </figure>
      ` : '';

      const diagObj = sec.diagram && window.GIT_DIAGRAMS ? window.GIT_DIAGRAMS[sec.diagram] : null;
      const diagramHtml = diagObj ? `
        <div class="diagram-box">
          ${diagObj.svg}
          <div class="diagram-caption">${escapeHtml(getDiagramCaption(sec.diagram, diagObj.caption))}</div>
        </div>
      ` : '';

      const codesHtml = sec.codes
        ? `<div class="code-stack">${sec.codes.map(c => renderCodeBlock(c)).join('')}</div>`
        : (sec.code ? renderCodeBlock(sec.code) : '');

      return `
        <section class="lesson-section">
          <h2>${escapeHtml(sec.heading)}</h2>
          ${sec.text ? `<p>${sec.text}</p>` : ''}
          ${imageHtml}
          ${diagramHtml}
          ${stepsHtml}
          ${sec.bullets ? `<ul>${sec.bullets.map(b => `<li>${b}</li>`).join('')}</ul>` : ''}
          ${tableHtml}
          ${codesHtml}
          ${calloutHtml}
        </section>
      `;
    }).join('');

    const quizHtml = lesson.quiz ? `
      <section class="quiz-card" id="lessonQuiz" data-lesson-id="${lesson.id}">
        <span class="quiz-badge">${t('quizBadge')}</span>
        <p class="quiz-question">${escapeHtml(lesson.quiz.question)}</p>
        <div class="quiz-options">
          ${lesson.quiz.options.map((opt, i) => `
            <button class="quiz-opt" data-quiz-idx="${i}">${escapeHtml(opt)}</button>
          `).join('')}
        </div>
        <div class="quiz-feedback" id="quizFeedback"></div>
      </section>
    ` : '';

    mainContent.innerHTML = `
      <article>
        <header class="lesson-header">
          <div class="lesson-meta-row">
            <span class="lesson-pill" style="background:${lesson.tier.badgeBg}; color:${lesson.tier.color}; border-color:transparent">
              ${escapeHtml(lesson.tier.level)} · ${escapeHtml(lesson.tier.title)}
            </span>
            <span class="lesson-pill">⏱ ${escapeHtml(lesson.duration)}</span>
            ${isDone ? `<span class="lesson-pill" style="background:var(--emerald-soft); color:var(--emerald); border-color:transparent">${t('doneBadge')}</span>` : ''}
          </div>
          <h1>${escapeHtml(lesson.title)}</h1>
          <p class="lesson-lead">${escapeHtml(lesson.lead)}</p>
        </header>

        <div class="lesson-body">
          ${sectionsHtml}
          ${quizHtml}
        </div>

        <footer class="lesson-footer-nav">
          <button class="btn ${isDone ? 'btn-secondary' : 'btn-success'}" id="toggleCompleteBtn" data-id="${lesson.id}">
            ${isDone ? t('markUndone') : t('markDone')}
          </button>
          <div class="nav-pair">
            ${prev ? `<button class="btn btn-secondary" data-open-lesson="${prev.id}">${t('prevLesson')}</button>` : ''}
            ${next ? `<button class="btn btn-primary" data-open-lesson="${next.id}">${t('nextLesson')}</button>` : `<button class="btn btn-primary" data-go-view="playground">${t('goToSim')}</button>`}
          </div>
        </footer>
      </article>
    `;

    // Quiz interaction
    if (lesson.quiz) {
      const quizEl = document.getElementById('lessonQuiz');
      const feedbackEl = document.getElementById('quizFeedback');
      quizEl.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          const chosen = Number(btn.dataset.quizIdx);
          const isCorrect = chosen === lesson.quiz.correct;
          quizEl.querySelectorAll('.quiz-opt').forEach((b, i) => {
            b.disabled = true;
            if (i === lesson.quiz.correct) b.classList.add('correct');
            else if (i === chosen && !isCorrect) b.classList.add('wrong');
          });
          feedbackEl.className = `quiz-feedback show ${isCorrect ? 'ok' : 'err'}`;
          feedbackEl.innerHTML = `<strong>${isCorrect ? t('quizCorrect') : t('quizWrong')}</strong> ${escapeHtml(lesson.quiz.explanation)}`;
        });
      });
    }
  }

  function renderPlayground() {
    if (termLog.length === 0) {
      termLog.push({ cls: 'term-ok', key: 'simWelcome1' });
      termLog.push({ cls: 'term-muted', key: 'simWelcome2' });
      termLog.push({ cls: 'term-muted', key: 'simWelcome3' });
    }

    const missions = getMissions();

    mainContent.innerHTML = `
      <div class="section-head">
        <div>
          <h2>${t('simTitle')}</h2>
          <p>${t('simSub')}</p>
        </div>
        <button class="btn btn-secondary btn-sm" id="simResetBtn">${t('simResetBtn')}</button>
      </div>

      <div class="playground-layout">
        <div class="terminal-panel">
          <div class="terminal-bar">
            <div class="terminal-dots">
              <span class="dot-r"></span><span class="dot-y"></span><span class="dot-g"></span>
            </div>
            <span class="terminal-title" id="termTitle"></span>
            <span style="width:32px"></span>
          </div>
          <div class="terminal-output" id="termOutput"></div>
          <div class="terminal-input-row">
            <span class="term-prompt" id="termPrompt"></span>
            <input type="text" class="terminal-input" id="termInput" placeholder="git status" autocomplete="off" spellcheck="false" />
          </div>
        </div>

        <div class="graph-panel">
          <div class="graph-bar">
            <span>Live Commit Graph</span>
            <span id="graphCommitCount" style="font-size:11.5px; color:var(--text-muted); font-family:var(--font-mono)">${sim.commits.length} commit</span>
          </div>
          <div class="graph-canvas" id="graphCanvas"></div>
          <div class="repo-status-strip" id="repoStatusStrip"></div>
        </div>
      </div>

      <div class="quick-cmds">
        ${['touch app.js', 'git status', 'git add .', 'git commit -m "feat: yangi"', 'git commit --amend --no-edit', 'git switch -c feat/login', 'git switch main', 'git merge feat/login', 'git stash', 'git stash pop', 'teammate', 'git fetch', 'git pull', 'git push', 'git remote -v', 'git clone https://github.com/jamoa/blog.git', 'git worktree list', 'git submodule add https://github.com/jamoa/ui.git libs/ui', 'git log', 'git show', 'git describe --tags', 'git blame README.md', 'git grep -n "Loyiha"', 'git archive -o loyiha.zip HEAD', 'git notes add -m "Tekshirildi"', 'git clean -n', 'git reflog', 'help']
          .map(cmd => `<button class="quick-cmd-chip" data-quick-cmd="${escapeHtml(cmd)}">${escapeHtml(cmd)}</button>`).join('')}
      </div>

      <div class="section-head" style="margin-top:28px">
        <div>
          <h2>${t('simMissionsTitle')}</h2>
          <p>${t('simMissionsSub')}</p>
        </div>
      </div>
      <div class="missions-grid" id="missionsGrid"></div>
    `;

    updatePlaygroundUI();

    const termInput = document.getElementById('termInput');
    termInput.focus();

    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = termInput.value;
        termInput.value = '';
        runSimCommand(val);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (sim.history.length > 0) {
          termHistIdx = termHistIdx === -1 ? sim.history.length - 1 : Math.max(0, termHistIdx - 1);
          termInput.value = sim.history[termHistIdx];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (termHistIdx !== -1) {
          termHistIdx++;
          if (termHistIdx >= sim.history.length) { termHistIdx = -1; termInput.value = ''; }
          else termInput.value = sim.history[termHistIdx];
        }
      }
    });

    document.getElementById('simResetBtn').addEventListener('click', () => {
      sim.reset();
      termLog = [
        { cls: 'term-ok', key: 'simResetMsg1' },
        { cls: 'term-muted', key: 'simResetMsg2' }
      ];
      updatePlaygroundUI();
      showToast(t('simResetToast'));
    });

    mainContent.querySelectorAll('[data-quick-cmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        runSimCommand(btn.dataset.quickCmd);
        termInput.focus();
      });
    });

    // Grafik panel kengligiga 1:1 chiziladi, shunda matn telefonda ham kichraymaydi
    function drawGraph(gc) {
      const cs = getComputedStyle(gc);
      const padding = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const before = gc.clientWidth;
      gc.innerHTML = sim.renderGraphSVG(Math.floor(before - padding));
      // Vertikal scrollbar paydo bo‘lsa yoki yo‘qolsa, joy o‘zgaradi: yangi kenglikda qayta chiziladi
      if (gc.clientWidth !== before) gc.innerHTML = sim.renderGraphSVG(Math.floor(gc.clientWidth - padding));
    }

    const graphCanvas = document.getElementById('graphCanvas');
    let graphWidth = 0; // birinchi chaqiruvda panel to‘liq joylashgach qayta chiziladi
    new ResizeObserver(() => {
      if (!graphCanvas.clientWidth || graphCanvas.clientWidth === graphWidth) return;
      graphWidth = graphCanvas.clientWidth;
      drawGraph(graphCanvas);
    }).observe(graphCanvas);

    function runSimCommand(cmd) {
      if (!cmd.trim()) return;
      termHistIdx = -1;
      termLog.push({ cls: 'term-cmd', text: `$ ${cmd}` });
      const res = sim.exec(cmd);
      if (res.clear) {
        termLog = [];
      } else {
        res.lines.forEach(l => termLog.push(l));
      }
      updatePlaygroundUI();
    }

    function updatePlaygroundUI() {
      const out = document.getElementById('termOutput');
      if (!out) return;
      out.innerHTML = termLog.map(l => `<div class="term-line ${l.cls || ''}">${escapeHtml(l.key ? t(l.key) : l.text) || '<br>'}</div>`).join('');
      out.scrollTop = out.scrollHeight;

      const prompt = document.getElementById('termPrompt');
      if (prompt) prompt.textContent = `${sim.folder} (${sim.detached ? 'HEAD' : sim.head}) $`;

      const title = document.getElementById('termTitle');
      if (title) title.textContent = `~/${sim.folder} — git-sim`;

      const gc = document.getElementById('graphCanvas');
      if (gc) drawGraph(gc);

      const gCount = document.getElementById('graphCommitCount');
      if (gCount) gCount.textContent = `${sim.commits.length} commit`;

      const strip = document.getElementById('repoStatusStrip');
      if (strip) {
        strip.innerHTML = `
          <div class="status-mini-box">
            <div class="status-mini-label">Branch</div>
            <div class="status-mini-val">${escapeHtml(sim.detached ? 'detached' : sim.head)}</div>
          </div>
          <div class="status-mini-box">
            <div class="status-mini-label">Staged</div>
            <div class="status-mini-val">${t('simFilesCount', { n: sim.staged.size })}</div>
          </div>
          <div class="status-mini-box">
            <div class="status-mini-label">Stash</div>
            <div class="status-mini-val">${t('simCountUnit', { n: sim.stashes.length })}</div>
          </div>
        `;
      }

      const mg = document.getElementById('missionsGrid');
      if (mg) {
        mg.innerHTML = missions.map(m => {
          const ok = sim.allRepos().some(repo => m.check(repo));
          return `
            <div class="mission-card ${ok ? 'done' : ''}">
              <div class="mission-head">
                <span>${escapeHtml(m.title)}</span>
                <span>${ok ? '✅' : '⬜'}</span>
              </div>
              <div class="mission-desc">${escapeHtml(m.desc)}</div>
              <div class="mission-hint">${escapeHtml(m.hint)}</div>
            </div>
          `;
        }).join('');
      }
    }
  }

  function renderCheatSheet() {
    const groups = getCheatSheet();
    const allLabel = t('filterAll');
    const cats = [allLabel, ...groups.map(g => g.category)];
    if (!cats.includes(cheatFilter)) cheatFilter = allLabel;
    const visible = cheatFilter === allLabel ? groups : groups.filter(g => g.category === cheatFilter);

    mainContent.innerHTML = `
      <div class="section-head">
        <div>
          <h2>${t('cheatTitle')}</h2>
          <p>${t('cheatSub')}</p>
        </div>
      </div>

      <div class="filter-row">
        ${cats.map(c => `<button class="filter-chip ${cheatFilter === c ? 'active' : ''}" data-cheat-filter="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
      </div>

      <div class="cheat-grid">
        ${visible.map(g => `
          <div class="cheat-card">
            <h3><span>${g.icon}</span> ${escapeHtml(g.category)}</h3>
            ${g.items.map(it => `
              <div class="cheat-item">
                <div class="cheat-cmd-row">
                  <code class="cheat-cmd">${escapeHtml(it.cmd)}</code>
                  <button class="copy-btn" style="background:transparent; color:var(--text-muted); border-color:var(--border)" data-copy-text="${escapeHtml(it.cmd)}">${t('copyShort')}</button>
                </div>
                <div class="cheat-desc">${escapeHtml(it.desc)}</div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderRescue() {
    const list = getRescue();
    mainContent.innerHTML = `
      <div class="section-head">
        <div>
          <h2>${t('rescueTitle')}</h2>
          <p>${t('rescueSub')}</p>
        </div>
      </div>

      <div class="rescue-list">
        ${list.map((item, i) => {
          const cid = `rescue-cmd-${i}`;
          return `
            <div class="rescue-card ${i === 0 ? 'open' : ''}">
              <button class="rescue-trigger" data-toggle-accordion>
                <span>${escapeHtml(item.title)}</span>
                <span class="rescue-meta">
                  <span class="severity-badge sev-${item.severity}">${escapeHtml(item.severityLabel)}</span>
                  <span class="rescue-chevron">▾</span>
                </span>
              </button>
              <div class="rescue-body">
                <p style="color:var(--text-secondary); margin:14px 0 10px; font-size:14.5px">${item.solution}</p>
                <div class="code-block" style="margin:0">
                  <div class="code-head">
                    <span>${t('rescueCmdTitle')}</span>
                    <button class="copy-btn" data-copy-target="${cid}">${t('copyBtn')}</button>
                  </div>
                  <pre id="${cid}"><code>${escapeHtml(item.commands)}</code></pre>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderInterview() {
    const items = getInterview();
    const allLabel = t('filterAll');
    const levels = [allLabel, 'Junior', 'Middle', 'Senior'];
    if (!levels.includes(interviewFilter)) interviewFilter = allLabel;
    const visible = interviewFilter === allLabel ? items : items.filter(i => i.level === interviewFilter);

    mainContent.innerHTML = `
      <div class="section-head">
        <div>
          <h2>${t('interviewTitle')}</h2>
          <p>${t('interviewSub')}</p>
        </div>
      </div>

      <div class="filter-row">
        ${levels.map(l => `<button class="filter-chip ${interviewFilter === l ? 'active' : ''}" data-int-filter="${l}">${l}</button>`).join('')}
      </div>

      <div class="rescue-list">
        ${visible.map((item, idx) => {
          const sevClass = item.level === 'Senior' ? 'sev-high' : item.level === 'Middle' ? 'sev-warn' : 'sev-safe';
          return `
            <div class="rescue-card ${idx === 0 ? 'open' : ''}">
              <button class="rescue-trigger" data-toggle-accordion>
                <span>${escapeHtml(item.q)}</span>
                <span class="rescue-meta">
                  <span class="severity-badge ${sevClass}">${escapeHtml(item.level)}</span>
                  <span class="rescue-chevron">▾</span>
                </span>
              </button>
              <div class="rescue-body">
                <p style="color:var(--text-secondary); margin:14px 0 0; font-size:15px; line-height:1.7">${escapeHtml(item.a)}</p>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // --- Search Modal ---
  function openSearch() {
    searchModal.hidden = false;
    searchInput.value = '';
    renderSearchResults('');
    setTimeout(() => searchInput.focus(), 20);
  }

  function closeSearch() {
    searchModal.hidden = true;
  }

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    const hits = [];

    getFlatLessons().forEach(l => {
      if (!q || l.title.toLowerCase().includes(q) || l.lead.toLowerCase().includes(q) || l.tier.title.toLowerCase().includes(q)) {
        hits.push({
          title: l.title,
          sub: `${l.tier.level} · ${t('searchTypeLesson')}`,
          action: () => navigate('lesson', l.id)
        });
      }
    });

    getCheatSheet().forEach(g => {
      g.items.forEach(it => {
        if (q && (it.cmd.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q))) {
          hits.push({
            title: it.cmd,
            sub: `${t('searchTypeCheat')} · ${it.desc}`,
            action: () => { cheatFilter = g.category; navigate('cheatsheet'); }
          });
        }
      });
    });

    getRescue().forEach(r => {
      if (q && (r.title.toLowerCase().includes(q) || r.commands.toLowerCase().includes(q))) {
        hits.push({
          title: r.title,
          sub: t('searchTypeRescue'),
          action: () => navigate('rescue')
        });
      }
    });

    if (!hits.length) {
      searchResults.innerHTML = `<div style="padding:20px; text-align:center; color:var(--text-muted); font-size:13.5px">${t('searchEmpty')}</div>`;
      return;
    }

    searchResults.innerHTML = hits.slice(0, 12).map((h, i) => `
      <button class="search-result-item" data-sr-idx="${i}">
        <span class="search-res-title">${escapeHtml(h.title)}</span>
        <span class="search-res-sub">${escapeHtml(h.sub)}</span>
      </button>
    `).join('');

    searchResults.querySelectorAll('.search-result-item').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        closeSearch();
        hits[i].action();
      });
    });
  }

  // --- Global Delegated Events ---
  document.addEventListener('click', (e) => {
    const lessonBtn = e.target.closest('[data-open-lesson]');
    if (lessonBtn) {
      navigate('lesson', lessonBtn.dataset.openLesson);
      return;
    }

    const viewBtn = e.target.closest('[data-go-view]');
    if (viewBtn) {
      navigate(viewBtn.dataset.goView);
      return;
    }

    const toolBtn = e.target.closest('.nav-tool-btn');
    if (toolBtn && toolBtn.dataset.view) {
      navigate(toolBtn.dataset.view);
      return;
    }

    const toggleTierBtn = e.target.closest('[data-toggle-tier]');
    if (toggleTierBtn) {
      const tid = toggleTierBtn.dataset.toggleTier;
      if (collapsedTiers.has(tid)) collapsedTiers.delete(tid);
      else collapsedTiers.add(tid);
      renderSidebar();
      return;
    }

    const copyTargetBtn = e.target.closest('[data-copy-target]');
    if (copyTargetBtn) {
      const el = document.getElementById(copyTargetBtn.dataset.copyTarget);
      if (el) copyText(el.innerText);
      return;
    }

    const copyTextBtn = e.target.closest('[data-copy-text]');
    if (copyTextBtn) {
      copyText(copyTextBtn.dataset.copyText);
      return;
    }

    const completeBtn = e.target.closest('#toggleCompleteBtn');
    if (completeBtn) {
      const id = completeBtn.dataset.id;
      if (completed.has(id)) {
        completed.delete(id);
        showToast(t('undoneToast'));
      } else {
        completed.add(id);
        showToast(t('doneToast'));
      }
      saveProgress();
      renderSidebar();
      const item = getFlatLessons().find(l => l.id === id);
      if (item) renderLesson(item);
      return;
    }

    const langBtn = e.target.closest('.lang-btn');
    if (langBtn && langBtn.dataset.lang) {
      const newLang = langBtn.dataset.lang;
      if (newLang !== currentLang) {
        currentLang = newLang;
        try { localStorage.setItem(LANG_KEY, currentLang); } catch {}
        cheatFilter = t('filterAll');
        interviewFilter = t('filterAll');
        applyStaticI18n();
        navigate(currentView, currentLessonId);
      }
      return;
    }

    const accBtn = e.target.closest('[data-toggle-accordion]');
    if (accBtn) {
      accBtn.closest('.rescue-card').classList.toggle('open');
      return;
    }

    const cheatChip = e.target.closest('[data-cheat-filter]');
    if (cheatChip) {
      cheatFilter = cheatChip.dataset.cheatFilter;
      renderCheatSheet();
      return;
    }

    const intChip = e.target.closest('[data-int-filter]');
    if (intChip) {
      interviewFilter = intChip.dataset.intFilter;
      renderInterview();
      return;
    }

    const imgEl = e.target.closest('[data-lightbox-src]');
    if (imgEl) {
      openLightbox(imgEl.dataset.lightboxSrc, imgEl.dataset.lightboxCaption || '');
      return;
    }
  });

  // Lightbox
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');

  function openLightbox(src, caption) {
    if (!lightboxModal) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption;
    lightboxCaption.textContent = caption;
    lightboxModal.hidden = false;
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.hidden = true;
    lightboxImg.src = '';
  }

  document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
  lightboxModal?.addEventListener('click', (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  // Static Controls
  document.getElementById('brandHome').addEventListener('click', (e) => {
    e.preventDefault();
    navigate('dashboard');
  });

  document.getElementById('themeToggle').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('show');
  });

  document.getElementById('sidebarClose').addEventListener('click', closeMobileSidebar);
  sidebarOverlay.addEventListener('click', closeMobileSidebar);

  document.getElementById('searchTrigger').addEventListener('click', openSearch);
  document.getElementById('searchClose').addEventListener('click', closeSearch);
  searchModal.addEventListener('click', (e) => {
    if (e.target === searchModal) closeSearch();
  });
  searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      if (!searchModal.hidden) closeSearch();
      if (lightboxModal && !lightboxModal.hidden) closeLightbox();
    }
  });

  document.getElementById('resetProgressBtn').addEventListener('click', () => {
    if (confirm(t('resetConfirm'))) {
      completed.clear();
      saveProgress();
      renderSidebar();
      if (currentView === 'dashboard') renderDashboard();
      else if (currentView === 'lesson' && currentLessonId) {
        const item = getFlatLessons().find(l => l.id === currentLessonId);
        if (item) renderLesson(item);
      }
      showToast(t('resetToast'));
    }
  });

  // Boot
  initTheme();
  applyStaticI18n();
  navigate('dashboard');
})();
