// ==========================================================================
// GitMaster — Complete English Content Pack (EN)
// ==========================================================================

window.GIT_DATA_EN = {
  diagramCaptions: {
    'branch-pointer': 'A branch is not a copy of files — it is just a lightweight 41-byte pointer to a specific commit.',
    'merge-types': 'Comparison of Fast-Forward (linear), 3-Way Merge (explicit merge commit), and Squash Merge (one clean commit).',
    'fetch-vs-pull': 'git fetch only updates origin/main without touching your working files. git pull fetches and merges/rebases immediately.',
    'stash-stack': 'git stash works like a LIFO stack (Last In, First Out): the most recently stashed change is popped first.',
    'bisect-search': 'git bisect finds the bug-introducing commit among 1024 commits in roughly ~10 steps using binary search.',
    'cherry-pick': 'git cherry-pick copies one specific commit (such as an urgent hotfix) onto another branch without merging the whole branch.',
    'cicd-pipeline': 'Modern CI/CD Pipeline: from git push through automated checks, staging, production, and monitoring.',
    'project-roadmap': '7-stage end-to-end roadmap for managing a project completely from 0 to Production.'
  },

  curriculum: [
    {
      id: 'tier-1',
      level: 'Stage 1',
      title: 'Fundamentals (0 → Junior)',
      shortTitle: '1. Fundamentals',
      color: '#10b981',
      badgeBg: 'rgba(16, 185, 129, 0.14)',
      description: 'What Git is, setup & config, Working Tree → Staging → Commit lifecycle, .gitignore patterns, and history inspection.',
      lessons: [
        {
          id: '1-1',
          title: 'What is Git and why does every developer need it?',
          duration: '9 min',
          lead: 'Git is a Distributed Version Control System (DVCS) that acts like a time machine for your codebase and lets teams work in parallel safely.',
          sections: [
            {
              heading: 'The real problem: why ZIP archives fail',
              text: `Imagine 4 developers building an e-commerce app: payments, cart, UI, and API. Sharing <span class="inline-code">project_final_v3_REAL.zip</span> breaks down within days:`,
              bullets: [
                '<strong>Who changed what?</strong> When a bug appears, there is no reliable audit trail.',
                '<strong>Overwriting teammates:</strong> Two people editing the same file will overwrite each other’s work.',
                '<strong>No instant rollback:</strong> Returning to yesterday’s stable state takes painful manual diffing.',
                '<strong>Fear of experimenting:</strong> Testing a bold idea forces you to duplicate the entire project folder.'
              ],
              callout: {
                type: 'scenario',
                title: 'Real-world scenario',
                body: 'A production service crashes on Friday evening. With Git, the team inspects recent changes via <code>git log</code> in 10 seconds and safely reverts the offending commit with <code>git revert</code> in under a minute.'
              }
            },
            {
              heading: 'How Git works: the Snapshot model',
              text: `Older VCS tools stored line-by-line deltas. <strong>Git</strong> stores a full <em>snapshot</em> of your project at every commit, deduplicating unchanged files via links.`,
              image: {
                src: 'assets/git-three-zones.jpg',
                alt: 'Git 4 workflow zones: Working Directory, Staging Area, Local Repository, Remote GitHub',
                caption: 'Fig. 1. Complete Git workflow map from your local machine to GitHub/GitLab.'
              },
              bullets: [
                '<strong>Distributed:</strong> Every developer has 100% of the repository history locally.',
                '<strong>Fast & offline-first:</strong> Commits, branches, diffs, and logs run in milliseconds without internet.',
                '<strong>Cryptographic integrity:</strong> Every file and commit is checksummed with SHA-1/SHA-256.'
              ]
            },
            {
              heading: 'Git vs GitHub / GitLab / Bitbucket',
              table: {
                headers: ['Feature', 'Git', 'GitHub / GitLab / Bitbucket'],
                rows: [
                  ['What is it?', 'Local CLI version control system', 'Cloud platform for hosting Git repositories'],
                  ['Internet required?', 'No, works 100% offline', 'Yes, for push/pull/Pull Requests'],
                  ['Core purpose', 'History, branching, merging, rollbacks', 'Team collaboration, Code Review, Issues, CI/CD'],
                  ['Cost', 'Free & open-source', 'Core features free']
                ]
              },
              callout: {
                type: 'tip',
                title: 'Simple mental model',
                body: '<strong>Git</strong> is the camera (takes snapshots locally). <strong>GitHub</strong> is Google Photos (stores and shares snapshots with your team).'
              }
            }
          ],
          quiz: {
            question: 'Which statement accurately describes the difference between Git and GitHub?',
            options: [
              'Git requires internet while GitHub works offline',
              'Git is a local version control system, while GitHub is a cloud hosting and collaboration platform',
              'They are two names for the same CLI tool',
              'GitHub only runs on Windows'
            ],
            correct: 1,
            explanation: 'Git runs locally on your machine; GitHub/GitLab host repositories remotely for Pull Requests and CI/CD.'
          }
        },
        {
          id: '1-2',
          title: 'Setup, git config, SSH keys & .gitignore',
          duration: '12 min',
          lead: 'Clean initial configuration saves hours. Set up scoped configs, productivity aliases, ed25519 SSH keys, and bulletproof .gitignore rules.',
          sections: [
            {
              heading: '3 Configuration Scopes',
              bullets: [
                '<span class="inline-code">--system</span> — machine-wide for all users.',
                '<span class="inline-code">--global</span> — your user across all repos (<span class="inline-code">~/.gitconfig</span>).',
                '<span class="inline-code">--local</span> — current repository only (<span class="inline-code">.git/config</span>), ideal for separating work and personal emails.'
              ],
              codes: [
                {
                  lang: 'bash',
                  title: '1. Essential global setup',
                  content: `git --version
git config --global user.name "Ali Valiyev"
git config --global user.email "ali@personal.uz"
git config --global init.defaultBranch main
git config --global core.editor "code --wait"
git config --global pull.rebase false`,
                  output: `git version 2.45.0`
                },
                {
                  lang: 'bash',
                  title: '2. Local work email & Senior aliases',
                  content: `git config --local user.email "ali@company.uz"
git config --global alias.st "status -sb"
git config --global alias.lg "log --oneline --graph --decorate --all"
git config --global alias.unstage "restore --staged"
git config --list --show-origin`,
                  output: `file:C:/Users/ali/.gitconfig  alias.lg=log --oneline --graph --decorate --all`
                }
              ]
            },
            {
              heading: 'Passwordless SSH authentication (ed25519)',
              steps: [
                'Generate a key pair with <span class="inline-code">ssh-keygen</span>.',
                'Add the <strong>public</strong> key (<span class="inline-code">.pub</span>) in GitHub → Settings → SSH keys. Never share your <strong>private</strong> key!',
                'Verify with <span class="inline-code">ssh -T git@github.com</span>.'
              ],
              code: {
                lang: 'bash',
                title: 'Create and test SSH key',
                content: `ssh-keygen -t ed25519 -C "ali@example.com"
cat ~/.ssh/id_ed25519.pub
ssh -T git@github.com`,
                output: `Hi alivaliyev! You've successfully authenticated, but GitHub does not provide shell access.`
              }
            },
            {
              heading: '.gitignore patterns & exceptions',
              codes: [
                {
                  lang: 'gitignore',
                  title: 'Production .gitignore example',
                  content: `node_modules/
.venv/
.env
.env.*
!.env.example
*.pem
dist/
**/*.log
.DS_Store`
                },
                {
                  lang: 'bash',
                  title: 'Debug rules & untrack committed secrets',
                  content: `git check-ignore -v .env
git rm --cached .env
git commit -m "chore: untrack .env"`,
                  output: `.gitignore:3:.env    .env`
                }
              ],
              callout: {
                type: 'warn',
                title: 'Common pitfall!',
                body: 'Adding an already-tracked file to <code>.gitignore</code> does not untrack it. Run <code>git rm --cached &lt;file&gt;</code> first.'
              }
            }
          ],
          quiz: {
            question: 'What does "!.env.example" mean inside .gitignore?',
            options: [
              'Force delete .env.example',
              'Negation exception: allow .env.example to be tracked by Git despite ".env.*"',
              'Windows-only syntax',
              'It is invalid syntax'
            ],
            correct: 1,
            explanation: 'The "!" prefix negates a prior ignore pattern so .env.example can be committed as a safe template.'
          }
        },
        {
          id: '1-3',
          title: 'The 3 Zones: Working Tree, Staging & Repository',
          duration: '12 min',
          lead: 'Mastering Git starts with understanding how changes flow between the Working Directory, Staging Area, and Local Repository.',
          sections: [
            {
              heading: 'Why does the Staging Area (Index) exist?',
              text: `Running <span class="inline-code">git add .</span> blindly mixes unrelated edits into one messy commit. The <strong>Staging Area</strong> lets you craft clean, atomic commits.`,
              image: {
                src: 'assets/git-three-zones.jpg',
                alt: 'Working Directory, Staging Area, Local Repository, Remote',
                caption: 'Fig. 2. git add moves edits to Staging; git commit records a snapshot in Local Repository.'
              },
              bullets: [
                '<strong>Working Directory:</strong> Files currently on disk.',
                '<strong>Staging Area (Index):</strong> <span class="inline-code">.git/index</span> holding exact changes for the next commit.',
                '<strong>Local Repository:</strong> Permanent commit history (<span class="inline-code">.git/objects</span>).'
              ]
            },
            {
              heading: 'Atomic commits with git add -p',
              codes: [
                {
                  lang: 'bash',
                  title: 'Daily workflow',
                  content: `git init
git status -s
git add index.html styles.css
git commit -m "feat: initial layout"`,
                  output: `[main (root-commit) a1b2c3d] feat: initial layout`
                },
                {
                  lang: 'bash',
                  title: 'Stage individual hunks inside a file',
                  content: `git add -p app.js
git commit -m "fix: login validation"
git add app.js
git commit -m "feat: header component"`
                }
              ]
            },
            {
              heading: 'Inspect before committing with git diff',
              code: {
                lang: 'bash',
                title: 'Essential diff commands',
                content: `git diff            # Unstaged changes
git diff --staged   # Staged changes ready to commit
git diff --stat     # Short file summary`
              },
              callout: {
                type: 'tip',
                title: 'Senior habit',
                body: 'Always run <code>git diff --staged</code> before committing to catch stray <code>console.log()</code> calls or secrets.'
              }
            }
          ],
          quiz: {
            question: 'Which command lets you stage only specific hunks of changes within a single file?',
            options: ['git add .', 'git add -p <file>', 'git commit --split', 'git diff --force'],
            correct: 1,
            explanation: 'git add -p (patch mode) walks through each hunk interactively so you can split commits cleanly.'
          }
        },
        {
          id: '1-4',
          title: 'Inspecting History: log, show, blame, rm, mv',
          duration: '10 min',
          lead: 'Find who wrote any line, when a bug was introduced, and search across 5,000+ commits in seconds.',
          sections: [
            {
              heading: 'Power searching with git log',
              codes: [
                {
                  lang: 'bash',
                  title: 'Graphs and filters',
                  content: `git log --oneline --graph --decorate --all
git log -n 5 --oneline
git log --since="2 weeks ago" --author="Ali" --oneline
git log --follow -p src/auth.js`,
                  output: `*   f9e1a2b (HEAD -> main) Merge branch 'feat/login'\n|\\ \n| * 4c8d2a1 feat: JWT refresh`
                },
                {
                  lang: 'bash',
                  title: 'Pickaxe & function-level search',
                  content: `git log -S "STRIPE_KEY" --oneline
git log --grep="hotfix" --oneline
git log -L :calculateTotal:src/cart.js`
                }
              ]
            },
            {
              heading: 'git show, git blame & git mv',
              code: {
                lang: 'bash',
                title: 'Inspecting commits and lines',
                content: `git show 4c8d2a1
git blame -w -L 10,25 src/auth.js
git mv old-utils.js helpers.js`
              },
              callout: {
                type: 'tip',
                title: 'Use git blame for context, not blame',
                body: 'Senior engineers use <code>git blame</code> to understand why a line exists and who to ask for domain context.'
              }
            }
          ],
          quiz: {
            question: 'Which command finds commits that added or removed occurrences of "JWT_SECRET"?',
            options: ['git log -S "JWT_SECRET"', 'git status --find', 'git blame "JWT_SECRET"', 'git grep -n'],
            correct: 0,
            explanation: 'git log -S "<text>" (pickaxe search) finds commits where the count of that string changed.'
          }
        }
      ]
    },
    {
      id: 'tier-2',
      level: 'Stage 2',
      title: 'Branching & Team Collaboration',
      shortTitle: '2. Branch & Remote',
      color: '#38bdf8',
      badgeBg: 'rgba(56, 189, 248, 0.14)',
      description: 'Branch pointers, merge strategies, fearless conflict resolution, and remote workflows.',
      lessons: [
        {
          id: '2-1',
          title: 'What is a Branch? Pointers, HEAD, branch & switch',
          duration: '10 min',
          lead: 'Creating a branch takes 1 millisecond because it is just a 41-byte pointer file, not a folder copy.',
          sections: [
            {
              heading: 'How branches and HEAD work',
              text: `<span class="inline-code">.git/refs/heads/&lt;name&gt;</span> simply stores a 40-character commit SHA. <strong>HEAD</strong> points to your active branch.`,
              diagram: 'branch-pointer',
              callout: {
                type: 'deep',
                title: 'Verify it yourself',
                body: 'Run <code>cat .git/refs/heads/main</code> in any repo — it is just a plain commit hash.'
              }
            },
            {
              heading: 'Modern git switch & naming conventions',
              code: {
                lang: 'bash',
                title: 'Branch operations',
                content: `git branch -avv
git switch -c feat/payment-uzcard
git switch -            # Jump back to previous branch
git branch -d feat/payment-uzcard`,
                output: `Switched to a new branch 'feat/payment-uzcard'`
              },
              table: {
                headers: ['Prefix', 'Purpose', 'Example'],
                rows: [
                  ['feat/', 'New feature', 'feat/user-profile'],
                  ['fix/', 'Bug fix', 'fix/cart-discount'],
                  ['hotfix/', 'Urgent production fix', 'hotfix/payment-500'],
                  ['chore/', 'Dependencies, configs, CI', 'chore/upgrade-node']
                ]
              }
            }
          ],
          quiz: {
            question: 'Technically, what is a branch in Git?',
            options: [
              'A full copy of the project directory',
              'A lightweight pointer/ref to a specific commit',
              'A ZIP archive on GitHub',
              'A separate table of modified files'
            ],
            correct: 1,
            explanation: 'A branch is simply a file in .git/refs/heads/ containing the target commit hash.'
          }
        },
        {
          id: '2-2',
          title: 'Merge Types: Fast-Forward, 3-Way & Squash',
          duration: '11 min',
          lead: 'Your merge strategy determines how clean and readable your main branch history stays.',
          sections: [
            {
              heading: '3 core merge strategies',
              diagram: 'merge-types',
              table: {
                headers: ['Strategy', 'When it happens', 'Benefit', 'Command'],
                rows: [
                  ['Fast-Forward', 'No new commits on main', 'Simple linear history', 'git merge feat'],
                  ['3-Way Merge', 'Both branches diverged', 'Preserves explicit feature grouping', 'git merge --no-ff feat'],
                  ['Squash Merge', 'Combines all feature commits into 1', '1 feature = 1 clean commit on main', 'git merge --squash feat']
                ]
              },
              codes: [
                {
                  lang: 'bash',
                  title: 'Explicit merge commit (--no-ff)',
                  content: `git switch main
git merge --no-ff feat/payment -m "Merge feat/payment"`
                },
                {
                  lang: 'bash',
                  title: 'Squash Merge',
                  content: `git switch main
git merge --squash feat/dark-mode
git commit -m "feat(ui): dark mode support"`
                }
              ]
            }
          ],
          quiz: {
            question: 'Which command combines 10 small feature commits into a single clean commit on main?',
            options: ['git merge --fast feat', 'git merge --squash feat', 'git merge --abort feat', 'git rebase --hard feat'],
            correct: 1,
            explanation: 'git merge --squash stages all feature changes so you can create one clean commit.'
          }
        },
        {
          id: '2-3',
          title: 'Merge Conflicts — calm resolution strategy',
          duration: '12 min',
          lead: 'A conflict is not an error — it is Git asking a human to decide which overlapping change to keep.',
          sections: [
            {
              heading: 'Conflict markers & zdiff3',
              codes: [
                {
                  lang: 'text',
                  title: 'Standard conflict markers',
                  content: `<<<<<<< HEAD (your branch)
const API_TIMEOUT = 5000;
=======
const API_TIMEOUT = 15000;
>>>>>>> feat/slow-network`
                },
                {
                  lang: 'bash',
                  title: 'Enable zdiff3 to also see the common ancestor!',
                  content: `git config --global merge.conflictstyle zdiff3`
                }
              ]
            },
            {
              heading: 'Step-by-step resolution',
              steps: [
                'Run <span class="inline-code">git status</span> to list conflicted files.',
                'Edit each file, keep the right logic, and remove <span class="inline-code">&lt;&lt;&lt;</span>, <span class="inline-code">===</span>, <span class="inline-code">&gt;&gt;&gt;</span> markers.',
                'Run tests, then <span class="inline-code">git add</span> and <span class="inline-code">git commit</span>.'
              ],
              code: {
                lang: 'bash',
                title: 'Inspect & abort if needed',
                content: `git diff --name-only --diff-filter=U
git merge --abort`
              }
            }
          ],
          quiz: {
            question: 'How do you completely cancel a conflicted merge and restore your pre-merge state?',
            options: ['git reset --soft HEAD', 'git merge --abort', 'git branch -D HEAD', 'git stash clear'],
            correct: 1,
            explanation: 'git merge --abort safely cancels the merge and restores files.'
          }
        },
        {
          id: '2-4',
          title: 'Remote Repositories: clone, fetch, pull, push',
          duration: '12 min',
          lead: 'Know the difference between fetch and pull, upstream tracking, and safe --force-with-lease.',
          sections: [
            {
              heading: 'fetch vs pull',
              diagram: 'fetch-vs-pull',
              text: `<span class="inline-code">git fetch</span> downloads remote updates without touching your working files. <span class="inline-code">git pull</span> runs <span class="inline-code">fetch + merge</span> (or <span class="inline-code">rebase</span>).`,
              code: {
                lang: 'bash',
                title: 'Safe team workflow',
                content: `git fetch origin --prune
git log HEAD..origin/main --oneline
git pull --rebase origin main
git push -u origin feat/payment
git push --force-with-lease origin feat/payment`
              },
              callout: {
                type: 'danger',
                title: 'Safety rule',
                body: 'Never run <code>git push --force</code> on shared <code>main</code>/<code>develop</code>. On personal rebased branches, always use <code>--force-with-lease</code>.'
              }
            }
          ],
          quiz: {
            question: 'Why is git push --force-with-lease safer than --force?',
            options: [
              'It runs faster',
              'It aborts if someone else pushed new commits to the remote branch since your last fetch',
              'It pushes .gitignore too',
              'It skips SSH authentication'
            ],
            correct: 1,
            explanation: '--force-with-lease checks that the remote ref matches your last fetched state, protecting teammates’ commits.'
          }
        }
      ]
    },
    {
      id: 'tier-3',
      level: 'Stage 3',
      title: 'Power Tools (Middle)',
      shortTitle: '3. Middle Tools',
      color: '#6366f1',
      badgeBg: 'rgba(99, 102, 241, 0.14)',
      description: 'Stash stack, reset vs revert, interactive rebase, cherry-pick, and Semantic Versioning.',
      lessons: [
        {
          id: '3-1',
          title: 'git stash — safely shelving unfinished work',
          duration: '9 min',
          lead: 'Need to switch branches for an urgent hotfix while your current code is half-baked? Stash it cleanly.',
          sections: [
            {
              heading: 'LIFO Stack & essential commands',
              diagram: 'stash-stack',
              code: {
                lang: 'bash',
                title: 'Complete stash reference',
                content: `git stash push -u -m "wip: avatar validation"   # -u includes untracked files!
git stash list
git stash show -p stash@{0}
git stash pop                                   # Apply & remove from stack
git stash apply stash@{0}                       # Apply & keep in stack
git stash branch feat/avatar stash@{0}`
              }
            }
          ],
          quiz: {
            question: 'Which flag includes newly created (untracked) files in git stash?',
            options: ['-a', '-u (--include-untracked)', '-f', '-r'],
            correct: 1,
            explanation: 'By default git stash skips untracked files; -u includes them.'
          }
        },
        {
          id: '3-2',
          title: 'The Art of Undoing: restore, reset & revert',
          duration: '13 min',
          lead: 'A classic interview topic: when to use reset (--soft, --mixed, --hard) vs revert.',
          sections: [
            {
              heading: 'Visual comparison',
              image: {
                src: 'assets/git-reset-revert.jpg',
                alt: 'Comparison of git reset --soft, --mixed, --hard and git revert',
                caption: 'Fig. 3. Three reset modes vs team-safe git revert.'
              },
              codes: [
                {
                  lang: 'bash',
                  title: 'restore & reset (local only)',
                  content: `git restore app.js
git restore --staged app.js
git reset --soft HEAD~2`
                },
                {
                  lang: 'bash',
                  title: 'revert (for pushed commits)',
                  content: `git revert a1b2c3d
git push origin main`
                }
              ],
              callout: {
                type: 'danger',
                title: 'Golden Rule',
                body: 'Commit is <strong>local only</strong> → <code>reset</code> is fine. Commit is <strong>pushed to a shared branch</strong> → use <code>revert</code>!'
              }
            }
          ],
          quiz: {
            question: 'A buggy commit was already pushed to shared main. What is the safest fix?',
            options: [
              'git reset --hard HEAD~1 and git push --force',
              'git revert <commit-hash> and git push',
              'Delete it with git rebase -i',
              'Create a brand new repo'
            ],
            correct: 1,
            explanation: 'git revert preserves history and creates a new inverse commit safely.'
          }
        },
        {
          id: '3-3',
          title: 'git rebase & Interactive Rebase (-i)',
          duration: '14 min',
          lead: 'Keep a crisp, linear commit history with rebase and interactive commit cleanup.',
          sections: [
            {
              heading: 'git merge vs git rebase',
              image: {
                src: 'assets/git-merge-rebase.jpg',
                alt: 'Visual comparison of git merge and git rebase',
                caption: 'Fig. 4. Merge joins histories with a merge commit; Rebase replays commits linearly onto main.'
              },
              codes: [
                {
                  lang: 'bash',
                  title: 'Update branch via rebase',
                  content: `git fetch origin
git switch feat/profile
git rebase origin/main`
                },
                {
                  lang: 'bash',
                  title: 'Clean up last 4 commits before PR',
                  content: `git rebase -i HEAD~4`,
                  output: `pick 1a2b3c4 feat: profile layout\nfixup 5d6e7f8 wip typo\nreword 9a0b1c2 fix api\ndrop 2c3d4e5 debug log`
                }
              ]
            }
          ],
          quiz: {
            question: 'In git rebase -i, which command melds a commit into the previous one and discards its commit message?',
            options: ['drop', 'fixup', 'reword', 'pick'],
            correct: 1,
            explanation: 'fixup combines changes with the previous commit and discards the second commit’s message.'
          }
        },
        {
          id: '3-4',
          title: 'cherry-pick, tags & Semantic Versioning (SemVer)',
          duration: '10 min',
          lead: 'Copy a single commit across branches and tag releases using SemVer.',
          sections: [
            {
              heading: 'git cherry-pick & annotated tags',
              diagram: 'cherry-pick',
              code: {
                lang: 'bash',
                title: 'cherry-pick & release tags',
                content: `git switch main
git cherry-pick 7f8e9d0
git tag -a v1.4.0 -m "Release v1.4.0"
git push origin v1.4.0`
              }
            }
          ],
          quiz: {
            question: 'Under SemVer, adding a backward-compatible feature to v1.2.3 bumps the version to:',
            options: ['v2.0.0', 'v1.3.0', 'v1.2.4', 'v1.2.3-beta'],
            correct: 1,
            explanation: 'Backward-compatible features increment MINOR and reset PATCH to 0: v1.3.0.'
          }
        }
      ]
    },
    {
      id: 'tier-4',
      level: 'Stage 4',
      title: 'Git Internals',
      shortTitle: '4. Internals',
      color: '#f59e0b',
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      description: 'Object model (blob, tree, commit, tag), Detached HEAD, reflog recovery, and bisect binary search.',
      lessons: [
        {
          id: '4-1',
          title: 'The .git Folder & Git Object Model',
          duration: '12 min',
          lead: 'Under the hood, Git is a content-addressable filesystem built on 4 simple object types.',
          sections: [
            {
              heading: 'The 4 Git Objects',
              image: {
                src: 'assets/git-object-model.jpg',
                alt: 'Git Object Model: HEAD, branch, commit, tree, blob, annotated tag',
                caption: 'Fig. 5. Git internal object graph: HEAD → main → commit → tree → blob.'
              },
              code: {
                lang: 'bash',
                title: 'Inspect objects with plumbing commands',
                content: `git cat-file -t HEAD
git cat-file -p HEAD
git ls-tree HEAD`
              }
            }
          ],
          quiz: {
            question: 'Which Git object stores filenames and directory structure?',
            options: ['blob', 'tree', 'commit message', '.gitignore'],
            correct: 1,
            explanation: 'blob stores only file contents; filenames, modes, and folder hierarchy live in tree objects.'
          }
        },
        {
          id: '4-2',
          title: 'HEAD, refs & Detached HEAD State',
          duration: '9 min',
          lead: 'Detached HEAD simply means HEAD points directly to a commit hash instead of a branch ref.',
          sections: [
            {
              heading: 'Working safely in Detached HEAD',
              code: {
                lang: 'bash',
                title: 'Save commits or return to main',
                content: `cat .git/HEAD
git switch -c saved-experiment
git switch main`
              }
            }
          ],
          quiz: {
            question: 'How do you keep commits made while in a Detached HEAD state?',
            options: [
              'Create a new branch: git switch -c <name>',
              'Re-run git init',
              'Run git push --force',
              'Delete and rewrite the files'
            ],
            correct: 0,
            explanation: 'Creating a branch gives those commits a named ref so garbage collection won’t prune them.'
          }
        },
        {
          id: '4-3',
          title: 'reflog — rescuing lost commits & branches',
          duration: '11 min',
          lead: 'Accidentally ran git reset --hard or git branch -D? Almost any committed work can be recovered via reflog.',
          sections: [
            {
              heading: 'Recovering with git reflog',
              code: {
                lang: 'bash',
                title: 'Find & restore',
                content: `git reflog
git switch -c recovery-branch HEAD@{2}
git branch feat/lost 4c8d2a1`
              }
            }
          ],
          quiz: {
            question: 'Which command do you run first to recover an accidentally deleted branch (git branch -D)?',
            options: ['git status', 'git reflog', 'git blame', 'git clean -fd'],
            correct: 1,
            explanation: 'git reflog records local HEAD movements and reveals the commit hash of the deleted branch.'
          }
        },
        {
          id: '4-4',
          title: 'git bisect — finding bugs with binary search',
          duration: '10 min',
          lead: 'Pinpoint the exact commit that broke your code among 1,000+ commits in ~10 steps O(log n).',
          sections: [
            {
              heading: 'Manual & automated bisect',
              diagram: 'bisect-search',
              code: {
                lang: 'bash',
                title: 'Automated test bisect',
                content: `git bisect start HEAD v1.2.0
git bisect run npm test
git bisect reset`
              }
            }
          ],
          quiz: {
            question: 'Roughly how many steps does git bisect need to find a bug across 1,024 commits?',
            options: ['512 steps', '102 steps', '10 steps (log2(1024))', '1,024 steps'],
            correct: 2,
            explanation: 'Binary search halves the range each step: log2(1024) = 10.'
          }
        }
      ]
    },
    {
      id: 'tier-5',
      level: 'Stage 5',
      title: 'Senior Level & Best Practices',
      shortTitle: '5. Senior & Scale',
      color: '#f05032',
      badgeBg: 'rgba(240, 80, 50, 0.14)',
      description: 'Workflow architecture, PR culture, Conventional Commits, Git Hooks, and scaling monorepos.',
      lessons: [
        {
          id: '5-1',
          title: 'Workflow Strategies: GitFlow vs GitHub Flow vs Trunk-Based',
          duration: '12 min',
          lead: 'Senior engineers match the branching model to team size, release cadence, and CI/CD maturity.',
          sections: [
            {
              heading: 'Comparing the 3 workflows',
              image: {
                src: 'assets/git-workflows.jpg',
                alt: 'GitFlow vs GitHub Flow vs Trunk-Based Development',
                caption: 'Fig. 6. Choosing the right Git workflow for your team and deployment cadence.'
              },
              table: {
                headers: ['Strategy', 'Branches', 'Best suited for', 'Trade-offs'],
                rows: [
                  ['GitFlow', 'main, develop, release/*, hotfix/*', 'Versioned releases (mobile, enterprise)', 'Heavyweight, merge conflicts'],
                  ['GitHub Flow', 'main + short feature/*', 'Web SaaS, startups', 'Harder to maintain parallel versions'],
                  ['Trunk-Based Dev', 'Frequent merges to main', 'High-velocity CI/CD teams', 'Needs strong tests & Feature Flags']
                ]
              }
            }
          ],
          quiz: {
            question: 'Which strategy fits a modern CI/CD team deploying 10+ times per day?',
            options: ['Heavy GitFlow', 'Trunk-Based Development (or GitHub Flow) + Feature Flags', 'No Git', 'Permanent personal branches'],
            correct: 1,
            explanation: 'Trunk-Based Development with short-lived branches and Feature Flags minimizes merge conflicts.'
          }
        },
        {
          id: '5-2',
          title: 'Pull Request Culture & Conventional Commits',
          duration: '10 min',
          lead: 'Clear commit messages and small, focused PRs double team review velocity.',
          sections: [
            {
              heading: 'Conventional Commits specification',
              code: {
                lang: 'text',
                title: 'Format: <type>(<scope>): <short description>',
                content: `feat(auth): add Google OAuth2 login
fix(cart): prevent NaN when discount is 0%
perf(api): add Redis cache for product catalog
refactor(ui): migrate Button to Tailwind variants`
              }
            }
          ],
          quiz: {
            question: 'Which commit message follows Conventional Commits?',
            options: ['updated files', 'fix bug please', 'fix(auth): redirect on expired token', 'FINAL_v3'],
            correct: 2,
            explanation: 'type(scope): description clearly states the change type and affected module.'
          }
        },
        {
          id: '5-3',
          title: 'Git Hooks (pre-commit, commit-msg) & Automation',
          duration: '10 min',
          lead: 'Catch lint errors, formatting issues, and leaked secrets locally before they reach CI.',
          sections: [
            {
              heading: 'Useful hooks & team sharing',
              code: {
                lang: 'bash',
                title: '.git/hooks/pre-commit & core.hooksPath',
                content: `#!/bin/sh
npm run lint || exit 1
git config core.hooksPath .githooks`
              }
            }
          ],
          quiz: {
            question: 'Why are scripts inside .git/hooks not automatically shared on git push?',
            options: [
              'They are too large',
              'The .git directory itself is not tracked or pushed',
              'GitHub blocks them',
              'They only run on Windows'
            ],
            correct: 1,
            explanation: '.git is local configuration; teams use Husky or .githooks + core.hooksPath to share hooks.'
          }
        },
        {
          id: '5-4',
          title: 'Scaling: worktree, sparse-checkout, rebase --onto',
          duration: '13 min',
          lead: 'Senior Git techniques for large monorepos, parallel hotfixes, and commit signing.',
          sections: [
            {
              heading: 'git worktree & SSH commit signing',
              code: {
                lang: 'bash',
                title: 'Senior commands',
                content: `git worktree add ../my-app-hotfix hotfix/urgent
git rebase --onto main old-feature my-subfeature
git clone --filter=blob:none --sparse git@github.com:org/monorepo.git
git config --global gpg.format ssh
git config --global commit.gpgsign true`
              }
            }
          ],
          quiz: {
            question: 'Which command lets you check out a second branch in a separate folder without stashing?',
            options: ['git worktree add', 'git submodule init', 'git stash branch', 'git bisect start'],
            correct: 0,
            explanation: 'git worktree creates an extra working directory sharing the same .git database.'
          }
        }
      ]
    },
    {
      id: 'tier-6',
      level: 'Stage 6',
      title: 'CI/CD & Project Management',
      shortTitle: '6. CI/CD & Roadmap',
      color: '#14b8a6',
      badgeBg: 'rgba(20, 184, 166, 0.14)',
      description: 'Continuous Integration/Delivery/Deployment, GitHub Actions YAML, 0-to-Production project management roadmap, DevSecOps, and monitoring.',
      lessons: [
        {
          id: '6-1',
          title: 'What is CI/CD? Integration, Delivery & Deployment',
          duration: '10 min',
          lead: 'CI/CD automates the path from git push to testing, building, and safely shipping to production.',
          sections: [
            {
              heading: 'Modern CI/CD Pipeline Flow',
              diagram: 'cicd-pipeline',
              table: {
                headers: ['Stage', 'Full Name', 'Core Responsibility'],
                rows: [
                  ['CI', 'Continuous Integration', 'Automated lint, type-check, tests, and build on every push/PR'],
                  ['CD (1)', 'Continuous Delivery', 'Auto-deploy to staging; human approval for production'],
                  ['CD (2)', 'Continuous Deployment', 'Green pipelines ship straight to production automatically']
                ]
              }
            }
          ],
          quiz: {
            question: 'What is the main difference between Continuous Delivery and Continuous Deployment?',
            options: [
              'Continuous Delivery skips tests',
              'Delivery requires human approval for production while Deployment ships automatically',
              'Deployment only runs locally',
              'There is no difference'
            ],
            correct: 1,
            explanation: 'Continuous Delivery keeps staging release-ready for approval; Continuous Deployment pushes directly to production.'
          }
        },
        {
          id: '6-2',
          title: 'GitHub Actions: Real ci-cd.yml Pipeline',
          duration: '12 min',
          lead: 'A single YAML file validates every Pull Request and deploys main to production safely.',
          sections: [
            {
              heading: 'Sample .github/workflows/ci-cd.yml',
              code: {
                lang: 'yaml',
                title: '.github/workflows/ci-cd.yml',
                content: `name: CI/CD Pipeline
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'npm' }
      - run: npm ci && npm run lint && npm test && npm run build
  deploy:
    needs: ci
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying to production..."`
              },
              callout: {
                type: 'danger',
                title: 'Secrets hygiene',
                body: 'Never hardcode passwords or API keys in YAML — store them only in <strong>GitHub Secrets</strong>.'
              }
            }
          ],
          quiz: {
            question: 'Which GitHub Actions key ensures the deploy job waits until the ci job succeeds?',
            options: ['after: ci', 'needs: ci', 'wait: ci', 'depends: ci'],
            correct: 1,
            explanation: 'needs: ci prevents deploy from starting until ci passes.'
          }
        },
        {
          id: '6-3',
          title: '0-to-Production Project Management Roadmap',
          duration: '13 min',
          lead: 'A 7-stage end-to-end roadmap for managing any software project cleanly from idea to production.',
          sections: [
            {
              heading: '7 Stages of the Project Lifecycle',
              diagram: 'project-roadmap',
              steps: [
                '<strong>Plan & Repo:</strong> Issues/Projects, README, <code>.gitignore</code>, <code>.env.example</code>.',
                '<strong>Local Quality:</strong> linter, formatter, Husky/pre-commit hooks, and Conventional Commits.',
                '<strong>Branch & PR:</strong> GitHub Flow / Trunk-Based + Branch Protection on <code>main</code>.',
                '<strong>CI Pipeline:</strong> lint → test → build with caching (2–5 min).',
                '<strong>CD & Environments:</strong> Docker + separate <code>dev → staging → production</code>.',
                '<strong>DevSecOps:</strong> secret scanning (<code>gitleaks</code>), Dependabot, least privilege.',
                '<strong>Monitoring & Rollback:</strong> Sentry, <code>/health</code>, logs, and fast rollback.'
              ]
            }
          ],
          quiz: {
            question: 'Which Branch Protection rule matters most for main?',
            options: [
              'Allow force pushes by everyone',
              'Require Code Review approval and green CI checks before merging',
              'Disable tests',
              'Store secrets in README'
            ],
            correct: 1,
            explanation: 'Branch protection prevents broken or unreviewed code from entering main.'
          }
        },
        {
          id: '6-4',
          title: 'DevSecOps, Monitoring, Logging & Fast Rollback',
          duration: '10 min',
          lead: 'Deploying is only the beginning. Production stability relies on security scanning, alerts, and tested rollbacks.',
          sections: [
            {
              heading: 'Production Stability Checklist',
              bullets: [
                '<strong>Secret scanning:</strong> <code>gitleaks</code> / GitHub Secret Scanning.',
                '<strong>Dependency updates:</strong> Dependabot or Renovate.',
                '<strong>Errors & metrics:</strong> Sentry, <code>/health</code>, Prometheus + Grafana.',
                '<strong>Rollback:</strong> revert to previous stable Docker image or <code>git revert</code> in 1–2 minutes.'
              ]
            }
          ],
          quiz: {
            question: 'What is the safest and fastest way to recover from a broken production release?',
            options: [
              'Edit files manually on the server',
              'Roll back to the previous stable image or run git revert',
              'Delete Git history',
              'Wait until the next planned sprint'
            ],
            correct: 1,
            explanation: 'A tested rollback restores service in 1–2 minutes.'
          }
        },
        {
          id: '6-5',
          title: 'Case Study: 0 to Production & Hotfix (10 Steps)',
          duration: '18 min',
          lead: 'Complete step-by-step lifecycle of a real project (shop-api): from mkdir and git init through PR, Docker, CI/CD, v1.0.0 release, rollback, and hotfix v1.0.1.',
          sections: [
            {
              heading: 'Steps 1–3: Repo Setup, Branch Protection & Feature Branch',
              codes: [
                {
                  lang: 'bash',
                  title: 'Step 1: Initialize repo and push first commit',
                  content: `mkdir shop-api && cd shop-api
git init -b main && npm init -y
printf "node_modules/\n.env\ndist/\n*.log\n" > .gitignore
printf "PORT=3000\nDATABASE_URL=postgres://user:pass@localhost:5432/shop\n" > .env.example
git add . && git commit -m "chore: initial project setup"
git remote add origin git@github.com:org/shop-api.git
git push -u origin main`
                },
                {
                  lang: 'bash',
                  title: 'Steps 2–3: Protect main, open Issue #1 & branch out',
                  content: `# GitHub Settings → Branches: protect main (PR + CI checks + no force push)
git switch -c feat/products-api`
                }
              ]
            },
            {
              heading: 'Steps 4–5: Local Checks, Commit & Pull Request',
              code: {
                lang: 'bash',
                title: 'Lint, test, inspect diff & open PR',
                content: `npm run lint && npm test
git add src/products.js tests/products.test.js
git diff --staged --stat
git commit -m "feat(products): add GET /api/products endpoint"
git push -u origin feat/products-api
gh pr create --title "feat(products): GET /api/products" --body "Closes #1"`
              }
            },
            {
              heading: 'Steps 6–8: Docker, CI/CD, Squash Merge & v1.0.0 Tag',
              codes: [
                {
                  lang: 'dockerfile',
                  title: 'Step 6: Dockerfile',
                  content: `FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "src/index.js"]`
                },
                {
                  lang: 'bash',
                  title: 'Steps 7–8: After green CI & Squash Merge, tag v1.0.0',
                  content: `git switch main && git pull --rebase origin main
git tag -a v1.0.0 -m "Release v1.0.0: Products API"
git push origin v1.0.0`
                }
              ]
            },
            {
              heading: 'Steps 9–10: Production Bug — Rollback, Hotfix & v1.0.1',
              codes: [
                {
                  lang: 'bash',
                  title: 'Step 9: Fast rollback (1 minute)',
                  content: `git revert HEAD --no-edit
git push origin main`
                },
                {
                  lang: 'bash',
                  title: 'Step 10: Hotfix + regression test + v1.0.1 + cleanup',
                  content: `git switch -c hotfix/price-null-check
npm test && git add .
git commit -m "fix(products): handle null price"
git push -u origin hotfix/price-null-check
# After PR → CI → Merge:
git switch main && git pull --rebase origin main
git tag -a v1.0.1 -m "Hotfix v1.0.1" && git push origin v1.0.1
git branch -d feat/products-api hotfix/price-null-check`
                }
              ],
              callout: {
                type: 'tip',
                title: 'Full lifecycle in one chain',
                body: '<code>Issue → Branch → Tests → Commit → PR → Review → CI → Merge → CD → v1.0.0 → Monitor → Revert/Hotfix → v1.0.1 → Cleanup</code>'
              }
            }
          ],
          quiz: {
            question: 'Along with the hotfix code in step 10, what MUST you also add?',
            options: [
              'Nothing, just edit on the server',
              'A regression unit test so the bug never returns',
              'Delete all old tags',
              'Disable the linter'
            ],
            correct: 1,
            explanation: 'A regression test guarantees CI catches that exact bug if it ever reappears.'
          }
        }
      ]
    }
  ],

  cheatsheet: [
    {
      category: 'Basics',
      icon: '◈',
      items: [
        { cmd: 'git init', desc: 'Initialize a new Git repository in the current folder' },
        { cmd: 'git clone <url>', desc: 'Clone a remote repository locally' },
        { cmd: 'git status', desc: 'Show modified, staged, and untracked files' },
        { cmd: 'git add .', desc: 'Stage all changes for the next commit' },
        { cmd: 'git add -p', desc: 'Interactively stage specific hunks of a file' },
        { cmd: 'git commit -m "message"', desc: 'Record staged changes as a new commit' },
        { cmd: 'git diff --staged', desc: 'View diff of changes staged for commit' }
      ]
    },
    {
      category: 'Branch & Merge',
      icon: '⎇',
      items: [
        { cmd: 'git branch -a', desc: 'List all local and remote branches' },
        { cmd: 'git switch -c feat/name', desc: 'Create a new branch and switch to it' },
        { cmd: 'git switch -', desc: 'Quickly switch back to the previous branch' },
        { cmd: 'git merge feat/name', desc: 'Merge the specified branch into current branch' },
        { cmd: 'git merge --no-ff feat/name', desc: 'Always create an explicit merge commit' },
        { cmd: 'git merge --abort', desc: 'Abort a conflicted merge' },
        { cmd: 'git branch -d feat/name', desc: 'Safely delete a merged branch' }
      ]
    },
    {
      category: 'Remote & Team',
      icon: '⇄',
      items: [
        { cmd: 'git remote -v', desc: 'Show configured remote URLs' },
        { cmd: 'git fetch origin', desc: 'Download remote updates without modifying local code' },
        { cmd: 'git pull --rebase', desc: 'Fetch and replay local commits on top' },
        { cmd: 'git push -u origin <branch>', desc: 'Push branch and set upstream tracking' },
        { cmd: 'git push --force-with-lease', desc: 'Safe force push after rebasing a personal branch' }
      ]
    },
    {
      category: 'Undo & Rescue',
      icon: '↺',
      items: [
        { cmd: 'git restore <file>', desc: 'Discard unstaged changes in a file' },
        { cmd: 'git restore --staged <file>', desc: 'Unstage a file while keeping edits on disk' },
        { cmd: 'git reset --soft HEAD~1', desc: 'Undo last commit, keep changes staged' },
        { cmd: 'git reset --hard HEAD~1', desc: 'Discard last commit and all local changes' },
        { cmd: 'git revert <hash>', desc: 'Safely undo a pushed commit with a new commit' },
        { cmd: 'git reflog', desc: 'Inspect HEAD history to recover lost commits' }
      ]
    },
    {
      category: 'Middle & Senior',
      icon: '⚡',
      items: [
        { cmd: 'git stash push -u -m "wip"', desc: 'Shelve work including untracked files' },
        { cmd: 'git stash pop', desc: 'Restore latest stash and remove it from stack' },
        { cmd: 'git rebase -i HEAD~4', desc: 'Interactive rebase (squash/reword/drop)' },
        { cmd: 'git cherry-pick <hash>', desc: 'Copy a single commit onto the current branch' },
        { cmd: 'git bisect start', desc: 'Binary search commit history for a bug' },
        { cmd: 'git worktree add ../fix hotfix', desc: 'Open another branch in a separate directory' }
      ]
    },
    {
      category: 'Inspect & Internals',
      icon: '◎',
      items: [
        { cmd: 'git show <hash>', desc: 'Show the full diff and metadata of a commit' },
        { cmd: 'git blame -L 10,25 <file>', desc: 'See who wrote specific lines and when' },
        { cmd: 'git log -S "keyword"', desc: 'Find commits that added or removed a string' },
        { cmd: 'git cat-file -p HEAD', desc: 'Inspect the raw internal contents of HEAD' },
        { cmd: 'git tag -a v1.0.0 -m "Release"', desc: 'Create an annotated release tag' }
      ]
    }
  ],

  rescue: [
    {
      title: 'I made a typo in my last commit message (not pushed yet)',
      severity: 'safe',
      severityLabel: 'Safe',
      solution: 'As long as you have not pushed yet, update the message with <code>--amend</code>.',
      commands: `git commit --amend -m "feat(auth): corrected commit message"`
    },
    {
      title: 'I forgot to include a file in my last commit (not pushed yet)',
      severity: 'safe',
      severityLabel: 'Safe',
      solution: 'Stage the forgotten file and amend without changing the commit message.',
      commands: `git add forgotten-file.js\ngit commit --amend --no-edit`
    },
    {
      title: 'I committed to the wrong branch (e.g. main)',
      severity: 'warn',
      severityLabel: 'Caution',
      solution: 'Create a new branch at the current commit, then reset <code>main</code> back by 1 commit.',
      commands: `git branch feat/my-work\ngit reset --hard HEAD~1\ngit switch feat/my-work`
    },
    {
      title: 'I need to undo a commit that is ALREADY PUSHED',
      severity: 'warn',
      severityLabel: 'Team-safe',
      solution: 'Never rewrite shared history — use <code>git revert</code>.',
      commands: `git revert <commit-hash>\ngit push origin main`
    },
    {
      title: 'I accidentally ran git reset --hard or git branch -D!',
      severity: 'high',
      severityLabel: 'Rescue',
      solution: 'Committed work stays in <code>git reflog</code> for 30+ days.',
      commands: `git reflog\ngit switch -c recovered-branch HEAD@{2}`
    },
    {
      title: 'I am stuck in Detached HEAD state',
      severity: 'safe',
      severityLabel: 'Safe',
      solution: 'Save your commits to a new branch, or simply switch back to <code>main</code>.',
      commands: `git switch -c saved-work\n# Or just return:\ngit switch main`
    },
    {
      title: 'I accidentally committed .env or an API secret',
      severity: 'high',
      severityLabel: 'Security',
      solution: 'Untrack the file and add it to <code>.gitignore</code>. If already pushed, rotate the secret immediately!',
      commands: `git rm --cached .env\necho ".env" >> .gitignore\ngit add .gitignore\ngit commit -m "chore: untrack .env"`
    }
  ],

  interview: [
    {
      level: 'Junior',
      q: 'What is the difference between Git and GitHub?',
      a: 'Git is a local distributed version control CLI tool. GitHub is a cloud platform for hosting Git repositories with Pull Requests, Issues, and CI/CD.'
    },
    {
      level: 'Junior',
      q: 'What is the difference between git fetch and git pull?',
      a: 'git fetch downloads remote commits and refs without modifying your working directory. git pull runs fetch + merge (or rebase) immediately into your current branch.'
    },
    {
      level: 'Junior',
      q: 'What are the 3 main areas (zones) in Git?',
      a: '1) Working Directory (files being edited on disk), 2) Staging Area / Index (changes queued for the next commit), 3) Repository (.git folder — permanent commit history).'
    },
    {
      level: 'Middle',
      q: 'What is the difference between git stash pop and git stash apply?',
      a: 'Both restore stashed changes into your working tree. pop removes the entry from the stash stack if it applies cleanly, while apply leaves it in the stack.'
    },
    {
      level: 'Middle',
      q: 'git merge vs git rebase — when should you use each?',
      a: 'merge preserves exact history with a merge commit. rebase replays your commits linearly onto the target branch, creating new hashes. Use rebase to update personal feature branches; never rebase shared pushed branches.'
    },
    {
      level: 'Middle',
      q: 'How do git reset (--soft, --mixed, --hard) and git revert differ?',
      a: 'reset moves HEAD backward and rewrites local history (--soft keeps staging, --mixed clears staging, --hard discards working edits). revert creates a new inverse commit safely without rewriting shared history.'
    },
    {
      level: 'Senior',
      q: 'Explain the Git Object Model (blob, tree, commit, tag).',
      a: 'Git is a content-addressable filesystem. blob stores file content without a filename; tree stores filenames, modes, and directory structure; commit stores root tree, parents, author, and message; annotated tag stores release metadata. Everything is addressed by SHA hash.'
    },
    {
      level: 'Senior',
      q: 'Why use git push --force-with-lease instead of --force?',
      a: '--force blindly overwrites the remote branch. --force-with-lease verifies the remote ref still matches your last fetch, preventing accidental deletion of teammates’ commits.'
    },
    {
      level: 'Senior',
      q: 'When can git reflog save you, and when can it not?',
      a: 'reflog tracks local HEAD movements (typically 30–90 days) and rescues committed work after reset --hard, bad rebases, or branch -D. It cannot recover uncommitted edits or actions on another machine.'
    },
    {
      level: 'Senior',
      q: 'How do you choose between Trunk-Based Development and GitFlow in a large team?',
      a: 'If you ship continuously via CI/CD, Trunk-Based Development (or GitHub Flow) + Feature Flags minimizes conflicts. If you must maintain multiple parallel release versions (v1.x, v2.x), GitFlow or release branches fit better.'
    }
  ],

  missions: [
    { id: 'm-commit', title: '1. First new commit', desc: 'Create a file, stage it, and make a commit.', hint: 'touch app.js → git add . → git commit -m "feat: app"' },
    { id: 'm-branch', title: '2. Create a branch', desc: 'Create a new branch other than main and switch to it.', hint: 'git switch -c feat/login' },
    { id: 'm-branch-commit', title: '3. Commit on branch', desc: 'Make at least 1 commit on your new branch.', hint: 'touch login.js → git add . → git commit -m "feat: login"' },
    { id: 'm-merge', title: '4. Merge practice', desc: 'Switch back to main and merge your feature branch.', hint: 'git switch main → git merge feat/login' },
    { id: 'm-stash', title: '5. Use Stash', desc: 'Temporarily shelve changes with git stash.', hint: 'touch wip.js → git stash' }
  ]
};
