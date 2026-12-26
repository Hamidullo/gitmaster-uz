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
      this.history = [];
    }

    getHeadCommitId() {
      return this.detached ? this.head : this.branches[this.head];
    }

    getCommit(id) {
      return this.commits.find(c => c.id === id || c.id.startsWith(id));
    }

    getBranchColor(name) {
      if (!this.branchColors[name]) {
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
            { cls: 'term-muted', text: '  git branch [nom | -d nom]  — branch ro‘yxati / yaratish / o‘chirish' },
            { cls: 'term-muted', text: '  git switch [-c] <branch>   — branchga o‘tish / yangi ochish' },
            { cls: 'term-muted', text: '  git checkout [-b] <branch> — branchga o‘tish / yangi ochish' },
            { cls: 'term-muted', text: '  git merge [--no-ff] <br>   — branchni merge qilish' },
            { cls: 'term-muted', text: '  git merge|rebase|revert|cherry-pick --continue|--abort — conflictdan keyin davom / bekor' },
            { cls: 'term-muted', text: '  git rebase <branch>        — branchga rebase qilish' },
            { cls: 'term-muted', text: '  git stash [pop|list]       — vaqtincha saqlash' },
            { cls: 'term-muted', text: '  git reset --soft|--mixed|--hard <HEAD~n|hash|branch>' },
            { cls: 'term-muted', text: '  git revert [-m 1] <hash>   — commitni teskari qilish' },
            { cls: 'term-muted', text: '  git cherry-pick [-n] <hash> — commitni joriy branchga ko‘chirish' },
            { cls: 'term-muted', text: '  git bisect start|good|bad|skip|run|log|reset — bug keltirgan commitni topish' },
            { cls: 'term-muted', text: '  git tag <nom>              — tag qo‘yish' },
            { cls: 'term-muted', text: '  git log [--oneline]        — tarixni ko‘rish' },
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
          return { lines: [this.commitStaged(msg)] };
        }

        case 'branch': {
          if (args.length === 1 || args[1] === '-a' || args[1] === '-l') {
            const lines = Object.keys(this.branches).map(b => ({
              cls: b === this.head && !this.detached ? 'term-ok' : '',
              text: `${b === this.head && !this.detached ? '* ' : '  '}${b}`
            }));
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
            return { lines: [{ cls: 'term-warn', text: `Deleted branch ${target}.` }] };
          }
          const name = args[1];
          if (this.branches[name]) {
            return { lines: [{ cls: 'term-err', text: `fatal: A branch named '${name}' already exists.` }] };
          }
          this.branches[name] = this.getHeadCommitId();
          this.getBranchColor(name);
          return { lines: [{ cls: 'term-ok', text: `Yangi branch yaratildi: ${name}` }] };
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
            this.branches[target] = this.getHeadCommitId();
            this.getBranchColor(target);
            this.head = target;
            this.detached = false;
            this.reflog.unshift({ head: this.branches[target], action: `checkout: moving to ${target}` });
            return { lines: [{ cls: 'term-ok', text: `Switched to a new branch '${target}'` }] };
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

          const commitMatch = this.getCommit(target);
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
          if (!source || !Object.hasOwn(this.branches, source)) {
            return { lines: [{ cls: 'term-err', text: `merge: '${source || ''}' — branch topilmadi.` }] };
          }
          const curId = this.getHeadCommitId();
          const srcId = this.branches[source];
          if (this.isAncestor(srcId, curId)) {
            return { lines: [{ cls: 'term-muted', text: 'Already up to date.' }] };
          }
          const cur = this.getCommit(curId);
          const src = this.getCommit(srcId);

          // Fast-forward: tarix ajralmagan, faqat pointer suriladi
          if (this.isAncestor(curId, srcId) && !args.includes('--no-ff')) {
            const dirty = this.findOverwritten(src.snapshot);
            if (dirty.length) return { lines: this.overwriteError('merge', dirty) };
            this.moveTree(src.snapshot);
            this.moveHead(srcId);
            this.reflog.unshift({ head: srcId, action: `merge ${source}: Fast-forward` });
            return {
              lines: [
                { cls: 'term-muted', text: `Updating ${curId}..${srcId}` },
                { cls: 'term-ok', text: 'Fast-forward' }
              ]
            };
          }

          if (args.includes('--ff-only')) {
            return { lines: [{ cls: 'term-err', text: 'fatal: Not possible to fast-forward, aborting.' }] };
          }

          const base = this.getCommit(this.mergeBase(curId, srcId));
          const res = this.mergeSnapshots(base.snapshot, cur.snapshot, src.snapshot, source);
          const dirty = this.staged.size ? [...this.staged] : this.findOverwritten(res.snapshot);
          if (dirty.length) return { lines: this.overwriteError('merge', dirty) };

          const message = `Merge branch '${source}' into ${this.detached ? 'HEAD' : this.head}`;
          if (res.conflicts.length) {
            this.op = { type: 'merge', message, parents: [curId, srcId], conflicts: new Set() };
            return { lines: this.pauseOnConflict(res) };
          }
          const id = this.addCommit(message, [curId, srcId], res.snapshot);
          this.reflog.unshift({ head: id, action: `merge ${source}: Merge made` });
          return { lines: [{ cls: 'term-ok', text: `Merge made by the 'ort' strategy: '${source}' → '${this.detached ? 'HEAD' : this.head}' (${id})` }] };
        }

        case 'rebase': {
          if (args.includes('--abort')) return { lines: this.abortOp('rebase') };
          if (args.includes('--continue')) return { lines: this.continueOp('rebase') };
          const target = args[1];
          if (!target || !Object.hasOwn(this.branches, target)) {
            return { lines: [{ cls: 'term-err', text: `fatal: invalid upstream '${target || ''}'` }] };
          }
          const curId = this.getHeadCommitId();
          const ontoId = this.branches[target];
          const upstream = this.ancestors(ontoId);
          const mine = this.ancestors(curId);
          const own = this.commits.filter(c => mine.has(c.id) && !upstream.has(c.id));
          if (mine.has(ontoId) && !own.some(c => c.parents.length > 1)) {
            return { lines: [{ cls: 'term-muted', text: 'Current branch is up to date.' }] };
          }
          if (this.staged.size || this.getModifiedFiles().some(m => m.status === 'modified')) {
            return {
              lines: [
                { cls: 'term-err', text: 'error: cannot rebase: You have unstaged or uncommitted changes.' },
                { cls: 'term-err', text: 'error: Please commit or stash them.' }
              ]
            };
          }
          const onto = this.getCommit(ontoId);
          const dirty = this.findOverwritten(onto.snapshot);
          if (dirty.length) return { lines: this.overwriteError('rebase', dirty) };

          // Faqat shu branchdagi commitlar ko‘chiriladi (merge commitlar tashlab ketiladi, git kabi)
          const applied = new Set(this.commits
            .filter(c => upstream.has(c.id) && !mine.has(c.id) && c.parents.length < 2)
            .map(c => this.patchKey(c)));
          this.op = {
            type: 'rebase',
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
          this.reflog.unshift({ head: ontoId, action: `rebase (start): checkout ${target}` });
          return { lines: this.replayRebase() };
        }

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
          const tagName = args[1];
          if (!tagName) {
            const tags = Object.keys(this.tags);
            return { lines: tags.length ? tags.map(t => ({ cls: 'term-warn', text: t })) : [{ cls: 'term-muted', text: '(taglar yo‘q)' }] };
          }
          this.tags[tagName] = this.getHeadCommitId();
          return { lines: [{ cls: 'term-ok', text: `Tag yaratildi: ${tagName} → ${this.getHeadCommitId()}` }] };
        }

        case 'log': {
          const rev = [...this.commits].reverse();
          const lines = rev.map(c => {
            const refs = Object.entries(this.branches)
              .filter(([, cid]) => cid === c.id)
              .map(([b]) => (b === this.head && !this.detached ? `HEAD -> ${b}` : b));
            const tagRefs = Object.entries(this.tags)
              .filter(([, cid]) => cid === c.id)
              .map(([t]) => `tag: ${t}`);
            const allRefs = [...refs, ...tagRefs];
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

    // HEAD, HEAD~2, HEAD^, HEAD@{1}, branch, tag yoki hash -> commit (topilmasa null)
    resolveRev(rev) {
      const [, name, suffix] = rev.match(/^(.+?)((?:[~^]\d*)*)$/) || [];
      if (!name) return null;
      const reflogMatch = name.match(/^(?:HEAD|@)@\{(\d+)\}$/);
      let id = null;
      if (name === 'HEAD' || name === '@') id = this.getHeadCommitId();
      else if (reflogMatch) id = this.reflog[Number(reflogMatch[1])]?.head;
      else if (Object.hasOwn(this.branches, name)) id = this.branches[name];
      else if (Object.hasOwn(this.tags, name)) id = this.tags[name];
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

    // Commit yaratadi, HEAD ni suradi va fayllarni moslaydi
    addCommit(message, parents, snapshot) {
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
        time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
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
      if (type === 'cherry-pick' && !this.op.todo.length) this.op = null;
      this.reflog.unshift({ head: id, action: `commit${type ? ` (${type})` : ''}: ${message}` });
      return { cls: 'term-ok', text: `[${this.detached ? 'detached' : this.head} ${id}] ${message}` };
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

    checkPausedOp(sub, args) {
      if (!this.op) return null;
      const finishing = args.includes('--continue') || args.includes('--abort');
      const blocked =
        ['switch', 'checkout'].includes(sub) ||
        (sub === 'bisect' && args[1] !== 'log') ||
        (['merge', 'rebase', 'revert', 'cherry-pick'].includes(sub) && !finishing) ||
        (sub === 'stash' && args[1] !== 'list') ||
        (sub === 'reset' && this.op.type === 'rebase');
      if (!blocked) return null;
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
          return [...lines, ...this.overwriteError('rebase', dirty)];
        }
        op.todo.shift();
        op.message = c.message.endsWith(' (rebased)') ? c.message : `${c.message} (rebased)`;
        if (res.conflicts.length) return [...lines, ...this.pauseOnConflict(res)];

        const alreadyApplied = !this.changedFiles(tip.snapshot, res.snapshot).length;
        if (alreadyApplied && !wasEmpty) {
          lines.push({ cls: 'term-muted', text: `dropping ${c.id} ${c.message} -- patch contents already upstream` });
          continue;
        }
        const id = this.addCommit(op.message, [tip.id], res.snapshot);
        this.reflog.unshift({ head: id, action: `rebase (pick): ${c.message}` });
        lines.push({ cls: 'term-muted', text: `${c.id} → ${id} ${c.message}` });
      }

      const tipId = this.head;
      if (op.branch) {
        this.branches[op.branch] = tipId;
        this.head = op.branch;
        this.detached = false;
      }
      this.op = null;
      this.reflog.unshift({ head: tipId, action: `rebase (finish): onto ${op.target}` });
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
      const refs = [main, this.getHeadCommitId(), ...Object.values(others), ...Object.values(this.tags)].filter(Boolean);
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
