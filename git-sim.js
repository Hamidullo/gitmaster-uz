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

  class GitSimulator {
    constructor() {
      this.reset();
    }

    reset() {
      this.counter = 1;
      const rootId = genHash(this.counter++);
      this.initialized = true;
      this.head = 'main'; // branch name or commit id if detached
      this.detached = false;
      this.branches = { main: rootId };
      this.branchColors = { main: BRANCH_COLORS[0] };
      this.tags = {};
      this.files = { 'README.md': '# Loyiha\nGitMaster UZ simulyatori' };
      this.committedFiles = { 'README.md': '# Loyiha\nGitMaster UZ simulyatori' };
      this.staged = new Set();
      this.stashes = [];
      this.stashCount = 0;
      this.op = null; // conflict sabab to‘xtagan amal: { type: 'merge' | 'revert' | 'rebase' | 'cherry-pick', conflicts, ... }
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
          time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
        }
      ];
      // Bitta tayyor remote: origin. Serverdagi yangi commitlar fetch qilinmaguncha this.commits ga tushmaydi
      this.remote = { url: 'github.com:loyiha/app', branches: { main: rootId }, tags: {}, commits: [] };
      this.tracking = { 'origin/main': rootId };
      this.trackingLog = { 'origin/main': [rootId] }; // tracking ref turgan joylar (pull --rebase uchun)
      this.upstream = { main: 'main' }; // lokal branch -> origin dagi branch
      this.history = [];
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

    getModifiedFiles() {
      const mods = [];
      const allKeys = new Set([...Object.keys(this.files), ...Object.keys(this.committedFiles)]);
      for (const f of allKeys) {
        if (!(f in this.committedFiles)) {
          mods.push({ file: f, status: 'untracked' });
        } else if (this.files[f] !== this.committedFiles[f]) {
          mods.push({ file: f, status: 'modified' });
        }
      }
      return mods;
    }

    exec(rawInput) {
      const input = rawInput.trim();
      if (!input) return { lines: [] };
      this.history.push(input);

      // Clear command handled specially
      if (input === 'clear') return { clear: true, lines: [] };

      if (input === 'help') {
        return {
          lines: [
            { cls: 'term-ok', text: 'Mavjud buyruqlar:' },
            { cls: 'term-muted', text: '  touch <fayl>               — yangi fayl yaratish' },
            { cls: 'term-muted', text: '  echo "matn" > <fayl>       — faylga yozish/o‘zgartirish' },
            { cls: 'term-muted', text: '  ls                         — papkadagi fayllar' },
            { cls: 'term-muted', text: '  git status                 — holatni ko‘rish' },
            { cls: 'term-muted', text: '  git add . | <fayl>         — stagingga qo‘shish' },
            { cls: 'term-muted', text: '  git diff [--staged]        — o‘zgarishlar farqini ko‘rish' },
            { cls: 'term-muted', text: '  git restore [--staged] <f> — o‘zgarish/stagingni bekor qilish' },
            { cls: 'term-muted', text: '  git commit -m "xabar"      — commit yaratish' },
            { cls: 'term-muted', text: '  git branch [nom [hash] | -d nom] — branch ro‘yxati / yaratish / o‘chirish' },
            { cls: 'term-muted', text: '  git branch -r | -a         — origin dagi / barcha branchlar' },
            { cls: 'term-muted', text: '  git switch [-c] <branch> [hash]   — branchga o‘tish / yangi ochish' },
            { cls: 'term-muted', text: '  git checkout [-b] <branch> [hash] — branchga o‘tish / yangi ochish' },
            { cls: 'term-muted', text: '  git merge [--no-ff] <br>   — branchni merge qilish' },
            { cls: 'term-muted', text: '  git merge|rebase|revert|cherry-pick --continue|--abort — conflictdan keyin davom / bekor' },
            { cls: 'term-muted', text: '  git rebase <branch>        — branchga rebase qilish' },
            { cls: 'term-muted', text: '  git stash [pop|list]       — vaqtincha saqlash' },
            { cls: 'term-muted', text: '  git reset --soft|--mixed|--hard <HEAD~n|hash|branch>' },
            { cls: 'term-muted', text: '  git revert [-m 1] <hash>   — commitni teskari qilish' },
            { cls: 'term-muted', text: '  git cherry-pick [-n] <hash> — commitni joriy branchga ko‘chirish' },
            { cls: 'term-muted', text: '  git bisect start|good|bad|skip|run|log|reset — bug keltirgan commitni topish' },
            { cls: 'term-muted', text: '  git tag [-d] <nom> [hash]  — tag qo‘yish / o‘chirish' },
            { cls: 'term-muted', text: '  teammate [fayl] ["matn"] [--branch nom] — hamkasb nomidan origin ga commit (Git buyrug‘i emas)' },
            { cls: 'term-muted', text: '  git fetch [origin] [branch] [--prune] — origin dagi yangiliklarni olish' },
            { cls: 'term-muted', text: '  git pull [--rebase|--no-rebase|--ff-only] — fetch + joriy branchga qo‘shish' },
            { cls: 'term-muted', text: '  git push [-u] [origin] [branch] — commitlarni origin ga yuborish' },
            { cls: 'term-muted', text: '  git push --force-with-lease | --delete <branch> | --tags' },
            { cls: 'term-muted', text: '  git log [--oneline] [A..B] — tarixni ko‘rish' },
            { cls: 'term-muted', text: '  git reflog                 — HEAD tarixini ko‘rish' },
            { cls: 'term-muted', text: '  clear                      — terminalni tozalash' }
          ]
        };
      }

      // ls
      if (input === 'ls') {
        const names = Object.keys(this.files).sort();
        return { lines: [{ cls: '', text: names.join('   ') || '(bo‘sh)' }] };
      }

      // touch <file>
      const touchMatch = input.match(/^touch\s+([^\s]+)$/);
      if (touchMatch) {
        const file = touchMatch[1];
        if (!(file in this.files)) {
          this.files[file] = `// ${file}\n`;
        } else {
          this.files[file] += `// updated\n`;
        }
        return { lines: [{ cls: 'term-ok', text: `Fayl tayyor: ${file}` }] };
      }

      // echo "..." > file
      const echoMatch = input.match(/^echo\s+["']?(.+?)["']?\s*>>?\s*([^\s]+)$/);
      if (echoMatch) {
        const content = echoMatch[1];
        const file = echoMatch[2];
        const append = input.includes('>>');
        this.files[file] = append && this.files[file] ? `${this.files[file]}\n${content}` : content;
        return { lines: [{ cls: 'term-ok', text: `"${content}" → ${file} ga yozildi` }] };
      }

      if (/^teammate(\s|$)/.test(input)) {
        return { lines: this.teammateCommit(this.tokenize(input).slice(1)) };
      }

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
          return { lines: [{ cls: 'term-ok', text: 'Reinitialized existing Git repository in /loyiha/.git/' }] };

        case 'status': {
          const lines = [{ cls: '', text: `On branch ${this.detached ? `(HEAD detached at ${this.head.slice(0, 7)})` : this.head}` }];
          const stagedList = [...this.staged];
          lines.push(...this.upstreamStatus());
          const conflicts = this.op ? [...this.op.conflicts] : [];
          const mods = this.getModifiedFiles().filter(m => !this.staged.has(m.file) && !conflicts.includes(m.file));

          if (this.bisect) {
            lines.push({ cls: 'term-warn', text: `You are currently bisecting, started from ${this.bisect.orig.detached ? '' : 'branch '}'${this.bisect.orig.head}'.` });
            lines.push({ cls: 'term-muted', text: '  (tugatish: git bisect reset)' });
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
            stagedList.forEach(f => lines.push({ cls: 'term-ok', text: `    staged:   ${f}` }));
          }
          const modified = mods.filter(m => m.status === 'modified');
          const untracked = mods.filter(m => m.status === 'untracked');
          if (modified.length) {
            lines.push({ cls: 'term-warn', text: 'Changes not staged for commit:' });
            modified.forEach(m => lines.push({ cls: 'term-warn', text: `    modified: ${m.file}` }));
          }
          if (untracked.length) {
            lines.push({ cls: 'term-err', text: 'Untracked files:' });
            untracked.forEach(m => lines.push({ cls: 'term-err', text: `    ${m.file}` }));
          }
          if (!stagedList.length && !mods.length && !this.op) {
            lines.push({ cls: 'term-muted', text: 'nothing to commit, working tree clean' });
          }
          return { lines };
        }

        case 'add': {
          const target = args[1];
          if (!target) return { lines: [{ cls: 'term-err', text: 'Xato: fayl nomi yoki "." kiriting.' }] };
          if (target === '.' || target === '-A') {
            const mods = this.getModifiedFiles();
            const resolved = this.op ? this.op.conflicts.size : 0;
            if (this.op) this.op.conflicts.clear();
            if (!mods.length && resolved) return { lines: [{ cls: 'term-ok', text: `${resolved} ta conflict hal qilindi deb belgilandi.` }] };
            if (!mods.length) return { lines: [{ cls: 'term-muted', text: 'Stage qilinadigan yangi o‘zgarish yo‘q.' }] };
            mods.forEach(m => this.staged.add(m.file));
            return { lines: [{ cls: 'term-ok', text: `${mods.length} ta fayl stagingga qo‘shildi.` }] };
          }
          if (!(target in this.files) && !(target in this.committedFiles)) {
            return { lines: [{ cls: 'term-err', text: `fatal: pathspec '${target}' did not match any files` }] };
          }
          const wasConflict = this.op && this.op.conflicts.delete(target);
          if (wasConflict && this.files[target] === this.committedFiles[target]) {
            return { lines: [{ cls: 'term-ok', text: `Conflict hal qilindi: ${target}` }] };
          }
          if (this.files[target] === this.committedFiles[target]) {
            this.staged.delete(target);
            return { lines: [{ cls: 'term-muted', text: `O‘zgarish yo‘q: ${target}` }] };
          }
          this.staged.add(target);
          return { lines: [{ cls: 'term-ok', text: `Staged: ${target}` }] };
        }

        case 'diff': {
          const isStaged = args.includes('--staged') || args.includes('--cached');
          if (isStaged) {
            if (!this.staged.size) return { lines: [{ cls: 'term-muted', text: '(staged o‘zgarishlar yo‘q)' }] };
            const lines = [];
            this.staged.forEach(f => {
              lines.push({ cls: 'term-ok', text: `diff --git a/${f} b/${f}` });
              lines.push({ cls: 'term-ok', text: `+ ${String(this.files[f] || '').split('\n')[0]}` });
            });
            return { lines };
          }
          const mods = this.getModifiedFiles().filter(m => !this.staged.has(m.file));
          if (!mods.length) return { lines: [{ cls: 'term-muted', text: '(unstaged o‘zgarishlar yo‘q)' }] };
          const lines = [];
          mods.forEach(m => {
            lines.push({ cls: 'term-warn', text: `diff --git a/${m.file} b/${m.file} (${m.status})` });
            lines.push({ cls: 'term-ok', text: `+ ${String(this.files[m.file] || '').split('\n')[0]}` });
          });
          return { lines };
        }

        case 'restore': {
          const unstage = args.includes('--staged');
          const target = args.find((a, i) => i > 0 && !a.startsWith('-'));
          if (!target) return { lines: [{ cls: 'term-err', text: 'Fayl nomini kiriting: git restore <fayl>' }] };
          if (unstage) {
            if (!this.staged.has(target)) {
              return { lines: [{ cls: 'term-muted', text: `'${target}' stagingda emas.` }] };
            }
            this.staged.delete(target);
            return { lines: [{ cls: 'term-ok', text: `Unstaged: ${target}` }] };
          }
          if (this.op && this.op.conflicts.has(target)) {
            return { lines: [{ cls: 'term-err', text: `error: path '${target}' is unmerged` }] };
          }
          if (target in this.committedFiles) {
            this.files[target] = this.committedFiles[target];
            this.staged.delete(target);
            return { lines: [{ cls: 'term-ok', text: `Restored: ${target}` }] };
          }
          return { lines: [{ cls: 'term-err', text: `error: pathspec '${target}' did not match any committed file` }] };
        }

        case 'commit': {
          const mIdx = args.indexOf('-m');
          const msg = mIdx !== -1 ? args[mIdx + 1] : (this.op ? this.op.message : null);
          if (!msg) {
            return { lines: [{ cls: 'term-err', text: 'Xabar kiriting: git commit -m "feat: ..."' }] };
          }
          if (this.op && this.op.conflicts.size) return { lines: this.unmergedError() };
          const isMerge = this.op && this.op.type === 'merge';
          if (this.staged.size === 0 && !isMerge && !args.includes('--allow-empty')) {
            return { lines: [{ cls: 'term-warn', text: 'Hech narsa stage qilinmagan. Avval "git add ." qiling.' }] };
          }
          if (this.op && this.op.type === 'rebase') this.op.remote = false; // --continue emas, foydalanuvchining o‘z commiti
          return { lines: [this.commitStaged(msg)] };
        }

        case 'branch': {
          const remoteRefs = Object.keys(this.tracking).sort();
          if (args[1] === '-r') return { lines: remoteRefs.map(r => ({ cls: 'term-muted', text: `  ${r}` })) };
          if (args.length === 1 || args[1] === '-a' || args[1] === '-l') {
            const lines = Object.keys(this.branches).map(b => ({
              cls: b === this.head && !this.detached ? 'term-ok' : '',
              text: `${b === this.head && !this.detached ? '* ' : '  '}${b}`
            }));
            if (args[1] === '-a') lines.push(...remoteRefs.map(r => ({ cls: 'term-muted', text: `  remotes/${r}` })));
            return { lines };
          }
          if (args[1] === '-d' || args[1] === '-D') {
            const target = args[2];
            if (!target || !this.branches[target]) {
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
            delete this.branches[target];
            delete this.upstream[target];
            return { lines: [{ cls: 'term-warn', text: `Deleted branch ${target}.` }] };
          }
          const name = args[1];
          if (this.branches[name]) {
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
          const isCreate = args[1] === '-c' || args[1] === '-b';
          let target = isCreate ? args[2] : args[1];
          if (!target) return { lines: [{ cls: 'term-err', text: 'Branch nomini kiriting.' }] };

          if (isCreate) {
            if (this.branches[target]) {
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
            const { snapshot } = this.getCommit(this.branches[target]);
            const dirty = this.findOverwritten(snapshot);
            if (dirty.length) return { lines: this.overwriteError('checkout', dirty) };
            this.moveTree(snapshot);
            this.head = target;
            this.detached = false;
            this.reflog.unshift({ head: this.branches[target], action: `checkout: moving to ${target}` });
            return { lines: [{ cls: 'term-ok', text: `Switched to branch '${target}'` }] };
          }

          // Lokalda yo‘q, lekin origin da bor branch: lokal nusxasi yaratiladi va unga bog‘lanadi
          const ref = `origin/${target}`;
          if (Object.hasOwn(this.tracking, ref)) {
            const { id, snapshot } = this.getCommit(this.tracking[ref]);
            const dirty = this.findOverwritten(snapshot);
            if (dirty.length) return { lines: this.overwriteError('checkout', dirty) };
            this.moveTree(snapshot);
            this.branches[target] = id;
            this.upstream[target] = target;
            this.getBranchColor(target);
            this.head = target;
            this.detached = false;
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
                { cls: 'term-muted', text: `Lokal branch ochish: git switch ${target.slice('origin/'.length)}` }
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
          const target = args[1];
          const ontoId = target && this.branchTip(target);
          if (!ontoId) {
            return { lines: [{ cls: 'term-err', text: `fatal: invalid upstream '${target || ''}'` }] };
          }
          return { lines: this.startRebase(ontoId, { target }) };
        }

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
            s.staged.filter(f => this.files[f] !== this.committedFiles[f]).forEach(f => this.staged.add(f));
            if (action === 'pop') this.stashes.shift();
            return { lines: [{ cls: 'term-ok', text: `Stash qaytarildi: ${s.msg}` }] };
          }
          // push
          const msg = args[2] === '-m' && args[3] ? args[3] : 'WIP changes';
          this.stashes.unshift({ branch: this.head, msg, base: { ...this.committedFiles }, files: { ...this.files }, staged: [...this.staged] });
          this.stashCount++;
          this.files = { ...this.committedFiles };
          this.staged.clear();
          return { lines: [{ cls: 'term-ok', text: `Saved working directory and index state On ${this.head}: ${msg}` }] };
        }

        case 'reset': {
          const mode = args.includes('--hard') ? 'hard' : args.includes('--soft') ? 'soft' : 'mixed';
          const names = args.slice(1).filter(a => !a.startsWith('-'));
          const rev = names[0] || 'HEAD';
          const target = this.resolveRev(rev);
          const paths = target ? names.slice(1) : names;
          if (paths.length && paths.every(f => this.staged.has(f)) && (!target || rev === 'HEAD') && mode === 'mixed') {
            paths.forEach(f => this.staged.delete(f));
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
            // Untracked fayllarga tegilmaydi
            this.files = { ...this.untrackedFiles(), ...snap };
            this.staged.clear();
          } else if (mode === 'mixed') {
            this.staged.clear();
          } else {
            const moved = this.changedFiles(this.committedFiles, snap);
            this.staged = new Set([...this.staged, ...moved].filter(f => this.files[f] !== snap[f]));
          }
          this.committedFiles = { ...snap };
          this.op = null;
          this.moveHead(target.id);
          this.reflog.unshift({ head: target.id, action: `reset --${mode}: moving to ${rev}` });
          return { lines: [{ cls: 'term-warn', text: `HEAD is now at ${target.id} (--${mode})` }] };
        }

        case 'revert': {
          if (args.includes('--abort')) return { lines: this.abortOp('revert') };
          if (args.includes('--continue')) return { lines: this.continueOp('revert') };
          if (args.includes('-n') || args.includes('--no-commit')) {
            return { lines: [{ cls: 'term-err', text: 'Simulyatorda revert --no-commit qo‘llab-quvvatlanmaydi.' }] };
          }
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
            origStaged: [...this.staged].map(f => [f, this.files[f]]),
            written: new Map(), // pick o‘zi yozgan fayllar va ularning mazmuni
            conflicted: new Set(),
            message: null,
            conflicts: new Set()
          };
          return { lines: this.runCherryPick() };
        }

        case 'bisect':
          return { lines: this.bisectCommand(args[1], args.slice(2)) };

        case 'tag': {
          return { lines: this.tagCommand(args.slice(1)) };
        }

        case 'log': {
          const range = args.find((a, i) => i > 0 && !a.startsWith('-') && a.includes('..'));
          const shown = range ? this.resolveRange(range) : this.commits;
          if (!shown) return { lines: [{ cls: 'term-err', text: `fatal: ambiguous argument '${range}': unknown revision` }] };
          if (!shown.length) return { lines: [{ cls: 'term-muted', text: `(${range} oralig‘ida commit yo‘q)` }] };
          const rev = [...shown].reverse();
          const lines = rev.map(c => {
            const refs = Object.entries(this.branches)
              .filter(([, cid]) => cid === c.id)
              .map(([b]) => (b === this.head && !this.detached ? `HEAD -> ${b}` : b));
            const tagRefs = Object.entries(this.tags)
              .filter(([, cid]) => cid === c.id)
              .map(([t]) => `tag: ${t}`);
            const remoteRefs = Object.keys(this.tracking).filter(r => this.tracking[r] === c.id);
            const allRefs = [...refs, ...tagRefs, ...remoteRefs];
            const refStr = allRefs.length ? ` (${allRefs.join(', ')})` : '';
            return { cls: '', text: `* ${c.id}${refStr} ${c.message}` };
          });
          return { lines };
        }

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

    // HEAD, HEAD~2, HEAD^, HEAD@{1}, branch, tag, origin/branch yoki hash -> commit (topilmasa null)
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

    // Branch ochadi. origin/x dan ochilsa, git kabi unga bog‘laydi va shu haqdagi qatorni qaytaradi
    createBranch(name, start, rev) {
      const isLocal = Object.hasOwn(this.branches, rev) || Object.hasOwn(this.tags, rev);
      this.branches[name] = start.id;
      this.getBranchColor(name);
      if (!rev || isLocal || !Object.hasOwn(this.tracking, rev)) return [];
      this.upstream[name] = rev.slice('origin/'.length);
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
          delete this.tags[name];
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
      this.tags[name] = target.id;
      return [{ cls: 'term-ok', text: `Tag yaratildi: ${name} → ${target.id}` }];
    }

    // Lokal branch yoki origin/branch turgan commit
    branchTip(name) {
      if (Object.hasOwn(this.branches, name)) return this.branches[name];
      return Object.hasOwn(this.tracking, name) ? this.tracking[name] : null;
    }

    // ---------- Snapshotlar va ishchi papka ----------

    // HEAD + stage qilingan o‘zgarishlar: "git commit" yozadigan holat
    stagedSnapshot() {
      const snapshot = { ...this.committedFiles };
      this.staged.forEach(f => {
        if (f in this.files) snapshot[f] = this.files[f];
        else delete snapshot[f];
      });
      return snapshot;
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
        } else {
          conflicts.push({ file: f, kind: b === undefined ? 'add/add' : 'content' });
          result = `<<<<<<< HEAD\n${o}\n=======\n${t}\n>>>>>>> ${label}`;
        }
        if (result !== undefined) snapshot[f] = result;
      }
      return { snapshot, conflicts };
    }

    // HEAD dan snap ga o‘tishda ustidan yozilib ketadigan saqlanmagan fayllar
    findOverwritten(snap) {
      return this.changedFiles(this.committedFiles, snap).filter(f => {
        const staged = this.staged.has(f);
        if (this.files[f] === this.committedFiles[f]) return false;
        if (!(f in this.files) && !staged) return false;
        const untracked = !(f in this.committedFiles);
        return !(this.files[f] === snap[f] && (staged || untracked));
      });
    }

    untrackedFiles() {
      const tracked = new Set([...Object.keys(this.committedFiles), ...this.staged, ...(this.op ? this.op.conflicts : [])]);
      return Object.fromEntries(Object.entries(this.files).filter(([f]) => !tracked.has(f)));
    }

    // Faqat HEAD va snap orasida farq qilgan fayllarni yangilaydi, qolgan o‘zgarishlar saqlanadi
    writeFiles(snap) {
      const changed = this.changedFiles(this.committedFiles, snap);
      changed.forEach(f => {
        if (f in snap) this.files[f] = snap[f];
        else delete this.files[f];
      });
      return changed;
    }

    moveTree(snap) {
      this.writeFiles(snap).forEach(f => this.staged.delete(f));
      this.committedFiles = { ...snap };
    }

    moveHead(id) {
      if (this.detached) this.head = id;
      else this.branches[this.head] = id;
    }

    // Commit yaratadi, HEAD ni suradi va fayllarni moslaydi.
    // remote: hamkasb commiti yoki pull yaratgan merge (missiyalar uni foydalanuvchi ishi deb hisoblamaydi)
    addCommit(message, parents, snapshot, remote = Boolean(this.op && this.op.remote)) {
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
        time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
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
      this.staged.clear();
      if (type === 'merge' || type === 'revert') this.op = null;
      if (type === 'rebase' || type === 'cherry-pick') this.op.message = null;
      if (type === 'rebase') this.op.remote = false;
      if (type === 'cherry-pick' && !this.op.todo.length) this.op = null;
      this.reflog.unshift({ head: id, action: `commit${type ? ` (${type})` : ''}: ${message}` });
      return { cls: 'term-ok', text: `[${this.detached ? 'detached' : this.head} ${id}] ${message}` };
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

      if (ffOnly) return [{ cls: 'term-err', text: 'fatal: Not possible to fast-forward, aborting.' }];

      const base = this.getCommit(this.mergeBase(curId, srcId));
      const res = this.mergeSnapshots(base.snapshot, cur.snapshot, src.snapshot, source);
      const dirty = this.staged.size ? [...this.staged] : this.findOverwritten(res.snapshot);
      if (dirty.length) return this.overwriteError('merge', dirty);

      if (res.conflicts.length) {
        this.op = { type: 'merge', message, remote, parents: [curId, srcId], conflicts: new Set() };
        return this.pauseOnConflict(res);
      }
      const id = this.addCommit(message, [curId, srcId], res.snapshot, remote);
      this.reflog.unshift({ head: id, action: `${action}: Merge made` });
      return [{ cls: 'term-ok', text: `Merge made by the 'ort' strategy: '${source}' → '${this.detached ? 'HEAD' : this.head}' (${id})` }];
    }

    // upstreamId dan keyingi o‘z commitlarimiz ontoId ustiga ko‘chiriladi
    startRebase(ontoId, { target, upstreamId = ontoId, action = 'rebase' }) {
      const curId = this.getHeadCommitId();
      const upstream = this.ancestors(upstreamId);
      const mine = this.ancestors(curId);
      const own = this.commits.filter(c => mine.has(c.id) && !upstream.has(c.id));
      if (upstreamId === ontoId && mine.has(ontoId) && !own.some(c => c.parents.length > 1)) {
        return [{ cls: 'term-muted', text: 'Current branch is up to date.' }];
      }
      if (this.staged.size || this.getModifiedFiles().some(m => m.status === 'modified')) {
        return [
          { cls: 'term-err', text: 'error: cannot rebase: You have unstaged or uncommitted changes.' },
          { cls: 'term-err', text: 'error: Please commit or stash them.' }
        ];
      }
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
        branch: this.detached ? null : this.head,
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

    // ---------- origin: teammate, fetch, pull, push ----------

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
        { cls: 'term-muted', text: 'Simulyatorda bitta remote bor: origin' }
      ];
    }

    // Hamkasb o‘z kompyuteridan push qilgandek: faqat server o‘zgaradi
    teammateCommit(args) {
      const usage = [{ cls: 'term-err', text: 'Foydalanish: teammate [fayl] ["matn"] [--branch nom]' }];
      const names = [];
      let branch = 'main';
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '--branch') branch = args[++i] || '';
        else if (/^--?[a-z]\S*$/i.test(args[i])) return usage;
        else names.push(args[i]);
      }
      if (names.length > 2) return usage;
      if (!this.isRefName(branch)) return [{ cls: 'term-err', text: `fatal: '${branch}' is not a valid branch name` }, ...usage];

      const { branches, commits } = this.remote;
      const tipId = Object.hasOwn(branches, branch) ? branches[branch] : branches.main;
      const all = [...this.commits, ...commits];
      const { snapshot } = all.find(c => c.id === tipId);
      let [file, text] = names;
      if (file === '__proto__' || /\s/.test(file || '')) return usage;
      for (let n = 1; !file; n++) {
        const name = `hamkasb-${n}.js`;
        if (!(name in this.files) && !all.some(c => name in c.snapshot)) file = name;
      }
      const exists = Object.hasOwn(snapshot, file);
      if (text === undefined) text = exists ? `${snapshot[file].replace(/\n?$/, '\n')}// hamkasb yangiladi\n` : `// ${file}\n`;
      if (exists && snapshot[file] === text) {
        return [{ cls: 'term-muted', text: `nothing to commit: origin/${branch} dagi ${file} allaqachon shunday.` }];
      }

      const id = genHash(this.counter++);
      const message = exists ? `fix: ${file} yangilandi` : `feat: ${file} qo‘shildi`;
      commits.push({
        id,
        message,
        parents: [tipId],
        branch,
        lane: branch === 'main' ? 0 : 1,
        snapshot: { ...snapshot, [file]: text },
        time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
        remote: true // foydalanuvchi emas, hamkasb yozgan
      });
      branches[branch] = id;
      return [
        { cls: 'term-ok', text: `Hamkasb origin dagi ${branch} branchiga commit yubordi: [${id}] ${message}` },
        { cls: 'term-muted', text: branch === 'main' ? 'Ko‘rish: git fetch, qo‘shib olish: git pull' : `Olish: git fetch → git switch ${branch} (yoki shu branchda git pull)` }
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

    // Serverdagi commitlarni lokal bazaga ko‘chiradi, tartib saqlanadi: parent har doim oldin turadi
    receiveCommits(tips) {
      const { commits } = this.remote;
      const wanted = new Set();
      const queue = [...tips];
      while (queue.length) {
        const c = commits.find(x => x.id === queue[queue.length - 1]);
        queue.pop();
        if (!c || wanted.has(c.id)) continue;
        wanted.add(c.id);
        queue.push(...c.parents);
      }
      this.commits.push(...commits.filter(c => wanted.has(c.id)));
      this.remote.commits = commits.filter(c => !wanted.has(c.id));
    }

    // Faqat tracking reflar va commitlar yangilanadi. names bo‘sh bo‘lsa, barcha branchlar olinadi
    fetchFrom(remoteName, names, prune) {
      if (remoteName !== undefined && remoteName !== 'origin') return { error: this.unknownRemoteError(remoteName) };
      const { url, branches, tags } = this.remote;
      const special = names.find(n => /^\+|:/.test(n) || n === 'HEAD' || (!Object.hasOwn(branches, n) && Object.hasOwn(tags, n)));
      if (special) {
        return { error: [{ cls: 'term-err', text: `error: simulyatorda fetch va pull faqat branch nomini qabul qiladi: '${special}'` }] };
      }
      const missing = names.find(n => !Object.hasOwn(branches, n));
      if (missing !== undefined) return { error: [{ cls: 'term-err', text: `fatal: couldn't find remote ref ${missing}` }] };

      const rows = [];
      if (prune && !names.length) {
        for (const ref of Object.keys(this.tracking).sort()) {
          if (Object.hasOwn(branches, ref.slice('origin/'.length))) continue;
          this.dropTracking(ref);
          rows.push(this.refRow('-', '[deleted]', '(none)    ', ref));
        }
      }
      const targets = names.length ? [...new Set(names)] : Object.keys(branches).sort();
      this.receiveCommits(targets.map(b => branches[b]));
      if (names.length) rows.push(...targets.map(b => this.refRow('*', 'branch', b.padEnd(10), 'FETCH_HEAD')));
      for (const b of targets) {
        const ref = `origin/${b}`;
        const old = Object.hasOwn(this.tracking, ref) ? this.tracking[ref] : null;
        if (old === branches[b]) continue;
        rows.push(old ? this.updateRow(old, branches[b], b.padEnd(10), ref) : this.refRow('*', '[new branch]', b.padEnd(10), ref));
        this.setTracking(ref, branches[b]);
      }
      return { lines: rows.length ? [{ cls: '', text: `From ${url}` }, ...rows] : [] };
    }

    fetchCommand(args) {
      const { error, opts, names } = this.parseRemoteArgs('fetch', args, { '--prune': 'prune', '-p': 'prune', '--all': 'all' });
      if (error) return error;
      if (opts.includes('all') && names.length) {
        return [{ cls: 'term-err', text: 'fatal: fetch --all does not take a repository argument' }];
      }
      const res = this.fetchFrom(names[0], names.slice(1), opts.includes('prune'));
      if (res.error) return res.error;
      return res.lines.length ? res.lines : [{ cls: 'term-muted', text: 'Yangilik yo‘q: origin dagi hamma narsa sizda bor.' }];
    }

    // git merge-base --fork-point: origin da keyin tashlab yuborilgan commitlar pull --rebase da qayta ko‘chirilmasligi uchun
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
        const unstaged = this.getModifiedFiles().some(m => m.status === 'modified' && !this.staged.has(m.file));
        if (unstaged || this.staged.size) {
          return [
            { cls: 'term-err', text: `error: cannot pull with rebase: ${unstaged ? 'You have unstaged changes.' : 'Your index contains uncommitted changes.'}` },
            { cls: 'term-err', text: 'error: Please commit or stash them.' }
          ];
        }
      }

      const tracked = !this.detached && Object.hasOwn(this.upstream, this.head) ? this.upstream[this.head] : null;
      const from = names[1] ?? tracked;
      const fork = strategy === 'rebase' && !this.detached && from ? this.forkPoint(`origin/${from}`) : null;
      const fetched = this.fetchFrom(names[0], names.slice(1), false);
      if (fetched.error) return fetched.error;
      const { url, branches } = this.remote;
      if (!from) return [...fetched.lines, ...this.noPullSource(names[0])];
      if (!Object.hasOwn(branches, from)) {
        return [
          ...fetched.lines,
          { cls: 'term-err', text: `Your configuration specifies to merge with the ref 'refs/heads/${from}'` },
          { cls: 'term-err', text: 'from the remote, but no such ref was fetched.' },
          { cls: 'term-muted', text: `Serverda '${from}' branchi yo‘q (o‘chirilgan). Qayta yuborish: git push origin ${this.head}` }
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
          { cls: 'term-muted', text: 'Sizda ham, origin da ham yangi commitlar bor. Usulni tanlang:' },
          { cls: 'term-muted', text: '  git pull --no-rebase   — merge commit yaratiladi' },
          { cls: 'term-muted', text: '  git pull --rebase      — commitlaringiz origin dagilar ustiga ko‘chiriladi' },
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
          source: `origin/${from}`,
          message: `Merge branch '${from}' of ${url}${this.mergeInto()}`,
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
      return [
        ...(remoteName
          ? [
              { cls: 'term-err', text: `You asked to pull from the remote '${remoteName}', but did not specify a branch.` }
            ]
          : [
              { cls: 'term-err', text: 'There is no tracking information for the current branch.' },
              { cls: 'term-err', text: 'Please specify which branch you want to merge with.' }
            ]),
        { cls: 'term-muted', text: 'Branchni ko‘rsating: git pull origin <branch>' },
        { cls: 'term-muted', text: `yoki shu branchni origin ga bog‘lang: git push -u origin ${this.head}` }
      ];
    }

    pushCommand(args) {
      const { error, opts, names } = this.parseRemoteArgs('push', args, {
        '-u': 'upstream', '--set-upstream': 'upstream', '-f': 'force', '--force': 'force',
        '--force-with-lease': 'lease', '-d': 'delete', '--delete': 'delete', '--tags': 'tags'
      });
      if (error) return error;
      const has = o => opts.includes(o);
      if (has('delete') && has('tags')) return [{ cls: 'term-err', text: "fatal: options '--delete' and '--tags' cannot be used together" }];
      if (has('delete') && names.length < 2) return [{ cls: 'term-err', text: "fatal: --delete doesn't make sense without any refs" }];
      if (names.length && names[0] !== 'origin') return this.unknownRemoteError(names[0]);

      let specs = [];
      for (let i = 1; i < names.length; i++) specs.push(names[i] === 'tag' && names[i + 1] ? `refs/tags/${names[++i]}` : names[i]);
      if (has('delete')) {
        if (specs.some(r => r.includes(':'))) return [{ cls: 'term-err', text: 'fatal: --delete only accepts plain target ref names' }];
        specs = specs.map(r => `:${r}`);
      }
      if (!specs.length && !has('tags')) {
        const refused = this.checkSimplePush();
        if (refused) return refused;
        specs = [`refs/heads/${this.head}`];
      }

      // Avval barcha reflar aniqlanadi: bittasi noto‘g‘ri bo‘lsa, hech narsa yuborilmaydi
      const failed = { cls: 'term-err', text: `error: failed to push some refs to '${this.remote.url}'` };
      const updates = new Map();
      const errors = [];
      for (const spec of specs) {
        const update = this.parseRefspec(spec);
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
          const update = this.parseRefspec(key);
          if (update.fatal) return update.fatal; // tag nomi yaroqsiz
          updates.set(key, update);
        }
      }

      const done = [];
      const rejected = [];
      const hints = new Set();
      const linked = [];
      for (const u of updates.values()) {
        const reason = this.checkPush(u, has('lease'), has('force') || u.force);
        const from = u.id ? u.label : u.dst;
        const to = u.id ? u.dst : '';
        if (reason) {
          rejected.push(this.refRow('!', reason.remote ? '[remote rejected]' : '[rejected]', from, to, reason.text));
          hints.add(reason.hint);
          continue;
        }
        const refs = this.remote[u.kind === 'heads' ? 'branches' : 'tags'];
        const old = Object.hasOwn(refs, u.dst) ? refs[u.dst] : null;
        const ref = `origin/${u.dst}`;
        if (!u.id) {
          delete refs[u.dst];
          if (u.kind === 'heads') this.dropTracking(ref);
          done.push(this.refRow('-', '[deleted]', from));
          continue;
        }
        if (!old) done.push(this.refRow('*', u.kind === 'heads' ? '[new branch]' : '[new tag]', from, to));
        else if (old !== u.id) {
          // Eski commit lokalda bo‘lmasa yoki tag ko‘chirilsa — bu majburiy almashtirish
          const known = u.kind === 'heads' && this.commits.some(c => c.id === old);
          done.push(known ? this.updateRow(old, u.id, from, to) : this.refRow('+', `${old}...${u.id}`, from, to, 'forced update'));
        }
        refs[u.dst] = u.id;
        if (u.kind !== 'heads') continue;
        this.setTracking(ref, u.id);
        if (has('upstream') && u.srcBranch) {
          this.upstream[u.srcBranch] = u.dst;
          linked.push({ cls: 'term-muted', text: `branch '${u.srcBranch}' set up to track '${ref}'.` });
        }
      }
      if (!done.length && !rejected.length) return [...linked, { cls: 'term-muted', text: 'Everything up-to-date' }];
      return [
        { cls: '', text: `To ${this.remote.url}` },
        ...done,
        ...rejected,
        ...linked,
        ...(rejected.length ? [failed] : []),
        ...[...hints].map(text => ({ cls: 'term-muted', text }))
      ];
    }

    // Refspec berilmagan push (push.default = simple): faqat bir xil nomli upstreamga yuboriladi
    checkSimplePush() {
      if (this.detached) {
        return [
          { cls: 'term-err', text: 'fatal: You are not currently on a branch.' },
          { cls: 'term-muted', text: 'Mavjud branchga yuborish: git push origin HEAD:<branch>' }
        ];
      }
      if (!Object.hasOwn(this.upstream, this.head)) {
        return [
          { cls: 'term-err', text: `fatal: The current branch ${this.head} has no upstream branch.` },
          { cls: 'term-muted', text: `Yuborish va origin ga bog‘lash: git push -u origin ${this.head}` }
        ];
      }
      if (this.upstream[this.head] !== this.head) {
        return [
          { cls: 'term-err', text: 'fatal: The upstream branch of your current branch does not match' },
          { cls: 'term-err', text: 'the name of your current branch.' },
          { cls: 'term-muted', text: `Upstreamga yuborish: git push origin HEAD:${this.upstream[this.head]}` },
          { cls: 'term-muted', text: 'O‘z nomi bilan yuborish: git push origin HEAD' }
        ];
      }
      return null;
    }

    // "[+]src[:dst]" yoki ":dst" -> { id, src, label, srcBranch, kind: 'heads' | 'tags', dst, force }. id = null — o‘chirish
    parseRefspec(spec) {
      const force = spec.startsWith('+');
      const parts = (force ? spec.slice(1) : spec).split(':');
      const [src, dst] = parts;
      const invalid = { fatal: [{ cls: 'term-err', text: `fatal: invalid refspec '${spec}'` }] };
      if (parts.join('') === '' && parts.length === 2) {
        return { fatal: [{ cls: 'term-err', text: `error: simulyatorda "${spec}" (matching) refspec qo‘llab-quvvatlanmaydi.` }] };
      }
      if (parts.length > 2 || (!src && !dst) || dst === '') return invalid;
      const { branches, tags } = this.remote;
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
            { cls: 'term-muted', text: `Serverda yangi branch ochish: git push origin ${src}:refs/heads/${dst || '<branch>'}` }
          ]
        };
      }
      const target = dst ? name : source.name;
      return this.isRefName(target) ? { ...source, src, kind, dst: target, force } : invalid;
    }

    resolvePushSource(src) {
      const unknown = { error: [{ cls: 'term-err', text: `error: src refspec ${src} does not match any` }] };
      const branch = name => ({ id: this.branches[name], kind: 'heads', name, label: name, srcBranch: name });
      const tag = name => ({ id: this.tags[name], kind: 'tags', name, label: name });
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
    checkPush({ id, kind, dst }, lease, force) {
      const refs = this.remote[kind === 'heads' ? 'branches' : 'tags'];
      const old = Object.hasOwn(refs, dst) ? refs[dst] : null;
      if (old === id) return null;
      if (lease && !force) {
        const ref = `origin/${dst}`;
        const expected = kind === 'heads' && Object.hasOwn(this.tracking, ref) ? this.tracking[ref] : null;
        if (expected !== old) {
          return { text: 'stale info', hint: 'Server siz oxirgi marta olgan holatda emas. Avval git fetch qilib, yangi commitlarni ko‘ring.' };
        }
      }
      if (!id && kind === 'heads' && dst === 'main') {
        return { remote: true, text: 'refusing to delete the current branch: refs/heads/main', hint: 'main — serverdagi asosiy branch, uni o‘chirib bo‘lmaydi.' };
      }
      if (!id || !old || lease || force) return null;
      if (kind === 'tags') {
        return { text: 'already exists', hint: `Bu tag serverda boshqa commitda turibdi. Ko‘chirish: git push --force origin ${dst}` };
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
      if (this.detached || !Object.hasOwn(this.upstream, this.head)) return [];
      const ref = `origin/${this.upstream[this.head]}`;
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
      this.writeFiles(res.snapshot).forEach(f => {
        if (!names.includes(f)) this.staged.add(f);
      });
      this.op.conflicts = new Set(names);
      return [
        ...res.conflicts.map(c => ({ cls: 'term-err', text: `CONFLICT (${c.kind}): Merge conflict in ${c.file}` })),
        ...res.conflicts.flatMap(c => String(this.files[c.file]).split('\n').map(text => ({ cls: 'term-warn', text: `    ${text}` }))),
        { cls: 'term-muted', text: `Hal qilish: echo "matn" > ${names[0]} → git add ${names[0]} → git ${this.op.type} --continue` },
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
          : [{ cls: 'term-muted', text: 'Avval commit yoki stash qiling.' }])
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
      const dirty = this.findOverwritten(commit.snapshot);
      if (dirty.length) return this.overwriteError('checkout', dirty);
      this.moveTree(commit.snapshot);
      this.head = isBranch ? target : commit.id;
      this.detached = !isBranch;
      this.bisect = null;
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
      if (!this.op) return null;
      const finishing = args.includes('--continue') || args.includes('--abort');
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
      if (type === 'rebase') {
        const { snapshot } = this.getCommit(op.origHead);
        const untracked = this.untrackedFiles();
        const lost = Object.keys(untracked).filter(f => f in snapshot && snapshot[f] !== untracked[f]);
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
        for (const f of touched) {
          if (f in this.committedFiles) this.files[f] = this.committedFiles[f];
          else delete this.files[f];
        }
        // Ketma-ketlikda allaqachon ko‘chirilgan commitlar ham bekor qilinadi
        if (orig && orig.id !== this.getHeadCommitId()) {
          this.moveTree(orig.snapshot);
          this.moveHead(orig.id);
          this.reflog.unshift({ head: orig.id, action: `reset: moving to ${orig.id}` });
        }
      }
      this.staged.clear();
      this.op = null;
      // Amaldan oldin stage qilingan fayllar qaytariladi; pauza paytida foydalanuvchi tahrirlagani saqlanadi
      (op.origStaged || []).forEach(([f, content]) => {
        const expected = op.written.has(f) ? op.written.get(f) : content;
        const edited = !op.conflicted.has(f) && filesBefore[f] !== expected;
        const result = edited ? filesBefore[f] : content;
        if (result === undefined) delete this.files[f];
        else this.files[f] = result;
        if (!edited || stagedBefore.has(f)) this.staged.add(f);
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
        const unstaged = this.getModifiedFiles().filter(m => m.status === 'modified' && !this.staged.has(m.file));
        if (unstaged.length) return this.overwriteError('rebase', unstaged.map(m => m.file));
        if (this.staged.size && !this.op.message) return this.stagedLeftoverError();
        this.op.action = 'rebase';
        const lines = this.staged.size ? [this.commitStaged(this.op.message)] : [];
        return [...lines, ...this.replayRebase()];
      }
      if (type === 'revert' && !this.staged.size) {
        this.op = null;
        return [{ cls: 'term-muted', text: 'nothing to commit: revert yakunlandi, o‘zgarish yo‘q.' }];
      }
      return [this.commitStaged(this.op.message)];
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
        const dirty = changed.filter(f => {
          if (!(f in this.files) || this.files[f] === ours[f]) return false;
          return f in ours || this.files[f] !== res.snapshot[f];
        });
        op.message = null;
        if (dirty.length) {
          if (!op.started) this.op = null; // hali hech narsa qo‘llanmagan
          return [...lines, ...this.overwriteError('cherry-pick', dirty)];
        }
        op.started = true;
        changed.forEach(f => op.written.set(f, res.snapshot[f]));
        res.conflicts.forEach(({ file }) => op.conflicted.add(file));
        op.todo.shift();
        if (!op.noCommit) op.message = op.addOrigin ? `${c.message} (cherry picked from commit ${c.id})` : c.message;
        if (res.conflicts.length) return [...lines, ...this.pauseOnConflict(res)];

        if (!changed.length) {
          lines.push({ cls: 'term-muted', text: `${c.id}: bu o‘zgarish allaqachon bor, tashlab ketildi.` });
        } else if (op.noCommit) {
          changed.forEach(f => {
            if (f in res.snapshot) this.files[f] = res.snapshot[f];
            else delete this.files[f];
            if (this.files[f] === this.committedFiles[f]) this.staged.delete(f);
            else this.staged.add(f);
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
          return [...lines, ...this.overwriteError('rebase', dirty)];
        }
        op.todo.shift();
        op.remote = Boolean(c.remote);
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

    tokenize(str) {
      const tokens = [];
      let cur = '';
      let quote = null;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (quote) {
          if (ch === quote) quote = null;
          else cur += ch;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === ' ') {
          if (cur) { tokens.push(cur); cur = ''; }
        } else {
          cur += ch;
        }
      }
      if (cur) tokens.push(cur);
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
        const end = id ? row.get(id) - 1 : commits.length - 1;
        const isFree = l => (taken[l] || []).every(([a, b]) => end < a || start > b);
        let lane = Math.max(minLane, this.getCommit(tipId).lane ? 1 : 0);
        if (minLane === 0 && this.branches.main === tipId) lane = 0;
        while (!isFree(lane)) lane++;
        (taken[lane] = taken[lane] || []).push([start, end]);
        chain.forEach(c => lanes.set(c, lane));
        tips.add(tipId);
      };

      const { main, ...others } = this.branches;
      const refs = [main, this.getHeadCommitId(), ...Object.values(others), ...Object.values(this.tags), ...Object.values(this.tracking)].filter(Boolean);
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
        // origin/* badge lokal branchdan farqli: kulrang va uzuq chiziqli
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
