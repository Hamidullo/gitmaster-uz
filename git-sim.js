// ==========================================================================
// GitMaster UZ — Interaktiv Git Terminal Simulyatori + Live SVG Commit Graph
// ==========================================================================

(function () {
  const BRANCH_COLORS = [
    '#f05032', // main / primary
    '#38bdf8',
    '#10b981',
    '#a78bfa',
    '#f59e0b',
    '#f43f5e'
  ];

  function genHash(seed) {
    const chars = '0123456789abcdef';
    let h = '';
    let x = (seed * 9301 + 49297) % 233280;
    for (let i = 0; i < 7; i++) {
      x = (x * 9301 + 49297 + i * 131) % 233280;
      h += chars[Math.floor((x / 233280) * chars.length)];
    }
    return h;
  }

  // Har bir papkada (repozitoriyda) alohida saqlanadigan holat. Serverlar va buyruqlar tarixi esa umumiy
  const WORKTREE_FIELDS = ['head', 'detached', 'files', 'committedFiles', 'staged', 'removed', 'op', 'revertN', 'bisect', 'reflog', 'linkIndex', 'modules', 'module'];
  // Bitta repozitoriyning worktreelari shu obyektlarga birgalikda (reference orqali) ega.
  // Shuning uchun ular faqat joyida o‘zgartiriladi: reset() va clone dan boshqa joyda yangisi tayinlanmaydi
  const SHARED_FIELDS = [
    'branches', 'branchColors', 'tags', 'annotated', 'stashes', 'commits', 'notes', 'noteBlobs', 'remotes', 'tracking', 'trackingLog', 'upstream', 'worktrees', 'submodules'
  ];
  const REPO_FIELDS = [...WORKTREE_FIELDS, ...SHARED_FIELDS];

  const now = () => new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

  // Annotated tag: tags da commit id, annotated da uning yozuvi (tag obyekti) turadi. Ikkalasi faqat shu yerdan
  // birga yoziladi (repozitoriy va serverlarda), ajralib qolmasligi uchun. id yo‘q — tag o‘chiriladi
  let tagOrder = 0; // tagger sanasi o‘rnida: kattasi yangiroq
  const setTag = (repo, name, id, note) => {
    if (id) repo.tags[name] = id;
    else delete repo.tags[name];
    if (id && note) repo.annotated.set(name, note);
    else repo.annotated.delete(name);
  };

  // ---------- git notes ----------
  const NOTES_REF = 'refs/notes/commits';
  const notesRef = name => (name.startsWith('refs/notes/') ? name : name.startsWith('notes/') ? `refs/${name}` : `refs/notes/${name}`);
  const isNotesRefName = ref => /^(?!.*(\.\.|\/\/|\/\.|@\{|\.lock(\/|$)))[^\s~^:?*[\\]+$/.test(ref) && !/[/.]$/.test(ref);
  // Git stripspace: qator oxiridagi bo‘shliqlar, chetdagi va ketma-ket bo‘sh qatorlar olib tashlanadi
  const stripSpace = text => text.split('\n').map(line => line.trimEnd()).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
  // Bir xil matnning blob id si ham bir xil bo‘ladi (commit id lari kabi 7 belgi)
  const noteBlobId = text => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    return genHash(h);
  };
  const NOTES_USAGE = {
    list: 'git notes [list [<object>]]',
    add: 'git notes add [<options>] [<object>]',
    append: 'git notes append [<options>] [<object>]',
    edit: 'git notes edit [<object>]',
    show: 'git notes show [<object>]',
    copy: 'git notes copy [<options>] <from-object> <to-object>',
    remove: 'git notes remove [<object>]',
    prune: 'git notes prune [<options>]',
    'get-ref': 'git notes get-ref'
  };
  const MESSAGE_OPTS = {
    '-m': 'message', '--message': 'message', '-F': 'file', '--file': 'file', '-C': 'reuse', '--reuse-message': 'reuse',
    '--allow-empty': 'allowEmpty', '--stripspace': 'stripspace'
  };
  const NOTES_OPTS = {
    list: {},
    add: { ...MESSAGE_OPTS, '-f': 'force', '--force': 'force' },
    append: MESSAGE_OPTS,
    edit: MESSAGE_OPTS,
    show: {},
    copy: { '-f': 'force', '--force': 'force' },
    remove: { '--ignore-missing': 'ignoreMissing' },
    prune: { '-n': 'dryRun', '--dry-run': 'dryRun', '-v': 'verbose', '--verbose': 'verbose' },
    'get-ref': {}
  };
  const VALUE_OPTS = ['message', 'file', 'reuse'];
  const isNotesSpec = arg => /(^\+?|:)refs\/notes(\/|$)/.test(arg);

  const EMAILS = { Siz: 'siz@loyiha.uz', Hamkasb: 'hamkasb@loyiha.uz' };

  // ---------- Qatorma-qator diff ----------

  // Oxiridagi bitta yangi qator belgisi alohida qator hisoblanmaydi
  const splitLines = text => (text ? text.replace(/\n$/, '').split('\n') : []);

  // Eng uzun umumiy ketma-ketlik (LCS) bo‘yicha diff.
  // Natija: eski faylda o‘chirilgan (ca) va yangi faylda qo‘shilgan (cb) qatorlar belgisi
  function diffLines(a, b, ignoreSpace = false) {
    const key = ignoreSpace ? line => line.replace(/\s+/g, '') : line => line;
    const x = a.map(key);
    const y = b.map(key);
    const ca = new Array(a.length).fill(false);
    const cb = new Array(b.length).fill(false);
    let start = 0;
    while (start < x.length && start < y.length && x[start] === y[start]) start++;
    let [endX, endY] = [x.length, y.length];
    while (endX > start && endY > start && x[endX - 1] === y[endY - 1]) { endX--; endY--; }
    const [n, m] = [endX - start, endY - start];

    // Juda katta farqda hisoblab o‘tirmaymiz: o‘rtadagi hamma qator almashgan deb olinadi
    if (n * m > 4e6) {
      ca.fill(true, start, endX);
      cb.fill(true, start, endY);
      return { ca, cb };
    }

    // common[i][j] — x[start+i...] va y[start+j...] dagi umumiy qatorlar soni
    const common = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        common[i][j] = x[start + i] === y[start + j]
          ? common[i + 1][j + 1] + 1
          : Math.max(common[i + 1][j], common[i][j + 1]);
      }
    }
    for (let i = 0, j = 0; i < n || j < m;) {
      if (i < n && j < m && x[start + i] === y[start + j]) { i++; j++; }
      else if (j === m || (i < n && common[i + 1][j] >= common[i][j + 1])) ca[start + i++] = true;
      else cb[start + j++] = true;
    }
    slideDown(x, ca, cb);
    slideDown(y, cb, ca);
    return { ca, cb };
  }

  // Faqat qo‘shilgan (yoki faqat o‘chirilgan) blokni imkon boricha pastga suradi:
  // oxiriga qo‘shilgan funksiya oldingi "}" dan emas, o‘z boshidan boshlab ko‘rinadi
  function slideDown(lines, changed, other) {
    for (let i = 0, j = 0; i < lines.length; i++, j++) {
      let end = i;
      while (changed[end]) end++;
      if (end > i && !other[j]) {
        while (end < lines.length && !changed[end] && !other[j] && lines[i] === lines[end]) {
          changed[i++] = false;
          changed[end++] = true;
          j++;
        }
        while (changed[end]) end++;
      }
      while (other[j]) j++;
      i = end;
    }
  }

  // Unified format, 3 qator kontekst
  function unifiedHunks(a, b, { ca, cb }) {
    const changes = [];
    for (let i = 0, j = 0; i < a.length || j < b.length; i++, j++) {
      const c = { i1: i, i2: j };
      while (ca[i]) i++;
      while (cb[j]) j++;
      if (i > c.i1 || j > c.i2) changes.push({ ...c, end1: i, end2: j });
    }
    const groups = [];
    for (const c of changes) {
      const last = groups[groups.length - 1];
      if (last && c.i1 - last[last.length - 1].end1 <= 6) last.push(c);
      else groups.push([c]);
    }
    const range = (from, to) => (to - from === 1 ? `${from + 1}` : `${to > from ? from + 1 : from},${to - from}`);
    const lines = [];
    for (const group of groups) {
      const [first, last] = [group[0], group[group.length - 1]];
      const s1 = Math.max(first.i1 - 3, 0);
      const s2 = Math.max(first.i2 - 3, 0);
      const post = Math.min(3, a.length - last.end1, b.length - last.end2);
      let title = '';
      for (let i = s1 - 1; i >= 0 && !title; i--) {
        if (/^[A-Za-z_$]/.test(a[i])) title = ` ${a[i].slice(0, 80).trimEnd()}`;
      }
      lines.push({ cls: 'term-muted', text: `@@ -${range(s1, last.end1 + post)} +${range(s2, last.end2 + post)} @@${title}` });
      let j = s2;
      const context = to => { while (j < to) lines.push({ cls: '', text: ` ${b[j++]}` }); };
      for (const c of group) {
        context(c.i2);
        for (let i = c.i1; i < c.end1; i++) lines.push({ cls: 'term-err', text: `-${a[i]}` });
        while (j < c.end2) lines.push({ cls: 'term-ok', text: `+${b[j++]}` });
      }
      context(last.end2 + post);
    }
    return lines;
  }

  // Snapshotdagi fayl mazmuni; "toString" kabi nomlar uchun ham to‘g‘ri ishlaydi
  const fileIn = (snap, file) => (Object.hasOwn(snap, file) ? snap[file] : undefined);

  // Submodule turgan yo‘lda snapshotda fayl matni emas, submodule commitining manzili (gitlink) yoziladi.
  // Oxiridagi yangi qator tufayli echo bilan yozilgan xuddi shunday matn gitlink deb olinmaydi
  const linkTo = id => `Subproject commit ${id}\n`;
  const linkId = value => /^Subproject commit ([0-9a-f]{7})\n$/.exec(value ?? '')?.[1] ?? null;

  // foreach yoki update --recursive o‘zini o‘zi ko‘paytirsa, sahifa qotib qolmasligi uchun chegara
  const MAX_SUBMODULE_DEPTH = 10;
  const MAX_FOLDERS = 200;

  // "diff --git" bloki
  function fileDiff(file, before, after, header = `diff --git a/${file} b/${file}`) {
    // Fayl submodulega (yoki aksincha) aylansa, git ikki alohida diff chiqaradi
    if (before !== undefined && after !== undefined && Boolean(linkId(before)) !== Boolean(linkId(after))) {
      return [...fileDiff(file, before, undefined, header), ...fileDiff(file, undefined, after, header)];
    }
    const mode = linkId(before ?? after) ? '160000' : '100644';
    const a = splitLines(before);
    const b = splitLines(after);
    const hunks = unifiedHunks(a, b, diffLines(a, b));
    return [
      header,
      ...(before === undefined ? [`new file mode ${mode}`] : []),
      ...(after === undefined ? [`deleted file mode ${mode}`] : []),
      ...(hunks.length ? [before === undefined ? '--- /dev/null' : `--- a/${file}`, after === undefined ? '+++ /dev/null' : `+++ b/${file}`] : [])
    ].map(text => ({ cls: 'term-muted', text })).concat(hunks);
  }

  // "git show --stat": fayl nomi, o‘zgargan qatorlar soni va +/- grafigi
  function diffStat(before, after, files) {
    if (!files.length) return [];
    const rows = files.map(file => {
      const { ca, cb } = diffLines(splitLines(fileIn(before, file)), splitLines(fileIn(after, file)));
      return { file, add: cb.filter(Boolean).length, del: ca.filter(Boolean).length };
    });
    const max = Math.max(...rows.map(r => r.add + r.del));
    const nameWidth = Math.max(...rows.map(r => r.file.length));
    const digits = String(max).length;
    const bar = (sign, n) => sign.repeat(max > 40 ? Math.ceil((n * 40) / max) : n); // keng faylda grafik siqiladi
    const lines = rows.map(({ file, add, del }) => {
      const count = String(add + del).padStart(digits);
      return ` ${file.padEnd(nameWidth)} | ${count}${add + del ? ' ' : ''}${bar('+', add)}${bar('-', del)}`;
    });
    const added = rows.reduce((n, r) => n + r.add, 0);
    const deleted = rows.reduce((n, r) => n + r.del, 0);
    const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    let summary = ` ${count(files.length, 'file')} changed`;
    if (added || !deleted) summary += `, ${count(added, 'insertion')}(+)`;
    if (deleted || !added) summary += `, ${count(deleted, 'deletion')}(-)`;
    return [...lines, summary].map(text => ({ cls: '', text }));
  }

  // ---------- Yo‘l namunalari (git rm, clean, archive, describe --match va .gitignore) ----------

  const PATH_MAX = 4096; // bundan uzun yo‘l haqiqiy diskda bo‘lmaydi

  // "[...]" ichi -> (belgi) => bool, git wildmatch kabi: teskari oraliqdan ([z-a]) faqat birinchi belgi qoladi
  function charSet(body) {
    const negate = body[0] === '!' || body[0] === '^';
    const singles = new Set();
    const ranges = [];
    const chars = [...body.slice(negate ? 1 : 0).matchAll(/\\([^])|[^]/g)].map(([all, escaped]) => ({ char: escaped ?? all, dash: all === '-' }));
    let from = null;
    for (let i = 0; i < chars.length; i++) {
      const { char, dash } = chars[i];
      if (dash && from !== null && i + 1 < chars.length) {
        ranges.push([from, chars[++i].char]);
        from = null;
      } else {
        singles.add(char);
        from = char;
      }
    }
    return c => (singles.has(c) || ranges.some(([lo, hi]) => lo <= c && c <= hi)) !== negate;
  }

  // "*", "?", "[...]" namunasi -> (matn) => bool. RegExp emas: ko‘p "*" da ham qotib qolmaydi,
  // ish hajmi namuna × matn uzunligidan oshmaydi, budget esa butun buyruqni cheklaydi. pathname: "*" va "?" "/" dan o‘tmaydi (.gitignore, .gitattributes)
  function globMatcher(pattern, pathname, budget) {
    if (budget) charge(budget, pattern.length);
    const tokens = [];
    const tokenRe = /\*+|\?|\[(?:[!^]|(?![!^]))(?:\\[^]|[^\\])(?:\\[^]|[^\]\\])*\]|\\?[^]/g;
    const inPath = c => !pathname || c !== '/';
    let match;
    while ((match = tokenRe.exec(pattern))) {
      const [token] = match;
      if (token[0] === '*') {
        const next = pattern[tokenRe.lastIndex];
        // "**" faqat butun qism bo‘lsa "/" dan o‘tadi
        const deep = pathname && token.length > 1 && (match.index === 0 || pattern[match.index - 1] === '/') && (next === undefined || next === '/');
        if (deep && next === '/') {
          tokens.push({ dirs: true });
          tokenRe.lastIndex++;
        } else {
          tokens.push({ star: true, cross: deep || !pathname });
        }
      } else if (token === '?') {
        tokens.push({ test: inPath });
      } else if (token[0] === '[') {
        if (token.length === 1) return () => false; // yopilmagan "[": git da butun namuna hech narsaga mos kelmaydi
        const set = charSet(token.slice(1, -1));
        tokens.push({ test: c => inPath(c) && set(c) });
      } else {
        const literal = token[token.length - 1];
        tokens.push({ test: c => c === literal });
      }
    }
    const shortest = tokens.filter(t => t.test).length;
    const last = tokens[tokens.length - 1];
    return text => {
      if (budget) charge(budget, 10);
      else if (text.length > PATH_MAX) return false;
      // Arzon tekshiruvlar: juda qisqa matn yoki oxirgi belgisi mos kelmasa, hisoblab o‘tirmaydi
      if (text.length < shortest || (last?.test && !last.test(text[text.length - 1]))) return false;
      // at[j] — shu paytgacha o‘qilgan namuna matnning dastlabki j belgisiga mos keladi
      let at = new Uint8Array(text.length + 1);
      let next = new Uint8Array(text.length + 1);
      at[0] = 1;
      for (const token of tokens) {
        if (budget) charge(budget, text.length);
        let alive = 0;
        let earlier = 0;
        for (let j = 0; j <= text.length; j++) {
          if (token.test) next[j] = j > 0 && at[j - 1] && token.test(text[j - 1]) ? 1 : 0;
          else if (token.star) next[j] = at[j] || (j > 0 && next[j - 1] && (token.cross || text[j - 1] !== '/')) ? 1 : 0;
          else {
            next[j] = at[j] || (earlier && text[j - 1] === '/') ? 1 : 0;
            earlier = earlier || at[j];
          }
          alive |= next[j];
        }
        if (!alive) return false;
        [at, next] = [next, at];
      }
      return at[text.length] === 1;
    };
  }

  // Buyruqda yozilgan yo‘l: fayl, papka yoki namuna. Git pathspecida "*" va "?" "/" ga ham mos keladi.
  // Natija: 'path' (yo‘lning o‘zi yoki namuna), 'inside' (yozilgan papka ichida) yoki null
  function matchPath(spec, path, isDir = false) {
    const clean = spec.replace(/^(\.\/+)+/, '');
    const name = clean.replace(/\/+$/, '');
    if (name === '' || name === '.' || path.startsWith(`${name}/`)) return 'inside';
    if (clean !== name && !isDir) return null;
    if (path === name) return 'path';
    // Git papkani "papka/" deb solishtiradi: "m*" mix/ ga mos, "mi?" esa yo‘q
    return /[*?[\\]/.test(name) && globMatcher(name, false)(isDir ? `${path}/` : path) ? 'path' : null;
  }

  // "a/b/c.js" -> ['a', 'a/b']
  const parentDirs = path => path.split('/').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('/'));

  // .gitignore matni -> qoidalar. Oxirgi mos kelgan qoida g‘olib
  function parseIgnore(text) {
    const rules = [];
    text.split('\n').forEach((raw, index) => {
      const line = raw.replace(/\r$/, '').replace(/(\\ )? *$/, '$1');
      if (!line || line.startsWith('#')) return;
      const negate = line.startsWith('!');
      const body = negate ? line.slice(1) : line;
      const dirOnly = body.endsWith('/');
      const pattern = dirOnly ? body.slice(0, -1) : body;
      if (!pattern) return;
      const anchored = pattern.includes('/');
      rules.push({ negate, dirOnly, anchored, match: globMatcher(pattern.replace(/^\//, ''), true), line: index + 1, text: line });
    });
    return rules;
  }

  // ---------- git archive ----------

  const ARCHIVE_STEPS = 2e7; // bitta buyruqda namunalarni solishtirish qadamlari
  const ARCHIVE_FORMATS = ['tar', 'tgz', 'tar.gz', 'zip'];
  const ARCHIVE_HEADER = /^\[git archive\] format=(tar|tgz|tar\.gz|zip) commit=([0-9a-f]{7})$/;

  // .gitattributes matni -> faqat export-ignore haqidagi qoidalar. Oxirgi mos kelgani g‘olib
  function parseExportIgnore(text, budget) {
    const rules = [];
    for (const raw of text.replace(/^\uFEFF/, '').split('\n')) {
      const line = raw.replace(/^[ \t\r]+/, '');
      if (!line || line.startsWith('#') || line.startsWith('[attr]')) continue;
      const quoted = /^"((?:[^"\\]|\\.)*)"([^]*)$/.exec(line);
      const [, word, rest] = quoted || /^([^ \t\r]+)([^]*)$/.exec(line);
      const pattern = quoted ? word.replace(/\\(.)/g, '$1') : word;
      let set;
      let valid = !pattern.startsWith('!');
      for (const state of rest.split(/[ \t\r]+/).filter(Boolean)) {
        const name = state.replace(/^[-!]/, '').split('=')[0];
        if (!/^[A-Za-z0-9_.][-A-Za-z0-9_.]*$/.test(name)) valid = false;
        if (name === 'export-ignore') set = state === 'export-ignore';
      }
      if (!valid || set === undefined) continue;
      const dirOnly = pattern.endsWith('/');
      const body = dirOnly ? pattern.slice(0, -1) : pattern;
      if (body) rules.push({ set, dirOnly, anchored: body.includes('/'), match: globMatcher(body.replace(/^\//, ''), true, budget) });
    }
    return rules;
  }

  // "a/./b//../c" -> "a/c"; loyiha papkasidan tashqariga chiqsa null
  function cleanPath(path) {
    if (/^(\/|~(\/|$)|[a-z]:[/\\])/i.test(path)) return null;
    const parts = [];
    for (const part of path.split('/')) {
      if (part === '..' && !parts.length) return null;
      if (part === '..') parts.pop();
      else if (part && part !== '.') parts.push(part);
    }
    return parts.join('/');
  }

  // Buyruqni so‘zlarga ajratadi; qo‘shtirnoq tashqarisidagi ">", ">>" va "|" alohida operator bo‘ladi
  function shellSplit(input) {
    const words = [];
    let cur = '';
    let started = false;
    let quote = null;
    const flush = () => {
      if (started) words.push(cur);
      cur = '';
      started = false;
    };
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (quote) {
        if (ch === quote) quote = null;
        else cur += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        started = true;
      } else if (ch === ' ' || ch === '\t') {
        flush();
      } else if (ch === '>' || ch === '|') {
        flush();
        const double = input[i + 1] === ch;
        words.push({ op: double ? ch + ch : ch });
        if (double) i++;
      } else {
        cur += ch;
        started = true;
      }
    }
    flush();
    return words;
  }

  // tar opsiyalari ("tf", "-tzf x") -> { list, gzip, file } yoki null (simulyatorda yo‘q)
  function tarOptions(words) {
    const opts = { list: false, gzip: false, file: undefined };
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (word === '--list') opts.list = true;
      else if (word.startsWith('--file=')) opts.file = word.slice(7);
      else {
        const dashed = word.startsWith('-') && word.length > 1;
        if (!dashed && i) return null;
        const letters = dashed ? word.slice(1) : word;
        for (let k = 0; k < letters.length; k++) {
          if (letters[k] === 't') opts.list = true;
          else if (letters[k] === 'z') opts.gzip = true;
          else if (letters[k] === 'f' && dashed) {
            opts.file = letters.slice(k + 1) || words[++i];
            if (opts.file === undefined) return { ...opts, missing: true };
            break;
          } else if (letters[k] === 'f') {
            opts.file = words[++i];
            if (opts.file === undefined) return { ...opts, missing: true };
          } else if (letters[k] !== 'v') return null;
        }
      }
    }
    return opts;
  }

  const tarError = (...texts) => texts.map(text => ({ cls: 'term-err', text }));
  const NOT_TAR = ['tar: This does not look like a tar archive', 'tar: Exiting with failure status due to previous errors'];
  const NO_EXTRACT = [{ cls: 'term-err', text: 'Simulyatorda arxivni ochish (tar -x, unzip) va tar yaratish qo‘llab-quvvatlanmaydi. Faqat tarkibini ko‘rish mumkin: tar -tf <fayl> yoki unzip -l <fayl>.' }];

  // tar o‘qiyotgan arxiv: format va yozuvlar. piped — siqilganini tar o‘zi aniqlamaydi
  function tarListing(archive, gzip, piped) {
    const [header, ...entries] = archive.split('\n');
    const format = ARCHIVE_HEADER.exec(header)?.[1];
    const packed = format === 'tgz' || format === 'tar.gz';
    if (gzip && format && !packed) return tarError('gzip: stdin: not in gzip format', 'tar: Child returned status 1', 'tar: Error is not recoverable: exiting now');
    if (!format || format === 'zip') return tarError(...NOT_TAR);
    if (piped && packed && !gzip) return tarError('tar: Archive is compressed. Use -z option', 'tar: Error is not recoverable: exiting now');
    return entries.filter(Boolean).map(text => ({ cls: '', text }));
  }

  // ---------- git grep namunalari ----------
  // RegExp emas, NFA: exec sinxron, "(a+)+$" kabi namuna brauzerni qotirib qo‘ymasligi kerak.
  // Ish hajmi matn uzunligi × namuna uzunligidan oshmaydi, ustiga umumiy limit bor.

  const REGEX_SIZE = 2000; // NFA instruksiyalari
  const REGEX_STEPS = 1e7; // bitta buyruq uchun qadamlar
  const REGEX_DEPTH = 200; // ichma-ich qavslar

  const isWordChar = c => c !== undefined && /^[A-Za-z0-9_]$/.test(c);
  const spaceRe = /[ \t\n\r\f\v]/;
  const charClasses = {
    alpha: /\p{L}/u, digit: /[0-9]/, alnum: /[\p{L}0-9]/u, upper: /\p{Lu}/u, lower: /\p{Ll}/u, space: spaceRe,
    blank: /[ \t]/, punct: /[!-/:-@[-`{-~]/, cntrl: /[\x00-\x1f\x7f]/, print: /[^\x00-\x1f\x7f]/,
    graph: /[^\x00-\x20\x7f]/, xdigit: /[0-9A-Fa-f]/
  };
  const atWordStart = (s, i, from) => isWordChar(s[i]) && !(i > from && isWordChar(s[i - 1]));
  const atWordEnd = (s, i, from) => !isWordChar(s[i]) && i > from && isWordChar(s[i - 1]);
  const atBoundary = (s, i, from) => atWordStart(s, i, from) || atWordEnd(s, i, from);
  const assertions = {
    '^': (s, i, from) => i === 0 && from === 0,
    $: (s, i) => i === s.length,
    b: atBoundary,
    B: (s, i, from) => !atBoundary(s, i, from),
    '<': atWordStart,
    '>': atWordEnd,
    '`': (s, i, from) => i === from,
    "'": (s, i) => i === s.length
  };
  const shorthands = { w: isWordChar, s: c => spaceRe.test(c), d: c => /[0-9]/.test(c) };

  // Qimmat ish shu yerda hisoblanadi; limitdan oshsa buyruq to‘xtaydi
  const charge = (budget, steps) => {
    budget.steps -= steps;
    if (budget.steps < 0) throw { tooBig: true };
  };

  // type: 'F' (oddiy matn), 'G' (BRE), 'E' (ERE), 'P' (Perl). Natija — NFA dasturi.
  // Xato: { error } (git matni) yoki { unsupported }
  function compilePattern(pattern, type, icase, budget) {
    const src = Array.from(pattern);
    if (src.length > REGEX_SIZE) throw { tooBig: true };
    const perl = type === 'P';
    const bre = type === 'G';
    let at = 0;
    let groups = 0;
    const error = message => { throw { error: message }; };
    const unsupported = what => { throw { unsupported: what }; };
    const preceding = () => error(perl ? 'quantifier does not follow a repeatable item' : 'Invalid preceding regular expression');
    const variants = c => (icase ? [c, c.toLowerCase(), c.toUpperCase()] : [c]);
    // Har belgi uchun javob bir marta hisoblanadi: -i va uzun [...] qimmat
    const cached = (test, cost) => {
      const known = new Map();
      return c => {
        if (!known.has(c)) {
          charge(budget, cost);
          known.set(c, test(c));
        }
        return known.get(c);
      };
    };
    const literal = x => ({ c: icase ? cached(c => variants(c).some(v => variants(x).includes(v)), 10) : c => c === x });
    // BRE da "\(", "\|" — operator, ERE va Perl da "(", "|"
    const operator = ch => (bre ? src[at] === '\\' && src[at + 1] === ch : src[at] === ch);
    const eat = ch => operator(ch) && Boolean((at += bre ? 2 : 1));

    function escapeSet(ch) {
      const test = shorthands[ch.toLowerCase()];
      if (!test || (ch.toLowerCase() === 'd' && !perl)) return null;
      return ch === ch.toLowerCase() ? test : c => !test(c);
    }

    function bracket() {
      const negate = src[at] === '^';
      if (negate) at++;
      if (at >= src.length) error(perl ? 'missing terminating ] for character class' : 'Invalid regular expression');
      const tests = [];
      const exact = []; // Perl da -i [[:upper:]] ga ta’sir qilmaydi
      const one = () => {
        let c = src[at++];
        if (c === '[' && (src[at] === '.' || src[at] === '=') && src[at + 2] === src[at] && src[at + 3] === ']') {
          c = src[at + 1];
          at += 4;
        } else if (c === '\\' && perl) {
          if (at >= src.length) error('\\ at end of pattern');
          c = src[at++];
          if (escapeSet(c)) return escapeSet(c);
          if (/[A-Za-z0-9]/.test(c)) unsupported(`\\${c}`);
        }
        return c;
      };
      for (let first = true; ; first = false) {
        if (at >= src.length) error(perl ? 'missing terminating ] for character class' : 'Unmatched [ or [^');
        if (src[at] === ']' && !first) break;
        if (src[at] === '[') charge(budget, src.length - at);
        const rest = src[at] === '[' && ':.='.includes(src[at + 1] || ' ') ? src.slice(at).join('') : '';
        if (!perl && rest && rest.indexOf(`${rest[1]}]`, 2) < 0) error('Unmatched [ or [^');
        const named = /^\[:([^\]]*):\]/.exec(rest);
        if (named) {
          const re = charClasses[named[1]] || error(perl ? 'unknown POSIX class name' : 'Invalid character class name');
          (perl ? exact : tests).push(c => re.test(c));
          at += named[0].length;
          continue;
        }
        const lo = one();
        if (typeof lo === 'function') {
          tests.push(lo);
        } else if (src[at] === '-' && at + 1 < src.length && src[at + 1] !== ']') {
          at++;
          const hi = one();
          if (typeof hi !== 'string' || hi.codePointAt(0) < lo.codePointAt(0)) error(perl ? 'range out of order in character class' : 'Invalid range end');
          tests.push(c => c.codePointAt(0) >= lo.codePointAt(0) && c.codePointAt(0) <= hi.codePointAt(0));
        } else {
          tests.push(c => c === lo);
        }
      }
      at++;
      const inside = c => variants(c).some(v => tests.some(test => test(v))) || exact.some(test => test(c));
      return { c: cached(c => inside(c) !== negate, 10 + tests.length) };
    }

    function atom(first) {
      if (eat('(')) {
        if (perl && src[at] === '*') unsupported('(*...)');
        if (perl && src[at] === '?') {
          if (src[at + 1] !== ':') unsupported('(?...)');
          at += 2;
        }
        const node = alternation();
        if (!eat(')')) error(perl ? 'missing closing parenthesis' : 'Unmatched ( or \\(');
        groups++;
        return node;
      }
      const ch = src[at++];
      if (bre && first && ch === '*') return literal('*'); // boshidagi "*" — oddiy belgi, keyin takrorlanishi mumkin
      if (ch === '.') return { c: () => true };
      if (ch === '[') {
        if (perl && /^:[^\]\[]*:\]/.test(src.slice(at).join(''))) error('POSIX named classes are supported only within a class');
        return bracket();
      }
      // BRE da "^" faqat boshida, "$" faqat oxirida langar
      // BRE da "^^" va "\<^" ning ikkinchisi oddiy belgi
      if (ch === '^' && (!bre || at === 1 || (first && src[at - 3] === '\\' && '(|'.includes(src[at - 2])))) return { a: assertions['^'] };
      if (ch === '$' && (!bre || at === src.length || (src[at] === '\\' && (src[at + 1] === ')' || src[at + 1] === '|')))) return { a: assertions.$ };
      if (ch !== '\\') {
        if (!bre && (ch === '*' || ch === '+' || ch === '?' || (ch === '{' && (!perl || interval())))) preceding();
        return literal(ch);
      }
      if (at >= src.length) error(perl ? '\\ at end of pattern' : 'Trailing backslash');
      const next = src[at++];
      if (/[1-9]/.test(next)) {
        if (!perl && Number(next) > groups) error('Invalid back reference');
        unsupported(`\\${next}`);
      }
      const test = escapeSet(next);
      if (test) return { c: test };
      if (perl ? next === 'b' || next === 'B' : 'bB<>`\''.includes(next)) return { a: assertions[next] };
      if (perl && /[A-Za-z0-9]/.test(next)) {
        if ('AzZGQEKRXNpPhHvVx0cgkoutnrfae'.includes(next)) unsupported(`\\${next}`);
        error('unrecognized character follows \\');
      }
      if (bre && next === '{' && first) preceding();
      return literal(next);
    }

    // {n}, {n,}, {n,m}, {,m}. Perl da boshqa ko‘rinish — oddiy "{"
    function interval() {
      const close = bre ? '\\}' : '}';
      charge(budget, src.length - at);
      const rest = src.slice(at).join('');
      const found = /^(\d*)(,?)(\d*)/.exec(rest);
      if (!rest.startsWith(close, found[0].length) || !(found[1] || found[3])) {
        if (perl) return null;
        // ekranlangan "\}" (ERE) yopuvchi hisoblanmaydi
        error(rest.replace(bre ? /\\\\/g : /\\./g, '').includes(close) ? 'Invalid content of \\{\\}' : 'Unmatched \\{');
      }
      at += found[0].length + close.length;
      const min = Number(found[1]);
      const max = found[2] ? (found[3] ? Number(found[3]) : Infinity) : min;
      if (min > max) error(perl ? 'numbers out of order in {} quantifier' : 'Invalid content of \\{\\}');
      if (min > 32767 || (max !== Infinity && max > 32767)) error(perl ? 'number too big in {} quantifier' : 'Invalid content of \\{\\}');
      return [min, max];
    }

    function piece(first) {
      let node = atom(first);
      const anchor = Boolean(node.a);
      // BRE da langar ("^", "\<") takrorlanmaydi: undan keyingi "*", "\+", "\?" — oddiy belgi, "\{" esa xato
      if (bre && anchor) {
        if (operator('{')) preceding();
        return node;
      }
      let last = '';
      for (;;) {
        const start = at;
        let range = null;
        let kind = '';
        if (src[at] === '*') { at++; range = [0, Infinity]; kind = '*'; }
        else if (eat('+')) range = [1, Infinity];
        else if (eat('?')) range = [0, 1];
        else if (eat('{')) { if (anchor && !perl) preceding(); range = interval(); kind = '*'; }
        if (!range) { at = start; return node; }
        if (anchor) preceding();
        if ((bre && kind && last) || (perl && last)) preceding();
        let greedy = true;
        if (perl && src[at] === '?') { at++; greedy = false; }
        if (perl && src[at] === '+') unsupported('++');
        node = { rep: node, range, greedy };
        last = kind || '+';
      }
    }

    function sequence() {
      const items = [];
      let first = true;
      while (at < src.length && !operator('|') && !(operator(')') && (depth > 0 || bre || perl))) {
        const item = piece(first);
        items.push(item);
        first = bre && Boolean(item.a);
      }
      return { cat: items };
    }

    let depth = -1;
    function alternation() {
      if (++depth > REGEX_DEPTH) throw { tooBig: true };
      const branches = [sequence()];
      while (eat('|')) branches.push(sequence());
      depth--;
      return branches.length === 1 ? branches[0] : { alt: branches };
    }

    let tree;
    if (type === 'F') {
      tree = { cat: src.map(literal) };
    } else {
      if (perl && pattern.startsWith('(?i)')) { at = 4; icase = true; }
      if (pattern === '[') error(perl ? 'missing terminating ] for character class' : 'Invalid regular expression');
      tree = alternation();
      if (at < src.length) error(perl ? 'unmatched closing parenthesis' : 'Unmatched ( or \\(');
    }

    const prog = [];
    const push = ins => {
      if (prog.length >= REGEX_SIZE) throw { tooBig: true };
      prog.push(ins);
      return ins;
    };
    // Bo‘sh guruh instruksiya bermaydi, "(((){30000}){30000}){30000}" ni shu sanoq to‘xtatadi
    let work = 0;
    const emit = node => {
      if (++work > REGEX_SIZE * 10) throw { tooBig: true };
      charge(budget, 1);
      if (node.c) push({ c: node.c });
      else if (node.a) push({ a: node.a });
      else if (node.cat) node.cat.forEach(emit);
      else if (node.alt) {
        const ends = node.alt.map((branch, i) => {
          const split = i < node.alt.length - 1 && push({ x: prog.length + 1 });
          emit(branch);
          if (!split) return null;
          const jump = push({});
          split.y = prog.length;
          return jump;
        });
        ends.forEach(jump => { if (jump) jump.to = prog.length; });
      } else {
        const [min, max] = node.range;
        for (let i = 0; i < min; i++) emit(node.rep);
        const optional = () => {
          const split = push({});
          const body = prog.length;
          emit(node.rep);
          return end => Object.assign(split, node.greedy ? { x: body, y: end } : { x: end, y: body });
        };
        if (max === Infinity) {
          const loop = prog.length;
          const close = optional();
          push({ to: loop });
          close(prog.length);
        } else {
          Array.from({ length: max - min }, optional).forEach(close => close(prog.length));
        }
      }
    };
    emit(tree);
    push({ match: true });
    prog.seen = new Int32Array(prog.length); // findMatch har chaqirilganda qayta ajratilmasin
    prog.gen = 0;
    return prog;
  }

  // s[from..] ichidagi birinchi moslik: [boshi, oxiri] yoki null. POSIX — eng chap va eng uzun,
  // Perl — eng chap va birinchi ustuvor variant. budget.steps — qolgan qadamlar
  function findMatch(prog, s, from, longest, budget) {
    const { seen } = prog;
    let gen = ++prog.gen;
    let list = [];
    let best = null;
    const add = (into, pc, start, pos) => {
      if (seen[pc] === gen) return;
      seen[pc] = gen;
      charge(budget, 1);
      const ins = prog[pc];
      if (ins.x !== undefined) { add(into, ins.x, start, pos); add(into, ins.y, start, pos); }
      else if (ins.to !== undefined) add(into, ins.to, start, pos);
      else if (ins.a) { if (ins.a(s, pos, from)) add(into, pc + 1, start, pos); }
      else into.push(pc, start);
    };
    for (let pos = from; pos <= s.length; pos++) {
      charge(budget, 1);
      if (!best) add(list, 0, pos, pos);
      else if (!list.length) break;
      const next = [];
      gen = ++prog.gen;
      for (let i = 0; i < list.length; i += 2) {
        const ins = prog[list[i]];
        const start = list[i + 1];
        if (ins.match) {
          if (!longest) { best = [start, pos]; break; }
          if (!best || start < best[0] || (start === best[0] && pos > best[1])) best = [start, pos];
        } else if (pos < s.length && !(longest && best && start > best[0]) && ins.c(s[pos])) {
          add(next, list[i] + 1, start, pos + 1);
        }
      }
      list = next;
    }
    return best;
  }

  class GitSimulator {
    constructor() {
      this.reset();
    }

    reset() {
      this.counter = 1;
      const rootId = genHash(this.counter++);
      this.initialized = true;
      this.folder = 'loyiha';
      this.repos = new Map([[this.folder, null]]); // papka -> holat; joriy papkaning holati shu obyektning o‘zida
      this.worktrees = [{ folder: this.folder, locked: null }]; // birinchisi asosiy; locked — git worktree lock sababi ('' ham bo‘ladi)
      this.head = 'main'; // branch name or commit id if detached
      this.detached = false;
      this.branches = { main: rootId };
      this.branchColors = { main: BRANCH_COLORS[0] };
      this.tags = {};
      this.annotated = new Map(); // annotated taglar: nom -> { name, message, order, after }
      this.files = { 'README.md': '# Loyiha\nGitMaster UZ simulyatori' };
      this.committedFiles = { 'README.md': '# Loyiha\nGitMaster UZ simulyatori' };
      this.staged = new Set();
      this.removed = new Set(); // staged ning qismi: indexdan olib tashlangan, HEAD da bor fayllar (diskda untracked bo‘lib qolishi mumkin)
      this.linkIndex = new Map(); // indexga qo‘shilgan gitlinklar: submodule keyin surilsa ham, commitga shu qiymat yoziladi
      this.submodules = new Map(); // git submodule init yozgan sozlama: nom -> url
      this.modules = new Map(); // .git/modules: ishchi papkasi olib tashlangan submodulelar, nom -> holat
      this.module = null; // shu repozitoriy submodule bo‘lsa, uning nomi
      this.stashes = [];
      this.stashCount = 0;
      this.notes = new Map(); // notes reflari: ref -> Map(commit id -> matn)
      this.noteBlobs = new Map(); // blob id -> matn (git notes add -C)
      this.op = null; // conflict sabab to‘xtagan amal: { type: 'merge' | 'revert' | 'rebase' | 'cherry-pick', conflicts, ... }
      this.revertN = null; // conflictsiz "revert -n" holati (git dagi REVERT_HEAD): { id, message, head, written }
      this.bisect = null; // { orig, bad, good, skip, expected, log } — git bisect davom etayotgan bo‘lsa
      this.reflog = [
        { head: rootId, action: 'commit (initial): chore: loyiha yaratildi' }
      ];
      this.commits = [
        {
          id: rootId,
          message: 'chore: loyiha yaratildi',
          parents: [],
          branch: 'main',
          lane: 0,
          snapshot: { ...this.committedFiles },
          time: now(),
          author: 'Siz'
        }
      ];
      // Serverlar barcha papkalar uchun umumiy. Undagi yangi commitlar fetch qilinmaguncha this.commits ga tushmaydi
      this.remotes = { origin: 'github.com:loyiha/app' };
      this.servers = new Map([
        [this.serverKey(this.remotes.origin), { head: 'main', branches: { main: rootId }, tags: {}, annotated: new Map(), commits: [...this.commits] }]
      ]);
      this.tracking = { 'origin/main': rootId };
      this.trackingLog = { 'origin/main': [rootId] }; // tracking ref turgan joylar (pull --rebase uchun)
      this.upstream = { main: { remote: 'origin', branch: 'main' } };
      this.history = [];
    }

    // origin serveri; commits — faqat lokalda hali yo‘qlari
    get remote() {
      const server = this.serverOf('origin');
      if (!server) return null;
      const { branches, tags } = server;
      const known = new Set(this.commits.map(c => c.id));
      return { url: this.remotes.origin, branches, tags, commits: server.commits.filter(c => !known.has(c.id)) };
    }

    getHeadCommitId() {
      return this.detached ? this.head : this.branches[this.head];
    }

    getCommit(id) {
      return this.commits.find(c => c.id === id || c.id.startsWith(id));
    }

    getBranchColor(name) {
      if (!Object.hasOwn(this.branchColors, name)) {
        const idx = Object.keys(this.branchColors).length % BRANCH_COLORS.length;
        this.branchColors[name] = BRANCH_COLORS[idx];
      }
      return this.branchColors[name];
    }

    getModifiedFiles(withIgnored = false) {
      const mods = [];
      const ignoredBy = this.ignoreMatcher();
      const allKeys = new Set([...Object.keys(this.files), ...Object.keys(this.committedFiles)]);
      for (const f of allKeys) {
        if (!(f in this.committedFiles) || (this.removed.has(f) && f in this.files)) {
          if (!withIgnored && !this.isTracked(f) && ignoredBy(f)) continue;
          mods.push({ file: f, status: 'untracked' });
        } else if (this.files[f] !== this.committedFiles[f] || (this.linkIndex.has(f) && this.files[f] !== this.linkIndex.get(f))) {
          mods.push({ file: f, status: 'modified' });
        }
      }
      return mods;
    }

    // Stage qilinmagan o‘zgarishlar. "git rm --cached" dan keyin diskda qolgan fayl ham shu yerda (untracked)
    unstagedChanges() {
      const mods = this.getModifiedFiles().filter(m => !this.staged.has(m.file) || (m.status === 'untracked' && this.removed.has(m.file)));
      const links = this.linkFiles();
      if (!links.length) return mods;
      return [
        ...mods.filter(m => m.status === 'untracked' || !links.includes(m.file)),
        ...links.filter(f => this.isTracked(f)).map(file => ({ file, status: 'modified', notes: this.linkNotes(file) })).filter(m => m.notes.length)
      ];
    }

    exec(rawInput) {
      const input = rawInput.trim();
      if (!input) return { lines: [] };
      this.history.push(input);
      const before = { folder: this.folder, committed: this.committedFiles, tracked: this.linkFiles().filter(f => this.isTracked(f)) };
      const res = this.run(input);
      this.syncLinks();
      res.lines.push(...this.linkHints(input, before));
      return res;
    }

    // Bitta buyruqni joriy papkada bajaradi ("git submodule foreach" ham shuni chaqiradi)
    run(input) {
      // Clear command handled specially
      if (input === 'clear') return { clear: true, lines: [] };

      if (input === 'help') {
        return {
          lines: [
            { cls: 'term-ok', text: 'Mavjud buyruqlar:' },
            { cls: 'term-muted', text: '  touch <fayl>               — yangi fayl yaratish' },
            { cls: 'term-muted', text: '  echo "matn" > <fayl>       — faylga yozish/o‘zgartirish' },
            { cls: 'term-muted', text: '  ls                         — papkadagi fayllar' },
            { cls: 'term-muted', text: '  cd <papka>                 — boshqa repozitoriyga o‘tish (git clone dan keyin)' },
            { cls: 'term-muted', text: '  git status                 — holatni ko‘rish' },
            { cls: 'term-muted', text: '  git add . | <fayl>         — stagingga qo‘shish' },
            { cls: 'term-muted', text: '  git diff [--staged]        — o‘zgarishlar farqini ko‘rish' },
            { cls: 'term-muted', text: '  git restore [--staged] <f> — o‘zgarish/stagingni bekor qilish' },
            { cls: 'term-muted', text: '  git rm [--cached] [-r] [-f] [-n] <f> — faylni o‘chirish / faqat kuzatuvdan chiqarish' },
            { cls: 'term-muted', text: '  git clean -n | -f [-d] [-x|-X] — untracked fayllarni ko‘rish / o‘chirish' },
            { cls: 'term-muted', text: '  git check-ignore [-v] <f>  — fayl ignore qilinganmi, qaysi qoida sabab' },
            { cls: 'term-muted', text: '  git commit -m "xabar"      — commit yaratish' },
            { cls: 'term-muted', text: '  git commit -am "xabar"     — kuzatuvdagi o‘zgarishlarni stage qilib commit' },
            { cls: 'term-muted', text: '  git commit --amend -m | --no-edit — oxirgi commitni qayta yozish' },
            { cls: 'term-muted', text: '  git branch [nom [hash] | -d nom] — branch ro‘yxati / yaratish / o‘chirish' },
            { cls: 'term-muted', text: '  git branch -r | -a         — remote dagi / barcha branchlar' },
            { cls: 'term-muted', text: '  git switch [-c] <branch> [hash]   — branchga o‘tish / yangi ochish' },
            { cls: 'term-muted', text: '  git checkout [-b] <branch> [hash] — branchga o‘tish / yangi ochish' },
            { cls: 'term-muted', text: '  git worktree add [-b <yangi>] ../<papka> [<branch>] — branchni alohida papkada ochish' },
            { cls: 'term-muted', text: '  git worktree list | remove <papka> | move | lock | unlock' },
            { cls: 'term-muted', text: '  git merge [--no-ff] <br>   — branchni merge qilish' },
            { cls: 'term-muted', text: '  git merge|rebase|revert|cherry-pick --continue|--abort — conflictdan keyin davom / bekor' },
            { cls: 'term-muted', text: '  git rebase <asos> [branch] — joriy (yoki ko‘rsatilgan) branchni asos ustiga ko‘chirish' },
            { cls: 'term-muted', text: '  git stash [pop|list]       — vaqtincha saqlash' },
            { cls: 'term-muted', text: '  git reset --soft|--mixed|--hard <HEAD~n|hash|branch>' },
            { cls: 'term-muted', text: '  git revert [-m 1] <hash>   — commitni teskari qilish' },
            { cls: 'term-muted', text: '  git revert -n <hash>...    — teskari o‘zgarishni faqat stage qilish (commit qilmaydi)' },
            { cls: 'term-muted', text: '  git cherry-pick [-n] <hash> — commitni joriy branchga ko‘chirish' },
            { cls: 'term-muted', text: '  git bisect start|good|bad|skip|run|log|reset — bug keltirgan commitni topish' },
            { cls: 'term-muted', text: '  git tag [-d] <nom> [hash]  — tag qo‘yish / o‘chirish' },
            { cls: 'term-muted', text: '  git describe [--tags|--all] [--long] [--dirty] [--always] [rev] — eng yaqin tag bo‘yicha nom' },
            { cls: 'term-muted', text: '  git describe --contains <rev> — commit qaysi tag (versiya) ichiga kirgan' },
            { cls: 'term-muted', text: '  git notes [list] | add [-f] -m "matn" [rev] | append | show | copy | remove — commitga izoh' },
            { cls: 'term-muted', text: '  git notes --ref=<nom> ... | git log --notes=<nom> — alohida notes ref' },
            { cls: 'term-muted', text: '  teammate [fayl] ["matn"] [--branch nom] — hamkasb nomidan origin ga commit (Git buyrug‘i emas)' },
            { cls: 'term-muted', text: '  git clone [-b branch] [-o remote] <url> [papka] — serverdan yangi nusxa olish' },
            { cls: 'term-muted', text: '  git clone --recurse-submodules <url> — submodulelari bilan birga clone qilish' },
            { cls: 'term-muted', text: '  git submodule add [-b branch] <url> [yo‘l] — boshqa repozitoriyni loyiha ichiga ulash' },
            { cls: 'term-muted', text: '  git submodule [status] | init | update [--init] [--remote] [--recursive] | sync' },
            { cls: 'term-muted', text: '  git submodule foreach \'<buyruq>\' | deinit [-f] <yo‘l>' },
            { cls: 'term-muted', text: '  git remote [-v] | add <nom> <url> | remove <nom> | rename <eski> <yangi>' },
            { cls: 'term-muted', text: '  git remote show|prune|get-url <nom> | set-url <nom> <url>' },
            { cls: 'term-muted', text: '  git fetch [remote] [branch] [--prune] [--all] — serverdagi yangiliklarni olish' },
            { cls: 'term-muted', text: '  git pull [--rebase|--no-rebase|--ff-only] — fetch + joriy branchga qo‘shish' },
            { cls: 'term-muted', text: '  git push [-u] [remote] [branch] — commitlarni serverga yuborish' },
            { cls: 'term-muted', text: '  git push --force-with-lease | --delete <branch> | --tags' },
            { cls: 'term-muted', text: '  git log [--oneline] [A..B] — tarixni ko‘rish' },
            { cls: 'term-muted', text: '  git show [--stat|--name-only|--oneline|-s] [rev|rev:fayl] [-- fayl] — commitni ko‘rish' },
            { cls: 'term-muted', text: '  git blame [-L a,b] [-w] [rev] <fayl> — har bir qatorni kim va qaysi commitda yozgan' },
            { cls: 'term-muted', text: '  git grep [-n|-i|-w|-l|-c] <namuna> [rev] [-- fayl] — fayllar ichidan qidirish' },
            { cls: 'term-muted', text: '  git archive [--prefix=p/] [-o <fayl>] <rev> [yo‘l] — loyihadan arxiv (zip/tar) yasash' },
            { cls: 'term-muted', text: '  tar -tf <fayl> | unzip -l <fayl> — arxiv tarkibini ko‘rish (Git buyrug‘i emas)' },
            { cls: 'term-muted', text: '  git reflog                 — HEAD tarixini ko‘rish' },
            { cls: 'term-muted', text: '  clear                      — terminalni tozalash' }
          ]
        };
      }

      // ls
      if (input === 'ls') {
        const names = Object.keys(this.files).sort()
          .map(f => (linkId(this.files[f]) ? `${f}/ (submodule${this.isPopulated(f) ? '' : ', bo‘sh'})` : f));
        return { lines: [{ cls: '', text: names.join('   ') || '(bo‘sh)' }] };
      }

      // touch <file>
      const touchMatch = input.match(/^touch\s+([^\s]+)$/);
      if (touchMatch) {
        const file = touchMatch[1];
        const { error, files, name } = this.writeTarget(file);
        if (error) return { lines: error };
        if (!(name in files)) {
          files[name] = `// ${name}\n`;
        } else {
          files[name] += `// updated\n`;
        }
        return { lines: [{ cls: 'term-ok', text: `Fayl tayyor: ${file}` }] };
      }

      // echo "..." > file
      const echoMatch = input.match(/^echo\s+["']?(.+?)["']?\s*>>?\s*([^\s]+)$/);
      if (echoMatch) {
        const content = echoMatch[1];
        const file = echoMatch[2];
        const append = input.includes('>>');
        const { error, files, name } = this.writeTarget(file);
        if (error) return { lines: error };
        files[name] = append && files[name] ? `${files[name].replace(/\n$/, '')}\n${content}` : content;
        return { lines: [{ cls: 'term-ok', text: `"${content}" → ${file} ga yozildi` }] };
      }

      if (/^cd(\s|$)/.test(input)) {
        return { lines: this.changeFolder(this.tokenize(input).slice(1)) };
      }

      if (/^teammate(\s|$)/.test(input)) {
        return { lines: this.teammateCommit(this.tokenize(input).slice(1)) };
      }

      if (/^(tar|unzip)(\s|$)/.test(input)) return { lines: this.listArchive(shellSplit(input)) };

      if (!input.startsWith('git')) {
        return {
          lines: [{ cls: 'term-err', text: `Noma’lum buyruq: "${input}". Yordam uchun "help" yozing.` }]
        };
      }

      const args = this.tokenize(input.slice(3).trim());
      const sub = args[0];

      if (!sub) return { lines: [{ cls: 'term-muted', text: 'git buyrug‘ini kiriting (masalan: git status)' }] };

      const blocked = this.checkPausedOp(sub, args);
      if (blocked) return { lines: blocked };

      switch (sub) {
        case 'init':
          return { lines: [{ cls: 'term-ok', text: `Reinitialized existing Git repository in /${this.folder}/.git/` }] };

        case 'status': {
          const lines = [{ cls: '', text: `On branch ${this.detached ? `(HEAD detached at ${this.head.slice(0, 7)})` : this.head}` }];
          const stagedList = [...this.staged];
          lines.push(...this.upstreamStatus());
          const conflicts = this.op ? [...this.op.conflicts] : [];
          const mods = this.unstagedChanges().filter(m => !conflicts.includes(m.file));

          if (this.bisect) {
            lines.push({ cls: 'term-warn', text: `You are currently bisecting, started from ${this.bisect.orig.detached ? '' : 'branch '}'${this.bisect.orig.head}'.` });
            lines.push({ cls: 'term-muted', text: '  (tugatish: git bisect reset)' });
          }
          if (this.revertN) {
            lines.push({ cls: 'term-warn', text: `You are currently reverting commit ${this.revertN.id}.` });
            lines.push({ cls: 'term-muted', text: '  (tugatish: git commit -m "xabar" yoki git revert --continue; bekor qilish: git revert --abort)' });
          }
          if (this.op) {
            lines.push(conflicts.length
              ? { cls: 'term-warn', text: `You have unmerged paths (${this.op.type}).` }
              : { cls: 'term-warn', text: `All conflicts fixed: git ${this.op.type} --continue` });
          }
          if (conflicts.length) {
            lines.push({ cls: 'term-err', text: 'Unmerged paths:' });
            conflicts.forEach(f => lines.push({ cls: 'term-err', text: `    both modified: ${f}` }));
          }

          if (stagedList.length) {
            lines.push({ cls: 'term-ok', text: 'Changes to be committed:' });
            stagedList.forEach(f => lines.push({ cls: 'term-ok', text: `    ${this.isStagedDeletion(f) ? 'deleted: ' : 'staged:  '} ${f}` }));
          }
          const modified = mods.filter(m => m.status === 'modified');
          const untracked = mods.filter(m => m.status === 'untracked');
          if (modified.length) {
            lines.push({ cls: 'term-warn', text: 'Changes not staged for commit:' });
            modified.forEach(m => lines.push({ cls: 'term-warn', text: `    ${Object.hasOwn(this.files, m.file) ? 'modified:' : 'deleted: '} ${m.file}${m.notes ? ` (${m.notes.join(', ')})` : ''}` }));
          }
          if (untracked.length) {
            lines.push({ cls: 'term-err', text: 'Untracked files:' });
            untracked.forEach(m => lines.push({ cls: 'term-err', text: `    ${m.file}${linkId(this.files[m.file]) ? '/' : ''}` }));
          }
          if (!stagedList.length && !mods.length && !this.op) {
            lines.push({ cls: 'term-muted', text: 'nothing to commit, working tree clean' });
          }
          return { lines };
        }

        case 'add': {
          const isForce = a => a === '-f' || a === '--force';
          const force = args.some(isForce);
          const target = this.linkPath(args.slice(1).find(a => !isForce(a)));
          if (!target) return { lines: [{ cls: 'term-err', text: 'Xato: fayl nomi yoki "." kiriting.' }] };
          const empty = this.op && [...this.op.conflicts].find(f => linkId(fileIn(this.files, f)) && !this.isPopulated(f));
          if (empty && ['.', '-A', empty].includes(target)) {
            return {
              lines: [
                { cls: 'term-err', text: `error: '${empty}' does not have a commit checked out` },
                { cls: 'term-err', text: 'fatal: updating files failed' },
                { cls: 'term-muted', text: `Submodule papkasi bo‘sh. Bekor qiling (git ${this.op.type} --abort), "git submodule update --init" qilib qaytadan urinib ko‘ring.` }
              ]
            };
          }
          if (target === '.' || target === '-A') {
            const mods = this.getModifiedFiles(force);
            const embedded = mods.filter(m => m.status === 'untracked' && linkId(this.files[m.file]) && !this.moduleAt(m.file));
            const resolved = this.op ? this.op.conflicts.size : 0;
            if (this.op) this.op.conflicts.clear();
            if (!mods.length && resolved) return { lines: [{ cls: 'term-ok', text: `${resolved} ta conflict hal qilindi deb belgilandi.` }] };
            if (!mods.length) return { lines: [{ cls: 'term-muted', text: 'Stage qilinadigan yangi o‘zgarish yo‘q.' }] };
            mods.forEach(m => this.stageFile(m.file));
            return { lines: [...embedded.flatMap(m => this.embeddedWarning(m.file)), { cls: 'term-ok', text: `${mods.length} ta fayl stagingga qo‘shildi.` }] };
          }
          const inside = this.outerLink(target);
          if (inside) return { lines: this.insideSubmoduleError(target, inside) };
          const tracked = this.isTracked(target);
          if (!Object.hasOwn(this.files, target) && !tracked) {
            return { lines: [{ cls: 'term-err', text: `fatal: pathspec '${target}' did not match any files` }] };
          }
          const ignored = !tracked && !force && this.ignoreMatcher()(target);
          if (ignored) {
            return {
              lines: [
                { cls: 'term-err', text: 'The following paths are ignored by one of your .gitignore files:' },
                { cls: 'term-err', text: ignored },
                { cls: 'term-muted', text: 'hint: Use -f if you really want to add them.' },
                { cls: 'term-muted', text: `Baribir qo‘shish: git add -f ${target}` }
              ]
            };
          }
          const wasConflict = this.op && this.op.conflicts.delete(target);
          if (wasConflict && this.files[target] === this.committedFiles[target]) {
            return { lines: [{ cls: 'term-ok', text: `Conflict hal qilindi: ${target}` }] };
          }
          const warning = !tracked && linkId(this.files[target]) && !this.moduleAt(target) ? this.embeddedWarning(target) : [];
          this.stageFile(target);
          if (this.files[target] === this.committedFiles[target]) {
            if (linkId(this.files[target]) && this.linkNotes(target).length) {
              return {
                lines: [
                  { cls: 'term-muted', text: `O‘zgarish yo‘q: ${target} — submodule, bu yerda faqat uning commiti stage qilinadi.` },
                  { cls: 'term-muted', text: `Avval ichida commit qiling: cd ${this.quoteFolder(target)} → git add . → git commit → cd ${this.wayBack(target)}` }
                ]
              };
            }
            return { lines: [{ cls: 'term-muted', text: tracked ? `O‘zgarish yo‘q: ${target}` : `Yana kuzatuvda, HEAD dan farqi yo‘q: ${target}` }] };
          }
          return { lines: [...warning, { cls: 'term-ok', text: `Staged: ${target}` }] };
        }

        case 'diff': {
          const isStaged = args.includes('--staged') || args.includes('--cached');
          const deletion = f => [
            { cls: 'term-muted', text: 'deleted file mode 100644' },
            { cls: 'term-err', text: `- ${String(this.committedFiles[f] || '').split('\n')[0]}` }
          ];
          if (isStaged) {
            if (!this.staged.size) return { lines: [{ cls: 'term-muted', text: '(staged o‘zgarishlar yo‘q)' }] };
            const lines = [];
            this.staged.forEach(f => {
              lines.push({ cls: 'term-ok', text: `diff --git a/${f} b/${f}` });
              if (this.isStagedDeletion(f)) lines.push(...deletion(f));
              else if (linkId(this.indexValue(f))) lines.push(...this.linkDiff(this.committedFiles[f], this.indexValue(f)));
              else lines.push({ cls: 'term-ok', text: `+ ${String(this.files[f] || '').split('\n')[0]}` });
            });
            return { lines };
          }
          // Git kabi: submodulega faqat untracked fayl qo‘shilgan bo‘lsa, diff uni ko‘rsatmaydi
          const mods = this.unstagedChanges().filter(m => !m.notes || m.notes.some(note => note !== 'untracked content'));
          if (!mods.length) return { lines: [{ cls: 'term-muted', text: '(unstaged o‘zgarishlar yo‘q)' }] };
          const lines = [];
          mods.forEach(m => {
            const gone = !Object.hasOwn(this.files, m.file);
            lines.push({ cls: 'term-warn', text: `diff --git a/${m.file} b/${m.file} (${gone ? 'deleted' : m.status})` });
            if (gone) lines.push(...deletion(m.file));
            else if (m.notes) lines.push(...this.linkDiff(this.indexValue(m.file), this.files[m.file], m.notes.includes('modified content')));
            else lines.push({ cls: 'term-ok', text: `+ ${String(this.files[m.file] || '').split('\n')[0]}` });
          });
          return { lines };
        }

        case 'restore': {
          const unstage = args.includes('--staged');
          const target = this.linkPath(args.find((a, i) => i > 0 && !a.startsWith('-')));
          if (!target) return { lines: [{ cls: 'term-err', text: 'Fayl nomini kiriting: git restore <fayl>' }] };
          if (unstage) {
            if (!this.staged.has(target)) {
              return { lines: [{ cls: 'term-muted', text: `'${target}' stagingda emas.` }] };
            }
            this.unstageFile(target);
            return { lines: [{ cls: 'term-ok', text: `Unstaged: ${target}` }] };
          }
          if (this.op && this.op.conflicts.has(target)) {
            return { lines: [{ cls: 'term-err', text: `error: path '${target}' is unmerged` }] };
          }
          if (this.removed.has(target)) {
            return {
              lines: [
                { cls: 'term-err', text: `error: pathspec '${target}' did not match any file(s) known to git` },
                { cls: 'term-muted', text: `Fayl indexdan olib tashlangan. Avval: git restore --staged ${target}` }
              ]
            };
          }
          if (linkId(this.indexValue(target))) {
            this.files[target] ??= this.indexValue(target);
            return { lines: [{ cls: 'term-muted', text: `${target} — submodule, "git restore" uning ichiga tegmaydi. Yozilgan commitga qaytarish: git submodule update ${target}` }] };
          }
          if (target in this.committedFiles) {
            this.files[target] = this.committedFiles[target];
            this.staged.delete(target);
            return { lines: [{ cls: 'term-ok', text: `Restored: ${target}` }] };
          }
          return { lines: [{ cls: 'term-err', text: `error: pathspec '${target}' did not match any committed file` }] };
        }

        case 'rm':
          return { lines: this.rmCommand(args.slice(1)) };

        case 'clean':
          return { lines: this.cleanCommand(args.slice(1)) };

        case 'check-ignore':
          return { lines: this.checkIgnoreCommand(args.slice(1)) };

        case 'commit': {
          const words = this.tokenize(input.slice(3).trim(), true).slice(1);
          // --amend, -a (-am) va -mxabar alohida o‘qiladi. -m dan keyingi so‘z bayroq emas, xabar
          let isMessage = false;
          const special = words.some(word => {
            const skip = isMessage;
            isMessage = !skip && /^-[a-z]*m$/.test(word);
            return !skip && /^(--amend|--all|-[a-ln-z]*a[a-ln-z]*|-a+m.*|-m.+)$/.test(word);
          });
          if (special) return { lines: this.commitWithFlags(words) };
          const mIdx = args.indexOf('-m');
          const msg = mIdx !== -1 ? args[mIdx + 1] : (this.revertN?.message ?? (this.op ? this.op.message : null));
          if (!msg) {
            return { lines: [{ cls: 'term-err', text: 'Xabar kiriting: git commit -m "feat: ..."' }] };
          }
          if (this.op && this.op.conflicts.size) return { lines: this.unmergedError() };
          const isMerge = this.op && this.op.type === 'merge';
          if (this.staged.size === 0 && !isMerge && !args.includes('--allow-empty')) {
            return { lines: [{ cls: 'term-warn', text: 'Hech narsa stage qilinmagan. Avval "git add ." qiling.' }] };
          }
          if (this.op && this.op.type === 'rebase') {
            this.op.remote = false; // --continue emas, foydalanuvchining o‘z commiti
            this.op.author = null;
          }
          return { lines: [this.commitStaged(msg)] };
        }

        case 'branch': {
          const remoteRefs = Object.keys(this.tracking).sort();
          if (args[1] === '-r') return { lines: remoteRefs.map(r => ({ cls: 'term-muted', text: `  ${r}` })) };
          if (args.length === 1 || args[1] === '-a' || args[1] === '-l') {
            const elsewhere = new Set(this.linkedStates().filter(s => s.folder !== this.folder && !s.detached).map(s => s.head));
            const lines = Object.keys(this.branches).map(b => {
              if (b === this.head && !this.detached) return { cls: 'term-ok', text: `* ${b}` };
              return elsewhere.has(b) ? { cls: 'term-warn', text: `+ ${b}` } : { cls: '', text: `  ${b}` };
            });
            if (args[1] === '-a') lines.push(...remoteRefs.map(r => ({ cls: 'term-muted', text: `  remotes/${r}` })));
            return { lines };
          }
          if (args[1] === '-d' || args[1] === '-D') {
            const target = args[2];
            if (!target || !Object.hasOwn(this.branches, target)) {
              return { lines: [{ cls: 'term-err', text: `error: branch '${target}' not found.` }] };
            }
            if (target === this.head && !this.detached) {
              return { lines: [{ cls: 'term-err', text: `error: Cannot delete branch '${target}' checked out.` }] };
            }
            const usedBy = this.op && this.op.branch === target ? 'rebase'
              : this.bisect && !this.bisect.orig.detached && this.bisect.orig.head === target ? 'bisect' : null;
            if (usedBy) {
              return { lines: [{ cls: 'term-err', text: `error: Cannot delete branch '${target}': ${usedBy} davom etmoqda.` }] };
            }
            const holder = this.branchHolder(target);
            if (holder) {
              return {
                lines: [{ cls: 'term-err', text: `error: cannot delete branch '${target}' used by worktree at '~/${holder.folder}'${holder.bisecting ? ' for bisect' : ''}` }]
              };
            }
            delete this.branches[target];
            delete this.upstream[target];
            return { lines: [{ cls: 'term-warn', text: `Deleted branch ${target}.` }] };
          }
          const name = args[1];
          if (Object.hasOwn(this.branches, name)) {
            return { lines: [{ cls: 'term-err', text: `fatal: A branch named '${name}' already exists.` }] };
          }
          if (name.startsWith('-')) {
            return { lines: [{ cls: 'term-err', text: `error: simulyatorda "git branch ${name}" opsiyasi qo‘llab-quvvatlanmaydi.` }] };
          }
          if (!this.isRefName(name)) return { lines: [{ cls: 'term-err', text: `fatal: '${name}' is not a valid branch name` }] };
          const start = this.resolveRev(args[2] || 'HEAD');
          if (!start) return { lines: [{ cls: 'term-err', text: `fatal: not a valid object name: '${args[2]}'` }] };
          const linked = this.createBranch(name, start, args[2]);
          return { lines: [...linked, { cls: 'term-ok', text: `Yangi branch yaratildi: ${name}` }] };
        }

        case 'switch':
        case 'checkout': {
          if (args.includes('--ignore-other-worktrees')) return { lines: this.unsupportedOption(sub, '--ignore-other-worktrees') };
          const isCreate = args[1] === '-c' || args[1] === '-b';
          let target = isCreate ? args[2] : args[1];
          if (!target) return { lines: [{ cls: 'term-err', text: 'Branch nomini kiriting.' }] };

          if (isCreate) {
            if (Object.hasOwn(this.branches, target)) {
              return { lines: [{ cls: 'term-err', text: `fatal: A branch named '${target}' already exists.` }] };
            }
            if (!this.isRefName(target)) return { lines: [{ cls: 'term-err', text: `fatal: '${target}' is not a valid branch name` }] };
            const start = this.resolveRev(args[3] || 'HEAD');
            if (!start) {
              return {
                lines: [{
                  cls: 'term-err',
                  text: sub === 'switch'
                    ? `fatal: invalid reference: ${args[3]}`
                    : `fatal: '${args[3]}' is not a commit and a branch '${target}' cannot be created from it`
                }]
              };
            }
            const dirty = this.findOverwritten(start.snapshot);
            if (dirty.length) return { lines: this.overwriteError('checkout', dirty) };
            this.moveTree(start.snapshot);
            const linked = this.createBranch(target, start, args[3]);
            this.head = target;
            this.detached = false;
            this.revertN = null; // git kabi: checkout revert -n holatini yopadi
            this.reflog.unshift({ head: start.id, action: `checkout: moving to ${target}` });
            return { lines: [...linked, { cls: 'term-ok', text: `Switched to a new branch '${target}'` }] };
          }

          if (target === '-') {
            const keys = Object.keys(this.branches).filter(b => b !== this.head);
            if (!keys.length) return { lines: [{ cls: 'term-warn', text: 'Boshqa branch topilmadi.' }] };
            target = keys[0];
          }

          // Saqlanmagan o‘zgarishlar yangi branchga birga o‘tadi; ustidan yozilib ketadigan bo‘lsa, o‘tish rad etiladi
          if (Object.hasOwn(this.branches, target)) {
            const holder = this.branchHolder(target);
            if (holder) return { lines: this.branchInUseError(target, holder) };
            const { snapshot } = this.getCommit(this.branches[target]);
            const dirty = this.findOverwritten(snapshot);
            if (dirty.length) return { lines: this.overwriteError('checkout', dirty) };
            this.moveTree(snapshot);
            this.head = target;
            this.detached = false;
            this.revertN = null; // git kabi: checkout revert -n holatini yopadi
            this.reflog.unshift({ head: this.branches[target], action: `checkout: moving to ${target}` });
            return { lines: [{ cls: 'term-ok', text: `Switched to branch '${target}'` }] };
          }

          // Lokalda yo‘q, lekin bitta remote da bor branch: lokal nusxasi yaratiladi va unga bog‘lanadi
          const owners = this.remoteNames().filter(r => Object.hasOwn(this.tracking, `${r}/${target}`));
          if (owners.length > 1) {
            return {
              lines: [
                { cls: 'term-err', text: `fatal: '${target}' matched multiple (${owners.length}) remote tracking branches` },
                { cls: 'term-muted', text: `Bu branch bir nechta remote da bor: ${owners.join(', ')}. Birini tanlang:` },
                { cls: 'term-muted', text: `  git ${sub} ${sub === 'switch' ? '-c' : '-b'} ${target} ${owners[0]}/${target}` }
              ]
            };
          }
          if (owners.length) {
            const ref = `${owners[0]}/${target}`;
            const { id, snapshot } = this.getCommit(this.tracking[ref]);
            const dirty = this.findOverwritten(snapshot);
            if (dirty.length) return { lines: this.overwriteError('checkout', dirty) };
            this.moveTree(snapshot);
            this.branches[target] = id;
            this.upstream[target] = { remote: owners[0], branch: target };
            this.getBranchColor(target);
            this.head = target;
            this.detached = false;
            this.revertN = null; // git kabi: checkout revert -n holatini yopadi
            this.reflog.unshift({ head: id, action: `checkout: moving to ${target}` });
            return {
              lines: [
                { cls: 'term-muted', text: `branch '${target}' set up to track '${ref}'.` },
                { cls: 'term-ok', text: `Switched to a new branch '${target}'` }
              ]
            };
          }
          const isTracking = Object.hasOwn(this.tracking, target);
          if (isTracking && sub === 'switch') {
            return {
              lines: [
                { cls: 'term-err', text: `fatal: a branch is expected, got remote branch '${target}'` },
                { cls: 'term-muted', text: `Lokal branch ochish: git switch ${this.splitRef(target).branch}` }
              ]
            };
          }

          const commitMatch = this.getCommit(isTracking ? this.tracking[target] : target);
          if (commitMatch) {
            const dirty = this.findOverwritten(commitMatch.snapshot);
            if (dirty.length) return { lines: this.overwriteError('checkout', dirty) };
            this.moveTree(commitMatch.snapshot);
            this.head = commitMatch.id;
            this.detached = true;
            this.revertN = null; // git kabi: checkout revert -n holatini yopadi
            this.reflog.unshift({ head: commitMatch.id, action: `checkout: moving to ${target}` });
            return {
              lines: [
                { cls: 'term-warn', text: `Note: switching to '${commitMatch.id}'.` },
                { cls: 'term-warn', text: 'You are in detached HEAD state.' }
              ]
            };
          }

          return { lines: [{ cls: 'term-err', text: `error: pathspec '${target}' did not match any branch or commit` }] };
        }

        case 'merge': {
          if (args.includes('--abort')) return { lines: this.abortOp('merge') };
          if (args.includes('--continue')) return { lines: this.continueOp('merge') };
          if (args.includes('--allow-unrelated-histories')) {
            return { lines: [{ cls: 'term-err', text: 'error: simulyatorda "git merge --allow-unrelated-histories" opsiyasi qo‘llab-quvvatlanmaydi.' }] };
          }
          const source = args.find((a, i) => i > 0 && !a.startsWith('-'));
          const srcId = source && this.branchTip(source);
          if (!srcId) {
            return { lines: [{ cls: 'term-err', text: `merge: '${source || ''}' — branch topilmadi.` }] };
          }
          const message = Object.hasOwn(this.branches, source)
            ? `Merge branch '${source}' into ${this.detached ? 'HEAD' : this.head}`
            : `Merge remote-tracking branch '${source}'${this.mergeInto()}`;
          return {
            lines: this.mergeCommit(srcId, {
              source, message, action: `merge ${source}`, noFf: args.includes('--no-ff'), ffOnly: args.includes('--ff-only')
            })
          };
        }

        case 'rebase': {
          if (args.includes('--abort')) return { lines: this.abortOp('rebase') };
          if (args.includes('--continue')) return { lines: this.continueOp('rebase') };
          const [, target, branch, ...extra] = args;
          const ontoId = target && this.branchTip(target);
          if (!ontoId) {
            return { lines: [{ cls: 'term-err', text: `fatal: invalid upstream '${target || ''}'` }] };
          }
          const option = args.slice(2).find(a => a.startsWith('-'));
          if (option) {
            return { lines: [{ cls: 'term-err', text: `error: simulyatorda "git rebase ${option}" opsiyasi qo‘llab-quvvatlanmaydi.` }] };
          }
          if (extra.length) return { lines: [{ cls: 'term-err', text: 'usage: git rebase <asos> [<branch>]' }] };
          return { lines: branch === undefined ? this.startRebase(ontoId, { target }) : this.rebaseOther(ontoId, target, branch) };
        }

        case 'clone':
          return { lines: this.cloneCommand(args.slice(1)) };

        case 'worktree':
          return { lines: this.worktreeCommand(args.slice(1)) };

        case 'submodule':
          return { lines: this.submoduleCommand(args.slice(1)) };

        case 'remote':
          return { lines: this.remoteCommand(args.slice(1)) };

        case 'fetch':
          return { lines: this.fetchCommand(args.slice(1)) };

        case 'pull':
          return { lines: this.pullCommand(args.slice(1)) };

        case 'push':
          return { lines: this.pushCommand(args.slice(1)) };

        case 'stash': {
          const action = args[1] || 'push';
          if (action === 'list') {
            if (!this.stashes.length) return { lines: [{ cls: 'term-muted', text: '(stash ro‘yxati bo‘sh)' }] };
            return { lines: this.stashes.map((s, i) => ({ cls: 'term-warn', text: `stash@{${i}}: On ${s.branch}: ${s.msg}` })) };
          }
          if (action === 'pop' || action === 'apply') {
            if (!this.stashes.length) return { lines: [{ cls: 'term-err', text: 'No stash entries found.' }] };
            const s = this.stashes[0];
            // Faqat stash qilingan o‘zgarishlar qo‘llanadi, HEAD dagi yangi fayllar saqlanadi
            const res = this.mergeSnapshots(s.base, this.committedFiles, s.files, 'Stashed changes');
            const dirty = this.findOverwritten(res.snapshot);
            if (dirty.length) return { lines: this.overwriteError('stash', dirty) };
            this.writeFiles(res.snapshot);
            if (res.conflicts.length) {
              return {
                lines: [
                  ...res.conflicts.map(c => ({ cls: 'term-err', text: `CONFLICT (${c.kind}): Merge conflict in ${c.file}` })),
                  { cls: 'term-muted', text: 'The stash entry is kept in case you need it again.' }
                ]
              };
            }
            s.staged.forEach(f => {
              if (!s.removed.includes(f)) {
                if (this.files[f] !== this.committedFiles[f]) this.staged.add(f);
              } else if (Object.hasOwn(this.committedFiles, f) && this.committedFiles[f] === s.base[f]) {
                this.staged.add(f);
                this.removed.add(f);
              }
            });
            if (action === 'pop') this.stashes.shift();
            return { lines: [{ cls: 'term-ok', text: `Stash qaytarildi: ${s.msg}` }] };
          }
          // push
          const msg = args[2] === '-m' && args[3] ? args[3] : 'WIP changes';
          // Ignore qilingan fayllar stashga tushmaydi va joyida qoladi
          const ignoredBy = this.ignoreMatcher();
          const isKept = ([f]) => !Object.hasOwn(this.committedFiles, f) && !this.isTracked(f) && ignoredBy(f);
          // Git kabi: submodule surilgani stashga tushmaydi, faqat endi qo‘shilgan submodule saqlanadi
          const isOldLink = f => Boolean(linkId(fileIn(this.files, f))) && !(this.staged.has(f) && !Object.hasOwn(this.committedFiles, f));
          const moved = [...this.staged, ...this.unstagedChanges().map(m => m.file)];
          if (moved.length && moved.every(isOldLink)) {
            return { lines: [{ cls: 'term-muted', text: 'No local changes to save (submodulelar stash qilinmaydi)' }] };
          }
          const all = Object.entries(this.files).filter(([f]) => !isOldLink(f));
          const links = this.linkFiles().filter(f => this.isTracked(f))
            .map(f => [f, isOldLink(f) ? this.committedFiles[f] : this.indexValue(f)]).filter(([, value]) => value !== undefined);
          this.stashes.unshift({
            branch: this.head,
            msg,
            base: { ...this.committedFiles },
            files: Object.fromEntries([...all.filter(entry => !isKept(entry)), ...links]),
            staged: [...this.staged].filter(f => !isOldLink(f)),
            removed: [...this.removed]
          });
          this.stashCount++;
          this.files = { ...this.committedFiles, ...Object.fromEntries(all.filter(isKept)) };
          this.clearStaged();
          if (moved.length) this.revertN = null; // git kabi: saqlaydigan narsa bo‘lmasa, holat o‘zgarmaydi
          return { lines: [{ cls: 'term-ok', text: `Saved working directory and index state On ${this.head}: ${msg}` }] };
        }

        case 'reset': {
          const mode = args.includes('--hard') ? 'hard' : args.includes('--soft') ? 'soft' : 'mixed';
          const names = args.slice(1).filter(a => !a.startsWith('-')).map(a => this.linkPath(a));
          const rev = names[0] || 'HEAD';
          const target = this.resolveRev(rev);
          const paths = target ? names.slice(1) : names;
          if (paths.length && paths.every(f => this.staged.has(f)) && (!target || rev === 'HEAD') && mode === 'mixed') {
            paths.forEach(f => this.unstageFile(f));
            return { lines: [{ cls: 'term-ok', text: `Unstaged: ${paths.join(', ')}` }] };
          }
          if (paths.length && target) {
            return { lines: [{ cls: 'term-err', text: `error: bu fayl(lar)ni reset qilib bo‘lmaydi: ${paths.join(', ')}` }] };
          }
          if (!target) {
            return { lines: [{ cls: 'term-err', text: `fatal: ambiguous argument '${rev}': unknown revision` }] };
          }
          if (mode === 'soft' && this.op) {
            return { lines: [{ cls: 'term-err', text: `fatal: Cannot do a soft reset in the middle of a ${this.op.type}.` }] };
          }
          const snap = target.snapshot;
          if (mode === 'hard') {
            const subs = this.populatedPaths();
            const clash = Object.keys(snap).filter(f => this.overSubmodule(f, snap[f], subs) === 'clash');
            if (clash.length) return { lines: this.overwriteError('reset', clash) };
            // Untracked fayllarga tegilmaydi
            this.files = { ...this.untrackedFiles(), ...snap };
            this.clearStaged();
          } else if (mode === 'mixed') {
            this.clearStaged();
          } else {
            // Index joyida qoladi: unda yo‘q, lekin snap da bor fayl "deleted" bo‘ladi
            const isLink = f => Boolean(linkId(this.indexValue(f)));
            const inIndex = f => this.isTracked(f) && (isLink(f) || Object.hasOwn(this.files, f));
            const value = f => (isLink(f) ? this.indexValue(f) : this.files[f]);
            const names = [...new Set([...this.staged, ...this.changedFiles(this.committedFiles, snap)])];
            const gone = names.filter(f => !inIndex(f) && Object.hasOwn(snap, f));
            const staged = names.filter(f => gone.includes(f) || (inIndex(f) && value(f) !== snap[f]));
            this.linkIndex = new Map(staged.filter(f => inIndex(f) && isLink(f)).map(f => [f, value(f)]));
            this.staged = new Set(staged);
            this.removed = new Set(gone);
          }
          this.committedFiles = { ...snap };
          this.op = null;
          this.revertN = null;
          this.moveHead(target.id);
          this.reflog.unshift({ head: target.id, action: `reset --${mode}: moving to ${rev}` });
          return { lines: [{ cls: 'term-warn', text: `HEAD is now at ${target.id} (--${mode})` }] };
        }

        case 'revert': {
          const staging = this.revertN || (this.op && this.op.type === 'revert' && this.op.noCommit);
          if (args.includes('--abort')) return { lines: staging ? this.resetRevert() : this.abortOp('revert') };
          if (args.includes('--continue')) return { lines: this.revertN ? this.continueRevertN() : this.continueOp('revert') };
          if (args.includes('--skip')) {
            return { lines: staging ? this.resetRevert(true) : [{ cls: 'term-err', text: 'error: no revert in progress' }, { cls: 'term-err', text: 'fatal: revert failed' }] };
          }
          if (args.includes('--quit')) return { lines: staging ? this.quitRevert() : [{ cls: 'term-muted', text: 'Tugallanmagan revert yo‘q.' }] };
          if (this.wantsNoCommit(args)) return { lines: this.revertNoCommit(args) };
          const mIdx = args.indexOf('-m');
          const mainline = mIdx !== -1 ? Number(args[mIdx + 1]) : null;
          const rev = args.find((a, i) => i > 0 && !a.startsWith('-') && (mIdx === -1 || i !== mIdx + 1)) || 'HEAD';
          const target = this.resolveRev(rev);
          if (!target) return { lines: [{ cls: 'term-err', text: `fatal: bad revision '${rev}'` }] };
          const isMerge = target.parents.length > 1;
          if (isMerge && mainline === null) {
            return { lines: [{ cls: 'term-err', text: `error: commit ${target.id} is a merge but no -m option was given.` }] };
          }
          if (mainline !== null && (!isMerge || !target.parents[mainline - 1])) {
            return { lines: [{ cls: 'term-err', text: `error: commit ${target.id} does not have parent ${args[mIdx + 1] || ''}` }] };
          }
          const parent = this.getParent(target, mainline || 1);
          const cur = this.getCommit(this.getHeadCommitId());
          const res = this.mergeSnapshots(target.snapshot, cur.snapshot, parent ? parent.snapshot : {}, `parent of ${target.id}`);
          const dirty = this.staged.size ? [...this.staged] : this.findOverwritten(res.snapshot);
          if (dirty.length) return { lines: this.overwriteError('revert', dirty) };

          const message = `Revert "${target.message}"`;
          if (res.conflicts.length) {
            this.op = { type: 'revert', message, conflicts: new Set() };
            return { lines: this.pauseOnConflict(res) };
          }
          if (!this.changedFiles(cur.snapshot, res.snapshot).length) {
            return { lines: [{ cls: 'term-muted', text: 'nothing to commit: bu o‘zgarish allaqachon bekor qilingan.' }] };
          }
          const id = this.addCommit(message, [cur.id], res.snapshot);
          this.reflog.unshift({ head: id, action: `revert: ${message}` });
          return { lines: [{ cls: 'term-ok', text: `[${this.detached ? 'detached' : this.head} ${id}] ${message}` }] };
        }

        case 'cherry-pick': {
          if (args.includes('--abort')) return { lines: this.abortOp('cherry-pick') };
          if (args.includes('--continue')) return { lines: this.continueOp('cherry-pick') };
          const mIdx = args.indexOf('-m');
          const mainline = mIdx !== -1 ? Number(args[mIdx + 1]) : null;
          const revs = args.filter((a, i) => i > 0 && !a.startsWith('-') && (mIdx === -1 || i !== mIdx + 1));
          if (!revs.length) return { lines: [{ cls: 'term-err', text: 'Commitni kiriting: git cherry-pick <hash>' }] };

          const picks = [];
          for (const rev of revs) {
            const range = this.resolveRange(rev);
            if (!range) return { lines: [{ cls: 'term-err', text: `fatal: bad revision '${rev}'` }] };
            picks.push(...range);
          }
          for (const c of picks) {
            const isMerge = c.parents.length > 1;
            if (isMerge && mainline === null) {
              return { lines: [{ cls: 'term-err', text: `error: commit ${c.id} is a merge but no -m option was given.` }] };
            }
            if (mainline !== null && (!isMerge || !c.parents[mainline - 1])) {
              return { lines: [{ cls: 'term-err', text: `error: commit ${c.id} does not have parent ${args[mIdx + 1] || ''}` }] };
            }
          }
          if (!picks.length) return { lines: [{ cls: 'term-err', text: 'error: empty commit set passed' }] };

          const noCommit = args.includes('-n') || args.includes('--no-commit');
          if (this.staged.size && !noCommit) return { lines: this.overwriteError('cherry-pick', [...this.staged]) };
          this.op = {
            type: 'cherry-pick',
            todo: picks,
            mainline: mainline || 1,
            noCommit,
            addOrigin: args.includes('-x'),
            origHead: this.getHeadCommitId(),
            origStaged: [...this.staged].map(f => [f, this.linkIndex.get(f) ?? this.files[f], this.removed.has(f)]),
            written: new Map(), // pick o‘zi yozgan fayllar va ularning mazmuni
            conflicted: new Set(),
            message: null,
            conflicts: new Set()
          };
          return { lines: this.runCherryPick() };
        }

        case 'bisect':
          return { lines: this.bisectCommand(args[1], args.slice(2)) };

        case 'describe':
          return { lines: this.describeCommand(args.slice(1)) };

        case 'tag': {
          return { lines: this.tagCommand(args.slice(1)) };
        }

        case 'notes': // -m "" yo‘qolmasligi uchun qayta ajratiladi
          return { lines: this.notesCommand(this.tokenize(input.slice(3).trim(), true).slice(1)) };

        case 'log': {
          const range = args.find((a, i) => i > 0 && !a.startsWith('-') && a.includes('..'));
          const shown = range ? this.resolveRange(range) : this.commits;
          if (!shown) return { lines: [{ cls: 'term-err', text: `fatal: ambiguous argument '${range}': unknown revision` }] };
          if (!shown.length) return { lines: [{ cls: 'term-muted', text: `(${range} oralig‘ida commit yo‘q)` }] };
          const rev = [...shown].reverse();
          const oneline = args.includes('--oneline');
          const notes = { byDefault: null, extra: [] };
          // Note ga oid notanish opsiya jim o‘tkazib yuborilmaydi
          const unknown = args.slice(1).find(a => !this.parseNotesFlag(a, notes) && /^--(no-)?(show-|standard-)?note/.test(a));
          if (unknown) return { lines: this.unsupportedOption('log', unknown) };
          const { refs, warnings } = this.displayedNotes(notes, oneline);
          const lines = rev.flatMap((c, i) => {
            const note = this.noteLines(c.id, refs, oneline);
            return [
              { cls: '', text: `* ${c.id}${this.refLabel(c.id)} ${c.message}` },
              ...note,
              ...(note.length && !oneline && i < rev.length - 1 ? [{ cls: '', text: '' }] : [])
            ];
          });
          return { lines: [...warnings, ...lines] };
        }

        case 'show':
          return { lines: this.showCommand(args.slice(1)) };

        case 'blame':
          return { lines: this.blameCommand(args.slice(1)) };

        case 'archive': // ">" va "|" shu buyruqning o‘zida ajratiladi
          try {
            return { lines: this.archiveCommand(shellSplit(input).slice(2)) };
          } catch (e) {
            if (!e.tooBig) throw e;
            return { lines: [{ cls: 'term-err', text: 'error: simulyatorda bu namunalar juda murakkab (solishtirish juda uzoqqa cho‘ziladi). Soddaroq yozing.' }] };
          }

        case 'grep': // bo‘sh namuna ("") yo‘qolmasligi uchun qayta ajratiladi
          return this.grepCommand(this.tokenize(input.slice(3).trim(), true).slice(1));

        case 'reflog': {
          return {
            lines: this.reflog.map((r, i) => ({
              cls: i === 0 ? 'term-ok' : 'term-muted',
              text: `${r.head} HEAD@{${i}}: ${r.action}`
            }))
          };
        }

        default:
          return { lines: [{ cls: 'term-err', text: `Simulyatorda "${sub}" buyrug‘i hali qo‘llab-quvvatlanmaydi. "help" yozing.` }] };
      }
    }

    // ---------- git show va git blame (faqat o‘qiydi) ----------

    // git log va git show dagi " (HEAD -> main, tag: v1, origin/main)"
    refLabel(id) {
      const refs = [
        ...Object.keys(this.branches).filter(b => this.branches[b] === id).map(b => (b === this.head && !this.detached ? `HEAD -> ${b}` : b)),
        ...Object.keys(this.tags).filter(t => this.tags[t] === id).map(t => `tag: ${t}`),
        ...Object.keys(this.tracking).filter(r => this.tracking[r] === id)
      ];
      return refs.length ? ` (${refs.join(', ')})` : '';
    }

    ambiguousError(arg) {
      return [
        `fatal: ambiguous argument '${arg}': unknown revision or path not in the working tree.`,
        "Use '--' to separate paths from revisions, like this:",
        "'git <command> [<revision>...] -- [<file>...]'"
      ].map(text => ({ cls: 'term-err', text }));
    }

    unsupportedOption(command, option) {
      return [{ cls: 'term-err', text: `error: simulyatorda "git ${command} ${option}" opsiyasi qo‘llab-quvvatlanmaydi.` }];
    }

    showCommand(args) {
      const formats = new Set();
      let oneline = false;
      const objects = []; // { commit } yoki { rev, path }
      const paths = [];
      const notes = { byDefault: null, extra: [] };
      let onlyPaths = false;
      for (const arg of args) {
        if (onlyPaths) paths.push(arg);
        else if (arg === '--') onlyPaths = true;
        else if (this.parseNotesFlag(arg, notes)) continue;
        else if (arg === '--oneline') oneline = true;
        else if (arg === '-s' || arg === '--no-patch') { formats.clear(); formats.add('none'); }
        else if (arg === '--stat' || arg === '--name-only') formats.add(arg);
        else if (arg.startsWith('-')) return this.unsupportedOption('show', arg);
        else if (arg.includes(':')) {
          const at = arg.indexOf(':');
          if (!at) return [{ cls: 'term-err', text: `error: simulyatorda "git show ${arg}" (index dan o‘qish) qo‘llab-quvvatlanmaydi.` }];
          objects.push({ rev: arg.slice(0, at), path: arg.slice(at + 1) });
        } else if (arg.includes('..')) {
          return [{ cls: 'term-err', text: `error: simulyatorda "git show ${arg}" oraliq (range) qo‘llab-quvvatlanmaydi.` }];
        } else {
          const commit = paths.length ? null : this.resolveRev(arg);
          if (commit) objects.push({ commit });
          else if (Object.hasOwn(this.files, arg)) paths.push(arg);
          else return this.ambiguousError(arg);
        }
      }
      if (!objects.length) objects.push({ commit: this.resolveRev('HEAD') });

      const { refs, warnings } = this.displayedNotes(notes, oneline);
      const lines = [];
      const seen = new Set();
      for (const { commit, rev, path } of objects) {
        let block;
        if (commit) {
          if (seen.has(commit.id)) continue;
          seen.add(commit.id);
          block = this.showCommit(commit, formats, oneline, paths, refs);
        } else {
          block = this.showObject(rev, path);
        }
        if (block.length && lines.length && commit && !oneline) lines.push({ cls: '', text: '' });
        lines.push(...block);
      }
      return [...warnings, ...lines];
    }

    // git show <rev>:<fayl>
    showObject(rev, path) {
      const commit = this.resolveRev(rev);
      if (!commit) return [{ cls: 'term-err', text: `fatal: invalid object name '${rev}'.` }];
      if (!path) return [`tree ${rev}:`, '', ...Object.keys(commit.snapshot).sort()].map(text => ({ cls: '', text }));
      if (linkId(fileIn(commit.snapshot, path))) {
        return [
          { cls: 'term-err', text: `fatal: bad object ${rev}:${path}` },
          { cls: 'term-muted', text: `${path} — submodule: bu yerda faqat uning commiti yozilgan (${linkId(commit.snapshot[path])}).` }
        ];
      }
      if (Object.hasOwn(commit.snapshot, path)) return splitLines(commit.snapshot[path]).map(text => ({ cls: '', text }));
      const reason = Object.hasOwn(this.files, path) ? 'exists on disk, but not in' : 'does not exist in';
      return [{ cls: 'term-err', text: `fatal: path '${path}' ${reason} '${rev}'` }];
    }

    showCommit(commit, formats, oneline, paths, noteRefs) {
      const snaps = commit.parents.length ? commit.parents.map((_, i) => this.getParent(commit, i + 1).snapshot) : [{}];
      const isMerge = commit.parents.length > 1;
      const wanted = f => !paths.length || paths.includes(f);
      const changed = this.changedFiles(snaps[0], commit.snapshot).filter(wanted).sort();
      // Merge da git faqat barcha parentlardan farq qiladigan fayllarni ko‘rsatadi
      const combined = changed.filter(f => snaps.every(s => fileIn(s, f) !== fileIn(commit.snapshot, f)));
      if (paths.length && !(isMerge ? combined : changed).length) return [];

      let body = [];
      if (formats.has('--name-only')) {
        body = (isMerge ? combined : changed).map(text => ({ cls: '', text }));
      } else if (formats.has('--stat')) {
        body = diffStat(snaps[0], commit.snapshot, changed);
      } else if (!formats.has('none')) {
        body = (isMerge ? combined : changed).flatMap(f => [
          ...fileDiff(f, fileIn(snaps[0], f), fileIn(commit.snapshot, f), isMerge ? `diff --cc ${f}` : undefined),
          ...(isMerge ? [{ cls: 'term-muted', text: '(Simulyator: merge diffi faqat birinchi parentga nisbatan ko‘rsatildi.)' }] : [])
        ]);
      }

      const head = oneline
        ? [{ cls: 'term-warn', text: `${commit.id}${this.refLabel(commit.id)} ${commit.message}` }]
        : [
            { cls: 'term-warn', text: `commit ${commit.id}${this.refLabel(commit.id)}` },
            ...(isMerge ? [{ cls: '', text: `Merge: ${commit.parents.join(' ')}` }] : []),
            { cls: '', text: `Author: ${commit.author} <${EMAILS[commit.author]}>` },
            { cls: '', text: `Date:   ${commit.time}` },
            { cls: '', text: '' },
            ...commit.message.split('\n').map(text => ({ cls: '', text: `    ${text}` }))
          ];
      head.push(...this.noteLines(commit.id, noteRefs, oneline));
      const gap = !formats.has('none') && (isMerge || (!oneline && body.length));
      return [...head, ...(gap ? [{ cls: '', text: '' }] : []), ...body];
    }

    // Har bir qator qaysi commitda paydo bo‘lgani. Parentda o‘zgarmagan qator o‘sha parentga o‘tkaziladi
    blameOrigins(text, sources, self, ignoreSpace) {
      const lines = splitLines(text);
      const same = sources.find(s => s.text === text);
      if (same) return same.origins;
      const origins = new Array(lines.length).fill(null);
      for (const source of sources) {
        const old = splitLines(source.text);
        const { ca, cb } = diffLines(old, lines, ignoreSpace);
        for (let i = 0, j = 0; j < lines.length; j++) {
          if (cb[j]) continue;
          while (ca[i]) i++;
          origins[j] = origins[j] || source.origins[i];
          i++;
        }
      }
      return origins.map(o => o || self);
    }

    // parents dagi fayl mazmuni va qatorlar tarixi (this.commits da parent har doim boladan oldin turadi)
    blameSources(file, parentIds, ignoreSpace) {
      const needed = new Set(parentIds.flatMap(id => [...this.ancestors(id)]));
      const done = new Map();
      const sourcesOf = ids => ids.map(id => done.get(id)).filter(Boolean);
      for (const c of this.commits) {
        if (!needed.has(c.id) || !Object.hasOwn(c.snapshot, file)) continue;
        const text = c.snapshot[file];
        done.set(c.id, { text, origins: this.blameOrigins(text, sourcesOf(c.parents), c, ignoreSpace) });
      }
      return sourcesOf(parentIds);
    }

    blameCommand(args) {
      const usage = [{ cls: 'term-err', text: 'usage: git blame [<options>] [<rev-opts>] [<rev>] [--] <file>' }];
      const names = [];
      let dashes = -1;
      let range = null;
      let ignoreSpace = false;
      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (dashes >= 0) names.push(arg);
        else if (arg === '--') dashes = names.length;
        else if (arg === '-w') ignoreSpace = true;
        else if (arg.startsWith('-L')) {
          if (range !== null) return [{ cls: 'term-err', text: 'error: simulyatorda faqat bitta -L yozish mumkin.' }];
          range = arg.length > 2 ? arg.slice(2) : args[++i] ?? '';
        } else if (arg.startsWith('-')) return this.unsupportedOption('blame', arg);
        else names.push(arg);
      }
      if (!names.length || names.length > 2 || (dashes >= 0 && (dashes > 1 || names.length !== dashes + 1))) return usage;
      let [rev, file] = names.length === 2 ? names : [null, names[0]];
      // git "blame <fayl> <rev>" tartibini ham qabul qiladi
      if (rev && dashes < 0 && !this.resolveRev(rev) && this.resolveRev(file)) [rev, file] = [file, rev];

      let text;
      let origins;
      if (rev) {
        const commit = this.resolveRev(rev);
        if (!commit) return [{ cls: 'term-err', text: `fatal: bad revision '${rev}'` }];
        if (!Object.hasOwn(commit.snapshot, file)) return [{ cls: 'term-err', text: `fatal: no such path ${file} in ${rev}` }];
        text = commit.snapshot[file];
        if (linkId(text)) return [{ cls: 'term-err', text: `fatal: unsupported file type ${file}` }];
        [{ origins }] = this.blameSources(file, [commit.id], ignoreSpace);
      } else {
        const tracked = Object.hasOwn(this.committedFiles, file) || this.staged.has(file) || Boolean(this.op && this.op.conflicts.has(file));
        if (!tracked) return [{ cls: 'term-err', text: `fatal: no such path '${file}' in HEAD` }];
        if (!Object.hasOwn(this.files, file)) return [{ cls: 'term-err', text: `fatal: Cannot lstat '${file}': No such file or directory` }];
        text = this.files[file];
        if (linkId(text)) return [{ cls: 'term-err', text: `fatal: unsupported file type ${file}` }];
        // Merge to‘xtab turganda ishchi fayl ikkala tomonning ham davomi
        const parents = this.op && this.op.type === 'merge' ? this.op.parents : [this.getHeadCommitId()];
        origins = this.blameOrigins(text, this.blameSources(file, parents, ignoreSpace), 'worktree', ignoreSpace);
      }

      const lines = splitLines(text);
      let [from, to] = [1, lines.length];
      if (range !== null) {
        const [, start, comma, end] = range.match(/^(\d*)(,([+-]?\d+)?)?$/) || [];
        if (start === undefined || (!start && !comma)) {
          return [
            { cls: 'term-err', text: `error: simulyatorda -L faqat qator raqamlarini qabul qiladi: '${range}'` },
            ...usage
          ];
        }
        const zero = [start, end].find(v => v !== undefined && v !== '' && !/^[+-]/.test(v) && Number(v) === 0);
        if (zero !== undefined) return [{ cls: 'term-err', text: `fatal: -L invalid line number: ${zero}` }];
        from = start ? Number(start) : 1;
        if (end !== undefined) {
          if (/^[+-]/.test(end)) {
            if (Number(end) === 0) return [{ cls: 'term-err', text: 'fatal: -L invalid empty range' }];
            if (end[0] === '+') to = from + Number(end) - 1;
            else [from, to] = [Math.max(from + Number(end) + 1, 1), from];
          } else {
            [from, to] = [Math.min(from, Number(end)), Math.max(from, Number(end))];
            if (!start) from = 1;
          }
        }
        if (from > lines.length) {
          return [{ cls: 'term-err', text: `fatal: file ${file} has only ${lines.length} line${lines.length === 1 ? '' : 's'}` }];
        }
        to = Math.min(to, lines.length);
      }

      const time = now();
      const rows = lines.slice(from - 1, to).map((line, i) => {
        const c = origins[from - 1 + i];
        // Git kabi: boshlang‘ich commit "^" bilan belgilanadi, ustunlar bir xil kenglikda qoladi
        return c === 'worktree'
          ? { hash: '00000000', author: 'Not Committed Yet', time, line, cls: 'term-warn' }
          : { hash: c.parents.length ? `${c.id} ` : `^${c.id}`, author: c.author, time: c.time, line, cls: '' };
      });
      const width = Math.max(0, ...rows.map(r => r.author.length));
      const digits = String(to).length;
      return rows.map((r, i) => ({
        cls: r.cls,
        text: `${r.hash} (${r.author.padEnd(width)} ${r.time} ${String(from + i).padStart(digits)}) ${r.line}`
      }));
    }

    // ---------- git grep (faqat o‘qiydi) ----------

    // Natija: { lines, code }. code — haqiqiy git ning chiqish kodi (0 topildi, 1 topilmadi)
    grepCommand(args) {
      const fail = (text, code = 128) => ({ code, lines: [{ cls: 'term-err', text }] });
      const fatal = text => fail(`fatal: ${text}`);
      const unsupported = option => ({ code: 129, lines: this.unsupportedOption('grep', option) });
      const flags = {
        n: 'number', i: 'icase', w: 'word', v: 'invert', c: 'count', l: 'list', L: 'without', o: 'only', h: 'noName', H: 'name',
        q: 'quiet', F: 'F', G: 'G', E: 'E', P: 'P', a: null, I: null, r: null
      };
      const long = {
        'line-number': 'n', 'ignore-case': 'i', 'word-regexp': 'w', 'invert-match': 'v', count: 'c', 'files-with-matches': 'l',
        'name-only': 'l', 'files-without-match': 'L', 'only-matching': 'o', quiet: 'q', 'fixed-strings': 'F', 'basic-regexp': 'G',
        'extended-regexp': 'E', 'perl-regexp': 'P', text: 'a', recursive: 'r', 'full-name': 'r'
      };
      const plain = {
        '--heading': 'heading', '--break': 'break', '--column': 'column', '--cached': 'cached', '--untracked': 'untracked',
        '--exclude-standard': 'exclude', '--no-exclude-standard': 'noExclude', '--recurse-submodules': 'recurse'
      };
      const valued = { '--after-context': 'A', '--before-context': 'B', '--context': 'C', '--max-count': 'm' };
      const opts = {};
      const patterns = [];
      let before = 0;
      let after = 0;
      let max = -1;
      let type = 'G';
      let i = 0;

      const set = key => {
        if (['F', 'G', 'E', 'P'].includes(key)) type = key;
        else if (key === 'name' || key === 'noName') opts.noName = key === 'noName';
        else if (key) opts[key] = true;
      };
      const valueError = (option, value) => {
        const name = `switch \`${option}'`;
        if (value === undefined) return fail(`error: ${name} requires a value`, 129);
        if (option === 'e') { patterns.push({ text: value, from: '-e option' }); return null; }
        const number = /^[+-]?\d+$/.test(value) ? Number(value) : null;
        if (option === 'C' && (number === null || number < 0)) return fail(`error: ${name} expects a numerical value`, 129);
        if (option === 'm' && number === null) return fail(`error: ${name} expects an integer value with an optional k/m/g suffix`, 129);
        if ((option === 'A' || option === 'B') && (number === null || number < 0)) {
          return fail(`error: ${name} expects a non-negative integer value with an optional k/m/g suffix`, 129);
        }
        if (option === 'm') max = number;
        if (option === 'A' || option === 'C') after = number;
        if (option === 'B' || option === 'C') before = number;
        return null;
      };

      for (; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--' || arg === '-' || !(arg.startsWith('-') || arg === '(' || arg === ')')) break;
        const [, longName, , attached] = /^(--[^=]+)(=([^]*))?$/.exec(arg) || [];
        if (Object.hasOwn(valued, longName ?? '')) {
          const bad = valueError(valued[longName], attached ?? args[++i]);
          if (bad) return bad;
        } else if (Object.hasOwn(plain, arg)) {
          opts[plain[arg]] = true;
        } else if (arg.startsWith('--') && Object.hasOwn(long, arg.slice(2))) {
          set(flags[long[arg.slice(2)]]);
        } else if (arg === '--no-color' || /^--color(=(always|never|auto))?$/.test(arg)) {
          continue;
        } else if (!/^-[^-]/.test(arg)) {
          return unsupported(arg);
        } else {
          for (let k = 1; k < arg.length; k++) {
            const ch = arg[k];
            const digits = /^\d+/.exec(arg.slice(k));
            if (digits) {
              before = after = Number(digits[0]);
              k += digits[0].length - 1;
            } else if ('eABCm'.includes(ch)) {
              const bad = valueError(ch, arg.slice(k + 1) || args[++i]);
              if (bad) return bad;
              break;
            } else if (Object.hasOwn(flags, ch)) {
              set(flags[ch]);
            } else {
              return unsupported(`-${ch}`);
            }
          }
        }
      }

      // -e bo‘lmasa, birinchi argument — namuna ("--" dan keyin ham)
      let rest = args.slice(i);
      if (!patterns.length) {
        if (rest[0] === '--') rest = rest.slice(1);
        if (rest.length) patterns.push({ text: rest[0], from: 'command line' });
        rest = rest.slice(1);
      }
      if (!patterns.length) return fatal('no pattern given');

      const budget = { steps: REGEX_STEPS };
      const tooBig = () => fail('error: simulyatorda bu namuna juda murakkab (qidiruv juda uzoqqa cho‘ziladi). Soddaroq namuna yozing.');
      // Qolganlari: <rev>... [--] <yo‘l>...
      const dashed = rest.includes('--');
      const revs = [];
      let j = 0;
      for (; j < rest.length && rest[j] !== '--'; j++) {
        const arg = rest[j];
        if (opts.untracked) {
          if (dashed) return fatal('--no-index or --untracked cannot be used with revs');
          break;
        }
        const commit = this.resolveRev(arg);
        if (!commit) {
          if (/^[^-].*(:|\^\{)/.test(arg) && this.resolveRev(arg.split(/:|\^\{/)[0])) return unsupported(arg);
          if (dashed) return fatal(`unable to resolve revision: ${arg}`);
          break;
        }
        if (!dashed && this.grepPathExists(arg)) {
          return { code: 128, lines: this.ambiguousError(arg).map((l, n) => (n ? l : { ...l, text: `fatal: ambiguous argument '${arg}': both revision and filename` })) };
        }
        revs.push({ name: arg, commit });
      }
      if (rest[j] === '--') j++;
      const paths = rest.slice(j);
      if (!dashed) {
        for (const [n, path] of paths.entries()) {
          if (path.startsWith('-')) return fatal(`option '${path}' must come before non-option arguments`);
          if (/[*?[]/.test(path) || this.grepPathExists(path)) continue;
          if (n === 0 && !opts.untracked) return { code: 128, lines: this.ambiguousError(path) };
          return { code: 128, lines: [`fatal: ${path}: no such path in the working tree.`, "Use 'git <command> -- <path>...' to specify paths that do not exist locally."].map(text => ({ cls: 'term-err', text })) };
        }
      }
      // git namunani rev va yo‘llardan keyin tekshiradi; "-m0" da namunani tekshirmaydi ham
      for (const pattern of max ? patterns : []) {
        try {
          pattern.prog = compilePattern(pattern.text, type, opts.icase, budget);
        } catch (e) {
          if (e.unsupported) return unsupported(`${e.unsupported} (namunada)`);
          if (e.tooBig) return tooBig();
          if (!e.error) throw e;
          return fatal(`${pattern.from}, '${pattern.text}': ${e.error}`);
        }
      }

      const magic = paths.find(p => p.startsWith(':'));
      if (magic) return unsupported(magic);

      if (!max) return { code: 1, lines: [{ cls: 'term-muted', text: '(mos qator topilmadi)' }] };
      if (opts.cached && opts.untracked) return fatal("options '--untracked' and '--cached' cannot be used together");
      if (opts.untracked && opts.recurse) return fatal('--untracked not supported with --recurse-submodules');
      if (!opts.untracked && (opts.exclude || opts.noExclude)) return fatal('--[no-]exclude-standard cannot be used for tracked contents');
      if (opts.cached && revs.length) return fatal('both --cached and trees are given');
      if (opts.recurse && revs.length) return unsupported('--recurse-submodules <rev>');

      const wanted = file => !paths.length || paths.some(p => matchPath(p, file));
      // [chiqadigan nom, fayl yo‘li, matn]
      const tracked = (repo, prefix) => repo.trackedFiles().flatMap(f => {
        const index = repo.indexValue(f);
        if (linkId(index) || linkId(repo.files[f])) {
          return opts.recurse && repo.isPopulated(f) ? tracked(repo.submoduleView(f), `${prefix}${f}/`) : [];
        }
        const value = !opts.cached ? repo.files[f] : repo.op?.conflicts.has(f) ? undefined : index;
        return value === undefined || !wanted(prefix + f) ? [] : [[prefix + f, value]];
      });
      const untracked = filter => {
        const ignoredBy = opts.noExclude ? () => null : this.ignoreMatcher();
        return Object.keys(this.files).filter(filter).sort()
          .filter(f => !linkId(this.files[f]) && !ignoredBy(f) && wanted(f)).map(f => [f, this.files[f]]);
      };
      let sources;
      if (revs.length) {
        sources = revs.flatMap(({ name, commit }) => Object.keys(commit.snapshot).sort()
          .filter(f => !linkId(commit.snapshot[f]) && wanted(f)).map(f => [`${name}:${f}`, commit.snapshot[f]]));
      } else {
        sources = opts.untracked ? untracked(() => true) : tracked(this, '');
      }

      // Barcha namunalar ichida eng chapdagi (teng bo‘lsa eng uzun) moslik
      const find = (chars, from) => {
        let found = null;
        for (const { prog } of patterns) {
          let start = from;
          let hit = findMatch(prog, chars, start, type !== 'P', budget);
          while (hit && opts.word) {
            const [so, eo] = hit;
            if (so < eo && (so === start || !isWordChar(chars[so - 1])) && !isWordChar(chars[eo])) break;
            // git kabi: keyingi so‘z chegarasidan qayta qidiradi
            start = so + 1;
            while (start < chars.length && isWordChar(chars[start - 1])) start++;
            charge(budget, start - so);
            hit = start < chars.length ? findMatch(prog, chars, start, type !== 'P', budget) : null;
          }
          if (hit && (!found || hit[0] < found[0] || (hit[0] === found[0] && hit[1] > found[1]))) found = hit;
        }
        return found;
      };

      const out = [];
      const push = text => {
        if (out.length >= 5000) throw { tooLong: true };
        out.push({ cls: '', text });
      };
      // git ustunni baytlarda sanaydi
      const counted = { chars: null, index: 0, bytes: 0 }; // -o bitta qatorda ko‘p so‘raydi, boshidan sanamaslik uchun
      const column = (chars, index) => {
        if (counted.chars !== chars || index < counted.index) Object.assign(counted, { chars, index: 0, bytes: 0 });
        for (; counted.index < index; counted.index++) {
          const p = chars[counted.index].codePointAt(0);
          counted.bytes += p < 128 ? 1 : p < 2048 ? 2 : p < 65536 ? 3 : 4;
        }
        return 1 + counted.bytes;
      };
      let success = false;
      // Chiqishning eng birinchi ajratgichi tashlab yuboriladi (git ham shunday qiladi)
      let skipped = false;
      const separate = text => {
        if (out.length || skipped) push(text);
        else skipped = true;
      };

      const grepFile = (name, value) => {
        let count = 0;
        let lastHit = 0;
        let lastShown = 0;
        let matched = false; // oldingi qator namunaga mos keldimi
        const lines = splitLines(value);
        const prefix = (sign, lno, col) => (opts.noName || opts.heading ? '' : `${name}${sign}`)
          + (opts.number ? `${lno}${sign}` : '') + (opts.column && col ? `${col}${sign}` : '');
        const show = (lno, sign, chars, match) => {
          if (opts.break && !lastShown) separate('');
          else if ((before || after) && (!lastShown || lno > lastShown + 1)) separate('--');
          // -o da mos joyi yo‘q qator hech narsa chiqarmaydi va "oxirgi ko‘rsatilgan" sanalmaydi
          const print = (col, text) => {
            if (opts.heading && !lastShown) push(name);
            lastShown = lno;
            push(prefix(sign, lno, col) + text);
          };
          if (!opts.only || opts.invert) {
            print(match ? column(chars, match[0]) : Number(opts.invert && sign === ':'), lines[lno - 1]);
            return;
          }
          for (let m = match; m && m[0] < m[1]; m = find(chars, m[1])) print(column(chars, m[0]), chars.slice(m[0], m[1]).join(''));
        };
        for (let lno = 1; lno <= lines.length; lno++) {
          const full = max >= 0 && count >= max;
          const trailing = lastHit && lno <= lastHit + after;
          if (full && !trailing) break;
          // git: oxirgi bo‘sh qatorga faqat mos kelmagan qatordan sakrab o‘tilganda yetib boradi
          if (lno === lines.length && value.endsWith('\n') && lines[lno - 1] === ''
            && (lno === 1 || matched || trailing || opts.invert || type === 'P')) break;
          const chars = Array.from(lines[lno - 1]);
          const match = find(chars, 0);
          matched = Boolean(match);
          if (!full && Boolean(match) !== Boolean(opts.invert)) {
            count++;
            lastHit = lno;
            if (opts.without) return;
            if (opts.quiet || opts.list) {
              success = true;
              if (!opts.quiet) push(name);
              return;
            }
            if (opts.count) continue;
            for (let n = Math.max(lastShown + 1, lno - before, 1); n < lno; n++) show(n, '-', null, null);
            success = true;
            show(lno, ':', chars, match);
          } else if (!opts.count && lastHit && lno <= lastHit + after) {
            show(lno, '-', chars, match);
          }
        }
        if (opts.without) {
          success = true;
          if (!opts.quiet) push(name);
        } else if (opts.count && count) {
          success = true;
          if (!opts.quiet) push(`${opts.noName ? '' : `${name}:`}${count}`);
        }
      };

      let hint = false;
      try {
        sources.forEach(([name, value]) => grepFile(name, value));
        if (!success && !opts.invert && !opts.without && !opts.quiet && !opts.untracked && !opts.cached && !revs.length) {
          hint = untracked(f => !this.isTracked(f)).some(([, value]) => splitLines(value).some(line => find(Array.from(line), 0)));
        }
      } catch (e) {
        if (e.tooBig) return tooBig();
        if (!e.tooLong) throw e;
        out.push({ cls: 'term-muted', text: '(Simulyator: faqat birinchi 5000 qator ko‘rsatildi.)' });
      }

      const code = success ? 0 : 1;
      const note = text => ({ cls: 'term-muted', text });
      if (opts.quiet) return { code, lines: [note(`(chiqish kodi: ${code ? '1 — mos qator yo‘q' : '0 — mos qator bor'})`)] };
      if (success) return { code, lines: out };
      const lines = [note(opts.without ? '(mos fayl topilmadi)' : '(mos qator topilmadi)')];
      if (hint) lines.push(note('git grep faqat kuzatuvdagi fayllardan qidiradi. Yangi fayllar uchun --untracked qo‘shing yoki avval git add qiling.'));
      return { code, lines };
    }

    // "--" siz yozilgan yo‘l ishchi papkada bormi (git shunday tekshiradi)
    grepPathExists(path) {
      const clean = path.replace(/^(\.\/+)+/, '');
      if (clean === '.' || (clean === '' && path !== '')) return true;
      return Object.keys(this.files).some(f => f === clean || f.startsWith(`${clean.replace(/\/+$/, '')}/`))
        || Boolean(clean && this.outerLink(clean));
    }

    // ---------- Commit grafi bo‘ylab yurish ----------

    ancestors(id) {
      const seen = new Set();
      const queue = [id];
      while (queue.length) {
        const cur = queue.pop();
        if (seen.has(cur)) continue;
        seen.add(cur);
        queue.push(...this.getCommit(cur).parents);
      }
      return seen;
    }

    isAncestor(a, b) {
      return this.ancestors(b).has(a);
    }

    mergeBase(a, b) {
      const ofB = this.ancestors(b);
      const common = [...this.ancestors(a)].filter(id => ofB.has(id));
      return common.find(id => !common.some(other => other !== id && this.isAncestor(id, other)));
    }

    getParent(commit, n = 1) {
      const pid = commit.parents[n - 1];
      return pid ? this.getCommit(pid) : null;
    }

    // ---------- git archive (repozitoriyni o‘zgartirmaydi) ----------

    // Buyruqda yozilgan yo‘ldagi fayl (submodule ichida ham): { files, name, isDir, parentOk } yoki { error }
    fileAt(path) {
      const clean = cleanPath(path);
      if (clean === null) return { outside: true };
      const under = (files, dir) => Object.keys(files).some(f => f.startsWith(`${dir}/`));
      const target = this.writeTarget(clean);
      if (target.error) return { isDir: this.linkFiles().some(f => f === clean || f.startsWith(`${clean}/`)), error: target.error };
      const { files, name } = target;
      const cut = name.lastIndexOf('/');
      return {
        files,
        name,
        isDir: !name || under(files, name) || /(^|\/)\.git$/.test(name),
        parentOk: cut < 0 || under(files, name.slice(0, cut))
      };
    }

    // "-o" yoki ">" uchun fayl ochiladimi: { files, name } yoki { reason } / { error }
    archiveTarget(path) {
      const at = this.fileAt(path);
      if (at.outside) return { error: [{ cls: 'term-err', text: `error: simulyatorda arxivni faqat loyiha papkasi ichiga yozish mumkin: '${path}'` }] };
      if (at.isDir || (path.endsWith('/') && !at.error)) return { reason: 'Is a directory' };
      if (at.error) return { error: at.error };
      return at.parentOk ? at : { reason: 'No such file or directory' };
    }

    // words — "git archive" dan keyingi so‘zlar, operatorlar bilan
    archiveCommand(words) {
      const fatal = text => [{ cls: 'term-err', text: `fatal: ${text}` }];
      const unsupported = what => this.unsupportedOption('archive', what);
      const usage = [
        'usage: git archive [<options>] <tree-ish> [<path>...]',
        '   or: git archive --list',
        '   or: git archive --remote <repo> [--exec <cmd>] [<options>] <tree-ish> [<path>...]',
        '   or: git archive --remote <repo> [--exec <cmd>] --list'
      ].map(text => ({ cls: 'term-muted', text }));
      const usageError = text => [{ cls: 'term-err', text: `error: ${text}` }, ...usage];
      const needsValue = name => [{ cls: 'term-err', text: `error: ${name} requires a value` }];

      // Shell qismi: "> fayl" va "| tar -t"
      let args = words;
      let pipe = null;
      let redirect = null;
      const bar = args.findIndex(w => w.op === '|');
      if (bar >= 0) {
        const [command, ...rest] = args.slice(bar + 1);
        args = args.slice(0, bar);
        const tar = command === 'tar' && rest.every(w => typeof w === 'string') ? tarOptions(rest) : null;
        if (command === 'tar' && (tar ? !tar.list : rest.some(w => /^(-?[a-z]*x|--extract)/.test(w)))) return NO_EXTRACT;
        if (!tar || tar.missing || (tar.file !== undefined && tar.file !== '-')) {
          return [{ cls: 'term-err', text: 'error: simulyatorda "git archive" dan keyin faqat "| tar -t" ishlaydi.' }];
        }
        pipe = tar;
      }
      const arrow = args.findIndex(w => typeof w !== 'string');
      if (arrow >= 0) {
        const [{ op }, path, ...rest] = args.slice(arrow);
        args = [...args.slice(0, arrow), ...rest];
        if (typeof path !== 'string') return [{ cls: 'term-err', text: "bash: syntax error near unexpected token `newline'" }];
        if (op !== '>' || pipe || args.some(w => typeof w !== 'string') || /^\d$/.test(args[args.length - 1] ?? '')) {
          return [{ cls: 'term-err', text: 'error: simulyatorda yo‘naltirishning faqat "git archive ... > fayl" ko‘rinishi ishlaydi.' }];
        }
        const target = this.archiveTarget(path);
        if (target.reason) return [{ cls: 'term-err', text: `bash: ${path}: ${target.reason}` }];
        if (target.error) return target.error;
        redirect = { ...target, path };
      }

      // git avval -o ni o‘qib faylni ochadi, qolgan opsiyalarni keyin tekshiradi
      let output;
      const kept = [];
      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--' || arg === '--end-of-options') {
          kept.push(...args.slice(i));
          break;
        }
        if (arg === '-o' || arg === '--output') {
          if (i + 1 === args.length) return needsValue(arg === '-o' ? "switch `o'" : "option `output'");
          output = args[++i];
        } else if (arg.startsWith('-o')) output = arg.slice(2);
        else if (arg.startsWith('--output=')) output = arg.slice(9);
        else if (arg === '--no-output') output = undefined;
        else kept.push(arg);
      }
      let out = null;
      if (output) {
        const target = this.archiveTarget(output);
        if (target.reason) return fatal(`could not open '${output}' for writing: ${target.reason}`);
        if (target.error) return target.error;
        out = { ...target, path: output };
      }

      const long = ['format', 'prefix', 'add-file', 'verbose', 'worktree-attributes', 'list', 'output', 'remote', 'exec', 'mtime', 'add-virtual-file', 'recurse'];
      const valued = ['format', 'prefix', 'add-file'];
      const supported = [...valued, 'verbose', 'worktree-attributes', 'list'];
      const opts = { prefix: '' };
      const extras = []; // --add-file: [nom, matn]
      const names = [];
      for (let i = 0; i < kept.length; i++) {
        const arg = kept[i];
        if (arg === '--' || arg === '--end-of-options') {
          // tree-ish dan keyingi "--" tashlanadi, undan keyingi hamma narsa yo‘l
          names.push(...kept.slice(i + 1));
          break;
        }
        if (arg.startsWith('--')) {
          const equals = arg.indexOf('=');
          const typed = arg.slice(2, equals < 0 ? undefined : equals);
          const attached = equals < 0 ? undefined : arg.slice(equals + 1);
          const negated = typed.startsWith('no-');
          const base = negated ? typed.slice(3) : typed;
          const found = long.includes(base) ? [base] : long.filter(name => base && name.startsWith(base));
          if (!found.length) return usageError(`unknown option \`${arg.slice(2)}'`);
          const [name] = found;
          if (name === 'output') return fatal('Unexpected option --output');
          if (found.length > 1 || !supported.includes(name)) return unsupported(arg);
          if (negated) {
            if (name === 'add-file') extras.length = 0;
            else opts[name] = name === 'prefix' ? '' : undefined;
          } else if (!valued.includes(name)) {
            if (attached !== undefined) return [{ cls: 'term-err', text: `error: option \`${name}' takes no value` }];
            opts[name] = name !== 'verbose' || !opts.verbose;
          } else {
            const value = attached ?? kept[++i];
            if (value === undefined) return needsValue(`option \`${name}'`);
            if (name !== 'add-file') {
              opts[name] = value;
              continue;
            }
            const at = this.fileAt(value);
            if (value && at.isDir) return fatal(`Not a regular file: ${value}`);
            if (!value || !at.files || !Object.hasOwn(at.files, at.name)) return fatal(`File not found: ${value}`);
            extras.push([opts.prefix + at.name.slice(at.name.lastIndexOf('/') + 1), at.files[at.name]]);
          }
        } else if (arg.length > 1 && arg.startsWith('-')) {
          for (const { 1: digits, 2: ch, index: match } of arg.slice(1).matchAll(/(\d+)|([^])/g)) {
            if (digits) opts.level = Number(digits);
            else if (ch === 'v') opts.verbose = !opts.verbose; // git da 1 bitli hisoblagich: "-vv" o‘chiradi
            else if (ch === 'l') opts.list = true;
            else if (ch === 'o') return match === arg.length - 2 && i + 1 === kept.length ? needsValue("switch `o'") : fatal('Unexpected option --output');
            else if (ch === 'h') return usage;
            else return usageError(`unknown switch \`${ch}'`);
          }
        } else {
          names.push(arg);
        }
      }

      const target = out || redirect;
      if (out && (redirect || pipe)) {
        return [{ cls: 'term-err', text: 'error: simulyatorda -o bilan birga ">" yoki "|" yozib bo‘lmaydi.' }];
      }
      // Faylga yozish: bitta natija qatori va eslatmalar
      const save = (text, message, notes = []) => {
        target.files[target.name] = text;
        return [{ cls: 'term-ok', text: message }, ...notes.map(note => ({ cls: 'term-muted', text: note }))];
      };

      if (opts.list) {
        if (names.length) return fatal(`extra command line parameter '${names[0]}'`);
        if (pipe) return tarError(...NOT_TAR);
        return target ? save(`${ARCHIVE_FORMATS.join('\n')}\n`, `Formatlar ro‘yxati ${target.path} ga yozildi`) : ARCHIVE_FORMATS.map(text => ({ cls: '', text }));
      }
      const [treeish, ...specs] = names;
      const budget = { steps: ARCHIVE_STEPS };
      if (treeish === undefined) return usage;

      const fromName = out && ARCHIVE_FORMATS.find(f => out.path.length > f.length + 1 && out.path.endsWith(`.${f}`));
      const format = opts.format ?? (fromName || 'tar');
      if (!ARCHIVE_FORMATS.includes(format)) return fatal(`Unknown archive format '${format}'`);
      if (opts.level !== undefined && (format === 'tar' || opts.level > 9)) return fatal(`Argument not supported for format '${format}': -${opts.level}`);

      const tree = this.archiveTree(treeish);
      if (tree.error) return tree.error;
      const { snapshot, commit } = tree;

      const paths = [];
      for (const spec of specs) {
        if (!spec) return fatal('empty string is not a valid pathspec. please use . instead if you meant to match all paths');
        if (spec.startsWith(':')) return unsupported(spec);
        const clean = cleanPath(spec);
        if (clean === null) return fatal(`${spec}: '${spec}' is outside repository at '~/${this.folder}'`);
        const slash = clean && /\/\.?$/.test(spec);
        const wild = !slash && /[*?[\\]/.test(clean);
        paths.push({ spec, name: clean, slash, glob: wild ? globMatcher(clean, false, budget) : null, inner: new Map() });
      }
      // git turgan papkasining nomini harfma-harf ham solishtiradi: "[a]/*" "[a]" papkasidagi fayllarga mos keladi
      const rest = ({ name, glob, inner }, path) => {
        const cut = path.lastIndexOf('/');
        const dir = path.slice(0, cut);
        if (!glob || cut < 0 || !name.startsWith(`${dir}/`)) return false;
        if (!inner.has(dir)) inner.set(dir, globMatcher(name.slice(dir.length + 1), false, budget));
        return inner.get(dir)(path.slice(cut + 1));
      };
      // Yo‘lning o‘zi, papka ichi yoki namuna. Namuna papka nomiga mos kelsa, ichidagi fayllar olinmaydi
      const matches = (spec, path, isDir) => !spec.name || path.startsWith(`${spec.name}/`)
        || (path === spec.name && (isDir || !spec.slash)) || Boolean(spec.glob && spec.glob(path));

      const files = Object.keys(snapshot).sort();
      const isLink = f => Boolean(linkId(snapshot[f]));
      const dirs = new Set(files.flatMap(parentDirs));
      for (const path of paths) {
        if (path.name && !files.some(f => matches(path, f, isLink(f)) || rest(path, f)) && ![...dirs].some(d => matches(path, d, true))) {
          return fatal(`pathspec '${path.spec}' did not match any files`);
        }
      }

      // export-ignore arxivlanayotgan daraxtdagi .gitattributes dan olinadi (--worktree-attributes: faqat ishchi papkadagidan)
      const source = opts['worktree-attributes'] ? this.files : snapshot;
      // Eng ichki papka birinchi. Fayl yo‘q papkalar ro‘yxatda ham yo‘q: chuqur yo‘lda har papkani tekshirib o‘tirmaydi
      const rules = Object.keys(source).filter(f => /(^|\/)\.gitattributes$/.test(f)).sort((a, b) => b.length - a.length)
        .map(f => ({ dir: f.slice(0, -'.gitattributes'.length), list: parseExportIgnore(String(source[f]), budget) }));
      const checked = new Map();
      const ignored = (path, isDir) => {
        if (checked.has(path)) return checked.get(path);
        const base = path.slice(path.lastIndexOf('/') + 1);
        let rule;
        for (const { dir, list } of rules) {
          if (!path.startsWith(dir)) continue;
          const relative = path.slice(dir.length);
          rule = list.findLast(r => (isDir || !r.dirOnly) && r.match(r.anchored ? relative : base));
          if (rule) break;
        }
        checked.set(path, Boolean(rule?.set));
        return checked.get(path);
      };

      const { prefix } = opts;
      const entries = prefix.endsWith('/') ? [prefix.replace(/\/+$/, '/')] : [];
      let count = 0;
      const added = new Set();
      for (const f of files) {
        if (paths.length && !paths.some(path => matches(path, f, isLink(f)) || rest(path, f))) continue;
        const parents = parentDirs(f);
        if (parents.some(dir => ignored(dir, true))) continue;
        // git papkani ichidagi fayl ko‘rilganda yozadi: fayl ignore bo‘lsa ham papka qoladi, faqat ichki papkalari ignore bo‘lsa yo‘q
        for (const dir of parents) {
          if (added.has(dir)) continue;
          added.add(dir);
          entries.push(`${prefix}${dir}/`);
        }
        if (ignored(f, isLink(f))) continue;
        entries.push(`${prefix}${f}${isLink(f) ? '/' : ''}`);
        if (!isLink(f)) count++;
      }
      const shown = opts.verbose ? entries.map(text => ({ cls: 'term-muted', text })) : [];
      entries.push(...extras.map(([name]) => name));
      count += extras.length;
      const archive = [`[git archive] format=${format} commit=${commit.id}`, ...entries].join('\n') + '\n';

      if (pipe) return [...shown, ...tarListing(archive, pipe.gzip, true)];
      if (!target) {
        return [...shown, { cls: 'term-muted', text: 'Haqiqiy Git bu yerda arxivning ikkilik (binary) baytlarini terminalga chiqaradi. Faylga yozing: -o loyiha.zip, yoki tarkibini ko‘ring: | tar -t' }];
      }
      const notes = [];
      if (redirect && !opts.format && /\.(zip|tgz|tar\.gz)$/.test(target.path)) {
        notes.push(`Eslatma: ">" da format fayl nomidan olinmaydi — ${target.path} aslida tar. Format uchun -o ${target.path} yoki --format yozing.`);
      }
      const dirty = [...this.staged].some(f => f !== target.name) || this.unstagedChanges().some(m => m.file !== target.name);
      if (dirty) notes.push('Eslatma: arxivga faqat commit qilingan mazmun kiradi — ishchi papkadagi o‘zgarishlar va untracked fayllar unda yo‘q.');
      return [...shown, ...save(archive, `Arxiv tayyor: ${target.path} (${format}, ${count} ta fayl)`, notes)];
    }

    // <rev> yoki <rev>:<papka> -> { snapshot, commit } yoki { error }
    archiveTree(treeish) {
      const fail = text => ({ error: [{ cls: 'term-err', text: `fatal: ${text}: ${treeish}` }] });
      const invalid = () => fail('not a valid object name');
      if (treeish.includes('^{')) return { error: this.unsupportedOption('archive', treeish) };
      const colon = treeish.indexOf(':');
      if (colon === 0) return this.indexValue(treeish.slice(1)) === undefined ? invalid() : fail('not a tree object');
      const commit = this.resolveRev(colon < 0 ? treeish : treeish.slice(0, colon));
      if (!commit) return invalid();
      let dir = colon < 0 ? '' : treeish.slice(colon + 1);
      if (/^\.\.?(\/|$)/.test(dir)) dir = cleanPath(dir);
      else dir = dir.replace(/\/$/, '');
      const slash = treeish.endsWith('/');
      if (dir === null || (dir && dir.split('/').some(part => ['', '.', '..'].includes(part)))) return invalid();
      if (!dir) return { snapshot: commit.snapshot, commit };
      if (Object.hasOwn(commit.snapshot, dir)) return slash ? invalid() : fail('not a tree object');
      const inside = Object.keys(commit.snapshot).filter(f => f.startsWith(`${dir}/`));
      if (!inside.length) return invalid();
      return { snapshot: Object.fromEntries(inside.map(f => [f.slice(dir.length + 1), commit.snapshot[f]])), commit };
    }

    // tar -tf <fayl> va unzip -l <fayl>: faqat simulyatorda yasalgan arxiv ro‘yxati
    listArchive([command, ...words]) {
      if (words.some(w => typeof w !== 'string')) {
        return [{ cls: 'term-err', text: `error: simulyatorda "${command}" bilan ">" va "|" ishlamaydi.` }];
      }
      const read = path => {
        const at = this.fileAt(path);
        if (at.isDir) return { isDir: true };
        return { text: at.files ? fileIn(at.files, at.name) : undefined };
      };
      if (command === 'unzip') {
        const [flag, path, extra] = words;
        if (flag !== '-l' || !path || extra !== undefined) return flag && flag !== '-l' ? NO_EXTRACT : tarError('usage: unzip -l <fayl>');
        const found = [path, `${path}.zip`].map(name => ({ name, ...read(name) })).find(f => f.text !== undefined);
        if (!found) return tarError(`unzip:  cannot find or open ${path}, ${path}.zip or ${path}.ZIP.`);
        const [header, ...entries] = String(found.text).split('\n');
        if (ARCHIVE_HEADER.exec(header)?.[1] !== 'zip') {
          return [...tarError(`unzip:  cannot find zipfile directory in ${found.name}`), { cls: 'term-muted', text: `${found.name} zip arxiv emas.` }];
        }
        const names = entries.filter(Boolean);
        return [`Archive:  ${found.name}`, ...names, '---------', `${names.length} files`].map(text => ({ cls: '', text }));
      }
      const opts = tarOptions(words);
      if (!opts) return NO_EXTRACT;
      if (!opts.list || opts.file === undefined || opts.file === '-') {
        return words.length && !opts.list ? NO_EXTRACT : tarError('usage: tar -tf <fayl>');
      }
      const { text, isDir } = read(opts.file);
      if (isDir) return tarError(`tar: ${opts.file}: Cannot read: Is a directory`, 'tar: Error is not recoverable: exiting now');
      if (text === undefined) return tarError(`tar: ${opts.file}: Cannot open: No such file or directory`, 'tar: Error is not recoverable: exiting now');
      return tarListing(String(text), opts.gzip, false);
    }

    // HEAD, HEAD~2, HEAD^, HEAD@{1}, branch, tag, remote/branch yoki hash -> commit (topilmasa null)
    resolveRev(rev) {
      const [, name, suffix] = rev.match(/^(.+?)((?:[~^]\d*)*)$/) || [];
      if (!name) return null;
      const reflogMatch = name.match(/^(?:HEAD|@)@\{(\d+)\}$/);
      let id = null;
      if (name === 'HEAD' || name === '@') id = this.getHeadCommitId();
      else if (reflogMatch) id = this.reflog[Number(reflogMatch[1])]?.head;
      else if (Object.hasOwn(this.branches, name)) id = this.branches[name];
      else if (Object.hasOwn(this.tags, name)) id = this.tags[name];
      else if (Object.hasOwn(this.tracking, name)) id = this.tracking[name];
      else if (/^[0-9a-f]{4,}$/.test(name)) id = name;
      let commit = (id && this.getCommit(id)) || null;

      for (const [, op, num] of suffix.matchAll(/([~^])(\d*)/g)) {
        const n = num === '' ? 1 : Number(num);
        if (op === '^') {
          if (commit && n > 0) commit = this.getParent(commit, n);
        } else {
          for (let i = 0; i < n && commit; i++) commit = this.getParent(commit);
        }
      }
      return commit;
    }

    // "A..B" -> A dan keyingi B gacha commitlar (eskisidan yangisiga), oddiy rev -> bitta commit
    resolveRange(rev) {
      if (!rev.includes('..')) {
        const commit = this.resolveRev(rev);
        return commit && [commit];
      }
      const [from, to] = rev.split('..').map(r => this.resolveRev(r || 'HEAD'));
      if (!from || !to) return null;
      const skip = this.ancestors(from.id);
      const wanted = this.ancestors(to.id);
      return this.commits.filter(c => wanted.has(c.id) && !skip.has(c.id));
    }

    // Branch ochadi. origin/x kabi refdan ochilsa, git kabi unga bog‘laydi va shu haqdagi qatorni qaytaradi
    createBranch(name, start, rev) {
      const isLocal = Object.hasOwn(this.branches, rev) || Object.hasOwn(this.tags, rev);
      this.branches[name] = start.id;
      this.getBranchColor(name);
      if (!rev || isLocal || !Object.hasOwn(this.tracking, rev)) return [];
      this.upstream[name] = this.splitRef(rev);
      return [{ cls: 'term-muted', text: `branch '${name}' set up to track '${rev}'.` }];
    }

    // git tag [-a] [-f] [-m xabar] <nom> [commit] | -d <nom>... | -l
    tagCommand(args) {
      const mIdx = args.indexOf('-m');
      const names = args.filter((a, i) => !a.startsWith('-') && (mIdx === -1 || i !== mIdx + 1));
      const opts = args.filter((a, i) => a.startsWith('-') && (mIdx === -1 || i !== mIdx + 1));
      const has = (...list) => list.some(o => opts.includes(o));
      const unknown = opts.find(o => !['-a', '--annotate', '-m', '-f', '--force', '-d', '--delete', '-l', '--list'].includes(o));
      if (unknown) {
        return [{ cls: 'term-err', text: `error: simulyatorda "git tag ${unknown}" opsiyasi qo‘llab-quvvatlanmaydi.` }];
      }
      if (has('-d', '--delete')) {
        if (!names.length) return [{ cls: 'term-err', text: 'Tag nomini kiriting: git tag -d <nom>' }];
        return names.map(name => {
          if (!Object.hasOwn(this.tags, name)) return { cls: 'term-err', text: `error: tag '${name}' not found.` };
          const id = this.tags[name];
          setTag(this, name, null);
          return { cls: 'term-warn', text: `Deleted tag '${name}' (was ${id})` };
        });
      }
      if (has('-l', '--list') && names.length) {
        return [{ cls: 'term-err', text: 'error: simulyatorda git tag -l namuna (pattern) qabul qilmaydi.' }];
      }
      if (has('-l', '--list') || !args.length) {
        const tags = Object.keys(this.tags);
        return tags.length ? tags.map(t => ({ cls: 'term-warn', text: t })) : [{ cls: 'term-muted', text: '(taglar yo‘q)' }];
      }
      const [name, rev = 'HEAD'] = names;
      if (!name) return [{ cls: 'term-err', text: 'Tag nomini kiriting: git tag <nom>' }];
      if (names.length > 2) return [{ cls: 'term-err', text: 'fatal: too many arguments' }];
      if (has('-a', '--annotate', '-m') && !args[mIdx + 1 || args.length]) {
        return [{ cls: 'term-err', text: `Xabar kiriting: git tag -a ${name} -m "xabar"` }];
      }
      if (!this.isRefName(name)) return [{ cls: 'term-err', text: `fatal: '${name}' is not a valid tag name.` }];
      const target = this.resolveRev(rev);
      if (!target) return [{ cls: 'term-err', text: `fatal: Failed to resolve '${rev}' as a valid ref.` }];
      if (Object.hasOwn(this.tags, name) && !has('-f', '--force')) {
        return [{ cls: 'term-err', text: `fatal: tag '${name}' already exists` }];
      }
      // Xabarsiz tag annotated tagdan olinsa, o‘sha tag obyektining o‘ziga ko‘rsatadi
      const note = has('-a', '--annotate', '-m')
        ? { name, message: args[mIdx + 1], order: ++tagOrder, after: this.commits[this.commits.length - 1].id }
        : !Object.hasOwn(this.branches, rev) && Object.hasOwn(this.tags, rev) ? this.annotated.get(rev) : undefined;
      setTag(this, name, target.id, note);
      return [{ cls: 'term-ok', text: `Tag yaratildi: ${name} → ${target.id}` }];
    }

    // ---------- git notes ----------
    // log/show opsiyasi: --notes[=<ref>], --no-notes. Boshqa opsiya bo‘lsa false
    parseNotesFlag(arg, notes) {
      const [, show, ref] = arg.match(/^--(show-)?notes(?:=(.*))?$/) || [];
      if (ref !== undefined) {
        notes.extra.push(notesRef(ref));
        if (show) notes.byDefault = true; // Git: --show-notes=<ref> asosiy refni ham ko‘rsatadi
      } else if (arg === '--notes' || arg === '--show-notes') notes.byDefault = true;
      else if (arg === '--no-notes') Object.assign(notes, { byDefault: false, extra: [] });
      else return false;
      return true;
    }

    // Qaysi notes reflari ko‘rsatiladi: asosiysi (--oneline da faqat --notes bilan) birinchi turadi
    displayedNotes({ byDefault, extra }, oneline) {
      const useDefault = byDefault ?? (!oneline && !extra.length);
      const refs = [...new Set([...(useDefault ? [NOTES_REF] : []), ...extra])];
      const warnings = extra.filter(ref => !this.notes.has(ref))
        .map(ref => ({ cls: 'term-warn', text: `warning: notes ref ${ref} is invalid` }));
      return { refs, warnings };
    }

    noteLines(id, refs, oneline) {
      return refs.flatMap(ref => {
        const text = this.notes.get(ref)?.get(id);
        if (text === undefined) return [];
        const title = ref === NOTES_REF ? 'Notes:' : `Notes (${ref.slice('refs/notes/'.length)}):`;
        const block = [title, ...splitLines(text).map(line => `    ${line}`)];
        return (oneline ? [...block, ''] : ['', ...block]).map(line => ({ cls: '', text: line }));
      });
    }

    // Note yozadi (text = null bo‘lsa o‘chiradi). Xato bo‘lsa uning qatorini qaytaradi
    setNote(ref, id, text) {
      let entries = this.notes.get(ref);
      if (text === null) {
        entries?.delete(id);
        return null;
      }
      if (!entries) {
        const fail = why => ({ cls: 'term-err', text: `fatal: update_ref failed for ref '${ref}': ${why}` });
        if (!isNotesRefName(ref)) return fail(`refusing to update ref with bad name '${ref}'`);
        const other = [...this.notes.keys()].find(k => k.startsWith(`${ref}/`) || ref.startsWith(`${k}/`));
        if (other) return fail(`cannot lock ref '${ref}': '${other}' exists; cannot create '${ref}'`);
        entries = new Map();
        this.notes.set(ref, entries);
      }
      entries.set(id, text);
      this.noteBlobs.set(noteBlobId(text), text);
      return null;
    }

    // git notes uchun <object>: faqat commit
    noteTarget(name, severity = 'fatal') {
      const error = text => ({ error: [{ cls: 'term-err', text }] });
      if (name.includes(':') || name.includes('^{')) return error(`error: simulyatorda note faqat commitga qo‘yiladi, "${name}" qo‘llab-quvvatlanmaydi.`);
      if (!Object.hasOwn(this.branches, name) && Object.hasOwn(this.tags, name) && this.annotated.has(name)) {
        return error(`error: simulyatorda annotated tag obyektiga note qo‘yilmaydi. Uning commiti uchun: ${name}~0`);
      }
      const commit = this.resolveRev(name);
      if (commit) return { commit };
      return error(severity === 'fatal' ? `fatal: failed to resolve '${name}' as a valid ref.` : `error: Failed to resolve '${name}' as a valid ref.`);
    }

    // git notes [--ref <nom>] [list|add|append|copy|edit|show|remove|prune|get-ref] ...
    notesCommand(args) {
      const err = text => [{ cls: 'term-err', text }];
      let ref = NOTES_REF;
      let i = 0;
      for (; i < args.length && args[i].startsWith('-') && args[i] !== '--'; i++) {
        if (args[i] === '--no-ref') ref = NOTES_REF;
        else if (args[i].startsWith('--ref=')) ref = notesRef(args[i].slice(6));
        else if (args[i] === '--ref') {
          if (++i === args.length) return err("error: option `ref' requires a value");
          ref = notesRef(args[i]);
        } else return this.unsupportedOption('notes', args[i]);
      }
      // "git notes -- x" da x subcommand hisoblanmaydi
      const dashed = args[i] === '--';
      if (dashed) i++;
      const sub = args[i++] ?? 'list';
      if (sub === 'merge') return err('error: simulyatorda "git notes merge" qo‘llab-quvvatlanmaydi.');
      if ((dashed && i <= args.length) || !Object.hasOwn(NOTES_OPTS, sub)) {
        return [...err(`error: unknown subcommand: \`${sub}'`), ...err('usage: git notes [--ref <notes-ref>] [list [<object>]]')];
      }

      const known = NOTES_OPTS[sub];
      const opts = new Set();
      const parts = []; // -m, -F, -C matnlari, yozilgan tartibda
      const names = [];
      const rest = args.slice(i);
      for (let k = 0; k < rest.length; k++) {
        const arg = rest[k];
        if (arg === '--') {
          names.push(...rest.slice(k + 1));
          break;
        }
        if (!arg.startsWith('-') || arg === '-') {
          names.push(arg);
          continue;
        }
        // "--message=x", "-mx" va "-fm x" ko‘rinishlari
        let flag = arg;
        let value;
        if (arg.startsWith('--')) {
          const eq = arg.indexOf('=');
          if (eq > 0) [flag, value] = [arg.slice(0, eq), arg.slice(eq + 1)];
        } else {
          flag = arg.slice(0, 2);
          const tail = arg.slice(2);
          if (tail) {
            if (VALUE_OPTS.includes(known[flag])) value = tail;
            else if (Object.hasOwn(known, flag)) rest.splice(k + 1, 0, `-${tail}`);
          }
        }
        const opt = Object.hasOwn(known, flag) ? known[flag] : null;
        if (!opt || (value !== undefined && !VALUE_OPTS.includes(opt))) return this.unsupportedOption(`notes ${sub}`, arg);
        if (!VALUE_OPTS.includes(opt)) {
          opts.add(opt);
          continue;
        }
        if (value === undefined) value = rest[++k];
        if (value === undefined) return err(`error: ${flag.startsWith('--') ? `option \`${flag.slice(2)}'` : `switch \`${flag[1]}'`} requires a value`);
        if (opt === 'message') parts.push({ text: value, strip: true });
        else if (opt === 'file') {
          if (value === '-') return this.unsupportedOption(`notes ${sub}`, '-F -');
          const path = this.linkPath(value);
          const text = fileIn(this.files, path);
          if (text === undefined || linkId(text)) return err(`fatal: could not open or read '${value}': No such file or directory`);
          parts.push({ text: String(text), strip: true });
        } else {
          if (this.noteBlobs.has(value)) parts.push({ text: this.noteBlobs.get(value) });
          else if (value.includes(':')) return err(`error: simulyatorda -C faqat note blob id sini oladi (git notes list), "${value}" qo‘llab-quvvatlanmaydi.`);
          else if (this.resolveRev(value)) return err(`fatal: cannot read note data from non-blob object '${value}'.`);
          else return err(`fatal: failed to resolve '${value}' as a valid ref.`);
        }
      }

      const max = { copy: 2, remove: Infinity, prune: 0, 'get-ref': 0 }[sub] ?? 1;
      if (names.length > max || (sub === 'copy' && !names.length)) {
        return [...err(`error: too ${names.length > max ? 'many' : 'few'} arguments`), ...err(`usage: ${NOTES_USAGE[sub]}`)];
      }

      const muted = text => ({ cls: 'term-muted', text });
      const entries = this.notes.get(ref) || new Map();
      const noNote = id => err(`error: no note found for object ${id}.`);
      const exists = (verb, id) => err(`error: Cannot ${verb} notes. Found existing notes for object ${id}. Use '-f' to overwrite existing notes`);
      const overwriting = id => ({ cls: 'term-warn', text: `Overwriting existing notes for object ${id}` });
      const flag = ref === NOTES_REF ? '' : ` --notes=${ref.slice('refs/notes/'.length)}`;
      const logHint = name => `git log${flag} yoki git show${flag} ${name}`;

      if (sub === 'get-ref') return [{ cls: '', text: ref }];
      // Simulyatorda commit obyektlari o‘chirilmaydi, shuning uchun egasiz note qolmaydi
      if (sub === 'prune') return [muted('Tozalanadigan note yo‘q: note bog‘langan commitlar repozitoriyda turibdi.')];
      if (sub === 'list' && !names.length) {
        return [...entries.keys()].sort().map(id => ({ cls: '', text: `${noteBlobId(entries.get(id))} ${id}` }));
      }

      if (sub === 'remove') {
        const targets = names.length ? names : ['HEAD'];
        const gone = new Set();
        let failed = false;
        const lines = targets.map(name => {
          const { commit, error } = this.noteTarget(name, 'error');
          if (error) {
            failed = true;
            return error[0];
          }
          if (entries.has(commit.id) && !gone.has(commit.id)) {
            gone.add(commit.id);
            return { cls: 'term-warn', text: `Removing note for object ${name}` };
          }
          if (!opts.has('ignoreMissing')) failed = true;
          return { cls: opts.has('ignoreMissing') ? 'term-warn' : 'term-err', text: `Object ${name} has no note` };
        });
        // Git kabi: bitta xato bo‘lsa, hech biri o‘chirilmaydi
        if (!failed) gone.forEach(id => this.setNote(ref, id, null));
        else if (gone.size) lines.push(muted('Xato borligi uchun hech qaysi note o‘chirilmadi.'));
        return lines;
      }

      if (sub === 'copy') {
        const from = this.noteTarget(names[0]);
        if (from.error) return from.error;
        const to = this.noteTarget(names[1] ?? 'HEAD');
        if (to.error) return to.error;
        const lines = [];
        if (entries.has(to.commit.id)) {
          if (!opts.has('force')) return exists('copy', to.commit.id);
          lines.push(overwriting(to.commit.id));
        }
        if (!entries.has(from.commit.id)) return [...lines, ...err(`error: missing notes on source object ${from.commit.id}. Cannot copy.`)];
        const failed = this.setNote(ref, to.commit.id, entries.get(from.commit.id));
        return [...lines, failed || muted(`Note nusxalandi: ${logHint(names[1] ?? 'HEAD')} da ko‘rinadi.`)];
      }

      // Git bu ogohlantirishni <object> ni tekshirishdan oldin chiqaradi
      const lines = [];
      if (sub === 'edit' && parts.length) {
        lines.push(
          { cls: 'term-warn', text: "The -m/-F/-c/-C options have been deprecated for the 'edit' subcommand." },
          { cls: 'term-warn', text: "Please use 'git notes add -f -m/-F/-c/-C' instead." }
        );
      }
      const name = names[0] ?? 'HEAD';
      const { commit, error } = this.noteTarget(name);
      if (error) return [...lines, ...error];
      const { id } = commit;
      const old = entries.get(id);
      if (sub === 'list') return old === undefined ? noNote(id) : [{ cls: '', text: noteBlobId(old) }];
      if (sub === 'show') return old === undefined ? noNote(id) : splitLines(old).map(text => ({ cls: '', text }));

      if (sub === 'add' && old !== undefined) {
        if (opts.has('force')) lines.push(overwriting(id));
        else if (parts.length) return exists('add', id);
      }
      if (!parts.length) {
        return [...lines, ...err(`Xabar kiriting: git notes ${sub === 'append' ? 'append' : 'add -f'} -m "izoh"${names.length ? ` ${name}` : ''} (simulyatorda muharrir yo‘q)`)];
      }
      // Git har bir -m/-F dan keyin butun matnni tozalaydi, -C dan keyin esa yo‘q. Oxirgisida bir marta tozalash shu natijani beradi
      const cut = parts.map(part => !!part.strip).lastIndexOf(true) + 1;
      const join = (all, next) => (all ? `${all}\n\n${next}` : next);
      let text = parts.slice(cut).reduce((all, part) => join(all, part.text), stripSpace(parts.slice(0, cut).map(part => part.text).join('\n\n')));
      if (sub === 'append' && old) text = text ? `${old}\n\n${text}` : old;
      if (!text && !opts.has('allowEmpty')) {
        this.setNote(ref, id, null);
        return [...lines, { cls: 'term-warn', text: `Removing note for object ${id}` }];
      }
      const failed = this.setNote(ref, id, text);
      if (failed) return [...lines, failed];
      return [...lines, muted(`Note saqlandi: ${logHint(name)} da ko‘rinadi. Rebase yoki cherry-pick qilingan yangi commitga o‘tmaydi.`)];
    }

    notesSyncError(command) {
      return [{ cls: 'term-err', text: `error: simulyatorda "git ${command}" notes reflarini (refs/notes/*) qo‘llab-quvvatlamaydi: note faqat shu repozitoriyda qoladi.` }];
    }

    // Lokal branch yoki remote/branch turgan commit
    branchTip(name) {
      if (Object.hasOwn(this.branches, name)) return this.branches[name];
      return Object.hasOwn(this.tracking, name) ? this.tracking[name] : null;
    }

    // ---------- git rm, git clean va .gitignore ----------

    // Faqat ildizdagi .gitignore o‘qiladi. Natija: (yo‘l, papkami) -> { rule, path } yoki null.
    // path — qoida mos kelgan joy: yo‘lning o‘zi yoki uni yashirgan papka
    ignoreLookup() {
      const rules = parseIgnore(String(fileIn(this.files, '.gitignore') ?? ''));
      const lastRule = (path, isDir) => {
        const name = path.slice(path.lastIndexOf('/') + 1);
        return rules.findLast(r => (isDir || !r.dirOnly) && r.match(r.anchored ? path : name));
      };
      return (path, isDir = false) => {
        if (!rules.length) return null;
        // Papkaning o‘zi ignore qilingan bo‘lsa, ichidagi faylni "!" bilan qaytarib bo‘lmaydi
        const hidden = parentDirs(path).find(dir => lastRule(dir, true)?.negate === false);
        const rule = hidden === undefined ? lastRule(path, isDir) : lastRule(hidden, true);
        return rule ? { rule, path: hidden ?? path } : null;
      };
    }

    // fayl -> uni yashirgan yo‘l (faylning o‘zi yoki papkasi) yoki null
    ignoreMatcher() {
      const lookup = this.ignoreLookup();
      return file => {
        const hit = lookup(file, Boolean(linkId(fileIn(this.files, file))));
        return hit && !hit.rule.negate ? hit.path : null;
      };
    }

    // git check-ignore [-v [-n]] [-q] [--no-index] <yo‘l>...
    checkIgnoreCommand(args) {
      const { error, opts, names } = this.parsePathArgs('check-ignore', args, {
        '-v': 'verbose', '--verbose': 'verbose', '-n': 'non-matching', '--non-matching': 'non-matching',
        '-q': 'quiet', '--quiet': 'quiet', '--no-index': 'no-index'
      });
      if (error) return error;
      const has = o => opts.includes(o);
      const fatal = text => [{ cls: 'term-err', text: `fatal: ${text}` }];
      if (!names.length) return fatal('no path specified');
      if (has('quiet') && names.length > 1) return fatal('--quiet is only valid with a single pathname');
      if (has('quiet') && has('verbose')) return fatal('cannot have both --quiet and --verbose');
      if (has('non-matching') && !has('verbose')) return fatal('--non-matching is only valid with --verbose');

      const lookup = this.ignoreLookup();
      const tracked = has('no-index') ? [] : this.trackedFiles();
      const lines = [];
      const notes = [];
      for (const name of names) {
        const path = [];
        const outside = `${name}: '${name}' is outside repository at '~/${this.folder}'`;
        if (/^(\/|~(\/|$)|[a-z]:[/\\])/i.test(name)) return fatal(outside); // to‘liq yo‘l
        for (const part of name.split('/')) {
          if (part === '..' && !path.length) return fatal(outside);
          if (part === '..') path.pop();
          else if (part && part !== '.') path.push(part);
        }
        const clean = path.join('/');
        const inside = this.outerLink(clean);
        if (inside) return fatal(`Pathspec '${name}' is in submodule '${inside}'`);
        const isDir = Boolean(linkId(fileIn(this.files, clean))) || Object.keys(this.files).some(f => f.startsWith(`${clean}/`));
        // Kuzatuvdagi faylga (va ichida shunday fayl bor papkaga) .gitignore ta’sir qilmaydi
        const isTracked = tracked.some(f => f === clean || f.startsWith(`${clean}/`));
        // Git "papka/" ni papkaning ichi deb tekshiradi
        const hit = clean && !isTracked ? lookup(name.endsWith('/') ? `${clean}/` : clean, isDir) : null;
        if (hit && (has('verbose') || !hit.rule.negate)) {
          lines.push({ cls: hit.rule.negate ? 'term-ok' : 'term-warn', text: has('verbose') ? `.gitignore:${hit.rule.line}:${hit.rule.text}\t${name}` : name });
          if (hit.rule.negate) notes.push(`${name} — "!" qoidasi sabab ignore qilinmaydi.`);
        } else {
          if (has('non-matching')) lines.push({ cls: '', text: `::\t${name}` });
          notes.push(isTracked
            ? `${name} kuzatuvda (tracked), .gitignore unga ta’sir qilmaydi. Kuzatuvdan chiqarish: git rm --cached ${name}`
            : `${name} ignore qilinmagan.`);
        }
      }
      if (has('quiet')) return [{ cls: 'term-muted', text: `(chiqish kodi: ${lines.length ? '0 — ignore qilingan' : '1 — ignore qilinmagan'})` }];
      return [...lines, ...notes.map(text => ({ cls: 'term-muted', text }))];
    }

    // "--" dan keyingi hamma narsa yo‘l hisoblanadi
    parsePathArgs(command, args, known) {
      const cut = args.indexOf('--');
      const res = this.parseRemoteArgs(command, cut === -1 ? args : args.slice(0, cut), known);
      return res.error || cut === -1 ? res : { ...res, names: [...res.names, ...args.slice(cut + 1)] };
    }

    // Indexdagi barcha fayllar
    trackedFiles() {
      const conflicts = this.op ? this.op.conflicts : [];
      return [...new Set([...Object.keys(this.committedFiles), ...this.staged, ...conflicts])].filter(f => this.isTracked(f)).sort();
    }

    rmCommand(args) {
      const { error, opts, names } = this.parsePathArgs('rm', args, {
        '-f': 'force', '--force': 'force', '-r': 'recursive', '--cached': 'cached', '-n': 'dry', '--dry-run': 'dry',
        '-q': 'quiet', '--quiet': 'quiet', '--ignore-unmatch': 'ignore-unmatch'
      });
      if (error) return error;
      if (!names.length) return [{ cls: 'term-err', text: 'fatal: No pathspec was given. Which files should I remove?' }];
      const has = o => opts.includes(o);

      const tracked = this.trackedFiles();
      const links = this.trackedLinks();
      const chosen = new Set();
      for (const spec of names) {
        const matches = tracked.map(f => [f, matchPath(links.includes(f) ? spec.replace(/\/+$/, '') : spec, f)]).filter(([, kind]) => kind);
        if (!matches.length && !has('ignore-unmatch')) {
          return [{ cls: 'term-err', text: `fatal: pathspec '${spec}' did not match any files` }];
        }
        if (!has('recursive') && matches.some(([, kind]) => kind === 'inside')) {
          return [{ cls: 'term-err', text: `fatal: not removing '${spec}' recursively without -r` }];
        }
        matches.forEach(([f]) => chosen.add(f));
      }
      const files = [...chosen].sort();
      const modules = has('cached') ? [] : files.filter(f => links.includes(f));
      if (files.some(f => links.includes(f))) {
        const refused = this.checkGitmodules(true);
        if (refused) return refused;
      }

      // Stage qilingan submodule ichida yana o‘zgarish bor: git uni --cached bilan ham -f siz olib tashlamaydi
      const pinned = has('force') ? [] : files.filter(f => links.includes(f) && this.staged.has(f) && this.linkNotes(f).length);
      if (pinned.length) {
        return [
          `error: the following ${pinned.length > 1 ? 'files have' : 'file has'} staged content different from both the`,
          'file and the HEAD:',
          ...pinned.map(f => `    ${f}`),
          '(use -f to force removal)'
        ].map(text => ({ cls: 'term-err', text }));
      }

      // Boshqa joyda saqlanmagan mazmun -f siz o‘chirilmaydi. Bitta fayl rad etilsa, hech biriga tegilmaydi
      // Conflictdagi fayl bundan mustasno, conflictdagi submodule esa yo‘q: ichida saqlanmagan ish bo‘lishi mumkin
      if (!has('force') && !has('cached')) {
        const unsaved = files.filter(f => Object.hasOwn(this.files, f) && (this.files[f] !== this.committedFiles[f] || (links.includes(f) && (this.staged.has(f) || this.linkNotes(f).length)))
          && !(this.op && this.op.conflicts.has(f) && !(this.isPopulated(f) && Object.hasOwn(this.committedFiles, f))));
        const refused = [
          [unsaved.filter(f => this.staged.has(f)), 'changes staged in the index'],
          [unsaved.filter(f => !this.staged.has(f)), 'local modifications']
        ].filter(([list]) => list.length);
        if (refused.length) {
          return refused.flatMap(([list, reason]) => [
            `error: the following ${list.length > 1 ? 'files have' : 'file has'} ${reason}:`,
            ...list.map(f => `    ${f}`),
            '(use --cached to keep the file, or -f to force removal)'
          ]).map(text => ({ cls: 'term-err', text }));
        }
      }

      const lines = [];
      if (!has('dry')) {
        for (const f of files) {
          if (this.op) this.op.conflicts.delete(f);
          if (modules.includes(f)) lines.push(...this.forgetModule(f));
          if (!has('cached')) delete this.files[f];
          this.unstageFile(f);
          if (Object.hasOwn(this.committedFiles, f)) {
            this.staged.add(f);
            this.removed.add(f);
          }
        }
      }
      return has('quiet') ? lines : [...lines, ...files.map(f => ({ cls: 'term-warn', text: `rm '${f}'` }))];
    }

    cleanCommand(args) {
      const { error, opts, names } = this.parsePathArgs('clean', args, {
        '-n': 'dry', '--dry-run': 'dry', '-f': 'force', '--force': 'force', '-d': 'dirs', '-x': 'all', '-X': 'only-ignored',
        '-q': 'quiet', '--quiet': 'quiet'
      });
      if (error) return error;
      const has = o => opts.includes(o);
      if (!has('dry') && !has('force')) {
        return [
          { cls: 'term-err', text: 'fatal: clean.requireForce is true and -f not given: refusing to clean' },
          { cls: 'term-muted', text: 'O‘chirilgan untracked faylni Git qaytara olmaydi. Avval ko‘ring: git clean -n, keyin o‘chiring: git clean -f' }
        ];
      }
      if (has('all') && has('only-ignored')) return [{ cls: 'term-err', text: "fatal: options '-x' and '-X' cannot be used together" }];

      const ignoredBy = this.ignoreMatcher();
      // Boshqa repozitoriy (submodule papkasi) faqat -ff bilan o‘chadi
      const isLink = f => Boolean(linkId(this.files[f]));
      const deep = opts.filter(o => o === 'force').length > 1;
      const removable = new Set(Object.keys(this.files)
        .filter(f => (deep || !isLink(f)) && !this.isTracked(f) && (has('all') || Boolean(ignoredBy(f)) === has('only-ignored'))));
      const tracked = this.trackedFiles();
      const everything = [...new Set([...Object.keys(this.files), ...tracked])];
      const inside = (list, dir) => list.filter(f => f.startsWith(`${dir}/`));
      const wanted = (path, isDir) => !names.length || names.some(spec => matchPath(spec, path, isDir));

      // Hamma fayli o‘chadigan papka bitta "papka/" bo‘lib ko‘rinadi. Yo‘l yozilmasa, papkalar uchun -d kerak
      const items = new Map();
      let skipped = false;
      for (const f of removable) {
        const dirs = isLink(f) ? [...parentDirs(f), f] : parentDirs(f);
        const whole = dirs.find(dir => wanted(dir, true) && inside(everything, dir).every(other => removable.has(other)));
        const inUntrackedDir = dirs.length > 0 && !inside(tracked, dirs[dirs.length - 1]).length;
        if (whole === undefined && !wanted(f, false)) continue;
        if (!has('dirs') && !names.length && (whole !== undefined || (inUntrackedDir && !has('only-ignored')))) skipped = true;
        else if (whole !== undefined) items.set(`${whole}/`, [...inside(everything, whole), ...(whole === f ? [f] : [])]);
        else items.set(f, [f]);
      }
      const repos = deep || !(has('dirs') || names.length) ? [] : this.linkFiles()
        .filter(f => !this.isTracked(f) && (has('all') || Boolean(ignoredBy(f)) === has('only-ignored')) && [...parentDirs(f), f].some(dir => wanted(dir, true)));
      if (!has('dry')) {
        new Set([...items.values()].flat()).forEach(f => {
          if (isLink(f)) this.detachModule(f);
          delete this.files[f];
        });
      }
      if (has('quiet')) return [];
      if (repos.length) {
        return [
          ...[...items.keys()].sort().map(item => ({ cls: 'term-warn', text: `${has('dry') ? 'Would remove' : 'Removing'} ${item}` })),
          ...repos.map(f => ({ cls: 'term-muted', text: `${has('dry') ? 'Would skip' : 'Skipping'} repository ${f}` })),
          { cls: 'term-muted', text: 'Submodule papkasi alohida repozitoriy: uni saqlanmagan ishlari bilan o‘chirish uchun git clean -ffd' }
        ];
      }
      if (!items.size) {
        return [{ cls: 'term-muted', text: `Tozalanadigan untracked fayl yo‘q${skipped ? ' (untracked papkalar uchun -d qo‘shing)' : ''}.` }];
      }
      return [...items.keys()].sort().map(item => ({ cls: 'term-warn', text: `${has('dry') ? 'Would remove' : 'Removing'} ${item}` }));
    }

    // ---------- Snapshotlar va ishchi papka ----------

    // HEAD + stage qilingan o‘zgarishlar: "git commit" yozadigan holat
    stagedSnapshot() {
      const snapshot = { ...this.committedFiles };
      this.staged.forEach(f => {
        if (this.isStagedDeletion(f)) delete snapshot[f];
        else snapshot[f] = this.indexValue(f);
      });
      return snapshot;
    }

    // Indexdagi mazmun. Fayllar uchun u ishchi papkadagi matn bilan bir, submodule esa stage qilingandan keyin ham surilishi mumkin
    indexValue(f) {
      if (this.removed.has(f)) return undefined;
      return this.staged.has(f) ? this.linkIndex.get(f) ?? fileIn(this.files, f) : fileIn(this.committedFiles, f);
    }

    // Fayl indexda bormi (conflictdagi fayl ham kuzatuvda)
    isTracked(f) {
      if (this.op && this.op.conflicts.has(f)) return true;
      return !this.removed.has(f) && (this.staged.has(f) || Object.hasOwn(this.committedFiles, f));
    }

    isStagedDeletion(f) {
      return this.removed.has(f) || !Object.hasOwn(this.files, f);
    }

    // Indexga ishchi papkadagi holatni yozadi ("git add" kabi)
    stageFile(f) {
      // "git add" qilingan fayl endi "revert -n" yozgan holatidan farq qilsa ham --abort uni to‘xtatmaydi
      if (this.revertN) this.revertN.written.delete(f);
      if (this.op && this.op.type === 'revert') this.op.written?.delete(f);
      this.linkIndex.delete(f); // yangi qiymatini syncLinks yozadi
      if (this.files[f] === this.committedFiles[f]) return this.unstageFile(f);
      this.staged.add(f);
      if (Object.hasOwn(this.files, f)) this.removed.delete(f);
      else this.removed.add(f);
    }

    // Index yozuvi HEAD dagidek bo‘ladi
    unstageFile(f) {
      this.staged.delete(f);
      this.removed.delete(f);
      this.linkIndex.delete(f);
    }

    clearStaged() {
      this.staged.clear();
      this.removed.clear();
      this.linkIndex.clear();
    }

    changedFiles(a, b) {
      return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(f => a[f] !== b[f]);
    }

    // Commitning o‘zgarishi (patch-id kabi): bir xil o‘zgarish upstreamda bor-yo‘qligini bilish uchun
    patchKey(commit) {
      const parent = this.getParent(commit);
      const base = parent ? parent.snapshot : {};
      return JSON.stringify(this.changedFiles(base, commit.snapshot).sort().map(f => [f, base[f], commit.snapshot[f]]));
    }

    // 3 tomonlama merge, fayl darajasida: ikkala tomon bir faylni turlicha o‘zgartirsa — conflict
    mergeSnapshots(base, ours, theirs, label) {
      const snapshot = {};
      const conflicts = [];
      const notes = [];
      for (const f of new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])) {
        const [b, o, t] = [base[f], ours[f], theirs[f]];
        let result;
        if (o === t || b === t) {
          result = o;
        } else if (b === o) {
          result = t;
        } else if (o === undefined || t === undefined) {
          conflicts.push({ file: f, kind: 'modify/delete' });
          result = o === undefined ? t : o;
        } else if (linkId(o) && linkId(t)) {
          const merged = this.mergeLinks(f, linkId(b), linkId(o), linkId(t));
          if (merged.id) notes.push({ cls: 'term-muted', text: `Note: Fast-forwarding submodule ${f} to ${merged.id}` });
          else conflicts.push({ file: f, kind: 'submodule', reason: merged.reason, theirs: linkId(t) });
          result = merged.id ? linkTo(merged.id) : o;
        } else if (linkId(o) || linkId(t)) {
          conflicts.push({ file: f, kind: 'distinct types' });
          result = o;
        } else {
          conflicts.push({ file: f, kind: b === undefined ? 'add/add' : 'content' });
          result = `<<<<<<< HEAD\n${o}\n=======\n${t}\n>>>>>>> ${label}`;
        }
        if (result !== undefined) snapshot[f] = result;
      }
      return { snapshot, conflicts, notes };
    }

    // HEAD dan snap ga o‘tishda ustidan yozilib ketadigan saqlanmagan fayllar
    findOverwritten(snap) {
      const subs = this.populatedPaths();
      return this.changedFiles(this.committedFiles, snap).filter(f => {
        const staged = this.staged.has(f);
        const kind = this.overSubmodule(f, snap[f], subs);
        if (kind === 'clash') return true;
        if (kind === 'link') return (staged || this.removed.has(f)) && this.indexValue(f) !== snap[f];
        if (this.removed.has(f)) return f in this.files || f in snap;
        if (this.files[f] === this.committedFiles[f]) return false;
        if (!(f in this.files) && !staged) return false;
        const untracked = !(f in this.committedFiles);
        return !(this.files[f] === snap[f] && (staged || untracked));
      });
    }

    untrackedFiles() {
      return Object.fromEntries(Object.entries(this.files).filter(([f]) => !this.isTracked(f)));
    }

    // Faqat HEAD va snap orasida farq qilgan fayllarni yangilaydi, qolgan o‘zgarishlar saqlanadi
    writeFiles(snap) {
      const changed = this.changedFiles(this.committedFiles, snap);
      changed.forEach(f => {
        if (f in snap) this.files[f] = snap[f];
        else if (!this.removed.has(f)) delete this.files[f]; // indexda yo‘q fayl — untracked, unga tegilmaydi
      });
      return changed;
    }

    moveTree(snap) {
      this.writeFiles(snap).forEach(f => this.unstageFile(f));
      this.committedFiles = { ...snap };
    }

    moveHead(id) {
      if (this.detached) this.head = id;
      else this.branches[this.head] = id;
    }

    // Commit yaratadi, HEAD ni suradi va fayllarni moslaydi.
    // remote: hamkasb commiti yoki pull yaratgan merge (missiyalar uni foydalanuvchi ishi deb hisoblamaydi)
    // author: rebase, cherry-pick va amend asl muallifni saqlaydi, qolgan hammasi foydalanuvchiniki
    addCommit(message, parents, snapshot, remote = Boolean(this.op && this.op.remote), author = (this.op && this.op.author) || 'Siz') {
      this.revertN = null; // git kabi: commit qilinsa revert -n holati tugaydi
      const rebasing = this.op && this.op.type === 'rebase' ? this.op : null;
      const branch = (rebasing && rebasing.branch) || (this.detached ? 'detached' : this.head);
      const id = genHash(this.counter++);
      this.commits.push({
        id,
        message,
        parents,
        branch,
        lane: rebasing ? rebasing.lane : this.computeLane(branch),
        snapshot: { ...snapshot },
        time: now(),
        author,
        ...(remote && { remote })
      });
      this.moveTree(snapshot);
      this.moveHead(id);
      return id;
    }

    commitStaged(message) {
      const snapshot = this.stagedSnapshot();
      const type = this.op && this.op.type;
      const parents = type === 'merge' ? this.op.parents : [this.getHeadCommitId()];
      // Ishchi papka commitdan keyin o‘zgarmaydi
      const files = this.files;
      this.files = { ...files };
      const id = this.addCommit(message, parents, snapshot);
      this.files = files;
      this.clearStaged();
      if (type === 'merge' || (type === 'revert' && !this.op.todo?.length)) this.op = null;
      if (this.op && (type === 'rebase' || type === 'cherry-pick' || type === 'revert')) this.op.message = null;
      if (type === 'rebase') this.op.remote = false;
      if (this.op) this.op.author = null;
      if (type === 'cherry-pick' && !this.op.todo.length) this.op = null;
      this.reflog.unshift({ head: id, action: `commit${type ? ` (${type})` : ''}: ${message}` });
      return { cls: 'term-ok', text: `[${this.detached ? 'detached' : this.head} ${id}] ${message}` };
    }

    // --amend va -a li commit: bayroqlar chapdan o‘ngga o‘qiladi, notanishi rad etiladi (jim tashlab yuborilmaydi)
    commitWithFlags(words) {
      const fail = (...texts) => texts.map(text => ({ cls: 'term-err', text }));
      const opts = { message: null, noEdit: false, allowEmpty: false, all: false };
      let amend = false;
      let unknown = null;
      let messages = 0;
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        // -m "x", -am "x", -amx, -mx
        const flag = word.match(/^-(a*)m(.*)$/);
        if (flag) {
          if (!flag[2] && i + 1 === words.length) return fail('error: switch `m\' requires a value');
          opts.message = (flag[2] || words[++i]).trimEnd();
          opts.all = opts.all || Boolean(flag[1]);
          messages++;
        } else if (word === '--all' || /^-a+$/.test(word)) opts.all = true;
        else if (word === '--amend') amend = true;
        else if (word === '--no-edit') opts.noEdit = true;
        else if (word === '--allow-empty') opts.allowEmpty = true;
        else unknown = unknown ?? word;
      }
      const form = amend ? '--amend' : opts.all ? '-a' : '-mxabar';
      if (messages > 1) return fail(`Simulyatorda ${form} bilan faqat bitta -m ishlaydi.`);
      if (unknown !== null) {
        if (opts.all && !unknown.startsWith('-')) return fail(`fatal: paths '${unknown} ...' with -a does not make sense`);
        return fail(`Simulyatorda ${form} bilan "${unknown}" qo‘llab-quvvatlanmaydi. Mumkin: -a, -m "xabar", --no-edit, --allow-empty.`);
      }
      if (amend) return this.amendCommit(opts);

      if (!opts.all && this.op && this.op.conflicts.size) return this.unmergedError();
      const restore = this.saveIndex();
      const blocked = opts.all && this.stageTracked();
      if (blocked) return blocked;
      // git kabi tartib: avval commit qiladigan narsa bormi, keyin xabar
      if (!this.staged.size && !opts.allowEmpty && !(this.op && this.op.type === 'merge')) {
        restore();
        return this.nothingToCommit(opts.all);
      }
      const message = opts.message ?? this.revertN?.message ?? (this.op ? this.op.message : null);
      if (!message || !message.trim()) {
        restore();
        return fail(opts.message === null ? 'Xabar kiriting: git commit -m "feat: ..."' : 'Aborting commit due to empty commit message.');
      }
      if (this.op && this.op.type === 'rebase') {
        this.op.remote = false; // --continue emas, foydalanuvchining o‘z commiti
        this.op.author = null;
      }
      return [this.commitStaged(message)];
    }

    nothingToCommit(all) {
      const warn = text => ({ cls: 'term-warn', text });
      if (!all) return [warn('Hech narsa stage qilinmagan. Avval "git add ." qiling.')];
      const mods = this.unstagedChanges();
      if (!mods.length) return [warn('nothing to commit, working tree clean')];
      if (mods.some(m => m.status !== 'untracked')) return [warn('no changes added to commit')];
      return [
        warn('nothing added to commit but untracked files present'),
        { cls: 'term-muted', text: 'git commit -a yangi (untracked) fayllarni olmaydi: avval git add <fayl> qiling.' }
      ];
    }

    // Index va conflict ro‘yxatini eslab qoladi: commit bo‘lmasa, -a hech narsani stage qilmagandek qoladi
    saveIndex() {
      const staged = [...this.staged];
      const removed = [...this.removed];
      const links = [...this.linkIndex];
      const conflicts = this.op ? [...this.op.conflicts] : [];
      return () => {
        this.clearStaged();
        staged.forEach(f => this.staged.add(f));
        removed.forEach(f => this.removed.add(f));
        links.forEach(([f, value]) => this.linkIndex.set(f, value));
        conflicts.forEach(f => this.op.conflicts.add(f));
      };
    }

    // git commit -a: kuzatuvdagi fayllarning o‘zgarish va o‘chirilishini stage qiladi, untracked fayllarga tegmaydi.
    // Conflictdagi fayllar ham qo‘shiladi (git kabi, belgilari bilan bo‘lsa ham). Xato bo‘lsa qatorlarini qaytaradi
    stageTracked() {
      const conflicts = this.op ? [...this.op.conflicts] : [];
      const empty = conflicts.find(f => linkId(fileIn(this.files, f)) && !this.isPopulated(f));
      if (empty) {
        return [
          { cls: 'term-err', text: `error: '${empty}' does not have a commit checked out` },
          { cls: 'term-err', text: 'fatal: updating files failed' }
        ];
      }
      const changed = this.getModifiedFiles().filter(m => m.status === 'modified').map(m => m.file);
      // "git rm --cached" qilingan fayl endi untracked: qayta qo‘shilmaydi
      const staged = [...this.staged].filter(f => !(this.removed.has(f) && Object.hasOwn(this.files, f)));
      if (this.op) this.op.conflicts.clear();
      new Set([...conflicts, ...staged, ...changed]).forEach(f => this.stageFile(f));
      return null;
    }

    // git commit --amend: HEAD o‘rniga o‘sha ota-onalar va muallif bilan yangi commit; eskisi grafikda va reflogda qoladi
    amendCommit({ message, noEdit, allowEmpty, all }) {
      const fail = (...texts) => texts.map(text => ({ cls: 'term-err', text }));
      const type = this.op && this.op.type;
      // cherry-pick: faqat commit kutib turganda (git dagi CHERRY_PICK_HEAD)
      if (type === 'merge' || (type === 'cherry-pick' && this.op.message)) {
        return fail(`fatal: You are in the middle of a ${type} -- cannot amend.`);
      }
      const old = this.getCommit(this.getHeadCommitId());
      if (!old) return fail('fatal: You have nothing to amend.');
      if (!all && this.op && this.op.conflicts.size) return this.unmergedError();

      const restore = this.saveIndex();
      const blocked = all && this.stageTracked();
      if (blocked) return blocked;
      const snapshot = this.stagedSnapshot();
      const parent = this.getParent(old);
      if (!allowEmpty && old.parents.length < 2 && !this.changedFiles(parent ? parent.snapshot : {}, snapshot).length) {
        restore();
        return fail(
          'You asked to amend the most recent commit, but doing so would make',
          'it empty. You can repeat your command with --allow-empty, or you can',
          'remove the commit entirely with "git reset HEAD^".'
        );
      }
      if (message === null && !noEdit) {
        restore();
        return fail('Xabar kiriting: git commit --amend -m "..." yoki --no-edit (muharrir bu yerda yo‘q)');
      }
      if (message === null) message = old.message;
      if (!message.trim()) {
        restore();
        return fail('Aborting commit due to empty commit message.');
      }

      const pushed = Object.values(this.tracking).some(tip => this.ancestors(tip).has(old.id));
      // Ishchi papka commitdan keyin o‘zgarmaydi
      const files = this.files;
      this.files = { ...files };
      // Hamkasb commitining faqat xabarini o‘zgartirish uni foydalanuvchi ishiga aylantirmaydi
      const id = this.addCommit(message, [...old.parents], snapshot, Boolean(old.remote && !this.staged.size), old.author);
      this.files = files;
      this.clearStaged();
      // rebase davom etadi (op.message tegilmaydi: git kabi keyin stage qilingani o‘sha xabar bilan commit bo‘ladi)
      if ((type === 'revert' && !this.op.todo?.length) || (type === 'cherry-pick' && !this.op.todo.length)) this.op = null;
      if (this.op && type === 'revert') this.op.message = null; // qolgan commitlar uchun --continue kutiladi
      this.reflog.unshift({ head: id, action: `commit (amend): ${message}` });
      const lines = [{ cls: 'term-ok', text: `[${this.detached ? 'detached' : this.head} ${id}] ${message}` }];
      if (pushed) lines.push({ cls: 'term-muted', text: 'Eski commit serverda bor: oddiy git push rad etiladi (o‘z branchingizda git push --force).' });
      return lines;
    }

    // ---------- merge va rebase (pull ham shulardan foydalanadi) ----------

    // Merge xabarining oxiri: git main ga qo‘shilayotganda "into main" yozmaydi
    mergeInto() {
      if (this.detached) return ' into HEAD';
      return this.head === 'main' ? '' : ` into ${this.head}`;
    }

    mergeCommit(srcId, { source, message, action, noFf, ffOnly, remote = false }) {
      const curId = this.getHeadCommitId();
      if (this.isAncestor(srcId, curId)) return [{ cls: 'term-muted', text: 'Already up to date.' }];
      const cur = this.getCommit(curId);
      const src = this.getCommit(srcId);

      // Fast-forward: tarix ajralmagan, faqat pointer suriladi
      if (this.isAncestor(curId, srcId) && !noFf) {
        const dirty = this.findOverwritten(src.snapshot);
        if (dirty.length) return this.overwriteError('merge', dirty);
        this.moveTree(src.snapshot);
        this.moveHead(srcId);
        this.reflog.unshift({ head: srcId, action: `${action}: Fast-forward` });
        return [
          { cls: 'term-muted', text: `Updating ${curId}..${srcId}` },
          { cls: 'term-ok', text: 'Fast-forward' }
        ];
      }

      const baseId = this.mergeBase(curId, srcId);
      if (!baseId) {
        return [
          { cls: 'term-err', text: 'fatal: refusing to merge unrelated histories' },
          { cls: 'term-muted', text: `Joriy branch va ${source} ning umumiy commiti yo‘q: bular boshqa-boshqa loyihalar.` }
        ];
      }
      if (ffOnly) return [{ cls: 'term-err', text: 'fatal: Not possible to fast-forward, aborting.' }];

      const base = this.getCommit(baseId);
      const res = this.mergeSnapshots(base.snapshot, cur.snapshot, src.snapshot, source);
      const dirty = this.staged.size ? [...this.staged] : this.findOverwritten(res.snapshot);
      if (dirty.length) return this.overwriteError('merge', dirty);

      if (res.conflicts.length) {
        this.op = { type: 'merge', message, remote, parents: [curId, srcId], conflicts: new Set() };
        return this.pauseOnConflict(res);
      }
      const id = this.addCommit(message, [curId, srcId], res.snapshot, remote);
      this.reflog.unshift({ head: id, action: `${action}: Merge made` });
      return [...res.notes, { cls: 'term-ok', text: `Merge made by the 'ort' strategy: '${source}' → '${this.detached ? 'HEAD' : this.head}' (${id})` }];
    }

    // "git rebase main x": x ga o‘tib, uni main ustiga ko‘chiradi. x branch bo‘lmasa (tag, hash) HEAD detached bo‘ladi
    rebaseOther(ontoId, target, name) {
      const branch = Object.hasOwn(this.branches, name) ? name : null;
      const commit = branch ? this.getCommit(this.branches[branch]) : this.resolveRev(name);
      if (!commit) return [{ cls: 'term-err', text: `fatal: no such branch/commit '${name}'` }];
      const holder = branch && this.branchHolder(branch);
      if (holder) return this.branchInUseError(branch, holder);
      return this.startRebase(ontoId, { target, other: { name, branch, id: commit.id } });
    }

    // Stage qilingan va qilinmagan o‘zgarishlar, submodulelarsiz. Git kabi: submodule surilgani rebase ga to‘sqinlik qilmaydi
    stagedFiles() {
      return [...this.staged].filter(f => !this.linkIndex.has(f) && !linkId(fileIn(this.committedFiles, f)));
    }

    modifiedFiles() {
      return this.getModifiedFiles().filter(m => m.status === 'modified' && !this.staged.has(m.file) && !linkId(fileIn(this.files, m.file)));
    }

    // Saqlanmagan o‘zgarish bo‘lsa rebase boshlanmaydi. null — to‘siq yo‘q
    rebaseBlocked() {
      if (!this.stagedFiles().length && !this.modifiedFiles().length) return null;
      return [
        { cls: 'term-err', text: 'error: cannot rebase: You have unstaged or uncommitted changes.' },
        { cls: 'term-err', text: 'error: Please commit or stash them.' }
      ];
    }

    // upstreamId dan keyingi o‘z commitlarimiz ontoId ustiga ko‘chiriladi.
    // other: joriy branch o‘rniga ko‘chiriladigan { name, branch, id }
    startRebase(ontoId, { target, upstreamId = ontoId, action = 'rebase', other = null }) {
      const curId = other ? other.id : this.getHeadCommitId();
      const blocked = this.rebaseBlocked();
      if (other && blocked) return blocked;
      const upstream = this.ancestors(upstreamId);
      const mine = this.ancestors(curId);
      const own = this.commits.filter(c => mine.has(c.id) && !upstream.has(c.id));
      if (upstreamId === ontoId && mine.has(ontoId) && !own.some(c => c.parents.length > 1)) {
        return other ? this.switchUpToDate(other) : [{ cls: 'term-muted', text: 'Current branch is up to date.' }];
      }
      if (blocked) return blocked;
      const onto = this.getCommit(ontoId);
      const dirty = this.findOverwritten(onto.snapshot);
      if (dirty.length) return this.overwriteError('rebase', dirty);

      // Faqat shu branchdagi commitlar ko‘chiriladi (merge commitlar tashlab ketiladi, git kabi)
      const applied = new Set(this.commits
        .filter(c => upstream.has(c.id) && !mine.has(c.id) && c.parents.length < 2)
        .map(c => this.patchKey(c)));
      this.op = {
        type: 'rebase',
        action,
        branch: other ? other.branch : (this.detached ? null : this.head),
        target,
        lane: onto.lane,
        origHead: curId,
        todo: own.filter(c => c.parents.length < 2),
        applied,
        message: null,
        conflicts: new Set()
      };
      this.moveTree(onto.snapshot);
      this.head = ontoId;
      this.detached = true;
      this.reflog.unshift({ head: ontoId, action: `${action} (start): checkout ${target}` });
      return this.replayRebase();
    }

    // Ko‘chiradigan commit yo‘q: git baribir so‘ralgan branchga o‘tadi
    switchUpToDate({ name, branch, id }) {
      const { snapshot } = this.getCommit(id);
      const dirty = this.findOverwritten(snapshot);
      if (dirty.length) return this.overwriteError('checkout', dirty);
      const moved = this.detached || this.head !== branch;
      this.moveTree(snapshot);
      this.head = branch || id;
      this.detached = !branch;
      if (moved) this.reflog.unshift({ head: id, action: `checkout: moving to ${name}` });
      return [{ cls: 'term-muted', text: `Current branch ${name} is up to date.` }];
    }

    // ---------- Serverlar, remotelar va papkalar ----------

    // https://github.com/a/b.git, git@github.com:a/b, ssh://... -> bitta kalit: github.com/a/b. URL bo‘lmasa (lokal yo‘l ham) null
    serverKey(url) {
      if (/^(\.{0,2}|~|[a-z]:)[/\\]/i.test(url)) return null;
      const hasScheme = /^[a-z][a-z+]*:\/\//i.test(url);
      let rest = url.replace(/^[a-z][a-z+]*:\/\//i, '').replace(/^[^@/]*@/, '');
      if (hasScheme) rest = rest.replace(/^([^/:]*):\d+(?=\/)/, '$1');
      rest = rest.replace(/\/+$/, '').replace(/\.git$/, '').replace(/:\/*/, '/');
      return rest.includes('/') ? rest.replace(/^[^/]+/, host => host.toLowerCase()) : null;
    }

    // Shu URL dagi server. Birinchi marta uchragan URL — GitHub da endi ochilgan bo‘sh repozitoriy
    serverAt(url) {
      const key = this.serverKey(url);
      if (key === null) return null;
      if (!this.servers.has(key)) this.servers.set(key, { head: null, branches: {}, tags: {}, annotated: new Map(), commits: [] });
      return this.servers.get(key);
    }

    serverOf(remoteName) {
      return Object.hasOwn(this.remotes, remoteName) ? this.serverAt(this.remotes[remoteName]) : null;
    }

    remoteNames() {
      return Object.keys(this.remotes).sort();
    }

    // Git "To ..." va "From ..." qatorlarida login va parolni ko‘rsatmaydi
    shownUrl(url) {
      return url.replace(/^([a-z][a-z+]*:\/\/)?[^@/]*@/i, '$1');
    }

    fetchUrl(url) {
      return this.shownUrl(url).replace(/\/+$/, '').replace(/\.git$/, '');
    }

    // "origin/feat/x" -> { remote: 'origin', branch: 'feat/x' }
    splitRef(ref) {
      const remote = Object.keys(this.remotes).find(r => ref.startsWith(`${r}/`));
      return { remote, branch: ref.slice(remote.length + 1) };
    }

    trackedBranch() {
      return !this.detached && Object.hasOwn(this.upstream, this.head) ? this.upstream[this.head] : null;
    }

    // Nomi yozilmagan remote: joriy branch bog‘langani, bo‘lmasa yagona remote yoki origin
    defaultRemote() {
      const tracked = this.trackedBranch();
      if (tracked) return tracked.remote;
      const names = this.remoteNames();
      if (names.length === 1) return names[0];
      return names.includes('origin') ? 'origin' : null;
    }

    // tips dan yetib boriladigan va known da yo‘q commitlar. source tartibi saqlanadi: parent har doim oldin turadi
    missingCommits(source, known, tips) {
      const have = new Set(known.map(c => c.id));
      const byId = new Map(source.map(c => [c.id, c]));
      const wanted = new Set();
      const queue = [...tips];
      while (queue.length) {
        const id = queue.pop();
        if (have.has(id) || wanted.has(id)) continue;
        wanted.add(id);
        queue.push(...byId.get(id).parents);
      }
      return source.filter(c => wanted.has(c.id));
    }

    // Boshqa joyda yozilgan commitlar: missiyalar ularni foydalanuvchi ishi deb hisoblamaydi
    receiveCommits(server, known, tips) {
      return this.missingCommits(server.commits, known, tips).map(c => ({ ...c, remote: true }));
    }

    remoteCommand(args) {
      const [action, ...rest] = args;
      const names = this.remoteNames();
      if (!action || (action === 'show' && !rest.length)) {
        return names.length ? names.map(text => ({ cls: '', text })) : [{ cls: 'term-muted', text: '(remote yo‘q)' }];
      }
      if ((action === '-v' || action === '--verbose') && !rest.length) {
        if (!names.length) return [{ cls: 'term-muted', text: '(remote yo‘q)' }];
        return names.flatMap(n => ['fetch', 'push'].map(way => ({ cls: '', text: `${n}\t${this.remotes[n]} (${way})` })));
      }
      const usages = {
        add: '<nom> <url>', remove: '<nom>', rm: '<nom>', rename: '<eski> <yangi>',
        'set-url': '<nom> <url>', 'get-url': '<nom>', show: '<nom>', prune: '<nom>'
      };
      if (!Object.hasOwn(usages, action)) {
        return [
          { cls: 'term-err', text: action.startsWith('-')
            ? `error: simulyatorda "git remote ${args.join(' ')}" opsiyasi qo‘llab-quvvatlanmaydi.`
            : `error: unknown subcommand: \`${action}'` },
          { cls: 'term-muted', text: 'Mavjud: git remote [-v] | add | remove | rename | set-url | get-url | show | prune' }
        ];
      }
      const option = rest.find(a => a.startsWith('-'));
      if (option) return [{ cls: 'term-err', text: `error: simulyatorda "git remote ${action} ${option}" opsiyasi qo‘llab-quvvatlanmaydi.` }];
      if (rest.length !== usages[action].split(' ').length) {
        return [{ cls: 'term-err', text: `usage: git remote ${action} ${usages[action]}` }];
      }

      const [name, value] = rest;
      const exists = Object.hasOwn(this.remotes, name);
      if (action === 'add') {
        const refused = this.checkRemoteName(name);
        if (refused) return refused;
        this.remotes[name] = value;
        this.serverAt(value);
        return [
          { cls: 'term-ok', text: `Remote qo‘shildi: ${name} → ${value}` },
          { cls: 'term-muted', text: `Yuborish: git push -u ${name} ${this.detached ? '<branch>' : this.head}, olish: git fetch ${name}` }
        ];
      }
      if (!exists) {
        if (action === 'show' || action === 'prune') return this.unknownRemoteError(name);
        return [{ cls: 'term-err', text: `error: No such remote${action.endsWith('-url') ? '' : ':'} '${name}'` }, this.remoteListHint()];
      }
      if (action === 'get-url') return [{ cls: '', text: this.remotes[name] }];
      if (action === 'set-url') {
        this.remotes[name] = value;
        this.serverAt(value);
        return [{ cls: 'term-ok', text: `Remote manzili o‘zgardi: ${name} → ${value}` }];
      }
      if (action === 'rename') return this.renameRemote(name, value);
      if (action === 'remove' || action === 'rm') {
        this.remoteRefs(name).forEach(ref => this.dropTracking(ref));
        for (const b of Object.keys(this.upstream)) if (this.upstream[b].remote === name) delete this.upstream[b];
        delete this.remotes[name];
        return [{ cls: 'term-warn', text: `Remote o‘chirildi: ${name} (serverning o‘ziga tegilmadi)` }];
      }
      const server = this.serverOf(name);
      if (!server) return this.unknownRemoteError(this.remotes[name]);
      if (action === 'show') return this.showRemote(name, server);
      const stale = this.staleRefs(name, server);
      if (!stale.length) return [{ cls: 'term-muted', text: `Eskirgan branch yo‘q: ${name} bilan hammasi mos.` }];
      stale.forEach(ref => this.dropTracking(ref));
      return [
        { cls: '', text: `Pruning ${name}` },
        { cls: '', text: `URL: ${this.remotes[name]}` },
        ...stale.map(ref => ({ cls: 'term-warn', text: ` * [pruned] ${ref}` }))
      ];
    }

    // Yangi remote nomi yaroqlimi? null — ha. "a" va "a/b" birga bo‘lsa, "a/b/x" ref qaysi biriniki ekani noaniq qoladi
    checkRemoteName(name, renamed) {
      if (Object.hasOwn(this.remotes, name)) return [{ cls: 'term-err', text: `error: remote ${name} already exists.` }];
      if (!this.isRefName(name)) return [{ cls: 'term-err', text: `fatal: '${name}' is not a valid remote name` }];
      const others = this.remoteNames().filter(r => r !== renamed);
      const outer = others.find(r => name.startsWith(`${r}/`));
      if (outer) return [{ cls: 'term-err', text: `fatal: remote name '${name}' is a subset of existing remote '${outer}'` }];
      const inner = others.find(r => r.startsWith(`${name}/`));
      if (inner) return [{ cls: 'term-err', text: `fatal: remote name '${name}' is a superset of existing remote '${inner}'` }];
      return null;
    }

    renameRemote(from, to) {
      const refused = this.checkRemoteName(to, from);
      if (refused) return refused;
      for (const ref of this.remoteRefs(from)) {
        const moved = to + ref.slice(from.length);
        const [id, log] = [this.tracking[ref], this.trackingLog[ref]];
        this.dropTracking(ref);
        this.tracking[moved] = id;
        this.trackingLog[moved] = log;
      }
      for (const link of Object.values(this.upstream)) if (link.remote === from) link.remote = to;
      this.remotes[to] = this.remotes[from];
      delete this.remotes[from];
      return [{ cls: 'term-ok', text: `Remote nomi o‘zgardi: ${from} → ${to}` }];
    }

    // Shu remotening lokal tracking reflari
    remoteRefs(name) {
      return Object.keys(this.tracking).filter(ref => ref.startsWith(`${name}/`)).sort();
    }

    // Serverda o‘chirilgan branchlardan qolgan tracking reflar
    staleRefs(name, server) {
      return this.remoteRefs(name).filter(ref => !Object.hasOwn(server.branches, ref.slice(name.length + 1)));
    }

    showRemote(name, server) {
      const rows = Object.keys(server.branches).map(b => [b, Object.hasOwn(this.tracking, `${name}/${b}`)
        ? 'tracked' : `new (next fetch will store in remotes/${name})`]);
      rows.push(...this.staleRefs(name, server).map(ref => [`refs/remotes/${ref}`, "stale (use 'git remote prune' to remove)"]));
      rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
      const width = Math.max(0, ...rows.map(([b]) => b.length));
      const pulls = Object.keys(this.upstream).filter(b => this.upstream[b].remote === name).sort();
      return [
        `* remote ${name}`,
        `  Fetch URL: ${this.remotes[name]}`,
        `  Push  URL: ${this.remotes[name]}`,
        `  HEAD branch: ${server.head || '(unknown)'}`,
        ...(rows.length ? [`  Remote branch${rows.length > 1 ? 'es' : ''}:`, ...rows.map(([b, state]) => `    ${b.padEnd(width)} ${state}`)] : []),
        ...(pulls.length
          ? [`  Local branch${pulls.length > 1 ? 'es' : ''} configured for 'git pull':`, ...pulls.map(b => `    ${b} merges with remote ${this.upstream[b].branch}`)]
          : [])
      ].map(text => ({ cls: '', text }));
    }

    // git clone [-b branch] [-o remote] [--recurse-submodules] <url> [papka]. Joriy repozitoriyga tegmaydi, yonida yangi papka ochadi
    cloneCommand(args) {
      const known = { '-b': 'branch', '--branch': 'branch', '-o': 'origin', '--origin': 'origin' };
      const opts = {};
      const names = [];
      for (let i = 0; i < args.length; i++) {
        const [, flag, inline] = args[i].match(/^(--[^=]+)=(.*)$/) || [null, args[i]];
        if (!flag.startsWith('-')) {
          names.push(args[i]);
          continue;
        }
        if (['--recurse-submodules', '--recursive'].includes(args[i])) {
          opts.recurse = true;
          continue;
        }
        if (!Object.hasOwn(known, flag)) {
          return [
            { cls: 'term-err', text: `error: simulyatorda "git clone ${args[i]}" opsiyasi qo‘llab-quvvatlanmaydi.` },
            { cls: 'term-muted', text: `Mavjud opsiyalar: ${Object.keys(known).join(', ')}, --recurse-submodules` }
          ];
        }
        const value = inline ?? args[++i];
        if (!value) return [{ cls: 'term-err', text: `error: ${flag} requires a value` }];
        opts[known[flag]] = value;
      }
      if (!names.length) return [{ cls: 'term-err', text: 'fatal: You must specify a repository to clone.' }, { cls: 'term-muted', text: 'Masalan: git clone https://github.com/jamoa/blog.git' }];
      if (names.length > 2) return [{ cls: 'term-err', text: 'fatal: Too many arguments.' }];

      const [url, path] = names;
      const key = this.serverKey(url);
      if (key === null) {
        return [
          { cls: 'term-err', text: `fatal: repository '${url}' does not exist` },
          { cls: 'term-muted', text: 'Simulyator papkadan emas, faqat URL dan clone qiladi: git clone https://github.com/jamoa/blog.git' }
        ];
      }
      const folder = path === undefined ? key.split('/').pop() : this.folderName(path);
      const refused = this.checkNewFolder(folder, path, `fatal: destination path '${path ?? folder}' already exists and is not an empty directory.`);
      if (refused) return refused;
      const remote = opts.origin || 'origin';
      if (!this.isRefName(remote)) return [{ cls: 'term-err', text: `fatal: '${remote}' is not a valid remote name` }];

      const { error, state } = this.cloneState({ url, folder, remote, branch: opts.branch });
      if (error) return error;
      if (opts.recurse) state.submodules.set('.', null);
      this.repos.set(folder, state);
      const modules = opts.recurse
        ? this.inRepo(folder, () => this.submoduleUpdate(this.trackedLinks().filter(f => this.moduleAt(f)), ['init', 'recursive'])).lines
        : [];
      const empty = !opts.recurse && Object.values(state.files).some(linkId);
      return [
        { cls: '', text: `Cloning into '${folder}'...` },
        { cls: 'term-ok', text: 'done.' },
        ...(state.detached ? [{ cls: 'term-warn', text: `Note: switching to '${state.head}'. You are in detached HEAD state.` }] : []),
        ...modules,
        { cls: 'term-muted', text: `Yangi repozitoriyga o‘tish: cd ${this.quoteFolder(folder)}` },
        ...(empty ? [{ cls: 'term-muted', text: 'Ichida submodule bor, papkasi hali bo‘sh: git submodule update --init (keyingi safar: git clone --recurse-submodules)' }] : [])
      ];
    }

    // url dagi serverdan olingan yangi repozitoriy. Natija: { state } yoki { error }
    cloneState({ url, folder, remote, branch }) {
      const key = this.serverKey(url);
      if (key === null) return { error: [{ cls: 'term-err', text: `fatal: repository '${url}' does not exist` }] };
      if (!this.servers.has(key)) this.servers.set(key, this.sampleServer(key.split('/').pop()));
      const server = this.servers.get(key);
      if (!server.head) {
        return {
          error: [
            { cls: 'term-err', text: `error: '${url}' — bo‘sh repozitoriy, simulyator uni clone qila olmaydi.` },
            { cls: 'term-muted', text: 'Avval unga mavjud repozitoriydan branch yuboring (git remote add, git push), keyin clone qiling.' }
          ]
        };
      }
      const name = branch || server.head;
      const isBranch = Object.hasOwn(server.branches, name);
      if (!isBranch && !Object.hasOwn(server.tags, name)) {
        return { error: [{ cls: 'term-err', text: `fatal: Remote branch ${name} not found in upstream ${remote}` }] };
      }

      const headId = isBranch ? server.branches[name] : server.tags[name];
      const commits = this.receiveCommits(server, [], [...Object.values(server.branches), ...Object.values(server.tags)]);
      const { snapshot } = commits.find(c => c.id === headId);
      const refs = Object.keys(server.branches).sort().map(b => [`${remote}/${b}`, server.branches[b]]);
      return {
        state: {
          head: isBranch ? name : headId,
          detached: !isBranch,
          branches: isBranch ? { [name]: headId } : {},
          branchColors: { [server.head]: BRANCH_COLORS[0] },
          tags: { ...server.tags },
          annotated: new Map(server.annotated),
          files: { ...snapshot },
          committedFiles: { ...snapshot },
          staged: new Set(),
          removed: new Set(),
          linkIndex: new Map(),
          submodules: new Map(),
          modules: new Map(),
          module: null,
          stashes: [],
          notes: new Map(), // Git kabi: clone notes larni olib kelmaydi
          noteBlobs: new Map(),
          op: null,
          revertN: null,
          bisect: null,
          reflog: [{ head: headId, action: `clone: from ${url}` }],
          commits,
          remotes: { [remote]: url },
          tracking: Object.fromEntries(refs),
          trackingLog: Object.fromEntries(refs.map(([ref, id]) => [ref, [id]])),
          upstream: isBranch ? { [name]: { remote, branch: name } } : {},
          worktrees: [{ folder, locked: null }]
        }
      };
    }

    // Hali hech kim ko‘rmagan URL uchun kichik tayyor loyiha
    sampleServer(name) {
      const commits = [];
      const add = (message, parent, files, branch) => {
        const id = genHash(this.counter++);
        commits.push({
          id,
          message,
          parents: parent ? [parent.id] : [],
          branch,
          lane: branch === 'main' ? 0 : 1,
          snapshot: { ...(parent && parent.snapshot), ...files },
          time: now(),
          author: 'Hamkasb',
          remote: true
        });
        return commits[commits.length - 1];
      };
      const root = add('chore: loyiha yaratildi', null, { 'README.md': `# ${name}` }, 'main');
      const page = add('feat: index.html qo‘shildi', root, { 'index.html': `<h1>${name}</h1>` }, 'main');
      const style = add('feat: style.css qo‘shildi', page, { 'style.css': 'h1 { color: teal; }' }, 'main');
      const contact = add('feat: aloqa.html qo‘shildi', page, { 'aloqa.html': '<h1>Aloqa</h1>' }, 'feat/aloqa');
      return { head: 'main', branches: { main: style.id, 'feat/aloqa': contact.id }, tags: {}, annotated: new Map(), commits };
    }

    // Papkalar yonma-yon turadi: "blog", "blog/", "./blog", "../blog" va "~/blog" — bitta papka
    folderName(path) {
      return path.replace(/^(\.\.?|~)\/+(?=.)/, '').replace(/\/+$/, '');
    }

    // Yangi papka ochsa bo‘ladimi? null — ha
    checkNewFolder(folder, path, taken) {
      if (['', '.', '..', '~'].includes(folder) || this.repos.has(folder)) return [{ cls: 'term-err', text: taken }];
      if (!/[/\\]/.test(folder)) return null;
      return [{ cls: 'term-err', text: `error: simulyatorda papka ichida papka ochilmaydi, bitta nom yozing: '${path}'` }];
    }

    quoteFolder(name) {
      return /\s/.test(name) ? `"${name}"` : name;
    }

    changeFolder(args) {
      const list = { cls: 'term-muted', text: `Mavjud papkalar: ${[...this.repos].map(([f, state]) => {
        const main = (state || this).worktrees[0].folder;
        const outer = this.enclosingRepo(f);
        const notes = [...(outer ? [`${outer} submodulesi`] : []), ...(f === main ? [] : [`${main} worktreesi`]), ...(f === this.folder ? ['shu yerdasiz'] : [])];
        return notes.length ? `${f} (${notes.join(', ')})` : f;
      }).join(', ')}` };
      if (args.length > 1) return [{ cls: 'term-err', text: 'cd: too many arguments' }];
      const folder = args.length ? this.findFolder(args[0]) : '';
      if (['', '..', '~'].includes(folder)) {
        return [{ cls: 'term-muted', text: 'Simulyatorda faqat repozitoriylar orasida o‘tish mumkin: cd <papka>' }, list];
      }
      const empty = folder !== '.' && !this.repos.has(folder) && this.linkPath(args[0]);
      if (empty && linkId(fileIn(this.files, empty))) {
        return [{ cls: 'term-warn', text: `${empty} — submodule, papkasi hali bo‘sh. Yuklab olish: git submodule update --init` }];
      }
      if (folder !== '.' && !this.repos.has(folder)) return [{ cls: 'term-err', text: `cd: no such file or directory: ${args[0]}` }, list];
      if (folder !== '.') this.enterFolder(folder);
      return [{ cls: 'term-ok', text: `Joriy papka: ~/${this.folder}` }];
    }

    // cd da yozilgan yo‘l -> papka. Submodulelar joriy repozitoriy ichida, qolgan repozitoriylar yonma-yon turadi
    findFolder(path) {
      const parts = path.startsWith('~') ? [] : this.folder.split('/');
      for (const part of path.replace(/^~/, '').split('/')) {
        if (part === '..') parts.pop();
        else if (part && part !== '.') parts.push(part);
      }
      const folder = parts.join('/');
      if (this.repos.has(folder)) return folder;
      // libs/ui dan "cd ..": libs oddiy papka, shuning uchun uni o‘rab turgan repozitoriyga qaytiladi
      const outer = /^[./]+$/.test(path) ? this.enclosingRepo(folder) : null;
      return outer ?? this.folderName(path);
    }

    enterFolder(folder) {
      if (folder === this.folder) return;
      this.repos.set(this.folder, Object.fromEntries(REPO_FIELDS.map(f => [f, this[f]])));
      Object.assign(this, this.repos.get(folder));
      this.repos.set(folder, null);
      this.folder = folder;
    }

    // Boshqa papkada amal bajarib, albatta joyiga qaytadi
    inRepo(folder, action) {
      const back = this.folder;
      this.enterFolder(folder);
      try {
        return action();
      } finally {
        this.enterFolder(back);
      }
    }

    // Barcha papkalarning holati (missiyalar qaysi papkada bajarilgani muhim emas)
    allRepos() {
      return [...this.repos.values()].map(state => state || this);
    }

    // ---------- git worktree ----------

    // Shu repozitoriyning barcha worktreelari, asosiysi birinchi, qolganlari yo‘l bo‘yicha: { folder, locked, head, op, ... }
    linkedStates() {
      const [main, ...others] = this.worktrees;
      others.sort((a, b) => (a.folder < b.folder ? -1 : 1));
      return [main, ...others].map(w => {
        const { head, detached, op, bisect } = this.repos.get(w.folder) || this;
        return { ...w, head, detached, op, bisect };
      });
    }

    // Branch band bo‘lgan worktree: unda ochiq, rebase qilinyapti yoki bisect undan boshlangan. withCurrent — joriy papka ham hisobga olinadi
    branchHolder(name, withCurrent = false) {
      for (const { folder, head, detached, op, bisect } of this.linkedStates()) {
        if (folder === this.folder && !withCurrent) continue;
        if (bisect && !bisect.orig.detached && bisect.orig.head === name) return { folder, bisecting: true };
        if ((!detached && head === name) || (op && op.type === 'rebase' && op.branch === name)) return { folder, bisecting: false };
      }
      return null;
    }

    branchInUseError(name, { folder }) {
      return [
        { cls: 'term-err', text: `fatal: '${name}' is already used by worktree at '~/${folder}'` },
        { cls: 'term-muted', text: folder === this.folder
          ? 'Bu branch shu papkaning o‘zida ochiq. Bitta branch faqat bitta worktreeda ochiladi.'
          : `Bu branch boshqa papkada ochiq. U yerga o‘tish: cd ${this.quoteFolder(folder)}` }
      ];
    }

    worktreeCommand(args) {
      const [action, ...rest] = args;
      const usages = {
        add: '[-b <yangi> | -B <branch>] [-d] [--lock [--reason <sabab>]] <papka> [<branch|commit>]',
        list: '[-v | --porcelain]',
        remove: '[-f] <papka>',
        move: '<papka> <yangi-papka>',
        lock: '[--reason <sabab>] <papka>',
        unlock: '<papka>',
        prune: '[-n] [-v]'
      };
      if (!action || !Object.hasOwn(usages, action)) {
        const [head, ...tail] = Object.entries(usages).map(([name, text]) => `git worktree ${name} ${text}`);
        return [
          { cls: 'term-err', text: !action ? 'error: need a subcommand'
            : action.startsWith('-') ? `error: simulyatorda "git worktree ${action}" opsiyasi qo‘llab-quvvatlanmaydi.`
            : action === 'repair' ? 'error: simulyatorda "git worktree repair" qo‘llab-quvvatlanmaydi.'
            : `error: unknown subcommand: \`${action}'` },
          { cls: 'term-muted', text: `usage: ${head}` },
          ...tail.map(text => ({ cls: 'term-muted', text: `   or: ${text}` }))
        ];
      }
      const known = {
        add: { '-b': 'new', '-B': 'reset', '-d': 'detach', '--detach': 'detach', '-f': 'force', '--force': 'force', '--lock': 'lock', '--reason': 'reason' },
        list: { '-v': 'verbose', '--verbose': 'verbose', '--porcelain': 'porcelain' },
        remove: { '-f': 'force', '--force': 'force' },
        move: { '-f': 'force', '--force': 'force' },
        lock: { '--reason': 'reason' },
        unlock: {},
        prune: { '-n': 'dry', '--dry-run': 'dry', '-v': 'verbose', '--verbose': 'verbose' }
      }[action];

      // Qiymatli opsiyalar: -b nom, -bnom, --reason sabab, --reason=sabab
      const values = {};
      const plain = [];
      for (let i = 0; i < rest.length; i++) {
        const [, flag, inline] = rest[i].match(/^(-[bB]|--reason=)(.+)$/) || [null, rest[i]];
        const name = flag.replace(/=$/, '');
        if (!['-b', '-B', '--reason'].includes(name) || !Object.hasOwn(known, name)) {
          plain.push(rest[i]);
          continue;
        }
        const value = inline ?? rest[++i];
        if (value === undefined) return [{ cls: 'term-err', text: `error: ${name} requires a value` }];
        values[known[name]] = value;
      }
      const { error, opts, names } = this.parseRemoteArgs(`worktree ${action}`, plain, known);
      if (error) return error;
      const outer = this.enclosingRepo(this.folder);
      if (outer && action === 'add') {
        return [
          { cls: 'term-err', text: 'error: simulyatorda submodule uchun worktree ochilmaydi.' },
          { cls: 'term-muted', text: `Asosiy repozitoriyda oching: cd ${this.wayBack(this.folder.slice(outer.length + 1))}` }
        ];
      }
      const pending = opts.find(o => ['new', 'reset', 'reason'].includes(o)); // -fb kabi birlashtirilgan
      if (pending) return [{ cls: 'term-err', text: `error: ${Object.keys(known).find(k => known[k] === pending)} requires a value` }];

      const [min, max] = { add: [1, 2], list: [0, 0], move: [2, 2], prune: [0, 0] }[action] || [1, 1];
      if (names.length < min || names.length > max) {
        return [{ cls: 'term-err', text: `usage: git worktree ${action} ${usages[action]}` }];
      }
      if (action === 'add') return this.worktreeAdd(names, opts, values);
      if (action === 'list') return this.worktreeList(opts);
      if (action === 'prune') {
        return [{ cls: 'term-muted', text: 'Eskirgan worktree yozuvi yo‘q: simulyatorda papka faqat "git worktree remove" bilan o‘chiriladi.' }];
      }

      // Qolgan amallar mavjud worktree ustida bajariladi
      const [path, target] = names;
      const name = this.folderName(path);
      const folder = name === '.' ? this.folder : name;
      const entry = this.worktrees.find(w => w.folder === folder);
      if (!entry) return [{ cls: 'term-err', text: `fatal: '${path}' is not a working tree` }];
      const isMain = entry === this.worktrees[0];
      if (action === 'lock' || action === 'unlock') {
        if (isMain) return [{ cls: 'term-err', text: 'fatal: The main working tree cannot be locked or unlocked' }];
        if (action === 'unlock' && entry.locked === null) return [{ cls: 'term-err', text: `fatal: '${path}' is not locked` }];
        if (action === 'lock' && entry.locked !== null) {
          return [{ cls: 'term-err', text: `fatal: '${path}' is already locked${entry.locked && `, reason: ${entry.locked}`}` }];
        }
        entry.locked = action === 'lock' ? values.reason ?? '' : null;
        return [{ cls: 'term-ok', text: action === 'lock' ? `Worktree qulflandi: ~/${folder}` : `Worktree qulfdan chiqarildi: ~/${folder}` }];
      }
      if (isMain) return [{ cls: 'term-err', text: `fatal: '${path}' is a main working tree` }];
      const forced = opts.filter(o => o === 'force').length;
      if (entry.locked !== null && forced < 2) {
        return [
          { cls: 'term-err', text: `fatal: cannot ${action} a locked working tree${entry.locked ? `, lock reason: ${entry.locked}` : ';'}` },
          { cls: 'term-err', text: `use '${action} -f -f' to override or unlock first` }
        ];
      }
      return action === 'move' ? this.worktreeMove(entry, target) : this.worktreeRemove(entry, path, forced);
    }

    worktreeAdd([path, rev], opts, { new: created, reset, reason }) {
      const has = o => opts.includes(o);
      const fatal = text => [{ cls: 'term-err', text: `fatal: ${text}` }];
      if ([created !== undefined, reset !== undefined, has('detach')].filter(Boolean).length > 1) {
        return fatal("options '-b', '-B', and '--detach' cannot be used together");
      }
      if (reason !== undefined && !has('lock')) return fatal("the option '--reason' requires '--lock'");

      const folder = this.folderName(path);
      let branch = created ?? reset ?? null;
      let isNew = branch !== null;
      let source = rev; // yangi branch shu refdan ochiladi
      if (!isNew && !has('detach')) {
        // Commit yozilmasa, branch nomi papka nomidan olinadi
        const name = rev ?? folder.split(/[/\\]/).pop();
        const owners = rev === undefined || this.resolveRev(rev) ? [] : this.remoteNames().filter(r => Object.hasOwn(this.tracking, `${r}/${rev}`));
        if (owners.length > 1) {
          return [
            ...fatal(`'${rev}' matched multiple (${owners.length}) remote tracking branches`),
            { cls: 'term-muted', text: `Bu branch bir nechta remote da bor: ${owners.join(', ')}. Birini tanlang:` },
            { cls: 'term-muted', text: `  git worktree add -b ${rev} ${path} ${owners[0]}/${rev}` }
          ];
        }
        if (Object.hasOwn(this.branches, name)) branch = source = name;
        else if (rev === undefined || owners.length) {
          [branch, isNew] = [name, true];
          if (owners.length) source = `${owners[0]}/${rev}`;
        }
      }
      const exists = branch !== null && Object.hasOwn(this.branches, branch);
      const holder = exists && created === undefined ? this.branchHolder(branch, true) : null;
      const inUse = holder && (has('force')
        ? [{ cls: 'term-err', text: `error: simulyatorda bitta branch ikki worktreeda ochilmaydi, "-f" yordam bermaydi: '${branch}' ~/${holder.folder} da ochiq.` }]
        : this.branchInUseError(branch, holder));
      if (inUse && reset !== undefined) return inUse;
      const start = this.resolveRev(source ?? 'HEAD');
      if (!start) return fatal(`invalid reference: ${rev}`);

      const title = !branch ? `detached HEAD ${start.id}`
        : !isNew ? `checking out '${branch}'`
        : exists && created === undefined ? `resetting branch '${branch}'; was at ${this.branches[branch]}`
        : `new branch '${branch}'`;
      const lines = [{ cls: 'term-muted', text: `Preparing worktree (${title})` }];
      if (created !== undefined && exists) return [...lines, ...fatal(`a branch named '${branch}' already exists`)];
      if (isNew && !this.isRefName(branch)) {
        return [
          ...lines,
          ...fatal(`'${branch}' is not a valid branch name`),
          ...(created ?? reset ? [] : [{ cls: 'term-muted', text: `Branch nomini alohida yozing: git worktree add -b <nom> ${this.quoteFolder(path)}` }])
        ];
      }
      const refused = this.checkNewFolder(folder, path, `fatal: '${path}' already exists`);
      if (refused) return [...lines, ...refused];
      if (inUse) return [...lines, ...inUse];

      if (isNew) lines.push(...this.createBranch(branch, start, source));
      this.repos.set(folder, {
        ...Object.fromEntries(SHARED_FIELDS.map(f => [f, this[f]])),
        head: branch ?? start.id,
        detached: branch === null,
        files: { ...start.snapshot },
        committedFiles: { ...start.snapshot },
        staged: new Set(),
        removed: new Set(),
        linkIndex: new Map(),
        modules: new Map(), // git kabi: har bir worktree submodulelarni alohida yuklaydi
        module: null,
        op: null,
        revertN: null,
        bisect: null,
        reflog: [{ head: start.id, action: 'reset: moving to HEAD' }]
      });
      this.worktrees.push({ folder, locked: has('lock') ? reason ?? 'added with --lock' : null });
      return [
        ...lines,
        { cls: 'term-ok', text: `HEAD is now at ${start.id} ${start.message}` },
        { cls: 'term-muted', text: `Yangi papkaga o‘tish: cd ${this.quoteFolder(folder)}` }
      ];
    }

    worktreeList(opts) {
      const [verbose, porcelain] = [opts.includes('verbose'), opts.includes('porcelain')];
      if (verbose && porcelain) return [{ cls: 'term-err', text: "fatal: options '--verbose' and '--porcelain' cannot be used together" }];
      const states = this.linkedStates();
      const width = Math.max(...states.map(s => s.folder.length));
      return states.flatMap(({ folder, locked, head, detached }, i) => {
        const id = detached ? head : this.branches[head];
        const cls = folder === this.folder ? 'term-ok' : '';
        if (porcelain) {
          return [
            ...(i ? [''] : []),
            `worktree ~/${folder}`,
            `HEAD ${id}`,
            detached ? 'detached' : `branch refs/heads/${head}`,
            ...(locked === null ? [] : [`locked ${locked}`.trimEnd()])
          ].map(text => ({ cls: '', text }));
        }
        const withReason = verbose && locked;
        const text = `~/${folder.padEnd(width)} ${id} ${detached ? '(detached HEAD)' : `[${head}]`}${locked !== null && !withReason ? ' locked' : ''}`;
        return [{ cls, text }, ...(withReason ? [{ cls: 'term-muted', text: `\tlocked: ${locked}` }] : [])];
      });
    }

    // Ichida submodule yuklangan worktree ko‘chirilmaydi va --force siz o‘chirilmaydi
    worktreeModulesError({ folder }) {
      if (!(this.repos.get(folder) || this).modules.size && ![...this.repos.keys()].some(key => key.startsWith(`${folder}/`))) return null;
      return [{ cls: 'term-err', text: 'fatal: working trees containing submodules cannot be moved or removed' }];
    }

    worktreeMove(entry, path) {
      const from = entry.folder;
      const withModules = this.worktreeModulesError(entry);
      if (withModules) return withModules;
      const folder = this.folderName(path);
      const refused = this.checkNewFolder(folder, path, `fatal: target '${path}' already exists`);
      if (refused) return refused;
      this.repos.set(folder, this.repos.get(from));
      this.repos.delete(from);
      entry.folder = folder;
      if (from === this.folder) this.folder = folder;
      return [{ cls: 'term-ok', text: `Worktree ko‘chirildi: ~/${from} → ~/${folder}` }];
    }

    worktreeRemove(entry, path, forced) {
      const { folder } = entry;
      if (folder === this.folder) {
        return [
          { cls: 'term-err', text: 'error: siz hozir shu papkadasiz, simulyatorda uni ichida turib o‘chirib bo‘lmaydi.' },
          { cls: 'term-muted', text: `Avval boshqa papkaga o‘ting: cd ${this.quoteFolder(this.worktrees[0].folder)}` }
        ];
      }
      const state = Object.assign(Object.create(GitSimulator.prototype), this.repos.get(folder));
      const withModules = forced ? null : this.worktreeModulesError(entry);
      if (withModules) return [...withModules, { cls: 'term-muted', text: '--force uni submodulelari bilan birga o‘chiradi: ulardagi push qilinmagan ish yo‘qoladi.' }];
      // Ignore qilingan fayllar to‘sqinlik qilmaydi, ular papka bilan birga o‘chadi
      if (!forced && (state.staged.size || state.getModifiedFiles().length || (state.op && state.op.conflicts.size))) {
        return [
          { cls: 'term-err', text: `fatal: '${path}' contains modified or untracked files, use --force to delete it` },
          { cls: 'term-muted', text: `Avval commit yoki stash qiling: cd ${this.quoteFolder(folder)}. --force saqlanmagan ishni butunlay o‘chiradi.` }
        ];
      }
      [...this.repos.keys()].filter(key => key === folder || key.startsWith(`${folder}/`)).forEach(key => this.repos.delete(key));
      this.worktrees.splice(this.worktrees.indexOf(entry), 1);
      return [{ cls: 'term-warn', text: `Worktree o‘chirildi: ~/${folder}${state.detached ? '' : ` (${state.head} branchi joyida qoldi)`}` }];
    }

    // ---------- git submodule ----------

    // Submodule — papkasi shu repozitoriy ichida turgan to‘liq repozitoriy: this.repos dagi kaliti "loyiha/libs/ui".
    // Tashqi repozitoriy uning fayllarini emas, faqat commitini biladi: files["libs/ui"] = gitlink (linkTo)

    // Shu papkani o‘z ichiga olgan eng yaqin repozitoriy yoki null
    enclosingRepo(folder) {
      return parentDirs(folder).findLast(dir => this.repos.has(dir)) ?? null;
    }

    // Joriy repozitoriy ichida haqiqatan ochilgan (bo‘sh emas) submodulelar yo‘li
    populatedPaths() {
      return [...this.repos.keys()].filter(key => this.enclosingRepo(key) === this.folder).map(key => key.slice(this.folder.length + 1)).sort();
    }

    isPopulated(path) {
      return this.repos.has(`${this.folder}/${path}`);
    }

    // Submodule holati va uning metodlari (o‘qish uchun; papkaga kirilmaydi)
    submoduleView(path) {
      const folder = `${this.folder}/${path}`;
      return Object.assign(Object.create(GitSimulator.prototype), this.repos.get(folder), { repos: this.repos, servers: this.servers, folder });
    }

    linkFiles() {
      return Object.keys(this.files).filter(f => linkId(this.files[f]));
    }

    // Indexdagi (yoki conflictdagi) submodulelar
    trackedLinks() {
      return this.trackedFiles().filter(f => linkId(this.indexValue(f) ?? fileIn(this.files, f)));
    }

    // "libs/ui/" va "./libs/ui" — "libs/ui" submodulesi. Boshqa yo‘llar o‘zgarmaydi
    linkPath(path) {
      const clean = (path ?? '').replace(/^(\.\/+)+/, '').replace(/\/+$/, '');
      return linkId(this.indexValue(clean) ?? fileIn(this.files, clean)) ? clean : path;
    }

    // Shu fayl qaysi submodule ichida (null — hech qaysi)
    outerLink(path) {
      return parentDirs(path).find(dir => linkId(fileIn(this.files, dir))) ?? null;
    }

    // Snapshotdagi f submodule papkasiga to‘g‘ri kelsa: 'link' — submodulening o‘zi, 'clash' — papkada repozitoriy turibdi, unga fayl yozib bo‘lmaydi
    overSubmodule(f, value, subs) {
      if (subs.includes(f)) return value === undefined || linkId(value) ? 'link' : 'clash';
      return value !== undefined && subs.some(p => f.startsWith(`${p}/`) || p.startsWith(`${f}/`)) ? 'clash' : null;
    }

    // "libs/ui" dan qaytish yo‘li: "../.."
    wayBack(path) {
      return path.split('/').map(() => '..').join('/');
    }

    // files dagi gitlinkni submodulening hozirgi HEAD iga moslaydi. Har bir buyruqdan keyin chaqiriladi:
    // shuning uchun switch, merge yoki reset --hard submoduleni surmaydi, u "new commits" bo‘lib ko‘rinadi
    syncLinks() {
      const subs = new Map([...this.repos.keys()].map(key => [key, []]));
      for (const key of this.repos.keys()) subs.get(this.enclosingRepo(key))?.push(key);
      for (const [folder, inner] of subs) {
        const state = folder === this.folder ? this : Object.assign(Object.create(GitSimulator.prototype), this.repos.get(folder));
        for (const f of [...state.staged]) {
          if (state.removed.has(f)) continue;
          if (!state.linkIndex.has(f) && linkId(fileIn(state.files, f))) state.linkIndex.set(f, state.files[f]);
          if (state.linkIndex.has(f) && state.linkIndex.get(f) === fileIn(state.committedFiles, f)) state.unstageFile(f);
        }
        const paths = inner.map(key => key.slice(folder.length + 1));
        for (const f of Object.keys(state.files)) {
          if (this.overSubmodule(f, state.files[f], paths) === 'clash') delete state.files[f];
          if (!linkId(state.files[f]) || paths.includes(f) || (state.op && state.op.conflicts.has(f))) continue;
          // Bo‘sh papka: ichida commit yo‘q, shuning uchun o‘zgargan ham, untracked ham bo‘la olmaydi
          const value = state.indexValue(f);
          if (linkId(value)) state.files[f] = value;
          else delete state.files[f];
        }
        inner.forEach((key, i) => {
          const { head, detached, branches } = this.repos.get(key) || this;
          state.files[paths[i]] = linkTo(detached ? head : branches[head]);
        });
      }
    }

    // Submodule yozilgan holatdan nimasi bilan farq qiladi ("git status" qavs ichida ko‘rsatadi)
    linkNotes(path) {
      if (!this.isPopulated(path)) return [];
      const sub = this.submoduleView(path);
      const changes = sub.unstagedChanges();
      const onlyUntracked = m => m.status === 'untracked' || (m.notes && m.notes.every(note => note === 'untracked content'));
      const hasUntracked = m => m.status === 'untracked' || (m.notes && m.notes.includes('untracked content'));
      return [
        ...(this.files[path] === this.indexValue(path) ? [] : ['new commits']),
        ...(sub.staged.size || (sub.op && sub.op.conflicts.size) || !changes.every(onlyUntracked) ? ['modified content'] : []),
        ...(changes.some(hasUntracked) ? ['untracked content'] : [])
      ];
    }

    linkDiff(before, after, dirty = false) {
      return [
        ...splitLines(before).map(line => ({ cls: 'term-err', text: `-${line}` })),
        ...splitLines(after).map(line => ({ cls: 'term-ok', text: `+${line}${dirty ? '-dirty' : ''}` }))
      ];
    }

    // Yozilayotgan fayl submodule ichida bo‘lsa, o‘sha repozitoriyning fayli o‘zgaradi: { files, name } yoki { error }
    writeTarget(file) {
      const links = this.linkFiles();
      if (links.some(p => p === file || p.startsWith(`${file}/`))) return { error: [{ cls: 'term-err', text: `bash: ${file}: Is a directory` }] };
      const outer = this.outerLink(file);
      if (outer === null) return { files: this.files, name: file };
      if (this.isPopulated(outer)) return this.submoduleView(outer).writeTarget(file.slice(outer.length + 1));
      return {
        error: [
          { cls: 'term-err', text: `error: ${outer} submodulesi hali yuklanmagan, papkasi bo‘sh.` },
          { cls: 'term-muted', text: 'Avval yuklab oling: git submodule update --init' }
        ]
      };
    }

    insideSubmoduleError(path, link) {
      return [
        { cls: 'term-err', text: `fatal: Pathspec '${path}' is in submodule '${link}'` },
        { cls: 'term-muted', text: `Submodule alohida repozitoriy, uning fayllari ichida turib qo‘shiladi: cd ${this.quoteFolder(link)}` }
      ];
    }

    embeddedWarning(path) {
      return [
        { cls: 'term-warn', text: `warning: adding embedded git repository: ${path}` },
        { cls: 'term-muted', text: `.gitmodules da yozuvi yo‘q: boshqalar uni yuklab ola olmaydi. To‘g‘risi: git rm --cached -f ${path} → git submodule add <url> ${path}` }
      ];
    }

    // Boshqa commitga o‘tilganda submodule joyida qoladi: haqiqiy Git buni aytmaydi yoki faqat ogohlantiradi
    linkHints(input, { folder, committed, tracked }) {
      if (folder !== this.folder || !/^git\s+(switch|checkout|merge|rebase|pull|revert|cherry-pick|bisect|stash|reset\s(.*\s)?--hard)(\s|$)/.test(input)) return [];
      const isLeft = f => this.isPopulated(f) && !this.isTracked(f);
      const moved = this.trackedLinks().filter(f => !this.staged.has(f) && !(this.op && this.op.conflicts.has(f))
        && fileIn(committed, f) !== fileIn(this.committedFiles, f));
      const behind = moved.filter(f => this.isPopulated(f) && this.files[f] !== this.indexValue(f));
      const empty = moved.filter(f => !this.isPopulated(f));
      return [
        ...tracked.filter(isLeft).map(f => ({ cls: 'term-warn', text: `warning: unable to rmdir '${f}': Directory not empty` })),
        ...(behind.length ? [{ cls: 'term-muted', text: `Submodule eski commitida qoldi: ${behind.join(', ')}. Yozilgan commitga o‘tkazish: git submodule update` }] : []),
        ...(empty.length ? [{ cls: 'term-muted', text: `Submodule papkasi hali bo‘sh: ${empty.join(', ')}. Yuklab olish: git submodule update --init` }] : [])
      ];
    }

    // Submodule sabab to‘silganda stash yordam bermaydi. null — sabab submodule emas
    submoduleBlockHint(files) {
      const path = this.linkFiles().find(p => files.some(f => f === p || f.startsWith(`${p}/`) || p.startsWith(`${f}/`)));
      if (path === undefined) return null;
      if (files.includes(path) && (this.staged.has(path) || this.removed.has(path))) {
        return `Submodule stash qilinmaydi: commit qiling yoki stagingdan oling (git restore --staged ${path}).`;
      }
      return `${path} papkasida submodule repozitoriysi turibdi. Uni olib tashlash: ${this.isTracked(path) ? `git submodule deinit -f ${path}` : `git clean -ffd ${path}`}`;
    }

    // ----- merge -----

    // Ikkala tomon ham submoduleni surgan: biri ikkinchisining davomi bo‘lsa, yangisi olinadi. Natija: { id } yoki { reason }
    mergeLinks(path, base, ours, theirs) {
      if (!base) return { reason: 'no merge base' };
      const kept = this.modules.get(this.moduleAt(path)?.name);
      const sub = this.isPopulated(path) ? this.submoduleView(path) : kept && Object.assign(Object.create(GitSimulator.prototype), kept);
      if (!sub) return { reason: 'not checked out' };
      if ([base, ours, theirs].some(id => !sub.commits.some(c => c.id === id))) return { reason: 'commits not present' };
      if (!sub.isAncestor(base, ours) || !sub.isAncestor(base, theirs)) return { reason: "commits don't follow merge-base" };
      if (sub.isAncestor(ours, theirs)) return { id: theirs };
      return sub.isAncestor(theirs, ours) ? { id: ours } : { reason: '' };
    }

    linkConflictHint({ file, theirs, reason }) {
      const finish = `git add ${file} → git ${this.op.type} --continue`;
      if (!this.isPopulated(file)) {
        return { cls: 'term-muted', text: `Submodule papkasi bo‘sh: git ${this.op.type} --abort → git submodule update --init → amalni qaytaring` };
      }
      const fetch = reason === 'commits not present' ? 'git fetch → ' : '';
      return { cls: 'term-muted', text: `Hal qilish: cd ${this.quoteFolder(file)} → ${fetch}git merge ${theirs} → cd ${this.wayBack(file)} → ${finish}` };
    }

    // ----- .gitmodules va .git/modules -----

    // .gitmodules dagi yozuvlar: [{ name, path, url, branch }]
    gitmodules() {
      const entries = new Map();
      let entry = null;
      for (const line of splitLines(fileIn(this.files, '.gitmodules') ?? fileIn(this.committedFiles, '.gitmodules'))) {
        const [, name] = line.match(/^\s*\[submodule "(.+)"\]\s*$/) || [];
        const [, key, value] = line.match(/^\s*(path|url|branch)\s*=\s*(.*?)\s*$/) || [];
        if (name) entries.set(name, entry = entries.get(name) || { name });
        else if (/^\s*\[/.test(line)) entry = null;
        else if (key && entry) entry[key] = value;
      }
      return [...entries.values()].filter(e => this.isModuleName(e.name));
    }

    moduleAt(path) {
      return this.gitmodules().findLast(e => e.path === path); // git ham oxirgi yozuvni oladi
    }

    // init qilinganmi. '.' kaliti — git clone --recurse-submodules sozlamasi (submodule.active = .): init siz ham hammasi faol
    isActive(entry) {
      return Boolean(entry) && (this.submodules.has(entry.name) || this.submodules.has('.'));
    }

    isModuleName(name) {
      return Boolean(name) && name !== '.' && !name.split(/[/\\]/).includes('..');
    }

    // Bo‘limni yozadi yoki o‘chiradi (entry = null) va .gitmodules ni stage qiladi. Boshqa qatorlarga tegilmaydi
    editGitmodules(name, entry) {
      const lines = splitLines(fileIn(this.files, '.gitmodules'));
      const start = lines.findIndex(line => line.trim() === `[submodule "${name}"]`);
      const next = lines.findIndex((line, i) => i > start && /^\s*\[/.test(line));
      const section = entry
        ? [`[submodule "${name}"]`, ...['path', 'url', 'branch'].filter(key => entry[key]).map(key => `\t${key} = ${entry[key]}`)]
        : [];
      if (start === -1) lines.push(...section);
      else lines.splice(start, (next === -1 ? lines.length : next) - start, ...section);
      this.files['.gitmodules'] = lines.length ? `${lines.join('\n')}\n` : '';
      this.stageFile('.gitmodules');
    }

    // .gitmodules ni o‘zgartirsa bo‘ladimi? null — ha
    checkGitmodules(staging = false) {
      const file = '.gitmodules';
      const fatal = text => [{ cls: 'term-err', text: `fatal: ${text}` }];
      if (this.op && this.op.conflicts.has(file)) return fatal('Cannot change unmerged .gitmodules, resolve merge conflicts first');
      const exists = Object.hasOwn(this.files, file);
      if (!staging && !exists && Object.hasOwn(this.committedFiles, file)) return fatal('please make sure that the .gitmodules file is in the working tree');
      if (staging && exists && this.isTracked(file) && !this.staged.has(file) && this.files[file] !== this.committedFiles[file]) {
        return fatal('please stage your changes to .gitmodules or stash them to proceed');
      }
      return null;
    }

    // Submodule papkasi o‘chadi, commitlari va branchlari esa .git/modules da qoladi va keyin qayta ishlatiladi
    detachModule(path) {
      if (!this.isPopulated(path)) return;
      const sub = this.submoduleView(path);
      sub.populatedPaths().forEach(p => sub.detachModule(p));
      const state = this.repos.get(sub.folder);
      this.repos.delete(sub.folder);
      this.modules.set(state.module, {
        ...state, files: { ...state.committedFiles }, staged: new Set(), removed: new Set(), linkIndex: new Map(), op: null, revertN: null
      });
    }

    attachModule(path, name, state) {
      const folder = `${this.folder}/${path}`;
      this.modules.delete(name);
      this.repos.set(folder, { ...state, module: name, worktrees: [{ folder, locked: null }] });
      this.files[path] = linkTo(state.detached ? state.head : state.branches[state.head]);
    }

    // "git rm": papka bilan birga .gitmodules dagi yozuv ham ketadi
    forgetModule(path) {
      const entry = this.moduleAt(path);
      this.detachModule(path);
      if (!Object.hasOwn(this.files, '.gitmodules')) return [];
      if (!entry) return [{ cls: 'term-warn', text: `warning: Could not find section in .gitmodules where path=${path}` }];
      this.editGitmodules(entry.name, null);
      return [];
    }

    // ../ui.git — asosiy repozitoriyning remote manziliga nisbatan. Yo‘l tugab qolsa null
    submoduleUrl(url) {
      if (!/^\.\.?\//.test(url)) return url;
      const remote = this.defaultRemote() ?? 'origin';
      let base = (Object.hasOwn(this.remotes, remote) ? this.remotes[remote] : `~/${this.folder}`).replace(/\/+$/, '');
      let rest = url;
      let separator = '/';
      for (let step; (step = rest.match(/^\.\.?\/+/)); rest = rest.slice(step[0].length)) {
        if (!step[0].startsWith('..')) continue;
        const cut = Math.max(base.lastIndexOf('/'), base.lastIndexOf(':'));
        if (cut < 1 || /^[a-z][a-z+]*:\/*$/i.test(base.slice(0, cut + 1))) return null;
        separator = base[cut];
        base = base.slice(0, cut);
      }
      return `${base}${separator}${rest}`.replace(/\/+$/, '');
    }

    // ----- buyruqlar -----

    submoduleCommand(args) {
      const usages = {
        add: '[-b <branch>] [-f] [--name <nom>] <url> [<yo‘l>]',
        status: '[--cached] [--recursive] [<yo‘l>...]',
        init: '[<yo‘l>...]',
        update: '[--init] [--remote] [-f] [--checkout | --merge | --rebase] [--recursive] [<yo‘l>...]',
        deinit: '[-f] (--all | <yo‘l>...)',
        foreach: "[--recursive] '<buyruq>'",
        sync: '[--recursive] [<yo‘l>...]'
      };
      const at = args.findIndex(a => !['-q', '--quiet'].includes(a));
      const quiet = at !== 0 && args.length > 0;
      const words = at === -1 ? [] : args.slice(at);
      const action = !words.length || words[0] === '--cached' ? 'status' : words[0];
      const rest = action === words[0] ? words.slice(1) : words;
      if (!Object.hasOwn(usages, action)) {
        const known = ['set-branch', 'set-url', 'summary', 'absorbgitdirs'].includes(action);
        const [head, ...tail] = Object.entries(usages).map(([name, text]) => `git submodule ${name} ${text}`);
        return [
          { cls: 'term-err', text: action.startsWith('-') || known
            ? `error: simulyatorda "git submodule ${action}" qo‘llab-quvvatlanmaydi.`
            : `error: unknown subcommand: \`${action}'` },
          { cls: 'term-muted', text: `usage: ${head}` },
          ...tail.map(text => ({ cls: 'term-muted', text: `   or: ${text}` }))
        ];
      }
      const marker = splitLines(fileIn(this.files, '.gitmodules')).findIndex(line => /^(<{7}|={7}|>{7})( |$)/.test(line));
      if (marker !== -1) {
        return [
          { cls: 'term-err', text: `fatal: bad config line ${marker + 1} in file .gitmodules` },
          { cls: 'term-muted', text: 'Avval .gitmodules dagi conflictni hal qiling: kerakli qatorlarni echo \'...\' > .gitmodules va >> bilan yozib, git add .gitmodules qiling.' }
        ];
      }
      const usage = [{ cls: 'term-err', text: `usage: git submodule ${action} ${usages[action]}` }];
      const lines = action === 'add' ? this.submoduleAdd(rest, usage)
        : action === 'foreach' ? this.submoduleForeach(rest, usage)
        : this.submoduleAction(action, rest);
      return quiet ? lines.filter(line => line.cls === 'term-err') : lines;
    }

    submoduleAction(action, args) {
      const quiet = { '-q': 'quiet', '--quiet': 'quiet' };
      const { error, opts, names } = this.parsePathArgs(`submodule ${action}`, args, {
        status: { ...quiet, '--cached': 'cached', '--recursive': 'recursive' },
        init: quiet,
        update: {
          ...quiet, '--init': 'init', '--remote': 'remote', '--recursive': 'recursive', '-f': 'force', '--force': 'force',
          '--checkout': 'checkout', '--merge': 'merge', '--rebase': 'rebase'
        },
        deinit: { ...quiet, '-f': 'force', '--force': 'force', '--all': 'all' },
        sync: { ...quiet, '--recursive': 'recursive' }
      }[action]);
      if (error) return error;
      if (action === 'deinit' && opts.includes('all') && names.length) return [{ cls: 'term-err', text: 'error: pathspec and --all are incompatible' }];
      if (action === 'deinit' && !opts.includes('all') && !names.length) {
        return [{ cls: 'term-err', text: "fatal: Use '--all' if you really want to deinitialize all submodules" }];
      }
      const all = this.trackedLinks();
      const matches = names.map(name => all.filter(f => matchPath(name.replace(/(.)\/+$/, '$1'), f)));
      const unknown = matches.findIndex(list => !list.length);
      if (unknown !== -1) return [{ cls: 'term-err', text: `error: pathspec '${names[unknown]}' did not match any file(s) known to git` }];
      if (!all.length) {
        return [
          { cls: 'term-muted', text: '(submodule yo‘q)' },
          { cls: 'term-muted', text: 'Qo‘shish: git submodule add https://github.com/jamoa/ui.git libs/ui' }
        ];
      }
      const links = names.length ? all.filter(f => matches.some(list => list.includes(f))) : all;
      const lines = {
        status: () => this.submoduleStatus(links, opts),
        init: () => this.submoduleInit(links).lines,
        update: () => this.submoduleUpdate(links, opts, { named: names.length > 0 }).lines,
        deinit: () => this.submoduleDeinit(links, opts),
        sync: () => this.submoduleSync(links, opts)
      }[action]();
      if (opts.includes('quiet')) return lines.filter(line => line.cls === 'term-err');
      if (lines.length) return lines;
      return [{ cls: 'term-muted', text: {
        init: 'Submodule(lar) allaqachon ro‘yxatdan o‘tgan. Yuklab olish: git submodule update',
        update: links.some(f => this.isActive(this.moduleAt(f)))
          ? 'Submodule(lar) allaqachon kerakli commitda.'
          : 'Submodule hali ro‘yxatdan o‘tmagan, shuning uchun hech narsa yuklanmadi. Kerak: git submodule update --init',
        sync: 'Ro‘yxatdan o‘tgan submodule yo‘q: git submodule init'
      }[action] ?? '' }];
    }

    // Boshlangan papkaga nisbatan yo‘l (ichma-ich submodulelar uchun)
    shownPath(path, root) {
      return `${this.folder}/${path}`.slice(root.length + 1);
    }

    submoduleStatus(links, opts, root = this.folder) {
      const lines = [];
      for (const path of links) {
        const shown = this.shownPath(path, root);
        const entry = this.moduleAt(path);
        if (!entry) {
          lines.push({ cls: 'term-err', text: `fatal: no submodule mapping found in .gitmodules for path '${shown}'` });
          break;
        }
        const index = linkId(this.indexValue(path));
        if (this.op && this.op.conflicts.has(path)) {
          lines.push({ cls: 'term-err', text: `U0000000 ${shown}` });
          continue;
        }
        if (!this.isActive(entry) || !this.isPopulated(path)) {
          lines.push({ cls: 'term-muted', text: `-${index} ${shown}` });
          continue;
        }
        const sub = this.submoduleView(path);
        const head = sub.getHeadCommitId();
        const id = opts.includes('cached') ? index : head;
        const name = sub.describeCommit(id);
        lines.push({ cls: head === index ? '' : 'term-warn', text: `${head === index ? ' ' : '+'}${id} ${shown}${name ? ` (${name})` : ''}` });
        if (opts.includes('recursive')) lines.push(...this.inRepo(sub.folder, () => this.submoduleStatus(this.trackedLinks(), opts, root)));
      }
      if (root !== this.folder) return lines;
      const has = sign => lines.some(line => line.text[0] === sign);
      return [
        ...lines,
        ...(has('-') ? [{ cls: 'term-muted', text: '"-" — hali yuklanmagan: git submodule update --init' }] : []),
        ...(has('+') ? [{ cls: 'term-muted', text: '"+" — yozilgan commitda emas. Yangisini yozish: git add <yo‘l>, yozilganiga qaytish: git submodule update' }] : [])
      ];
    }

    // ---------- git describe ----------

    // describe ko‘radigan reflar, "refs/" dan keyingi nomi bo‘yicha tartiblangan. note — annotated tag ma’lumoti
    describeRefs({ all, match = [], exclude = [] }) {
      const list = (refs, prefix) => Object.keys(refs).map(short => ({ name: prefix + short, short, id: refs[short] }));
      const refs = list(this.tags, 'tags/').map(ref => ({ ...ref, note: this.annotated.get(ref.short) }));
      if (all) {
        const head = Object.hasOwn(this.remotes, 'origin') && `origin/${this.serverOf('origin')?.head}`;
        const remoteHead = head && Object.hasOwn(this.tracking, head) ? { 'origin/HEAD': this.tracking[head] } : {};
        refs.push(...list(this.branches, 'heads/'), ...list({ ...this.tracking, ...remoteHead }, 'remotes/'));
      }
      const [wanted, unwanted] = [match, exclude].map(patterns => patterns.map(p => globMatcher(p, false)));
      return refs
        .filter(({ short }) => !unwanted.some(fits => fits(short)) && (!wanted.length || wanted.some(fits => fits(short))))
        .sort((a, b) => (a.name < b.name ? -1 : 1));
    }

    // Har bir commit uchun bitta nom: annotated (yangisi) > lightweight > branch, teng bo‘lsa ref nomi bo‘yicha birinchisi
    describeNames(refs) {
      const names = new Map();
      for (const ref of refs) {
        const prio = ref.note ? 2 : ref.name.startsWith('tags/') ? 1 : 0;
        const old = names.get(ref.id);
        if (!old || old.prio < prio || (prio === 2 && old.note.order < ref.note.order)) names.set(ref.id, { ...ref, prio });
      }
      return names;
    }

    // git describe.c dagi qidiruv: commitlar yangisidan eskisiga ko‘riladi (this.commits dagi o‘rni — sana o‘rnida).
    // Natija: { name, depth } yoki { unannotated } (mos nom topilmadi)
    nearestName(target, names, { tags, all, firstParent }) {
      const SEEN = 1;
      const start = this.commits.findIndex(c => c.id === target.id);
      const flags = new Map([[target.id, SEEN]]);
      const pending = new Set([target.id]);
      const found = [];
      let annotated = 0, unannotated = 0, seen = 0, i = start;
      for (; i >= 0; i--) {
        const commit = this.commits[i];
        if (!pending.has(commit.id)) continue;
        seen++;
        if (found.length === 10 || found.length === names.size) break;
        pending.delete(commit.id);
        const name = names.get(commit.id);
        if (name && !tags && !all && name.prio < 2) unannotated++;
        else if (name) {
          const within = 1 << (found.length + 1);
          found.push({ name, depth: seen - 1, within });
          flags.set(commit.id, flags.get(commit.id) | within);
          if (name.prio === 2) annotated++;
        }
        const own = flags.get(commit.id);
        for (const tag of found) if (!(own & tag.within)) tag.depth++;
        if (annotated && !pending.size) {
          const least = Math.min(...found.map(t => t.depth));
          const best = found.filter(t => t.depth === least).reduce((bits, t) => bits | t.within, 0);
          if ((own & best) === best) break;
        }
        for (const parent of firstParent ? commit.parents.slice(0, 1) : commit.parents) {
          if (!flags.has(parent)) pending.add(parent);
          flags.set(parent, (flags.get(parent) || 0) | own);
        }
      }
      if (!found.length) return { unannotated };
      // sort barqaror: chuqurligi teng bo‘lsa, avval uchragan (yangiroq commitdagi) tag qoladi
      const best = found.sort((a, b) => a.depth - b.depth)[0];
      // Qidiruv erta to‘xtagan bo‘lsa, tanlangan tagning chuqurligi oxirigacha sanaladi
      const unflagged = new Set([...pending].filter(id => !(flags.get(id) & best.within)));
      for (; i >= 0 && pending.size; i--) {
        const commit = this.commits[i];
        if (!pending.delete(commit.id)) continue;
        const own = flags.get(commit.id);
        if (own & best.within) {
          if (!unflagged.size) break;
        } else {
          unflagged.delete(commit.id);
          best.depth++;
        }
        for (const parent of commit.parents) {
          const known = flags.has(parent);
          const before = flags.get(parent) & best.within;
          if (!known) pending.add(parent);
          flags.set(parent, flags.get(parent) | own);
          const after = flags.get(parent) & best.within;
          if (!known && !after) unflagged.add(parent);
          if (known && !before && after) unflagged.delete(parent);
        }
      }
      return { name: best.name, depth: best.depth };
    }

    // Bitta commit uchun describe. Natija: { text, depth, misnamed } yoki { error } (git xabari qatorlari)
    describeOne(commit, names, opts) {
      const { tags, all, long, abbrev = 7, always, exact } = opts;
      const id = commit.id;
      const shortId = id.slice(0, abbrev || id.length);
      let name = names.get(id);
      let depth = 0;
      if (!name || !(tags || all || name.prio === 2)) {
        if (exact) return { error: [`fatal: no tag exactly matches '${id}'`] };
        const near = this.nearestName(commit, names, opts);
        if (!near.name) {
          if (always) return { text: shortId, depth };
          return {
            unannotated: near.unannotated,
            error: near.unannotated
              ? [`fatal: No annotated tags can describe '${id}'.`, 'However, there were unannotated tags: try --tags.']
              : [`fatal: No tags can describe '${id}'.`, 'Try --always, or create some tags.']
          };
        }
        ({ name, depth } = near);
      }
      // Annotated tag o‘z ichida yozilgan nomi bilan chiqadi (boshqa ref nomiga surilgan bo‘lsa ham)
      const path = all ? name.name : name.short;
      const shown = name.note ? `${all ? 'tags/' : ''}${name.note.name}` : path;
      const misnamed = shown !== path ? { ref: path, tag: name.note.name } : null;
      const suffix = misnamed || (depth ? abbrev !== 0 : long);
      return { text: suffix ? `${shown}-${depth}-g${shortId}` : shown, depth, misnamed, name: shown, shortId };
    }

    // git name-rev (describe --contains): commitni o‘z ichiga olgan ref va undan unga boradigan yo‘l (v1~1^2)
    containingNames(refs, all) {
      const position = new Map(this.commits.map((c, i) => [c.id, i]));
      const tips = refs.map(ref => ({
        id: ref.id,
        tip: ref.name.replace(all ? /^heads\// : /^tags\//, ''),
        deref: Boolean(ref.note),
        fromTag: ref.name.startsWith('tags/'),
        // tag sanasi: yaratilgan paytdagi eng yangi commitdan keyin
        date: ref.note ? (position.get(ref.note.after) ?? position.get(ref.id)) + 0.5 + ref.note.order * 1e-9 : position.get(ref.id)
      })).sort((a, b) => b.fromTag - a.fromTag || a.date - b.date);
      const MERGE = 65535;
      const names = new Map();
      const update = (id, date, generation, distance, fromTag) => {
        const old = names.get(id);
        const cost = (dist, gen) => dist + (gen > 0 ? MERGE : 0);
        if (old) {
          const before = cost(old.distance, old.generation);
          const next = cost(distance, generation);
          const better = fromTag && old.fromTag ? before > next
            : old.fromTag !== fromTag ? fromTag
              : before !== next ? before > next : old.date > date;
          if (!better) return null;
        }
        const name = old || {};
        names.set(id, Object.assign(name, { date, generation, distance, fromTag }));
        return name;
      };
      for (const { id, tip, deref, date, fromTag } of tips) {
        const start = update(id, date, 0, 0, fromTag);
        if (!start) continue;
        start.tip = deref ? `${tip}^0` : tip;
        const stack = [id];
        while (stack.length) {
          const commit = this.getCommit(stack.pop());
          const name = names.get(commit.id);
          const queued = [];
          commit.parents.forEach((parent, n) => {
            const next = update(parent, date, n ? 0 : name.generation + 1, name.distance + (n ? MERGE : 1), fromTag);
            if (!next) return;
            const base = name.tip.replace(/\^0$/, '');
            next.tip = n ? `${base}${name.generation > 0 ? `~${name.generation}` : ''}^${n + 1}` : name.tip;
            queued.push(parent);
          });
          stack.push(...queued.reverse());
        }
      }
      return new Map([...names].map(([id, { tip, generation }]) => [id, generation ? `${tip.replace(/\^0$/, '')}~${generation}` : tip]));
    }

    // git describe [opsiyalar] [<commit>...]
    describeCommand(args) {
      const flags = { '--tags': 'tags', '--all': 'all', '--long': 'long', '--always': 'always', '--exact-match': 'exact', '--first-parent': 'firstParent', '--contains': 'contains' };
      const opts = { match: [], exclude: [] };
      const revs = [];
      const fail = (...text) => text.map(line => ({ cls: 'term-err', text: line }));
      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        const [, key, value] = arg.match(/^--([a-z-]+)(?:=([^]*))?$/) || [];
        if (arg === '--') { revs.push(...args.slice(i + 1)); break; }
        if (!arg.startsWith('-')) revs.push(arg);
        else if (Object.hasOwn(flags, arg)) opts[flags[arg]] = true;
        else if (key === 'dirty') opts.dirty = value ?? '-dirty';
        else if (key === 'match' || key === 'exclude') {
          const pattern = value ?? args[++i];
          if (pattern === undefined) return fail(`error: option \`${key}' requires a value`);
          opts[key].push(pattern);
        } else if (key === 'abbrev') {
          if (value !== undefined && !/^\d+$/.test(value)) return fail("error: option `abbrev' expects a numerical value");
          // git 4 dan qisqasini yozmaydi; simulyatorda id atigi 7 belgi
          const n = value === undefined ? 7 : Number(value);
          opts.abbrev = n && Math.min(Math.max(n, 4), 7);
        } else return this.unsupportedOption('describe', arg);
      }
      if (opts.long && opts.abbrev === 0) return fail("fatal: options '--long' and '--abbrev=0' cannot be used together");

      const refs = this.describeRefs(opts);
      const lines = [];
      if (opts.contains) {
        const names = this.containingNames(refs, opts.all);
        // name-rev kabi: avval hamma argument topiladi (topilmagani haqida ogohlantiradi), keyin nomlar chiqadi
        const commits = [];
        for (const rev of revs.length ? revs : ['HEAD']) {
          const commit = this.resolveRev(rev);
          if (commit) commits.push(commit);
          else lines.push({ cls: 'term-warn', text: `Could not get sha1 for ${rev}. Skipping.` });
        }
        for (const { id } of commits) {
          if (!names.has(id) && !opts.always) return [...lines, ...fail(`fatal: cannot describe '${id}'`)];
          lines.push({ cls: '', text: names.get(id) ?? id });
        }
        return lines;
      }

      const names = this.describeNames(refs);
      const noTags = !Object.keys(this.tags).length;
      const tagHint = { cls: 'term-muted', text: 'Hali tag yo‘q. Annotated tag yarating: git tag -a v1.0.0 -m "birinchi versiya"' };
      if (!names.size && !opts.always) return [...fail('fatal: No names found, cannot describe anything.'), ...(noTags ? [tagHint] : [])];
      if (opts.dirty !== undefined && revs.length) return fail("fatal: option '--dirty' and commit-ishes cannot be used together");
      const dirty = opts.dirty !== undefined && (this.staged.size > 0 || this.unstagedChanges()
        .some(m => m.status === 'modified' && !m.notes?.every(note => note === 'untracked content')));

      const warned = new Set();
      let hint = null;
      for (const rev of revs.length ? revs : ['HEAD']) {
        const commit = this.resolveRev(rev);
        if (!commit) return [...lines, ...fail(`fatal: Not a valid object name ${rev}`)];
        const res = this.describeOne(commit, names, opts);
        if (res.error) {
          const why = !res.unannotated ? (noTags && !opts.exact ? tagHint : null)
            : { cls: 'term-muted', text: 'Bor taglar lightweight (yozuvsiz): git describe --tags ishlating yoki git tag -a bilan yarating.' };
          return [...lines, ...fail(...res.error), ...(why ? [why] : [])];
        }
        const { misnamed, depth } = res;
        if (misnamed && !warned.has(misnamed.ref)) {
          warned.add(misnamed.ref);
          lines.push({ cls: 'term-warn', text: `warning: tag '${misnamed.ref}' is externally known as '${misnamed.tag}'` });
        }
        lines.push({ cls: '', text: res.text + (dirty ? opts.dirty : '') });
        if (depth && opts.abbrev !== 0) {
          hint ??= { cls: 'term-muted', text: `${res.name} — eng yaqin ${opts.all ? 'ref' : 'tag'}, ${depth} — undan keyingi commitlar soni, g${res.shortId} — "g" va commit id.` };
        }
      }
      return hint ? [...lines, hint] : lines;
    }

    // git submodule status dagi nom: git-submodule kabi describe, --tags, --contains va --all --always navbat bilan sinaladi
    describeCommit(id) {
      const commit = this.commits.find(c => c.id === id);
      if (!commit) return null;
      const tagged = this.describeNames(this.describeRefs({}));
      for (const tags of [false, true]) {
        const res = tagged.size ? this.describeOne(commit, tagged, { tags }) : {};
        if (res.text) return res.text;
      }
      return this.containingNames(this.describeRefs({}), false).get(id)
        ?? this.describeOne(commit, this.describeNames(this.describeRefs({ all: true })), { all: true, always: true }).text;
    }

    submoduleInit(links, root = this.folder) {
      const lines = [];
      for (const path of links) {
        const shown = this.shownPath(path, root);
        const entry = this.moduleAt(path);
        if (entry && this.submodules.has(entry.name)) continue;
        const url = entry?.url && this.submoduleUrl(entry.url);
        if (!url) {
          return { failed: true, lines: [...lines, { cls: 'term-err', text: `fatal: No url found for submodule path '${shown}' in .gitmodules` }] };
        }
        this.submodules.set(entry.name, url);
        lines.push({ cls: '', text: `Submodule '${entry.name}' (${url}) registered for path '${shown}'` });
      }
      return { failed: false, lines };
    }

    submoduleUpdate(links, opts, { root = this.folder, named = false } = {}) {
      const has = o => opts.includes(o);
      const lines = [];
      if (has('init')) {
        const res = this.submoduleInit(links, root);
        if (res.failed) return res;
        lines.push(...res.lines);
      }
      let failed = false;
      for (const path of links) {
        const shown = this.shownPath(path, root);
        const entry = this.moduleAt(path);
        if (this.op && this.op.conflicts.has(path)) {
          lines.push({ cls: 'term-warn', text: `Skipping unmerged submodule ${shown}` });
          continue;
        }
        if (!this.isActive(entry)) {
          if (named) lines.push(...[`Submodule path '${shown}' not initialized`, "Maybe you want to use 'update --init'?"].map(text => ({ cls: 'term-warn', text })));
          continue;
        }
        const res = this.updateModule(path, entry, opts, shown);
        lines.push(...res.lines);
        failed = failed || res.failed;
        if (res.fatal) return { failed, lines };
        if (res.failed || !has('recursive')) continue;
        if (has('remote') && this.isInsideItself(path)) {
          lines.push({ cls: 'term-warn', text: `${shown} o‘zini o‘z ichiga olgan repozitoriy: --remote --recursive cheksiz davom etardi, shuning uchun shu yerda to‘xtatildi.` });
          continue;
        }
        const inner = this.inRepo(`${this.folder}/${path}`, () => this.submoduleUpdate(this.trackedLinks(), opts, { root }));
        lines.push(...inner.lines);
        if (inner.failed) return { failed: true, lines };
      }
      return { failed, lines };
    }

    // Submodule serveri uni o‘rab turgan repozitoriylardan birining serveri bilan bir xilmi
    isInsideItself(path) {
      const serverAtFolder = folder => {
        const view = Object.assign(Object.create(GitSimulator.prototype), this.repos.get(folder) || this, { servers: this.servers });
        return view.serverOf(view.defaultRemote() ?? 'origin');
      };
      const server = serverAtFolder(`${this.folder}/${path}`);
      for (let folder = this.folder; folder !== null; folder = this.enclosingRepo(folder)) {
        if (server && serverAtFolder(folder) === server) return true;
      }
      return false;
    }

    // Bitta submoduleni yuklaydi (kerak bo‘lsa) va yozilgan commitga o‘tkazadi
    updateModule(path, entry, opts, shown) {
      const has = o => opts.includes(o);
      const folder = `${this.folder}/${path}`;
      const fatal = (lines, text, ...hints) => ({
        failed: true, fatal: true, lines: [...lines, { cls: 'term-err', text: `fatal: ${text}` }, ...hints.map(hint => ({ cls: 'term-muted', text: hint }))]
      });
      const lines = [];
      const fresh = !this.isPopulated(path);
      if (fresh) {
        const url = this.submodules.get(entry.name) ?? this.submoduleUrl(entry.url ?? '');
        const opened = this.openModule(path, entry.name, url ?? '', shown);
        if (opened.error) return { failed: true, fatal: true, lines: opened.error };
        lines.push(...opened.lines);
      }
      const recorded = linkId(this.indexValue(path));
      return this.inRepo(folder, () => {
        let target = recorded;
        const remote = this.defaultRemote() ?? 'origin';
        const server = this.serverOf(remote);
        if (has('remote')) {
          const { error, lines: fetched } = this.fetchFrom(remote, [], false);
          if (error) return fatal([...lines, ...error], `Unable to fetch in submodule path '${shown}'`);
          lines.push(...fetched);
          const ref = `${remote}/${entry.branch ?? server.head ?? 'HEAD'}`;
          if (!Object.hasOwn(this.tracking, ref)) return fatal(lines, `Unable to find refs/remotes/${ref} revision in submodule path '${shown}'`);
          target = this.tracking[ref];
        } else if (!this.commits.some(c => c.id === target)) {
          const { error, lines: fetched } = this.fetchFrom(remote, [], false);
          if (error) return fatal([...lines, ...error], `Unable to fetch in submodule path '${shown}'`);
          lines.push(...fetched);
          // Branchda yo‘q, lekin serverda bor commit (masalan, push --force dan keyin) hash bo‘yicha olinadi
          if (server.commits.some(c => c.id === target)) this.commits.push(...this.receiveCommits(server, this.commits, [target]));
          if (!this.commits.some(c => c.id === target)) {
            return fatal(
              [...lines, { cls: 'term-err', text: `fatal: remote error: upload-pack: not our ref ${target}` }],
              `Fetched in submodule path '${shown}', but it did not contain ${target}. Direct fetching of that commit failed.`,
              `Asosiy repozitoriyda ${target} yozilgan, lekin submodule serverida bunday commit yo‘q: uni yozgan odam push qilmagan.`,
              `Yechim: o‘sha commit turgan nusxada cd ${this.quoteFolder(path)} → git push origin HEAD:<branch>, keyin bu yerda git submodule update`
            );
          }
        }
        if (this.getHeadCommitId() === target && !fresh && !has('force')) return { failed: false, lines };
        const mode = fresh ? 'checkout' : opts.filter(o => ['checkout', 'merge', 'rebase'].includes(o)).pop() ?? 'checkout';
        const moved = this.moveModule(mode, target, has('force'));
        const [verb, past] = { checkout: ['checkout', 'checked out'], merge: ['merge', 'merged in'], rebase: ['rebase', 'rebased into'] }[mode];
        if (moved.failed) {
          const res = fatal([...lines, ...moved.lines], `Unable to ${verb} '${target}' in submodule path '${shown}'`);
          return { ...res, fatal: mode !== 'checkout' };
        }
        lines.push(...moved.lines, { cls: 'term-ok', text: `Submodule path '${shown}': ${past} '${target}'` });
        if (moved.left) lines.push({ cls: 'term-muted', text: `Submodule endi branchda emas (detached HEAD). Oldingi commitlari ${moved.left} branchida turibdi: cd ${this.quoteFolder(path)} → git switch ${moved.left}` });
        return { failed: false, lines };
      });
    }

    // Joriy papkadagi submoduleni target commitga o‘tkazadi. left — tark etilgan, target dan oldinda turgan branch
    moveModule(mode, target, force) {
      if (this.op && !force) return { failed: true, lines: this.pausedOpError() };
      if (mode !== 'checkout') {
        const lines = mode === 'rebase'
          ? this.startRebase(target, { target })
          : this.mergeCommit(target, { source: target, message: `Merge commit '${target}'${this.mergeInto()}`, action: `merge ${target}` });
        return { failed: Boolean(this.op) || !this.isAncestor(target, this.getHeadCommitId()), lines };
      }
      const { snapshot } = this.getCommit(target);
      const subs = this.populatedPaths();
      const dirty = force ? Object.keys(snapshot).filter(f => this.overSubmodule(f, snapshot[f], subs) === 'clash') : this.findOverwritten(snapshot);
      if (dirty.length) return { failed: true, lines: this.overwriteError('checkout', dirty) };
      if (force) {
        this.files = { ...this.untrackedFiles(), ...this.committedFiles };
        this.clearStaged();
        this.op = null;
      }
      const left = !this.detached && !this.isAncestor(this.branches[this.head], target) ? this.head : null;
      this.moveTree(snapshot);
      this.head = target;
      this.detached = true;
      this.revertN = null; // git kabi: checkout revert -n holatini yopadi
      this.reflog.unshift({ head: target, action: `checkout: moving to ${target}` });
      return { failed: false, lines: [], left };
    }

    // Submodule papkasini to‘ldiradi: .git/modules da saqlangan nusxadan yoki serverdan clone qilib. Natija: { lines } yoki { error }
    openModule(path, name, url, shown) {
      const folder = `${this.folder}/${path}`;
      const cloning = { cls: '', text: `Cloning into '~/${folder}'...` };
      const kept = this.modules.get(name);
      const failed = lines => ({ error: [cloning, ...lines, { cls: 'term-err', text: `fatal: clone of '${url}' into submodule path '${shown}' failed` }] });
      const depth = parentDirs(folder).filter(dir => this.repos.has(dir)).length;
      if (depth > MAX_SUBMODULE_DEPTH || this.repos.size >= MAX_FOLDERS) {
        return failed([{ cls: 'term-err', text: `error: simulyatorda submodulelar ${MAX_SUBMODULE_DEPTH} qavatdan chuqur va jami papkalar ${MAX_FOLDERS} tadan ko‘p bo‘lmaydi.` }]);
      }
      if (Object.keys(this.files).some(f => f.startsWith(`${path}/`) || path.startsWith(`${f}/`))) {
        return failed([{ cls: 'term-err', text: `fatal: destination path '${path}' already exists and is not an empty directory.` }]);
      }
      if (kept) {
        this.attachModule(path, name, kept);
        return { lines: [] };
      }
      const { error, state } = this.cloneState({ url, folder, remote: 'origin' });
      if (error) return failed(error);
      this.attachModule(path, name, state);
      return { lines: [cloning, { cls: 'term-ok', text: 'done.' }] };
    }

    submoduleAdd(args, usage) {
      const opts = { force: false };
      const names = [];
      for (let i = 0; i < args.length; i++) {
        const [, flag, inline] = args[i].match(/^(--[^=]+)=(.*)$/) || args[i].match(/^(-b)(.+)$/) || [null, args[i]];
        if (!flag.startsWith('-')) names.push(args[i]);
        else if (flag === '--') names.push(...args.splice(i + 1));
        else if (['-f', '--force'].includes(flag)) opts.force = true;
        else if (['-q', '--quiet'].includes(flag)) continue;
        else if (['-b', '--branch', '--name'].includes(flag)) {
          const value = inline ?? args[++i];
          if (!value) return [{ cls: 'term-err', text: `error: ${flag} requires a value` }, ...usage];
          opts[flag === '--name' ? 'name' : 'branch'] = value;
        } else return this.unsupportedOption('submodule add', args[i]);
      }
      if (!names.length || names.length > 2) return usage;
      const fatal = (text, ...hints) => [{ cls: 'term-err', text: `fatal: ${text}` }, ...hints.map(hint => ({ cls: 'term-muted', text: hint }))];
      const [url, given = url.replace(/\/+$/, '').replace(/\.git$/, '').split(/[/:]/).pop()] = names;
      const { force, branch } = opts;

      const parts = [];
      const outside = `${given}: '${given}' is outside repository at '~/${this.folder}'`;
      if (/^([/\\~]|[a-z]:[/\\])/i.test(given)) return fatal(outside);
      for (const part of given.split('/')) {
        if (part === '..' && !parts.length) return fatal(outside);
        if (part === '..') parts.pop();
        else if (part && part !== '.') parts.push(part);
      }
      const path = parts.join('/');
      if (parts.some(part => ['.git', '__proto__'].includes(part)) || /[\\"]/.test(given)) return fatal(`invalid path '${given}'`);
      if (!/^\.\.?\//.test(url) && !/^([/~]|[a-z]:[/\\])/i.test(url) && this.serverKey(url) === null) {
        return fatal(`repo URL: '${url}' must be absolute or begin with ./|../`, 'Masalan: git submodule add https://github.com/jamoa/ui.git libs/ui');
      }
      const refused = this.checkGitmodules();
      if (refused) return refused;

      const outer = this.outerLink(path);
      if (outer) return this.insideSubmoduleError(path, outer);
      const tracked = this.trackedFiles();
      const taken = tracked.includes(path) || tracked.some(f => f.startsWith(`${path}/`));
      if (taken && !(force && linkId(this.indexValue(path)))) {
        return fatal(`'${path}' already exists in the index${force ? ' and is not a submodule' : ''}`, ...(linkId(this.indexValue(path)) ? [] : [`Bu yo‘lda kuzatuvdagi fayl bor. Avval: git rm -r ${path} → git commit`]));
      }
      const exists = this.isPopulated(path);
      if (taken && !exists && Object.hasOwn(this.files, path)) {
        return fatal(`'${path}' already exists and is not a valid git repo`, `Submodule allaqachon bor, faqat papkasi bo‘sh: git submodule update --init ${path}`);
      }
      const isUsed = f => f === path || f.startsWith(`${path}/`) || path.startsWith(`${f}/`);
      if (!path || (!exists && Object.keys(this.files).some(f => isUsed(f) && !linkId(this.files[f])) ) || this.linkFiles().some(f => f.startsWith(`${path}/`))) {
        return fatal(`'${path || given}' already exists and is not a valid git repo`);
      }
      const name = opts.name ?? path;
      if (!this.isModuleName(name) || /["\\]/.test(name)) return fatal(`'${name}' is not a valid submodule name`);
      const old = this.gitmodules().find(e => e.name === name);
      const active = this.populatedPaths().find(p => p !== path && this.submoduleView(p).module === name);
      const usedBy = old && old.path !== path ? old.path : active;
      if (usedBy !== undefined) return fatal(`submodule name '${name}' already used for path '${usedBy}'`, 'Boshqa nom bering: git submodule add --name <nom> <url> <yo‘l>');
      if (branch !== undefined && !this.isRefName(branch)) return fatal(`'${branch}' is not a valid branch name`);
      const ignored = !force && this.ignoreLookup()(path, true);
      if (ignored && !ignored.rule.negate) {
        return [
          { cls: 'term-err', text: 'The following paths are ignored by one of your .gitignore files:' },
          { cls: 'term-err', text: ignored.path },
          { cls: 'term-muted', text: 'hint: Use -f if you really want to add them.' }
        ];
      }
      const address = this.submoduleUrl(url);
      if (address === null) return fatal(`cannot strip one component off url '${this.remotes[this.defaultRemote()] ?? ''}'`);

      const lines = [];
      const kept = this.modules.get(name);
      if (exists) {
        lines.push({ cls: '', text: `Adding existing repo at '${path}' to the index` });
      } else {
        if (kept && !force) {
          const [remote] = Object.keys(kept.remotes);
          return [
            ...fatal(`A git directory for '${name}' is found locally with remote(s):`),
            { cls: 'term-err', text: `  ${remote ?? 'origin'}\t${kept.remotes[remote] ?? '-'}` },
            { cls: 'term-muted', text: `Oldingi nusxasi .git/modules da saqlangan. Uni qayta ishlatish: git submodule add --force ${url} ${path}` },
            { cls: 'term-muted', text: 'Boshqa repozitoriy kerak bo‘lsa, boshqa nom bering: --name <nom>' }
          ];
        }
        if (kept) lines.push({ cls: '', text: `Reactivating local git directory for submodule '${name}'` });
        const noBranch = fatal(`'origin/${branch}' is not a commit and a branch '${branch}' cannot be created from it`)
          .concat(fatal(`unable to checkout submodule '${path}'`));
        const key = this.serverKey(address);
        if (branch && !kept && key !== null) {
          if (!this.servers.has(key)) this.servers.set(key, this.sampleServer(key.split('/').pop()));
          const { head, branches } = this.servers.get(key);
          if (head && !Object.hasOwn(branches, branch)) return noBranch;
        }
        if (branch && kept && !Object.hasOwn(kept.tracking, `origin/${branch}`)) return noBranch;
        const opened = this.openModule(path, name, address, path);
        if (opened.error) return opened.error;
        lines.push(...opened.lines);
        if (branch) {
          this.inRepo(`${this.folder}/${path}`, () => {
            const { id, snapshot } = this.getCommit(this.tracking[`origin/${branch}`]);
            this.createBranch(branch, { id }, `origin/${branch}`);
            this.moveTree(snapshot);
            this.head = branch;
            this.detached = false;
            this.reflog.unshift({ head: id, action: `checkout: moving to ${branch}` });
          });
          this.files[path] = linkTo(this.submoduleView(path).getHeadCommitId());
        }
      }
      this.submodules.set(name, address);
      this.editGitmodules(name, { ...old, path, url, ...(branch && { branch }) });
      this.stageFile(path);
      return [
        ...lines,
        { cls: 'term-ok', text: `Stagingga qo‘shildi: .gitmodules va ${path}` },
        { cls: 'term-muted', text: `Saqlash: git commit -m "xabar". Submodule ichiga kirish: cd ${this.quoteFolder(path)}` }
      ];
    }

    submoduleDeinit(links, opts) {
      const lines = [];
      for (const path of links) {
        const entry = this.moduleAt(path);
        if (!entry) continue;
        if (!opts.includes('force') && (this.staged.has(path) || this.linkNotes(path).length)) {
          return [
            ...lines,
            { cls: 'term-err', text: `fatal: Submodule work tree '${path}' contains local modifications; use '-f' to discard them` },
            { cls: 'term-muted', text: `Avval ichidagi ishni saqlang: cd ${this.quoteFolder(path)}. Commitlar .git/modules da qoladi, commit qilinmagan o‘zgarish esa yo‘qoladi.` }
          ];
        }
        this.detachModule(path);
        lines.push({ cls: 'term-warn', text: `Cleared directory '${path}'` });
        if (this.submodules.delete(entry.name)) lines.push({ cls: '', text: `Submodule '${entry.name}' (${entry.url ?? ''}) unregistered for path '${path}'` });
      }
      return lines.length ? lines : [{ cls: 'term-muted', text: '.gitmodules da bu submodule uchun yozuv yo‘q.' }];
    }

    submoduleSync(links, opts, root = this.folder) {
      const lines = [];
      for (const path of links) {
        const entry = this.moduleAt(path);
        const url = entry?.url && this.submoduleUrl(entry.url);
        if (!url || !this.isActive(entry)) continue;
        lines.push({ cls: '', text: `Synchronizing submodule url for '${this.shownPath(path, root)}'` });
        this.submodules.set(entry.name, url);
        if (!this.isPopulated(path)) continue;
        this.inRepo(`${this.folder}/${path}`, () => {
          this.remotes[this.defaultRemote() ?? 'origin'] = url;
          if (opts.includes('recursive')) lines.push(...this.submoduleSync(this.trackedLinks(), opts, root));
        });
      }
      return lines;
    }

    submoduleForeach(args, usage) {
      let recursive = false;
      let start = 0;
      for (; start < args.length && args[start].startsWith('-'); start++) {
        if (args[start] === '--recursive') recursive = true;
        else if (!['-q', '--quiet'].includes(args[start])) return this.unsupportedOption('submodule foreach', args[start]);
      }
      const words = args.slice(start);
      const command = (words.length === 1 ? words[0] : words.map(w => (/[\s"']/.test(w) ? (w.includes('"') ? `'${w}'` : `"${w}"`) : w)).join(' ')).trim();
      const [, single, lenient] = command.match(/^([^]*?)(\s*\|\|\s*(?::|true))?$/);
      if (/&&|\|\||[;|]/.test(single.replace(/"[^"]*"|'[^']*'/g, ''))) {
        return [
          { cls: 'term-err', text: 'error: simulyatorda foreach bir vaqtda faqat bitta buyruqni bajaradi ("&&", ";" va "|" yo‘q).' },
          ...usage
        ];
      }
      if (/^(git\s+)?clear$/.test(single)) return usage;
      if (!this.trackedLinks().length) return [{ cls: 'term-muted', text: '(submodule yo‘q)' }];
      return this.foreachModule(single, { recursive, lenient: Boolean(lenient), root: this.folder }).lines;
    }

    foreachModule(command, { recursive, lenient, root }) {
      const lines = [];
      const outer = this.folder;
      for (const path of this.trackedLinks()) {
        const shown = this.shownPath(path, root);
        const entry = this.moduleAt(path);
        if (!entry) return { failed: true, lines: [...lines, { cls: 'term-err', text: `fatal: No url found for submodule path '${shown}' in .gitmodules` }] };
        if (!this.isPopulated(path)) continue;
        lines.push({ cls: 'term-muted', text: `Entering '${shown}'` });
        const values = { name: entry.name, sm_path: path, path, displaypath: shown, sha1: linkId(this.indexValue(path) ?? this.files[path]), toplevel: `~/${outer}` };
        const text = command.replace(/\$(\w+)|\$\{(\w+)\}/g, (all, a, b) => (Object.hasOwn(values, a ?? b) ? values[a ?? b] : all));
        let status = 0; // git grep topmasa 1 qaytaradi: chiqishdan buni bilib bo‘lmaydi
        const output = this.inRepo(`${outer}/${path}`, () => {
          const [, plain] = text.match(/^echo\s+([^>]*)$/) || [];
          if (plain !== undefined) return [{ cls: '', text: this.tokenize(plain).join(' ') }];
          if (!text || text === 'true' || text === ':') return [];
          const result = this.run(text);
          status = result.code ?? 0;
          return result.lines;
        });
        this.syncLinks();
        lines.push(...output);
        // status, diff va show qizil qatorni xato uchun emas, o‘zgarish uchun ham chiqaradi
        const reads = /^git\s+(status|diff|show|submodule)(\s|$)/.test(text);
        const failed = status !== 0 || output.some(l => (l.cls === 'term-err' && (!reads || /^(fatal|error|usage)/.test(l.text))) || l.text.startsWith('Hech narsa stage qilinmagan'));
        if (failed && !lenient) return { failed, lines: [...lines, { cls: 'term-err', text: `fatal: run_command returned non-zero status for ${shown}` }] };
        if (!recursive || !this.isPopulated(path)) continue;
        const inner = this.inRepo(`${outer}/${path}`, () => this.foreachModule(command, { recursive, lenient, root }));
        lines.push(...inner.lines);
        if (inner.failed) return { failed: true, lines };
      }
      return { failed: false, lines };
    }

    // ---------- teammate, fetch, pull, push ----------

    isRefName(name) {
      return /^(?![-/.])(?!.*(\.\.|\/\/|\/\.|@\{|\.lock(\/|$)))[^\s~^:?*[\\]+$/.test(name)
        && !/[/.]$/.test(name) && !['HEAD', '@', '__proto__'].includes(name);
    }

    // Opsiya va nomlarni ajratadi. Notanish opsiya jim o‘tkazib yuborilmaydi
    parseRemoteArgs(command, args, known) {
      const opts = [];
      const names = [];
      for (const arg of args.flatMap(a => (/^-\w{2,}$/.test(a) ? [...a.slice(1)].map(ch => `-${ch}`) : [a]))) {
        if (!arg.startsWith('-')) names.push(arg);
        else if (Object.hasOwn(known, arg)) opts.push(known[arg]);
        else {
          return {
            error: [
              { cls: 'term-err', text: `error: simulyatorda "git ${command} ${arg}" opsiyasi qo‘llab-quvvatlanmaydi.` },
              { cls: 'term-muted', text: `Mavjud opsiyalar: ${Object.keys(known).join(', ')}` }
            ]
          };
        }
      }
      return { opts, names };
    }

    unknownRemoteError(name) {
      return [
        { cls: 'term-err', text: `fatal: '${name}' does not appear to be a git repository` },
        { cls: 'term-err', text: 'fatal: Could not read from remote repository.' },
        this.remoteListHint()
      ];
    }

    remoteListHint() {
      const names = this.remoteNames();
      return { cls: 'term-muted', text: names.length ? `Mavjud remote: ${names.join(', ')}` : 'Remote yo‘q. Qo‘shish: git remote add origin <url>' };
    }

    // Hamkasb o‘z kompyuteridan push qilgandek: faqat server o‘zgaradi
    teammateCommit(args) {
      const usage = [{ cls: 'term-err', text: 'Foydalanish: teammate [fayl] ["matn"] [--branch nom]' }];
      const names = [];
      let branch = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '--branch') branch = args[++i] || '';
        else if (/^--?[a-z]\S*$/i.test(args[i])) return usage;
        else names.push(args[i]);
      }
      if (names.length > 2) return usage;
      if (branch !== null && !this.isRefName(branch)) return [{ cls: 'term-err', text: `fatal: '${branch}' is not a valid branch name` }, ...usage];

      const remotes = this.remoteNames();
      const remote = remotes.includes('origin') || remotes.length !== 1 ? 'origin' : remotes[0];
      const server = this.serverOf(remote);
      if (!server) {
        return [
          { cls: 'term-err', text: `error: hamkasb commit yubora olmaydi: ${remotes.includes(remote) ? `${remote} manzili noto‘g‘ri` : remotes.length ? 'origin nomli remote yo‘q' : 'bu repozitoriyda remote yo‘q'}.` },
          this.remoteListHint()
        ];
      }
      if (!server.head) {
        return [
          { cls: 'term-err', text: `error: hamkasb commit yubora olmaydi: ${remote} serveri hali bo‘sh.` },
          { cls: 'term-muted', text: `Avval o‘zingiz yuboring: git push -u ${remote} ${this.detached ? '<branch>' : this.head}` }
        ];
      }
      const { branches, commits } = server;
      if (branch === null) branch = server.head;
      const tipId = branches[Object.hasOwn(branches, branch) ? branch : server.head];
      const all = [...this.commits, ...commits];
      const { snapshot } = commits.find(c => c.id === tipId);
      let [file, text] = names;
      if (file === '__proto__' || /\s/.test(file || '')) return usage;
      for (let n = 1; !file; n++) {
        const name = `hamkasb-${n}.js`;
        if (!(name in this.files) && !all.some(c => name in c.snapshot)) file = name;
      }
      const link = Object.keys(snapshot).find(p => linkId(snapshot[p]) && (p === file || file.startsWith(`${p}/`) || p.startsWith(`${file}/`)));
      if (link) {
        return [
          { cls: 'term-err', text: `error: ${link} — submodule, hamkasb bu yo‘lga fayl yoza olmaydi.` },
          { cls: 'term-muted', text: `Submodulega commit yuborish: cd ${this.quoteFolder(link)} → teammate` }
        ];
      }
      const exists = Object.hasOwn(snapshot, file);
      if (text === undefined) text = exists ? `${snapshot[file].replace(/\n?$/, '\n')}// hamkasb yangiladi\n` : `// ${file}\n`;
      if (exists && snapshot[file] === text) {
        return [{ cls: 'term-muted', text: `nothing to commit: ${remote}/${branch} dagi ${file} allaqachon shunday.` }];
      }

      const id = genHash(this.counter++);
      const message = exists ? `fix: ${file} yangilandi` : `feat: ${file} qo‘shildi`;
      commits.push({
        id,
        message,
        parents: [tipId],
        branch,
        lane: branch === server.head ? 0 : 1,
        snapshot: { ...snapshot, [file]: text },
        time: now(),
        author: 'Hamkasb',
        remote: true // foydalanuvchi emas, hamkasb yozgan
      });
      branches[branch] = id;
      return [
        { cls: 'term-ok', text: `Hamkasb ${remote} dagi ${branch} branchiga commit yubordi: [${id}] ${message}` },
        { cls: 'term-muted', text: branch === server.head ? 'Ko‘rish: git fetch, qo‘shib olish: git pull' : `Olish: git fetch → git switch ${branch} (yoki shu branchda git pull)` }
      ];
    }

    refRow(flag, summary, from, to, note = '') {
      const text = ` ${flag} ${summary.padEnd(17)} ${from}${to ? ` -> ${to}` : ''}${note && ` (${note})`}`;
      return { cls: flag === '!' ? 'term-err' : flag === '+' || flag === '-' ? 'term-warn' : 'term-ok', text };
    }

    updateRow(oldId, newId, from, to) {
      return this.isAncestor(oldId, newId)
        ? this.refRow(' ', `${oldId}..${newId}`, from, to)
        : this.refRow('+', `${oldId}...${newId}`, from, to, 'forced update');
    }

    setTracking(ref, id) {
      if (Object.hasOwn(this.tracking, ref) && this.tracking[ref] === id) return;
      this.tracking[ref] = id;
      (Object.hasOwn(this.trackingLog, ref) ? this.trackingLog[ref] : (this.trackingLog[ref] = [])).push(id);
    }

    dropTracking(ref) {
      delete this.tracking[ref];
      delete this.trackingLog[ref];
    }

    // Faqat tracking reflar va commitlar yangilanadi. names bo‘sh bo‘lsa, barcha branchlar olinadi
    fetchFrom(remoteName, names, prune) {
      const server = this.serverOf(remoteName);
      if (!server) return { error: this.unknownRemoteError(Object.hasOwn(this.remotes, remoteName) ? this.remotes[remoteName] : remoteName) };
      const { branches, tags } = server;
      const special = names.find(n => /^\+|:/.test(n) || n === 'HEAD' || (!Object.hasOwn(branches, n) && Object.hasOwn(tags, n)));
      if (special) {
        return { error: [{ cls: 'term-err', text: `error: simulyatorda fetch va pull faqat branch nomini qabul qiladi: '${special}'` }] };
      }
      const missing = names.find(n => !Object.hasOwn(branches, n));
      if (missing !== undefined) return { error: [{ cls: 'term-err', text: `fatal: couldn't find remote ref ${missing}` }] };

      const rows = [];
      if (prune && !names.length) {
        for (const ref of this.staleRefs(remoteName, server)) {
          this.dropTracking(ref);
          rows.push(this.refRow('-', '[deleted]', '(none)    ', ref));
        }
      }
      const targets = names.length ? [...new Set(names)] : Object.keys(branches).sort();
      this.commits.push(...this.receiveCommits(server, this.commits, targets.map(b => branches[b])));
      if (names.length) rows.push(...targets.map(b => this.refRow('*', 'branch', b.padEnd(10), 'FETCH_HEAD')));
      for (const b of targets) {
        const ref = `${remoteName}/${b}`;
        const old = Object.hasOwn(this.tracking, ref) ? this.tracking[ref] : null;
        if (old === branches[b]) continue;
        rows.push(old ? this.updateRow(old, branches[b], b.padEnd(10), ref) : this.refRow('*', '[new branch]', b.padEnd(10), ref));
        this.setTracking(ref, branches[b]);
      }
      return { lines: rows.length ? [{ cls: '', text: `From ${this.fetchUrl(this.remotes[remoteName])}` }, ...rows] : [] };
    }

    fetchCommand(args) {
      if (args.some(isNotesSpec)) return this.notesSyncError('fetch');
      const { error, opts, names } = this.parseRemoteArgs('fetch', args, { '--prune': 'prune', '-p': 'prune', '--all': 'all' });
      if (error) return error;
      if (opts.includes('all') && names.length) {
        return [{ cls: 'term-err', text: 'fatal: fetch --all does not take a repository argument' }];
      }
      const upToDate = name => ({ cls: 'term-muted', text: `Yangilik yo‘q: ${name} dagi hamma narsa sizda bor.` });
      if (opts.includes('all') && this.remoteNames().length) {
        return this.remoteNames().flatMap(name => {
          const { error: failed, lines } = this.fetchFrom(name, [], opts.includes('prune'));
          return [
            { cls: '', text: `Fetching ${name}` },
            ...(failed ? [...failed, { cls: 'term-err', text: `error: could not fetch ${name}` }] : lines.length ? lines : [upToDate(name)])
          ];
        });
      }
      const remote = names[0] ?? this.defaultRemote();
      if (remote === null) {
        return [
          { cls: 'term-err', text: 'fatal: No remote repository specified.  Please, specify either a URL or a' },
          { cls: 'term-err', text: 'remote name from which new revisions should be fetched.' },
          this.remoteListHint()
        ];
      }
      const res = this.fetchFrom(remote, names.slice(1), opts.includes('prune'));
      if (res.error) return res.error;
      return res.lines.length ? res.lines : [upToDate(remote)];
    }

    // git merge-base --fork-point: serverda keyin tashlab yuborilgan commitlar pull --rebase da qayta ko‘chirilmasligi uchun
    forkPoint(ref) {
      if (!Object.hasOwn(this.trackingLog, ref)) return null;
      const log = this.trackingLog[ref];
      const seen = new Set(log.flatMap(id => [...this.ancestors(id)]));
      const common = [...this.ancestors(this.getHeadCommitId())].filter(id => seen.has(id));
      const inner = new Set(common.flatMap(id => this.getCommit(id).parents));
      const tips = common.filter(id => !inner.has(id));
      return tips.length === 1 && log.includes(tips[0]) ? tips[0] : null;
    }

    pullCommand(args) {
      if (args.some(isNotesSpec)) return this.notesSyncError('pull');
      const { error, opts, names } = this.parseRemoteArgs('pull', args, {
        '--rebase': 'rebase', '-r': 'rebase', '--no-rebase': 'merge', '--ff-only': 'ff-only', '--no-ff': 'no-ff'
      });
      if (error) return error;
      if (names.length > 2) return [{ cls: 'term-err', text: 'error: simulyatorda bir vaqtda faqat bitta branchni pull qilish mumkin.' }];
      const strategy = opts.filter(o => o === 'rebase' || o === 'merge').pop();
      const ff = opts.filter(o => o === 'ff-only' || o === 'no-ff').pop();
      if (this.op && this.op.conflicts.size) {
        return [
          { cls: 'term-err', text: 'error: Pulling is not possible because you have unmerged files.' },
          { cls: 'term-err', text: 'fatal: Exiting because of an unresolved conflict.' },
          ...this.unmergedError().slice(1)
        ];
      }
      if (this.op && this.op.type === 'merge') {
        return [
          { cls: 'term-err', text: 'error: You have not concluded your merge (MERGE_HEAD exists).' },
          { cls: 'term-err', text: 'fatal: Exiting because of unfinished merge.' },
          { cls: 'term-muted', text: 'Avval "git merge --continue" yoki "git merge --abort" qiling.' }
        ];
      }
      if (strategy === 'rebase') {
        const unstaged = this.modifiedFiles().length > 0;
        if (unstaged || this.stagedFiles().length) {
          return [
            { cls: 'term-err', text: `error: cannot pull with rebase: ${unstaged ? 'You have unstaged changes.' : 'Your index contains uncommitted changes.'}` },
            { cls: 'term-err', text: 'error: Please commit or stash them.' }
          ];
        }
      }

      const tracked = this.trackedBranch();
      const remote = names[0] ?? this.defaultRemote();
      if (remote === null) return this.noPullSource();
      const from = names[1] ?? (tracked && tracked.remote === remote ? tracked.branch : null);
      const fork = strategy === 'rebase' && !this.detached && from ? this.forkPoint(`${remote}/${from}`) : null;
      const fetched = this.fetchFrom(remote, names.slice(1), false);
      if (fetched.error) return fetched.error;
      const { branches } = this.serverOf(remote);
      if (!from) return [...fetched.lines, ...this.noPullSource(names[0])];
      if (!Object.hasOwn(branches, from)) {
        return [
          ...fetched.lines,
          { cls: 'term-err', text: `Your configuration specifies to merge with the ref 'refs/heads/${from}'` },
          { cls: 'term-err', text: 'from the remote, but no such ref was fetched.' },
          { cls: 'term-muted', text: `Serverda '${from}' branchi yo‘q (o‘chirilgan). Qayta yuborish: git push ${remote} ${this.head}` }
        ];
      }
      if (this.op) return [...fetched.lines, ...this.pausedOpError()];

      const curId = this.getHeadCommitId();
      const srcId = branches[from];
      const canFf = curId !== srcId && this.isAncestor(curId, srcId);
      const divergent = !canFf && !this.isAncestor(srcId, curId);
      const action = ['pull', ...args].join(' ');
      if (divergent && ff === 'ff-only') {
        return [
          ...fetched.lines,
          { cls: 'term-err', text: 'fatal: Not possible to fast-forward, aborting.' },
          { cls: 'term-muted', text: 'Tarix ajralgan. Qo‘shish: git pull --no-rebase yoki git pull --rebase' }
        ];
      }
      if (divergent && !strategy && !ff) {
        return [
          ...fetched.lines,
          { cls: 'term-err', text: 'fatal: Need to specify how to reconcile divergent branches.' },
          { cls: 'term-muted', text: `Sizda ham, ${remote} da ham yangi commitlar bor. Usulni tanlang:` },
          { cls: 'term-muted', text: '  git pull --no-rebase   — merge commit yaratiladi' },
          { cls: 'term-muted', text: `  git pull --rebase      — commitlaringiz ${remote} dagilar ustiga ko‘chiriladi` },
          { cls: 'term-muted', text: '  git pull --ff-only     — faqat fast-forward, ajralgan bo‘lsa rad etiladi' }
        ];
      }
      if (strategy === 'rebase' && ff !== 'ff-only' && !canFf) {
        const upstreamId = fork && !this.isAncestor(fork, srcId) ? fork : srcId;
        return [...fetched.lines, ...this.startRebase(srcId, { target: srcId, upstreamId, action })];
      }
      return [
        ...fetched.lines,
        ...this.mergeCommit(srcId, {
          source: `${remote}/${from}`,
          message: `Merge branch '${from}' of ${this.fetchUrl(this.remotes[remote])}${this.mergeInto()}`,
          action,
          remote: true,
          noFf: ff === 'no-ff' && strategy !== 'rebase'
        })
      ];
    }

    noPullSource(remoteName) {
      if (this.detached) {
        return [
          { cls: 'term-err', text: 'You are not currently on a branch.' },
          { cls: 'term-err', text: 'Please specify which branch you want to merge with.' },
          { cls: 'term-muted', text: this.op
            ? `Avval "git ${this.op.type} --continue" yoki "git ${this.op.type} --abort" qiling.`
            : 'Avval branchga o‘ting: git switch main' }
        ];
      }
      const remote = remoteName || this.defaultRemote() || this.remoteNames()[0];
      return [
        ...(remoteName
          ? [
              { cls: 'term-err', text: `You asked to pull from the remote '${remoteName}', but did not specify a branch.` }
            ]
          : [
              { cls: 'term-err', text: 'There is no tracking information for the current branch.' },
              { cls: 'term-err', text: 'Please specify which branch you want to merge with.' }
            ]),
        ...(remote
          ? [
              { cls: 'term-muted', text: `Branchni ko‘rsating: git pull ${remote} <branch>` },
              { cls: 'term-muted', text: `yoki shu branchni ${remote} ga bog‘lang: git push -u ${remote} ${this.head}` }
            ]
          : [this.remoteListHint()])
      ];
    }

    pushCommand(args) {
      if (args.some(isNotesSpec)) return this.notesSyncError('push');
      const { error, opts, names } = this.parseRemoteArgs('push', args, {
        '-u': 'upstream', '--set-upstream': 'upstream', '-f': 'force', '--force': 'force',
        '--force-with-lease': 'lease', '-d': 'delete', '--delete': 'delete', '--tags': 'tags'
      });
      if (error) return error;
      const has = o => opts.includes(o);
      if (has('delete') && has('tags')) return [{ cls: 'term-err', text: "fatal: options '--delete' and '--tags' cannot be used together" }];
      if (has('delete') && names.length < 2) return [{ cls: 'term-err', text: "fatal: --delete doesn't make sense without any refs" }];
      const fallback = this.defaultRemote();
      const remote = names[0] ?? fallback;
      if (remote === null) {
        return [
          { cls: 'term-err', text: 'fatal: No configured push destination.' },
          this.remoteListHint(),
          ...(this.remoteNames().length ? [{ cls: 'term-muted', text: 'Qaysi biriga yuborishni yozing: git push <remote> <branch>' }] : [])
        ];
      }
      if (!Object.hasOwn(this.remotes, remote)) return this.unknownRemoteError(remote);
      const url = this.shownUrl(this.remotes[remote]);

      let specs = [];
      for (let i = 1; i < names.length; i++) specs.push(names[i] === 'tag' && names[i + 1] ? `refs/tags/${names[++i]}` : names[i]);
      if (has('delete')) {
        if (specs.some(r => r.includes(':'))) return [{ cls: 'term-err', text: 'fatal: --delete only accepts plain target ref names' }];
        specs = specs.map(r => `:${r}`);
      }
      if (!specs.length && !has('tags')) {
        const refused = this.checkSimplePush(remote, fallback);
        if (refused) return refused;
        specs = [`refs/heads/${this.head}`];
      }

      const server = this.serverOf(remote);
      if (!server) return this.unknownRemoteError(this.remotes[remote]);

      // Avval barcha reflar aniqlanadi: bittasi noto‘g‘ri bo‘lsa, hech narsa yuborilmaydi
      const failed = { cls: 'term-err', text: `error: failed to push some refs to '${url}'` };
      const updates = new Map();
      const errors = [];
      for (const spec of specs) {
        const update = this.parseRefspec(spec, server, remote);
        if (update.fatal) return update.fatal;
        const key = `refs/${update.kind}/${update.dst}`;
        if (update.error) errors.push(...update.error);
        else if (updates.has(key)) errors.push({ cls: 'term-err', text: `error: dst ref ${key} receives from more than one src` });
        else updates.set(key, update);
      }
      if (errors.length) return [...errors, failed];
      if (has('tags')) {
        for (const t of Object.keys(this.tags).sort()) {
          const key = `refs/tags/${t}`;
          if (updates.has(key)) continue;
          const update = this.parseRefspec(key, server, remote);
          if (update.fatal) return update.fatal; // tag nomi yaroqsiz
          updates.set(key, update);
        }
        if (!updates.size && !server.commits.length) {
          return [{ cls: 'term-err', text: 'No refs in common and none specified; doing nothing.' }, failed];
        }
      }

      const done = [];
      const rejected = [];
      const hints = new Set();
      const linked = [];
      for (const u of updates.values()) {
        const reason = this.checkPush(u, server, remote, has('lease'), has('force') || u.force);
        const from = u.id ? u.label : u.dst;
        const to = u.id ? u.dst : '';
        if (reason) {
          rejected.push(this.refRow('!', reason.remote ? '[remote rejected]' : '[rejected]', from, to, reason.text));
          hints.add(reason.hint);
          continue;
        }
        const refs = server[u.kind === 'heads' ? 'branches' : 'tags'];
        const old = Object.hasOwn(refs, u.dst) ? refs[u.dst] : null;
        const ref = `${remote}/${u.dst}`;
        if (!u.id) {
          if (u.kind === 'tags') setTag(server, u.dst, null);
          else {
            delete refs[u.dst];
            this.dropTracking(ref);
          }
          done.push(this.refRow('-', '[deleted]', from));
          continue;
        }
        if (!old) done.push(this.refRow('*', u.kind === 'heads' ? '[new branch]' : '[new tag]', from, to));
        else if (old !== u.id || (u.kind === 'tags' && server.annotated.get(u.dst)?.order !== u.note?.order)) {
          // Eski commit lokalda bo‘lmasa yoki tag ko‘chirilsa — bu majburiy almashtirish
          const known = u.kind === 'heads' && this.commits.some(c => c.id === old);
          done.push(known ? this.updateRow(old, u.id, from, to) : this.refRow('+', `${old}...${u.id}`, from, to, 'forced update'));
        }
        server.commits.push(...this.missingCommits(this.commits, server.commits, [u.id]));
        if (u.kind === 'tags') {
          setTag(server, u.dst, u.id, u.note);
          continue;
        }
        refs[u.dst] = u.id;
        this.setTracking(ref, u.id);
        if (has('upstream') && u.srcBranch) {
          this.upstream[u.srcBranch] = { remote, branch: u.dst };
          linked.push({ cls: 'term-muted', text: `branch '${u.srcBranch}' set up to track '${ref}'.` });
        }
      }
      // GitHub kabi: bo‘sh serverga birinchi kelgan branch asosiy bo‘ladi
      if (!server.head) server.head = Object.hasOwn(server.branches, 'main') ? 'main' : Object.keys(server.branches)[0] || null;
      if (!done.length && !rejected.length) return [...linked, { cls: 'term-muted', text: 'Everything up-to-date' }];
      return [
        { cls: '', text: `To ${url}` },
        ...done,
        ...rejected,
        ...linked,
        ...(rejected.length ? [failed] : []),
        ...[...hints].map(text => ({ cls: 'term-muted', text }))
      ];
    }

    // Refspec berilmagan push (push.default = simple): faqat bir xil nomli upstreamga yuboriladi.
    // Branch bog‘lanmagan boshqa remotega esa o‘z nomi bilan ketadi
    checkSimplePush(remote, fallback) {
      if (this.detached) {
        return [
          { cls: 'term-err', text: 'fatal: You are not currently on a branch.' },
          { cls: 'term-muted', text: `Mavjud branchga yuborish: git push ${remote} HEAD:<branch>` }
        ];
      }
      if (remote !== fallback) return null;
      const tracked = this.trackedBranch();
      if (!tracked) {
        return [
          { cls: 'term-err', text: `fatal: The current branch ${this.head} has no upstream branch.` },
          { cls: 'term-muted', text: `Yuborish va ${remote} ga bog‘lash: git push -u ${remote} ${this.head}` }
        ];
      }
      if (tracked.branch !== this.head) {
        return [
          { cls: 'term-err', text: 'fatal: The upstream branch of your current branch does not match' },
          { cls: 'term-err', text: 'the name of your current branch.' },
          { cls: 'term-muted', text: `Upstreamga yuborish: git push ${remote} HEAD:${tracked.branch}` },
          { cls: 'term-muted', text: `O‘z nomi bilan yuborish: git push ${remote} HEAD` }
        ];
      }
      return null;
    }

    // "[+]src[:dst]" yoki ":dst" -> { id, src, label, srcBranch, kind: 'heads' | 'tags', dst, force }. id = null — o‘chirish
    parseRefspec(spec, { branches, tags }, remote) {
      const force = spec.startsWith('+');
      const parts = (force ? spec.slice(1) : spec).split(':');
      const [src, dst] = parts;
      const invalid = { fatal: [{ cls: 'term-err', text: `fatal: invalid refspec '${spec}'` }] };
      if (parts.join('') === '' && parts.length === 2) {
        return { fatal: [{ cls: 'term-err', text: `error: simulyatorda "${spec}" (matching) refspec qo‘llab-quvvatlanmaydi.` }] };
      }
      if (parts.length > 2 || (!src && !dst) || dst === '') return invalid;
      const full = dst && dst.match(/^refs\/(heads|tags)\/(.+)$/);
      const name = full ? full[2] : dst;
      if (dst && !this.isRefName(name)) return invalid;
      const kinds = full ? [full[1]] : ['heads', 'tags'];
      const onServer = dst ? kinds.filter(k => Object.hasOwn(k === 'heads' ? branches : tags, name)) : [];
      if (onServer.length > 1) return { error: [{ cls: 'term-err', text: `error: dst refspec ${dst} matches more than one` }] };

      if (!src) {
        if (!onServer.length) return { error: [{ cls: 'term-err', text: `error: unable to delete '${dst}': remote ref does not exist` }] };
        return { id: null, src, kind: onServer[0], dst: name, force };
      }

      const source = this.resolvePushSource(src);
      if (source.error) return source;
      const kind = dst ? (full ? full[1] : onServer[0] || source.kind) : source.kind;
      if (!kind) {
        return {
          error: [
            { cls: 'term-err', text: 'error: The destination you provided is not a full refname (i.e., starting with "refs/").' },
            { cls: 'term-muted', text: `Serverda yangi branch ochish: git push ${remote} ${src}:refs/heads/${dst || '<branch>'}` }
          ]
        };
      }
      const target = dst ? name : source.name;
      return this.isRefName(target) ? { ...source, src, kind, dst: target, force } : invalid;
    }

    resolvePushSource(src) {
      const unknown = { error: [{ cls: 'term-err', text: `error: src refspec ${src} does not match any` }] };
      const branch = name => ({ id: this.branches[name], kind: 'heads', name, label: name, srcBranch: name });
      const tag = name => ({ id: this.tags[name], note: this.annotated.get(name), kind: 'tags', name, label: name });
      if (src === 'HEAD' || src === '@') {
        return this.detached ? { id: this.head, label: 'HEAD' } : { ...branch(this.head), label: 'HEAD' };
      }
      const [, fullKind, fullName] = src.match(/^refs\/(heads|tags)\/(.+)$/) || [];
      const isBranch = Object.hasOwn(this.branches, fullName || src) && fullKind !== 'tags';
      const isTag = Object.hasOwn(this.tags, fullName || src) && fullKind !== 'heads';
      if (isBranch && isTag) return { error: [{ cls: 'term-err', text: `error: src refspec ${src} matches more than one` }] };
      if (isBranch) return branch(fullName || src);
      if (isTag) return tag(fullName || src);
      const commit = fullKind ? null : this.resolveRev(src);
      return commit ? { id: commit.id, label: src } : unknown;
    }

    // Server push ni qabul qiladimi? null — ha, aks holda rad etish sababi
    checkPush({ id, kind, dst, note }, server, remote, lease, force) {
      const refs = server[kind === 'heads' ? 'branches' : 'tags'];
      const old = Object.hasOwn(refs, dst) ? refs[dst] : null;
      // Tag uchun commitning o‘zi emas, annotatsiyasi ham bir xil bo‘lishi kerak
      if (old === id && (kind !== 'tags' || !id || server.annotated.get(dst)?.order === note?.order)) return null;
      if (lease && !force) {
        const ref = `${remote}/${dst}`;
        const expected = kind === 'heads' && Object.hasOwn(this.tracking, ref) ? this.tracking[ref] : null;
        if (expected !== old) {
          return { text: 'stale info', hint: 'Server siz oxirgi marta olgan holatda emas. Avval git fetch qilib, yangi commitlarni ko‘ring.' };
        }
      }
      if (!id && kind === 'heads' && dst === server.head) {
        return { remote: true, text: `refusing to delete the current branch: refs/heads/${dst}`, hint: `${dst} — serverdagi asosiy branch, uni o‘chirib bo‘lmaydi.` };
      }
      if (!id || !old || lease || force) return null;
      if (kind === 'tags') {
        return { text: 'already exists', hint: `Bu tag serverda ${old === id ? 'boshqa turda (lightweight/annotated)' : 'boshqa commitda'} turibdi. Ko‘chirish: git push --force ${remote} ${dst}` };
      }
      if (!this.commits.some(c => c.id === old)) {
        return { text: 'fetch first', hint: 'Serverda sizda yo‘q commitlar bor. Avval git pull qiling, keyin qayta push qiling.' };
      }
      if (!this.isAncestor(old, id)) {
        return { text: 'non-fast-forward', hint: 'Serverdagi commitlar yuborilayotgan tarixda yo‘q. Avval git pull qiling yoki tarixni ataylab almashtiring: git push --force-with-lease' };
      }
      return null;
    }

    // git status uchun: joriy branch upstreamdan qancha oldinda yoki orqada
    upstreamStatus() {
      const tracked = this.trackedBranch();
      if (!tracked) return [];
      const ref = `${tracked.remote}/${tracked.branch}`;
      if (!Object.hasOwn(this.tracking, ref)) {
        return [{ cls: 'term-warn', text: `Your branch is based on '${ref}', but the upstream is gone.` }];
      }
      const mine = this.ancestors(this.getHeadCommitId());
      const theirs = this.ancestors(this.tracking[ref]);
      const ahead = [...mine].filter(id => !theirs.has(id)).length;
      const behind = [...theirs].filter(id => !mine.has(id)).length;
      const count = n => `${n} commit${n === 1 ? '' : 's'}`;
      if (ahead && behind) {
        return [
          { cls: 'term-warn', text: `Your branch and '${ref}' have diverged,` },
          { cls: 'term-warn', text: `and have ${ahead} and ${behind} different commits each, respectively.` },
          { cls: 'term-muted', text: '  (qo‘shish: git pull --no-rebase yoki git pull --rebase)' }
        ];
      }
      if (ahead) {
        return [
          { cls: '', text: `Your branch is ahead of '${ref}' by ${count(ahead)}.` },
          { cls: 'term-muted', text: '  (yuborish: git push)' }
        ];
      }
      if (behind) {
        return [
          { cls: '', text: `Your branch is behind '${ref}' by ${count(behind)}, and can be fast-forwarded.` },
          { cls: 'term-muted', text: '  (olish: git pull)' }
        ];
      }
      return [{ cls: 'term-muted', text: `Your branch is up to date with '${ref}'.` }];
    }

    // ---------- Conflict sabab to‘xtagan amallar ----------

    pauseOnConflict(res) {
      const names = res.conflicts.map(c => c.file);
      // cherry-pick -n: oldin "git rm" qilingan faylni pick qaytarsa, u yana indexga tushadi
      [...this.removed].filter(f => f in res.snapshot).forEach(f => {
        this.files[f] = res.snapshot[f];
        this.unstageFile(f);
      });
      this.writeFiles(res.snapshot).forEach(f => {
        if (names.includes(f)) return;
        this.staged.add(f);
        if (!(f in res.snapshot)) this.removed.add(f);
      });
      this.op.conflicts = new Set(names);
      this.revertN = null; // git kabi: conflict xabari oldingisining o‘rniga yoziladi
      return [
        ...res.conflicts.flatMap(c => [
          ...(c.kind === 'submodule' ? [{ cls: 'term-err', text: `Failed to merge submodule ${c.file}${c.reason && ` (${c.reason})`}` }] : []),
          { cls: 'term-err', text: `CONFLICT (${c.kind}): Merge conflict in ${c.file}` }
        ]),
        ...res.conflicts.flatMap(({ file, theirs }) => {
          if (theirs) return [`HEAD: ${linkId(res.snapshot[file])}`, `${this.op.type}: ${theirs}`].map(text => ({ cls: 'term-warn', text: `    ${text}` }));
          // HEAD dagi matn o‘zgarmagani uchun git o‘chirib qo‘yilgan faylni ishchi papkaga qaytarmaydi
          const missing = !Object.hasOwn(this.files, file);
          return [
            ...(missing ? [{ cls: 'term-muted', text: `${file} ishchi papkada o‘chirilgan. HEAD dagi matni:` }] : []),
            ...(missing ? res.snapshot : this.files)[file].split('\n').map(text => ({ cls: 'term-warn', text: `    ${text}` }))
          ];
        }),
        ...res.conflicts.filter(c => c.theirs).map(c => this.linkConflictHint(c)),
        ...res.conflicts.filter(c => !c.theirs).slice(0, 1).map(({ file }) => ({
          cls: 'term-muted',
          text: linkId(fileIn(res.snapshot, file))
            ? `Hal qilish: git add ${file} (submodule qoladi) yoki git rm ${file} → git ${this.op.type} --continue`
            : `Hal qilish: echo "matn" > ${file} → git add ${file} → git ${this.op.type} --continue`
        })),
        { cls: 'term-muted', text: `Bekor qilish: git ${this.op.type} --abort` }
      ];
    }

    unmergedError() {
      return [
        { cls: 'term-err', text: 'error: Committing is not possible because you have unmerged files.' },
        { cls: 'term-muted', text: `Avval faylni to‘g‘rilab "git add" qiling: ${[...this.op.conflicts].join(', ')}` }
      ];
    }

    overwriteError(name, files) {
      return [
        { cls: 'term-err', text: `error: Your local changes to the following files would be overwritten by ${name}:` },
        ...files.map(f => ({ cls: 'term-err', text: `    ${f}` })),
        ...(this.op
          ? [
              { cls: 'term-muted', text: `Saqlash: git add ${files[0]} → git commit -m "xabar" → git ${this.op.type} --continue` },
              { cls: 'term-muted', text: `Fayldan voz kechish: git add ${files[0]} → git ${this.op.type} --abort` }
            ]
          : [{ cls: 'term-muted', text: this.submoduleBlockHint(files) || 'Avval commit yoki stash qiling.' }])
      ];
    }

    // ---------- git bisect ----------

    bisectCommand(action, args) {
      if (action === 'start') return this.bisectStart(args);
      if (action === 'reset') return this.bisectReset(args[0]);
      if (action === 'new') action = 'bad';
      if (action === 'old') action = 'good';
      if (!['good', 'bad', 'skip', 'next', 'log', 'run'].includes(action)) {
        return [{ cls: 'term-err', text: 'usage: git bisect start|good|bad|skip|next|run|log|reset' }];
      }
      if (!this.bisect) return [{ cls: 'term-err', text: 'You need to start by "git bisect start"' }];
      if (action === 'log') return this.bisect.log.map(text => ({ cls: text.startsWith('#') ? 'term-muted' : '', text }));
      if (action === 'run') return this.bisectRun(args);
      if (action === 'next') return this.bisectNext();
      if (action === 'bad' && args.length > 1) {
        return [{ cls: 'term-err', text: "fatal: 'git bisect bad' can take only one argument." }];
      }
      const revs = args.length ? args : ['HEAD'];
      const commits = revs.map(r => this.resolveRev(r));
      const unknown = commits.indexOf(null);
      if (unknown !== -1) return [{ cls: 'term-err', text: `fatal: bad revision '${revs[unknown]}'` }];
      return this.bisectMark(commits.map(c => [action, c]));
    }

    bisectStart(args) {
      const revs = args.filter(a => !a.startsWith('-'));
      const commits = revs.map(r => this.resolveRev(r));
      const unknown = commits.indexOf(null);
      if (unknown !== -1) {
        return [{ cls: 'term-err', text: `fatal: '${revs[unknown]}' does not appear to be a valid revision` }];
      }
      const lines = [];
      if (this.bisect) {
        // Qayta start: avval boshlang‘ich branchga qaytiladi
        lines.push(...this.bisectReset());
        if (this.bisect) return lines;
      }
      this.bisect = {
        orig: { head: this.head, detached: this.detached },
        bad: null,
        good: new Set(),
        skip: new Set(),
        expected: null, // bisect o‘zi tanlagan, javob kutilayotgan commit
        log: ['git bisect start']
      };
      if (!commits.length) return [...lines, ...this.bisectNext()];
      const marked = this.bisectMark(commits.map((c, i) => [i === 0 ? 'bad' : 'good', c]));
      if (this.bisect.bad === null) this.bisect = null; // saqlanmagan fayl sabab boshlanmadi
      return [...lines, ...marked];
    }

    // Belgilarni yozib, keyingi commitga o‘tadi. O‘tib bo‘lmasa, belgilar ham bekor qilinadi.
    bisectMark(marks) {
      const before = this.bisect;
      this.bisect = { ...before, good: new Set(before.good), skip: new Set(before.skip), log: [...before.log] };
      for (const [term, c] of marks) {
        if (term === 'bad') this.bisect.bad = c.id;
        else this.bisect[term].add(c.id);
        this.bisect.log.push(`# ${term}: [${c.id}] ${c.message}`, `git bisect ${term} ${c.id}`);
      }
      return this.bisectNext(() => { this.bisect = before; });
    }

    bisectNext(onBlocked = () => {}) {
      const { bad, good, skip, expected } = this.bisect;
      if (!bad || !good.size) {
        const waiting = !bad && !good.size ? "waiting for both 'good' and 'bad' commits"
          : bad ? "waiting for 'good' commit(s), 'bad' commit known"
          : `waiting for 'bad' commit, ${good.size} 'good' commit${good.size > 1 ? 's' : ''} known`;
        return [{ cls: 'term-muted', text: `status: ${waiting}` }];
      }
      if (good.has(bad)) return [{ cls: 'term-err', text: `${bad} was both 'good' and 'bad'` }];

      // "good" commit "bad" ning ajdodi bo‘lmasa, avval ularning umumiy ajdodi tekshiriladi
      const known = new Set([...good].flatMap(id => [...this.ancestors(id)]));
      const tested = new Set([...good].filter(id => this.isAncestor(id, bad)).flatMap(id => [...this.ancestors(id)]));
      for (const id of good) {
        const base = this.mergeBase(id, bad);
        if (!base) continue; // tarixlar bog‘lanmagan: tekshiradigan umumiy ajdod yo‘q
        if (base === bad) {
          return bad === expected
            ? [
              { cls: 'term-err', text: `The merge base ${bad} is 'bad'.` },
              { cls: 'term-err', text: `This means the bug has been fixed between ${bad} and [${id}].` }
            ]
            : [
              { cls: 'term-err', text: "Some 'good' revs are not ancestors of the 'bad' rev." },
              { cls: 'term-err', text: 'git bisect cannot work properly in this case.' },
              { cls: 'term-err', text: "Maybe you mistook 'good' and 'bad' revs?" }
            ];
        }
        if (base !== id && !tested.has(base) && !skip.has(base)) {
          return this.bisectCheckout(base, 'Bisecting: a merge base must be tested', onBlocked);
        }
      }

      const candidates = [...this.ancestors(bad)].filter(id => !known.has(id));
      const inRange = new Set(candidates);
      const total = candidates.length;
      if (total === 1) {
        this.bisect.expected = null;
        const commit = this.getCommit(bad);
        this.bisect.log.push(`# first bad commit: [${bad}] ${commit.message}`);
        return [
          { cls: 'term-ok', text: `${bad} is the first bad commit` },
          { cls: '', text: `    ${commit.message}` },
          { cls: 'term-muted', text: 'Asl branchga qaytish: git bisect reset' }
        ];
      }

      // Og‘irlik: shu commit "good" chiqsa, ro‘yxatdan nechta commit chiqib ketadi
      const options = candidates
        .filter(id => id !== bad && !skip.has(id))
        .map(id => ({ id, weight: [...this.ancestors(id)].filter(a => inRange.has(a)).length }))
        .sort((a, b) => a.weight - b.weight);
      if (!options.length) {
        this.bisect.expected = null;
        return [
          { cls: 'term-warn', text: "There are only 'skip'ped commits left to test." },
          { cls: 'term-warn', text: "The first 'bad' commit could be any of:" },
          ...candidates.map(id => ({ cls: 'term-warn', text: `    ${id} ${this.getCommit(id).message}` })),
          { cls: 'term-warn', text: 'We cannot bisect more!' }
        ];
      }
      const score = o => Math.min(o.weight, total - o.weight);
      const best = options.find(o => o.weight > 1 && Math.abs(2 * o.weight - total) <= 1)
        || options.reduce((a, b) => (score(b) > score(a) ? b : a));
      const left = total - best.weight - 1;
      const log2 = Math.floor(Math.log2(total));
      const steps = 2 ** log2 < 3 * (total - 2 ** log2) ? log2 : log2 - 1;
      const title = `Bisecting: ${left} revision${left === 1 ? '' : 's'} left to test after this (roughly ${steps} step${steps === 1 ? '' : 's'})`;
      return this.bisectCheckout(best.id, title, onBlocked);
    }

    bisectCheckout(id, title, onBlocked) {
      const commit = this.getCommit(id);
      const dirty = this.findOverwritten(commit.snapshot);
      if (dirty.length) {
        onBlocked();
        return this.overwriteError('checkout', dirty);
      }
      this.bisect.expected = id;
      if (!this.detached || this.head !== id) {
        this.moveTree(commit.snapshot);
        this.head = id;
        this.detached = true;
        this.reflog.unshift({ head: id, action: `checkout: moving to ${id}` });
      }
      return [
        { cls: 'term-warn', text: title },
        { cls: '', text: `[${id}] ${commit.message}` }
      ];
    }

    bisectReset(rev) {
      if (!this.bisect) return [{ cls: 'term-muted', text: 'We are not bisecting.' }];
      const target = rev || this.bisect.orig.head;
      const isBranch = Object.hasOwn(this.branches, target);
      const commit = this.resolveRev(target);
      if (!commit) return [{ cls: 'term-err', text: `fatal: '${target}' is not a valid commit` }];
      const holder = isBranch ? this.branchHolder(target) : null;
      if (holder) return this.branchInUseError(target, holder);
      const dirty = this.findOverwritten(commit.snapshot);
      if (dirty.length) return this.overwriteError('checkout', dirty);
      this.moveTree(commit.snapshot);
      this.head = isBranch ? target : commit.id;
      this.detached = !isBranch;
      this.bisect = null;
      this.revertN = null; // git kabi: checkout revert -n holatini yopadi
      this.reflog.unshift({ head: commit.id, action: `checkout: moving to ${target}` });
      return [{ cls: 'term-ok', text: isBranch ? `Switched to branch '${target}'` : `HEAD is now at ${commit.id} ${commit.message}` }];
    }

    // Simulyatorda haqiqiy test yo‘q: shart fayllar bo‘yicha yoziladi. true = good (exit 0)
    parseBisectTest(tokens) {
      if (tokens[0] === 'sh' && tokens[1] === '-c' && tokens.length === 3) {
        const inner = this.tokenize(tokens[2]);
        const negate = inner[0] === '!';
        const check = this.parseBisectTest(negate ? inner.slice(1) : inner);
        return check && (negate ? () => !check() : check);
      }
      if (tokens[0] === 'test') {
        const negate = tokens[1] === '!';
        const [flag, file, extra] = tokens.slice(negate ? 2 : 1);
        if (!['-f', '-e'].includes(flag) || !file || extra !== undefined) return null;
        return () => (file in this.files) !== negate;
      }
      if (tokens[0] === 'grep') {
        const [text, file, extra] = tokens.slice(1).filter(t => t !== '-q');
        if (!text || text.startsWith('-') || !file || extra !== undefined) return null;
        return () => String(this.files[file] ?? '').includes(text);
      }
      if (tokens[0] === 'git' && tokens[1] === 'grep') {
        const run = () => this.grepCommand(tokens.slice(2)).code;
        return run() < 2 ? () => run() === 0 : null;
      }
      return null;
    }

    bisectRun(tokens) {
      const command = tokens.map(t => (/\s/.test(t) ? `"${t}"` : t)).join(' ');
      const check = this.parseBisectTest(tokens);
      if (!check) {
        return [
          { cls: 'term-err', text: command ? `Simulyatorda "${command}" testini ishga tushirib bo‘lmaydi.` : 'bisect run failed: no command provided.' },
          { cls: 'term-muted', text: 'Fayl bo‘yicha shart yozing: git bisect run test ! -f bug.js' },
          { cls: 'term-muted', text: 'yoki: git bisect run grep -q "matn" app.js' }
        ];
      }
      if (!this.bisect.bad || !this.bisect.good.size) {
        return [{ cls: 'term-err', text: 'bisect run failed: avval good va bad commitlarni belgilang.' }];
      }
      // Tekshiriladigan commitga o‘tilmagan bo‘lsa (natija chiqqan yoki HEAD surilgan), avval o‘shani aniqlaydi
      const lines = [];
      if (this.bisect.expected !== this.getHeadCommitId()) lines.push(...this.bisectNext());
      while (this.bisect.expected && this.bisect.expected === this.getHeadCommitId()) {
        const id = this.getHeadCommitId();
        const term = check() ? 'good' : 'bad';
        lines.push({ cls: 'term-muted', text: `running ${command} → ${term}` });
        lines.push(...this.bisectMark([[term, this.getCommit(id)]]));
        if (this.bisect.expected === id) break; // keyingi commitga o‘tib bo‘lmadi
      }
      return lines;
    }

    stagedLeftoverError() {
      return [
        { cls: 'term-err', text: 'error: you have staged changes in your working tree.' },
        { cls: 'term-muted', text: 'Avval commit qiling: git commit -m "xabar"' }
      ];
    }

    // fetch va push to‘xtagan amalga tegmaydi; pull o‘zi tekshiradi (git kabi, ba’zan avval fetch qiladi)
    checkPausedOp(sub, args) {
      const op = this.op;
      // Conflicti hal qilingan "revert -n" endi oddiy staged holat (ketma-ketlikda commit qolmagan bo‘lsa)
      if (op && op.type === 'revert' && op.noCommit && !op.conflicts.size && !op.todo.length) {
        this.revertN = { id: op.id, message: op.message, head: this.head, written: op.written };
        this.op = null;
      }
      // checkout bilan HEAD almashgan bo‘lsa, git kabi revert holati tugaydi
      if (this.revertN && this.revertN.head !== this.head) this.revertN = null;
      if (this.revertN && sub === 'switch') {
        return [
          { cls: 'term-err', text: 'fatal: cannot switch branch while reverting' },
          { cls: 'term-muted', text: 'Consider "git revert --quit" or "git worktree add".' }
        ];
      }
      if (!this.op) return null;
      const finishing = args.includes('--continue') || args.includes('--abort') ||
        (sub === 'revert' && this.op.type === 'revert' && this.op.noCommit && (args.includes('--skip') || args.includes('--quit')));
      // git kabi: merge/rebase/cherry-pick conflicti hal qilingan bo‘lsa, "revert -n" ishlaydi
      if (sub === 'revert' && this.op.type !== 'revert' && !this.op.conflicts.size && this.wantsNoCommit(args)) return null;
      const blocked =
        ['switch', 'checkout'].includes(sub) ||
        (sub === 'bisect' && args[1] !== 'log') ||
        (['merge', 'rebase', 'revert', 'cherry-pick'].includes(sub) && !finishing) ||
        (sub === 'stash' && args[1] !== 'list') ||
        (sub === 'reset' && this.op.type === 'rebase');
      return blocked ? this.pausedOpError() : null;
    }

    pausedOpError() {
      return [
        { cls: 'term-err', text: `error: ${this.op.type} hali tugamagan.` },
        { cls: 'term-muted', text: `Avval "git ${this.op.type} --continue" yoki "git ${this.op.type} --abort" qiling.` }
      ];
    }

    abortOp(type) {
      if (!this.op || this.op.type !== type) {
        return [{ cls: 'term-err', text: `fatal: There is no ${type} in progress.` }];
      }
      const op = this.op;
      const filesBefore = { ...this.files };
      const stagedBefore = new Set(this.staged);
      const removedBefore = new Set(this.removed);
      if (type === 'rebase') {
        const { snapshot } = this.getCommit(op.origHead);
        const untracked = this.untrackedFiles();
        const lost = Object.keys(untracked).filter(f => f in snapshot && snapshot[f] !== untracked[f] && !linkId(untracked[f]));
        const subs = this.populatedPaths();
        lost.push(...Object.keys(snapshot).filter(f => this.overSubmodule(f, snapshot[f], subs) === 'clash'));
        if (lost.length) return this.overwriteError('rebase --abort', lost);
        this.detached = !op.branch;
        this.head = op.branch || op.origHead;
        this.files = { ...untracked, ...snapshot };
        this.committedFiles = { ...snapshot };
        this.reflog.unshift({ head: op.origHead, action: `rebase (abort): returning to ${op.branch || op.origHead}` });
      } else {
        // Faqat shu amal tegingan fayllar qaytariladi, qolganlari saqlanadi
        const touched = new Set([...this.staged, ...op.conflicts]);
        const orig = type === 'cherry-pick' ? this.getCommit(op.origHead) : null;
        if (orig) {
          const lost = this.findOverwritten(orig.snapshot).filter(f => !touched.has(f));
          if (lost.length) return this.overwriteError('cherry-pick --abort', lost);
        }
        // Pauza paytida "git rm --cached" qilingan fayl endi untracked: uning mazmuni boshqa joyda saqlanmagan
        const own = new Set((op.origStaged || []).map(([f]) => f));
        const untracked = [...this.removed].find(f => f in this.files && this.files[f] !== this.committedFiles[f] && !own.has(f) && !linkId(this.files[f]));
        if (untracked !== undefined) {
          return [
            { cls: 'term-err', text: `error: Untracked working tree file '${untracked}' would be overwritten by merge.` },
            { cls: 'term-err', text: "fatal: Could not reset index file to revision 'HEAD'." },
            { cls: 'term-muted', text: `Fayldan voz kechish: git add ${untracked} → git ${type} --abort` }
          ];
        }
        for (const f of touched) {
          if (f in this.committedFiles) this.files[f] = this.committedFiles[f];
          else delete this.files[f];
        }
        this.clearStaged();
        // Ketma-ketlikda allaqachon ko‘chirilgan commitlar ham bekor qilinadi
        if (orig && orig.id !== this.getHeadCommitId()) {
          this.moveTree(orig.snapshot);
          this.moveHead(orig.id);
          this.reflog.unshift({ head: orig.id, action: `reset: moving to ${orig.id}` });
        }
      }
      this.clearStaged();
      this.op = null;
      this.revertN = null; // git kabi: --abort dagi reset revert -n holatini ham yopadi
      // Amaldan oldin stage qilingan fayllar qaytariladi; pauza paytida foydalanuvchi tahrirlagani saqlanadi
      (op.origStaged || []).forEach(([f, content, wasRemoved]) => {
        const expected = op.written.has(f) ? op.written.get(f) : content;
        const edited = !op.conflicted.has(f) && filesBefore[f] !== expected && !linkId(content);
        const result = edited ? filesBefore[f] : content;
        if (result === undefined) delete this.files[f];
        else this.files[f] = result;
        if (!edited || stagedBefore.has(f)) this.staged.add(f);
        if (edited ? removedBefore.has(f) : wasRemoved) this.removed.add(f);
      });
      return [{ cls: 'term-warn', text: `${type} bekor qilindi, holat avvalgidek.` }];
    }

    continueOp(type) {
      if (!this.op || this.op.type !== type) {
        return [{ cls: 'term-err', text: `fatal: There is no ${type} in progress.` }];
      }
      if (this.op.conflicts.size) return this.unmergedError();
      if (type === 'cherry-pick') {
        if (this.op.noCommit) {
          const lines = this.runCherryPick();
          if (!this.op) lines.push({ cls: 'term-muted', text: 'Tayyor: git commit -m "xabar"' });
          return lines;
        }
        if (this.staged.size && !this.op.message) return this.stagedLeftoverError();
        const lines = [];
        if (this.staged.size) lines.push(this.commitStaged(this.op.message));
        else if (this.op.message) lines.push({ cls: 'term-muted', text: 'O‘zgarish qolmadi, commit tashlab ketildi.' });
        return this.op ? [...lines, ...this.runCherryPick()] : lines;
      }
      if (type === 'rebase') {
        const unstaged = this.modifiedFiles();
        if (unstaged.length) return this.overwriteError('rebase', unstaged.map(m => m.file));
        if (this.staged.size && !this.op.message) return this.stagedLeftoverError();
        this.op.action = 'rebase';
        const lines = this.staged.size ? [this.commitStaged(this.op.message)] : [];
        return [...lines, ...this.replayRebase()];
      }
      if (type === 'revert' && this.op.noCommit) {
        const seq = this.op;
        if (this.staged.size && !seq.message) return this.stagedLeftoverError();
        const lines = this.staged.size ? [this.commitStaged(seq.message)] : [];
        this.op = null;
        const res = this.runRevertNoCommit(seq.todo, seq.mainline);
        if (res.failed) this.op = seq;
        return [...lines, ...res.lines];
      }
      if (type === 'revert' && !this.staged.size) {
        this.op = null;
        return [{ cls: 'term-muted', text: 'nothing to commit: revert yakunlandi, o‘zgarish yo‘q.' }];
      }
      return [this.commitStaged(this.op.message)];
    }

    // ---------- git revert -n / --no-commit ----------

    wantsNoCommit(args) {
      return args.some(a => a === '--no-commit' || /^-[a-z]*n[a-z0-9]*$/.test(a));
    }

    revertNoCommit(args) {
      const fail = text => [{ cls: 'term-err', text }];
      const revs = [];
      let mainline = null;
      for (let i = 1; i < args.length; i++) {
        const word = args[i];
        const short = word.match(/^-n*m(\d*)$/); // -m 1, -m1, -nm 1
        const long = word.match(/^--mainline(?:=(.*))?$/);
        if (short) mainline = short[1] || args[++i] || '';
        else if (long) mainline = long[1] ?? args[++i] ?? '';
        else if (word === '--no-commit' || word === '--no-edit' || /^-n+$/.test(word)) continue;
        else if (word.startsWith('-')) return fail(`Simulyatorda revert -n bilan "${word}" qo‘llab-quvvatlanmaydi. Mumkin: -n, -m 1, --no-edit.`);
        else revs.push(word);
      }
      if (!revs.length) return fail('Commitni kiriting: git revert -n <hash>');
      if (revs.length > 1 && revs.some(r => r.includes('..'))) return fail('Simulyatorda revert -n bilan faqat bitta oraliq yoki alohida commitlar yoziladi.');

      const picks = [];
      for (const rev of revs) {
        const range = this.resolveRange(rev);
        if (!range) return fail(`fatal: bad revision '${rev}'`);
        // Oraliq git kabi yangisidan eskisiga qarab bekor qilinadi
        picks.push(...(rev.includes('..') ? [...range].reverse() : range));
      }
      if (!picks.length) return fail('error: empty commit set passed');
      const number = mainline === null ? null : Number(mainline);
      for (const c of picks) {
        const isMerge = c.parents.length > 1;
        if (isMerge && number === null) return fail(`error: commit ${c.id} is a merge but no -m option was given.`);
        if (number !== null && (!isMerge || !c.parents[number - 1])) return fail(`error: commit ${c.id} does not have parent ${mainline}`);
      }
      return this.runRevertNoCommit([...new Set(picks)], number || 1).lines;
    }

    // Teskari o‘zgarishlarni indexga (HEAD ga emas) birma-bir qo‘llaydi. Avval hammasi hisoblanadi:
    // saqlanmagan o‘zgarish ustidan yozilsa, hech narsa o‘zgarmaydi
    runRevertNoCommit(picks, mainline) {
      if (!picks.length) return { lines: [] };
      const start = this.stagedSnapshot();
      const subs = this.populatedPaths();
      const untracked = f => this.removed.has(f) || !(f in this.committedFiles);
      let index = start;
      let stop = null;
      let last = null;
      for (let i = 0; i < picks.length && !stop; i++) {
        const c = picks[i];
        const parent = this.getParent(c, mainline);
        const res = this.mergeSnapshots(c.snapshot, index, parent ? parent.snapshot : {}, `parent of ${c.id}`);
        const touched = new Set([...this.changedFiles(index, res.snapshot), ...res.conflicts.map(x => x.file)]);
        const dirty = [...touched].filter(f => {
          const kind = this.overSubmodule(f, res.snapshot[f], subs);
          if (kind) return kind === 'clash';
          if (!(f in this.files)) return false;
          if (this.removed.has(f)) return true;
          return !this.staged.has(f) && this.files[f] !== this.committedFiles[f];
        });
        const clash = res.conflicts.length && this.op; // ikkita to‘xtagan amalni birga saqlab bo‘lmaydi
        if (dirty.length) {
          const fresh = dirty.every(untracked);
          return {
            failed: true,
            lines: [
              { cls: 'term-err', text: fresh ? 'error: The following untracked working tree files would be overwritten by merge:' : 'error: Your local changes to the following files would be overwritten by merge:' },
              ...dirty.map(f => ({ cls: 'term-err', text: `    ${f}` })),
              { cls: 'term-err', text: 'fatal: revert failed' },
              { cls: 'term-muted', text: fresh ? 'Avval faylni boshqa joyga olib qo‘ying yoki o‘chiring.' : 'Avval commit yoki stash qiling.' }
            ]
          };
        }
        if (clash) {
          return { failed: true, lines: [{ cls: 'term-err', text: `Simulyatorda ${this.op.type} tugamagan paytda conflict beradigan revert -n qo‘llanmaydi. Avval uni tugating.` }] };
        }
        last = c;
        if (res.conflicts.length) stop = { c, res, todo: picks.slice(i + 1) };
        else index = res.snapshot;
      }

      const target = stop ? stop.res.snapshot : index;
      const conflicted = new Set(stop ? stop.res.conflicts.map(x => x.file) : []);
      const changed = this.changedFiles(start, target).filter(f => !conflicted.has(f));
      changed.forEach(f => {
        if (f in target) this.files[f] = target[f];
        else delete this.files[f];
        this.stageFile(f);
      });
      const message = `Revert "${last.message}"`;
      if (stop) {
        conflicted.forEach(f => {
          if (f in target) this.files[f] = target[f]; // indexda o‘chirilgan fayl ham ishchi papkaga qaytadi (git kabi)
          this.unstageFile(f);
        });
        this.op = { type: 'revert', noCommit: true, id: last.id, message, todo: stop.todo, mainline, conflicts: new Set(), written: new Map() };
        const lines = this.pauseOnConflict(stop.res);
        this.op.written = new Map([...this.staged].map(f => [f, this.files[f]]));
        return { lines };
      }
      this.revertN = { id: last.id, message, head: this.head, written: new Map([...this.staged].map(f => [f, this.files[f]])) };
      return {
        lines: [
          changed.length
            ? { cls: 'term-ok', text: `Staged (revert): ${changed.join(', ')}` }
            : { cls: 'term-muted', text: 'O‘zgarish yo‘q: bu allaqachon bekor qilingan.' },
          { cls: 'term-muted', text: 'Commit qilinmadi. Tugatish: git commit -m "xabar". Bekor qilish: git revert --abort' }
        ]
      };
    }

    continueRevertN() {
      if (this.op && this.op.conflicts.size) return this.unmergedError();
      if (!this.staged.size) return [{ cls: 'term-warn', text: 'nothing to commit: chiqish uchun git revert --quit' }];
      return [this.commitStaged(this.revertN.message)];
    }

    // --abort va --skip ("git reset --merge" kabi): index HEAD ga qaytadi, indexda o‘zgarmagan fayllarga tegilmaydi
    resetRevert(skip = false) {
      const op = this.op;
      if (op && op.type !== 'revert' && op.type !== 'merge') return this.pausedOpError();
      if (skip && op && op.type === 'revert' && !op.message && !op.conflicts.size) {
        return [
          { cls: 'term-err', text: 'error: there is nothing to skip' },
          { cls: 'term-muted', text: 'Commit qilib bo‘lgansiz. Davom etish: git revert --continue' }
        ];
      }
      const state = this.revertN || op;
      const conflicts = op && op.conflicts ? op.conflicts : new Set();
      const paths = [...new Set([...this.staged, ...conflicts])];
      const isLink = f => Boolean(linkId(fileIn(this.files, f)) || linkId(fileIn(this.committedFiles, f))) && this.isPopulated(f);
      for (const f of paths) {
        if (isLink(f)) continue;
        const edited = state.written.has(f) && this.files[f] !== state.written.get(f);
        const fresh = this.removed.has(f) && f in this.files && this.files[f] !== this.committedFiles[f];
        if (edited || fresh) {
          return [
            { cls: 'term-err', text: edited ? `error: Entry '${f}' not uptodate. Cannot merge.` : `error: Untracked working tree file '${f}' would be overwritten by merge.` },
            { cls: 'term-err', text: "fatal: Could not reset index file to revision 'HEAD'." },
            { cls: 'term-muted', text: `O‘zgarishni saqlash: git add ${f} → git commit -m "xabar"` }
          ];
        }
      }
      paths.filter(f => !isLink(f)).forEach(f => {
        if (f in this.committedFiles) this.files[f] = this.committedFiles[f];
        else delete this.files[f];
      });
      this.clearStaged();
      this.revertN = null;
      this.op = null;
      if (skip && op && op.todo?.length) return this.runRevertNoCommit(op.todo, op.mainline).lines;
      return [{ cls: 'term-warn', text: 'revert bekor qilindi: index HEAD holatiga qaytdi.' }];
    }

    quitRevert() {
      if (this.op && this.op.type === 'revert' && this.op.conflicts.size) {
        return [{ cls: 'term-err', text: 'Simulyatorda conflict paytida revert --quit qo‘llab-quvvatlanmaydi. Hal qiling (git add) yoki git revert --abort.' }];
      }
      this.revertN = null;
      if (this.op && this.op.type === 'revert') this.op = null; // qolgan commitlar unutiladi
      return [{ cls: 'term-muted', text: 'revert holati tozalandi, o‘zgarishlar joyida qoldi.' }];
    }

    // Tanlangan commitlarning o‘zgarishini joriy branchga birma-bir qo‘llaydi
    runCherryPick() {
      const op = this.op;
      const lines = [];
      while (op.todo.length) {
        const c = op.todo[0];
        const parent = this.getParent(c, op.mainline);
        const ours = this.stagedSnapshot();
        const res = this.mergeSnapshots(parent ? parent.snapshot : {}, ours, c.snapshot, `${c.id} (${c.message})`);
        const changed = this.changedFiles(ours, res.snapshot);
        const subs = this.populatedPaths();
        const dirty = changed.filter(f => {
          const kind = this.overSubmodule(f, res.snapshot[f], subs);
          if (kind) return kind === 'clash';
          if (!(f in this.files) || this.files[f] === ours[f]) return false;
          return f in ours || this.files[f] !== res.snapshot[f];
        });
        op.message = null;
        op.author = null;
        if (dirty.length) {
          if (!op.started) this.op = null; // hali hech narsa qo‘llanmagan
          return [...lines, ...this.overwriteError('cherry-pick', dirty)];
        }
        op.started = true;
        changed.forEach(f => op.written.set(f, res.snapshot[f]));
        res.conflicts.forEach(({ file }) => op.conflicted.add(file));
        op.todo.shift();
        if (!op.noCommit) {
          op.message = op.addOrigin ? `${c.message} (cherry picked from commit ${c.id})` : c.message;
          op.author = c.author;
        }
        if (res.conflicts.length) return [...lines, ...this.pauseOnConflict(res)];
        if (op.noCommit && this.revertN) this.revertN.message = c.message; // git kabi: keyingi commit xabari shu bo‘ladi

        if (!changed.length) {
          lines.push({ cls: 'term-muted', text: `${c.id}: bu o‘zgarish allaqachon bor, tashlab ketildi.` });
        } else if (op.noCommit) {
          changed.forEach(f => {
            if (f in res.snapshot) this.files[f] = res.snapshot[f];
            else delete this.files[f];
            this.stageFile(f);
          });
          lines.push({ cls: 'term-ok', text: `Staged (${c.id}): ${changed.join(', ')}` });
        } else {
          const id = this.addCommit(op.message, [this.getHeadCommitId()], res.snapshot);
          this.reflog.unshift({ head: id, action: `cherry-pick: ${c.message}` });
          lines.push({ cls: 'term-ok', text: `[${this.detached ? 'detached' : this.head} ${id}] ${op.message}` });
        }
      }
      this.op = null;
      return lines;
    }

    // Navbatdagi commitlarni yangi asosga birma-bir ko‘chiradi
    replayRebase() {
      const op = this.op;
      const lines = [];
      while (op.todo.length) {
        const c = op.todo[0];
        const tip = this.getCommit(this.head);
        const parent = this.getParent(c);
        const base = parent ? parent.snapshot : {};
        const wasEmpty = !this.changedFiles(base, c.snapshot).length;
        if (!wasEmpty && op.applied.has(this.patchKey(c))) {
          op.todo.shift();
          lines.push({ cls: 'term-muted', text: `skipped previously applied commit ${c.id}` });
          continue;
        }
        const res = this.mergeSnapshots(base, tip.snapshot, c.snapshot, `${c.id} (${c.message})`);
        const dirty = this.findOverwritten(res.snapshot);
        if (dirty.length) {
          op.message = null; // hali hech qaysi commit qo‘llanmayapti
          op.remote = false;
          op.author = null;
          return [...lines, ...this.overwriteError('rebase', dirty)];
        }
        op.todo.shift();
        op.remote = Boolean(c.remote);
        op.author = c.author;
        op.message = c.message.endsWith(' (rebased)') ? c.message : `${c.message} (rebased)`;
        if (res.conflicts.length) return [...lines, ...this.pauseOnConflict(res)];

        const alreadyApplied = !this.changedFiles(tip.snapshot, res.snapshot).length;
        if (alreadyApplied && !wasEmpty) {
          lines.push({ cls: 'term-muted', text: `dropping ${c.id} ${c.message} -- patch contents already upstream` });
          continue;
        }
        const id = this.addCommit(op.message, [tip.id], res.snapshot);
        this.reflog.unshift({ head: id, action: `${op.action} (pick): ${c.message}` });
        lines.push({ cls: 'term-muted', text: `${c.id} → ${id} ${c.message}` });
      }

      const tipId = this.head;
      if (op.branch) {
        this.branches[op.branch] = tipId;
        this.head = op.branch;
        this.detached = false;
      }
      this.op = null;
      this.reflog.unshift({ head: tipId, action: `${op.action} (finish): onto ${op.target}` });
      lines.push({ cls: 'term-ok', text: `Successfully rebased and updated ${op.branch ? `refs/heads/${op.branch}` : 'HEAD'}.` });
      return lines;
    }

    computeLane(branchName) {
      const names = Object.keys(this.branches);
      const idx = names.indexOf(branchName);
      return idx >= 0 ? idx % 4 : 0;
    }

    tokenize(str, keepEmpty = false) {
      const tokens = [];
      let cur = '';
      let quote = null;
      let quoted = false;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (quote) {
          if (ch === quote) quote = null;
          else cur += ch;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
          quoted = keepEmpty;
        } else if (ch === ' ') {
          if (cur || quoted) { tokens.push(cur); cur = ''; quoted = false; }
        } else {
          cur += ch;
        }
      }
      if (cur || quoted) tokens.push(cur);
      return tokens;
    }

    // Har bir commit uchun yo‘lak (lane): zanjirlar bir-birining ustidan o‘tmaydi.
    // Hech bir branch, tag yoki HEAD yetib bormaydigan commitlar o‘ng tomondagi alohida yo‘lakda turadi.
    layoutGraph(commits) {
      const row = new Map(commits.map((c, i) => [c.id, i]));
      const lanes = new Map();
      const tips = new Set();
      const taken = []; // taken[lane] = [[boshi, oxiri], ...]

      const place = (tipId, minLane) => {
        const chain = [];
        let id = tipId;
        while (id && !lanes.has(id)) {
          chain.push(id);
          lanes.set(id, -1);
          id = this.getCommit(id).parents[0];
        }
        if (!chain.length) return;
        const mergeRows = commits.filter(c => chain.includes(c.parents[1])).map(c => row.get(c.id) + 1);
        const start = Math.min(row.get(tipId), ...mergeRows);
        const end = id ? row.get(id) - 1 : row.get(chain[chain.length - 1]);
        const isFree = l => (taken[l] || []).every(([a, b]) => end < a || start > b);
        let lane = Math.max(minLane, this.getCommit(tipId).lane ? 1 : 0);
        if (minLane === 0 && this.branches.main === tipId) lane = 0;
        while (!isFree(lane)) lane++;
        (taken[lane] = taken[lane] || []).push([start, end]);
        chain.forEach(c => lanes.set(c, lane));
        tips.add(tipId);
      };

      const { main, ...others } = this.branches;
      const refs = [main, this.getHeadCommitId(), ...Object.values(others), ...Object.values(this.tags), ...Object.values(this.tracking),
        ...this.linkedStates().filter(s => s.detached).map(s => s.head)].filter(Boolean);
      refs.forEach(id => place(id, 0));
      // Merge orqali kirib kelgan zanjirlar (branchi o‘chirilgan bo‘lishi mumkin)
      const reachable = new Set(refs.flatMap(id => [...this.ancestors(id)]));
      commits.filter(c => reachable.has(c.id)).forEach(c => place(c.id, 0));
      const orphanLane = Math.max(...lanes.values()) + 1;
      commits.forEach(c => place(c.id, orphanLane));
      return { lanes, tips, reachable };
    }

    renderGraphSVG(viewWidth = 460) {
      const rowH = 54;
      const laneW = 34;
      const padX = 28;
      const padY = 30;
      const commits = [...this.commits].reverse(); // newest on top
      const { lanes, tips, reachable } = this.layoutGraph(commits);
      const pos = {};

      commits.forEach((c, idx) => {
        pos[c.id] = {
          x: padX + lanes.get(c.id) * laneW,
          y: padY + idx * rowH,
          color: reachable.has(c.id) ? this.getBranchColor(c.branch || 'main') : '#64748b'
        };
      });

      const height = Math.max(240, padY * 2 + commits.length * rowH);
      const textX = padX + Math.max(...lanes.values()) * laneW + 26;
      let width = Math.max(viewWidth, textX + 130);
      const msgMax = Math.max(8, Math.min(48, Math.floor((width - textX - 68) / 6.8)));

      let edges = '';
      commits.forEach(c => {
        const from = pos[c.id];
        const style = reachable.has(c.id) ? 'stroke-opacity="0.8"' : 'stroke-opacity="0.45" stroke-dasharray="4 4"';
        (c.parents || []).forEach((pid, pIdx) => {
          const to = pos[pid];
          if (!to) return;
          const color = pIdx === 0 || !reachable.has(c.id) ? from.color : to.color;
          const curve = (y1, y2) => `C ${from.x} ${(y1 + y2) / 2}, ${to.x} ${(y1 + y2) / 2}, ${to.x} ${y2}`;
          let d = `M ${from.x} ${from.y} `;
          if (from.x === to.x) {
            d += `L ${to.x} ${to.y}`;
          } else if (pIdx === 0) {
            // O‘z yo‘lagida pastga, faqat oxirgi qatorda parentga buriladi
            const bend = to.y - rowH;
            d += `L ${from.x} ${bend} ${curve(bend, to.y)}`;
          } else if (tips.has(pid)) {
            // Merge: darhol ikkinchi parent yo‘lagiga o‘tadi
            const bend = from.y + rowH;
            d += `${curve(from.y, bend)} L ${to.x} ${to.y}`;
          } else {
            d += curve(from.y, to.y);
          }
          edges += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" ${style} />`;
        });
      });

      let nodes = '';
      commits.forEach(c => {
        const p = pos[c.id];
        const isHeadCommit = this.getHeadCommitId() === c.id;
        const brLabels = Object.entries(this.branches).filter(([, cid]) => cid === c.id).map(([b]) => b);
        const tagLabels = Object.entries(this.tags).filter(([, cid]) => cid === c.id).map(([t]) => t);
        const remoteLabels = Object.keys(this.tracking).filter(r => this.tracking[r] === c.id);

        // Node circle
        nodes += `<circle cx="${p.x}" cy="${p.y}" r="${isHeadCommit ? 8.5 : 6.5}" fill="${p.color}" stroke="#0b0f17" stroke-width="2.5" />`;
        if (isHeadCommit) {
          nodes += `<circle cx="${p.x}" cy="${p.y}" r="12.5" fill="none" stroke="${p.color}" stroke-width="1.5" stroke-opacity="0.5" />`;
        }

        if (!reachable.has(c.id)) nodes += '<g opacity="0.55"><title>Tashlab ketilgan commit (faqat reflog orqali topiladi)</title>';
        const msg = c.message.length > msgMax ? c.message.slice(0, msgMax - 1) + '…' : c.message;

        nodes += `<text x="${textX}" y="${p.y - 4}" fill="currentColor" font-size="12" font-family="JetBrains Mono, monospace" font-weight="600">${c.id}</text>`;
        nodes += `<text x="${textX + 62}" y="${p.y - 4}" fill="#94a3b8" font-size="12" font-family="Inter, sans-serif">${escapeXml(msg)}</text>`;
        if (!reachable.has(c.id)) nodes += '</g>';

        // Branch / Tag badges
        let badgeX = textX;
        brLabels.forEach(b => {
          const isCur = b === this.head && !this.detached;
          const label = isCur ? `HEAD → ${b}` : b;
          const w = Math.max(44, label.length * 6.8 + 14);
          const bg = isCur ? '#f05032' : this.getBranchColor(b);
          nodes += `<rect x="${badgeX}" y="${p.y + 4}" width="${w}" height="17" rx="5" fill="${bg}" fill-opacity="0.18" stroke="${bg}" stroke-width="1" />`;
          nodes += `<text x="${badgeX + 7}" y="${p.y + 15.5}" fill="${bg}" font-size="10" font-family="JetBrains Mono, monospace" font-weight="700">${escapeXml(label)}</text>`;
          badgeX += w + 6;
        });

        tagLabels.forEach(t => {
          const label = `🏷 ${t}`;
          const w = Math.max(42, t.length * 6.8 + 24);
          nodes += `<rect x="${badgeX}" y="${p.y + 4}" width="${w}" height="17" rx="5" fill="#f59e0b" fill-opacity="0.18" stroke="#f59e0b" stroke-width="1" />`;
          nodes += `<text x="${badgeX + 6}" y="${p.y + 15.5}" fill="#f59e0b" font-size="10" font-family="JetBrains Mono, monospace" font-weight="700">${escapeXml(label)}</text>`;
          badgeX += w + 6;
        });
        // remote/* badge lokal branchdan farqli: kulrang va uzuq chiziqli
        remoteLabels.forEach(r => {
          const w = Math.max(44, r.length * 6.8 + 14);
          nodes += `<rect x="${badgeX}" y="${p.y + 4}" width="${w}" height="17" rx="5" fill="#94a3b8" fill-opacity="0.08" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 2" />`;
          nodes += `<text x="${badgeX + 7}" y="${p.y + 15.5}" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace" font-weight="700">${escapeXml(r)}</text>`;
          badgeX += w + 6;
        });
        width = Math.max(width, badgeX);
      });

      return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" style="color: var(--text); display: block;">${edges}${nodes}</svg>`;
    }
  }

  function escapeXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  window.GitSimulator = GitSimulator;
})();
