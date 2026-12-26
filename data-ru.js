// ==========================================================================
// GitMaster — Полный русскоязычный контент-пак (RU)
// ==========================================================================

window.GIT_DATA_RU = {
  diagramCaptions: {
    'branch-pointer': 'Ветка (branch) — это не копия файлов, а всего лишь лёгкий 41-байтный указатель на конкретный коммит.',
    'merge-types': 'Сравнение Fast-Forward (прямая линия), 3-Way Merge (новый merge-коммит) и Squash Merge (один чистый коммит).',
    'fetch-vs-pull': 'git fetch обновляет только origin/main (не трогая ваш код). git pull сразу объединяет изменения с текущей веткой.',
    'stash-stack': 'git stash работает как стек LIFO (Last In, First Out): последнее сохранённое изменение возвращается первым.',
    'bisect-search': 'git bisect находит баг среди 1024 коммитов всего примерно за ~10 шагов с помощью бинарного поиска.',
    'cherry-pick': 'git cherry-pick копирует не всю ветку, а только один нужный коммит (например, срочный hotfix) в другую ветку.',
    'cicd-pipeline': 'Современный CI/CD Pipeline: от git push до автоматических проверок, staging, production и мониторинга.',
    'project-roadmap': '7-этапный цикл полного управления одним проектом от 0 до Production.'
  },

  curriculum: [
    {
      id: 'tier-1',
      level: 'Этап 1',
      title: 'Основы (0 → Junior)',
      shortTitle: '1. Основы',
      color: '#10b981',
      badgeBg: 'rgba(16, 185, 129, 0.14)',
      description: 'Что такое Git, установка и настройка, жизненный цикл Working Tree → Staging → Commit, шаблоны .gitignore и работа с историей.',
      lessons: [
        {
          id: '1-1',
          title: 'Что такое Git и зачем он нужен каждому разработчику?',
          duration: '9 мин',
          lead: 'Git — это распределённая система контроля версий (DVCS), которая работает как «машина времени» для вашего кода и позволяет команде безопасно работать параллельно.',
          sections: [
            {
              heading: 'Практическая проблема: почему ZIP-архивы не работают?',
              text: `Представьте интернет-магазин, над которым работают 4 разработчика: один делает оплату, второй — корзину, третий — дизайн, четвёртый — API. Если пересылать файлы архивами <span class="inline-code">project_final_v3_REAL.zip</span>, уже через пару дней начнутся проблемы:`,
              bullets: [
                '<strong>Кто и когда изменил код?</strong> При появлении бага невозможно быстро найти виновное изменение.',
                '<strong>Перезапись чужой работы:</strong> Если двое правят один файл, последний сохранивший затрёт код коллеги.',
                '<strong>Невозможность отката:</strong> Нельзя за 1 секунду вернуться к вчерашней стабильной версии.',
                '<strong>Страх экспериментов:</strong> Приходится дублировать всю папку проекта ради проверки одной идеи.'
              ],
              callout: {
                type: 'scenario',
                title: 'Сценарий из реальной работы',
                body: 'В пятницу вечером на продакшене упал сервис. Команда с Git за 10 секунд находит проблемный коммит через <code>git log</code> и за минуту безопасно откатывает его командой <code>git revert</code>.'
              }
            },
            {
              heading: 'Как устроен Git? Модель снимков (Snapshots)',
              text: `Старые VCS (например, SVN) хранили только построчные отличия (delta). <strong>Git</strong> хранит в каждом коммите полноценный <em>снимок (snapshot)</em> всего проекта, а неизменённые файлы не дублирует — лишь ссылается на уже сохранённую версию.`,
              image: {
                src: 'assets/git-three-zones.jpg',
                alt: '4 основные зоны Git: Working Directory, Staging Area, Local Repository и Remote GitHub',
                caption: 'Рис. 1. Полная карта рабочего цикла Git: от локальной папки до удалённого сервера GitHub/GitLab.'
              },
              bullets: [
                '<strong>Распределённость (Distributed):</strong> На компьютере каждого разработчика хранится 100% истории проекта.',
                '<strong>Скорость и работа офлайн:</strong> Почти все операции (commit, branch, diff, log) выполняются локально за миллисекунды.',
                '<strong>Целостность (SHA-1/SHA-256):</strong> Каждый файл и коммит защищён криптографическим хешем.'
              ]
            },
            {
              heading: 'Git vs GitHub / GitLab / Bitbucket',
              table: {
                headers: ['Характеристика', 'Git', 'GitHub / GitLab / Bitbucket'],
                rows: [
                  ['Что это?', 'Локальная CLI-программа на вашем ПК (VCS)', 'Облачная платформа для хранения Git-репозиториев'],
                  ['Нужен ли интернет?', 'Нет, работает 100% локально', 'Да, для push/pull/Pull Request'],
                  ['Главная задача', 'История, ветки, merge, откат', 'Командная работа, Code Review, Issues, CI/CD'],
                  ['Цена', 'Бесплатный open-source', 'Базовые функции бесплатны']
                ]
              },
              callout: {
                type: 'tip',
                title: 'Простая аналогия',
                body: '<strong>Git</strong> — это фотоаппарат (делает снимки на вашем устройстве). <strong>GitHub</strong> — это Google Фото (облако, где снимки хранятся и доступны команде).'
              }
            }
          ],
          quiz: {
            question: 'Какое утверждение верно описывает разницу между Git и GitHub?',
            options: [
              'Git работает только с интернетом, а GitHub — офлайн',
              'Git — локальная система контроля версий, а GitHub — облачная платформа для хостинга и командной работы',
              'Это два названия одной программы',
              'GitHub работает только на Windows'
            ],
            correct: 1,
            explanation: 'Git работает локально на вашем компьютере, а GitHub/GitLab используются для удалённого хранения, Pull Request и CI/CD.'
          }
        },
        {
          id: '1-2',
          title: 'Установка, git config, SSH-ключи и .gitignore',
          duration: '12 мин',
          lead: 'Правильная первичная настройка экономит часы работы. Настройте глобальный конфиг, удобные алиасы, SSH-ключ и надёжный .gitignore.',
          sections: [
            {
              heading: '3 уровня конфигурации (Scope)',
              text: `Настройки Git хранятся на 3 уровнях (локальные переопределяют глобальные):`,
              bullets: [
                '<span class="inline-code">--system</span> — для всех пользователей системы.',
                '<span class="inline-code">--global</span> — для вашего пользователя во всех проектах (<span class="inline-code">~/.gitconfig</span>).',
                '<span class="inline-code">--local</span> — только для текущего репозитория (<span class="inline-code">.git/config</span>), удобно для разделения рабочего и личного email.'
              ],
              codes: [
                {
                  lang: 'bash',
                  title: '1. Базовая глобальная настройка',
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
                  title: '2. Локальный email и полезные алиасы',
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
              heading: 'Безопасное подключение по SSH-ключу',
              text: `Современный и самый надёжный способ работы с GitHub без ввода пароля — ключ <span class="inline-code">ed25519</span>.`,
              steps: [
                'Сгенерируйте пару ключей командой <span class="inline-code">ssh-keygen</span>.',
                'Добавьте <strong>публичный</strong> ключ (<span class="inline-code">.pub</span>) в GitHub → Settings → SSH keys. <strong>Приватный</strong> ключ никому не передавайте!',
                'Проверьте соединение командой <span class="inline-code">ssh -T git@github.com</span>.'
              ],
              code: {
                lang: 'bash',
                title: 'Создание и проверка SSH-ключа',
                content: `ssh-keygen -t ed25519 -C "ali@example.com"
cat ~/.ssh/id_ed25519.pub
ssh -T git@github.com`,
                output: `Hi alivaliyev! You've successfully authenticated, but GitHub does not provide shell access.`
              }
            },
            {
              heading: '.gitignore — шаблоны и исключения',
              codes: [
                {
                  lang: 'gitignore',
                  title: 'Пример .gitignore для реального проекта',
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
                  title: 'Проверка и удаление уже закоммиченного файла из индекса',
                  content: `git check-ignore -v .env
git rm --cached .env
git commit -m "chore: remove .env from tracking"`,
                  output: `.gitignore:3:.env    .env`
                }
              ],
              callout: {
                type: 'warn',
                title: 'Частая ошибка!',
                body: 'Если файл уже был закоммичен ранее, добавление в <code>.gitignore</code> его не скроет. Сначала выполните <code>git rm --cached &lt;файл&gt;</code>.'
              }
            }
          ],
          quiz: {
            question: 'Что означает строка "!.env.example" в файле .gitignore?',
            options: [
              'Принудительно удалить .env.example',
              'Исключение из предыдущего правила: разрешить отслеживание .env.example в Git',
              'Работает только на Windows',
              'Синтаксическая ошибка'
            ],
            correct: 1,
            explanation: 'Восклицательный знак "!" задаёт исключение (отрицание), поэтому .env.example попадёт в репозиторий как шаблон для команды.'
          }
        },
        {
          id: '1-3',
          title: '3 зоны Git: Working Tree, Staging, Repository',
          duration: '12 мин',
          lead: 'Понимание Git начинается с чёткого разделения трёх зон и того, как между ними перемещаются изменения.',
          sections: [
            {
              heading: 'Зачем нужен Staging Area (Index)?',
              text: `Многие новички всегда пишут <span class="inline-code">git add .</span>, смешивая в одном коммите фикс бага, новую фичу и правки форматирования. <strong>Staging Area</strong> позволяет формировать чистые, атомарные коммиты.`,
              image: {
                src: 'assets/git-three-zones.jpg',
                alt: 'Working Directory, Staging Area, Local Repository, Remote',
                caption: 'Рис. 2. git add переносит изменения в Staging Area; git commit фиксирует снимок в Local Repository.'
              },
              bullets: [
                '<strong>Working Directory:</strong> Файлы, с которыми вы работаете прямо сейчас.',
                '<strong>Staging Area (Index):</strong> Буфер (<span class="inline-code">.git/index</span>) со списком изменений, готовых к следующему коммиту.',
                '<strong>Local Repository:</strong> Постоянная история коммитов (<span class="inline-code">.git/objects</span>).'
              ]
            },
            {
              heading: 'Практика: атомарные коммиты и git add -p',
              codes: [
                {
                  lang: 'bash',
                  title: 'Ежедневный цикл',
                  content: `git init
git status -s
git add index.html styles.css
git commit -m "feat: initial layout"`,
                  output: `[main (root-commit) a1b2c3d] feat: initial layout`
                },
                {
                  lang: 'bash',
                  title: 'Выборочное добавление фрагментов файла (git add -p)',
                  content: `git add -p app.js
git commit -m "fix: login validation"
git add app.js
git commit -m "feat: header component"`
                }
              ]
            },
            {
              heading: 'git diff — проверяйте код перед коммитом',
              code: {
                lang: 'bash',
                title: 'Варианты git diff',
                content: `git diff            # Изменения ещё не в staging
git diff --staged   # Изменения, подготовленные к коммиту
git diff --stat     # Краткая статистика по файлам`
              },
              callout: {
                type: 'tip',
                title: 'Привычка Senior-разработчика',
                body: 'Перед каждым <code>git commit</code> запускайте <code>git diff --staged</code>, чтобы не закоммитить случайный <code>console.log()</code> или секретный ключ.'
              }
            }
          ],
          quiz: {
            question: 'Какая команда позволяет добавить в Staging Area только отдельные фрагменты изменений внутри одного файла?',
            options: ['git add .', 'git add -p <файл>', 'git commit --split', 'git diff --force'],
            correct: 1,
            explanation: 'git add -p (patch mode) разбивает изменения в файле на блоки (hunks), позволяя выбрать нужные.'
          }
        },
        {
          id: '1-4',
          title: 'Изучение истории: log, show, blame, rm, mv',
          duration: '10 мин',
          lead: 'Даже в проекте с 5000+ коммитов можно за 5 секунд найти, кто, когда и зачем изменил конкретную строку.',
          sections: [
            {
              heading: 'Мощный поиск по истории в git log',
              codes: [
                {
                  lang: 'bash',
                  title: 'Граф и фильтрация',
                  content: `git log --oneline --graph --decorate --all
git log -n 5 --oneline
git log --since="2 weeks ago" --author="Ali" --oneline
git log --follow -p src/auth.js`,
                  output: `*   f9e1a2b (HEAD -> main) Merge branch 'feat/login'\n|\\ \n| * 4c8d2a1 feat: JWT refresh`
                },
                {
                  lang: 'bash',
                  title: 'Поиск по коду (Pickaxe и функции)',
                  content: `git log -S "STRIPE_KEY" --oneline
git log --grep="hotfix" --oneline
git log -L :calculateTotal:src/cart.js`
                }
              ]
            },
            {
              heading: 'git show, git blame и git mv',
              code: {
                lang: 'bash',
                title: 'Инспекция коммита и строк',
                content: `git show 4c8d2a1
git blame -w -L 10,25 src/auth.js
git mv old-utils.js helpers.js`
              },
              callout: {
                type: 'tip',
                title: 'Зачем нужен git blame?',
                body: 'Не для поиска виноватых, а чтобы быстро понять контекст бизнес-логики и узнать, у кого из коллег уточнить детали.'
              }
            }
          ],
          quiz: {
            question: 'Какая команда найдёт коммит, в котором строка "JWT_SECRET" была добавлена или удалена?',
            options: ['git log -S "JWT_SECRET"', 'git status --find', 'git blame "JWT_SECRET"', 'git grep -n'],
            correct: 0,
            explanation: 'git log -S "<текст>" (pickaxe search) находит коммиты, изменившие количество вхождений указанной строки.'
          }
        }
      ]
    },
    {
      id: 'tier-2',
      level: 'Этап 2',
      title: 'Ветвление и командная работа',
      shortTitle: '2. Ветки и Remote',
      color: '#38bdf8',
      badgeBg: 'rgba(56, 189, 248, 0.14)',
      description: 'Механика веток, стратегии merge, спокойное разрешение конфликтов и работа с удалёнными репозиториями.',
      lessons: [
        {
          id: '2-1',
          title: 'Что такое ветка? Pointer, HEAD, branch и switch',
          duration: '10 мин',
          lead: 'Создание ветки в Git занимает миллисекунду, потому что это не копия папок, а 41-байтный указатель на коммит.',
          sections: [
            {
              heading: 'Как работают ветки и HEAD?',
              text: `Файл <span class="inline-code">.git/refs/heads/&lt;имя&gt;</span> содержит просто 40-символьный хеш коммита. <strong>HEAD</strong> указывает на текущую активную ветку.`,
              diagram: 'branch-pointer',
              callout: {
                type: 'deep',
                title: 'Проверьте сами',
                body: 'Выполните <code>cat .git/refs/heads/main</code> в любом репозитории — внутри лежит обычный SHA-1 хеш.'
              }
            },
            {
              heading: 'Современный git switch и именование веток',
              code: {
                lang: 'bash',
                title: 'Работа с ветками',
                content: `git branch -avv
git switch -c feat/payment-uzcard
git switch -            # Быстрый возврат на предыдущую ветку
git branch -d feat/payment-uzcard`,
                output: `Switched to a new branch 'feat/payment-uzcard'`
              },
              table: {
                headers: ['Префикс', 'Назначение', 'Пример'],
                rows: [
                  ['feat/', 'Новая функциональность', 'feat/user-profile'],
                  ['fix/', 'Исправление бага', 'fix/cart-discount'],
                  ['hotfix/', 'Срочный фикс в продакшене', 'hotfix/payment-500'],
                  ['chore/', 'Зависимости, конфиги, CI', 'chore/upgrade-node']
                ]
              }
            }
          ],
          quiz: {
            question: 'Что технически представляет собой ветка в Git?',
            options: [
              'Полная копия папки проекта',
              'Лёгкий указатель (pointer/ref) на определённый коммит',
              'ZIP-архив на сервере GitHub',
              'Отдельная таблица изменённых файлов'
            ],
            correct: 1,
            explanation: 'Ветка — это просто файл в .git/refs/heads/ с хешем коммита, на который она указывает.'
          }
        },
        {
          id: '2-2',
          title: 'Типы Merge: Fast-Forward, 3-Way и Squash',
          duration: '11 мин',
          lead: 'От выбранной стратегии слияния зависит, насколько читаемой будет история вашего проекта.',
          sections: [
            {
              heading: '3 основные стратегии слияния',
              diagram: 'merge-types',
              table: {
                headers: ['Стратегия', 'Когда происходит?', 'Плюсы', 'Команда'],
                rows: [
                  ['Fast-Forward', 'В main не было новых коммитов', 'Линейная простая история', 'git merge feat'],
                  ['3-Way Merge', 'Обе ветки ушли вперёд', 'Явно видно границы фичи', 'git merge --no-ff feat'],
                  ['Squash Merge', 'Схлопывание всех коммитов фичи в 1', '1 фича = 1 чистый коммит в main', 'git merge --squash feat']
                ]
              },
              codes: [
                {
                  lang: 'bash',
                  title: 'Явный merge-коммит (--no-ff)',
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
            question: 'Какая команда объединит 10 мелких коммитов из ветки feat в один чистый коммит в main?',
            options: ['git merge --fast feat', 'git merge --squash feat', 'git merge --abort feat', 'git rebase --hard feat'],
            correct: 1,
            explanation: 'git merge --squash переносит все изменения в Staging Area, после чего вы делаете один итоговый коммит.'
          }
        },
        {
          id: '2-3',
          title: 'Merge Conflict — стратегия спокойного разрешения',
          duration: '12 мин',
          lead: 'Конфликт — не ошибка, а запрос Git к разработчику выбрать правильный вариант кода.',
          sections: [
            {
              heading: 'Маркеры конфликта и режим zdiff3',
              codes: [
                {
                  lang: 'text',
                  title: 'Стандартные маркеры конфликта',
                  content: `<<<<<<< HEAD (ваша ветка)
const API_TIMEOUT = 5000;
=======
const API_TIMEOUT = 15000;
>>>>>>> feat/slow-network`
                },
                {
                  lang: 'bash',
                  title: 'Включите zdiff3 — он покажет и общий базовый код!',
                  content: `git config --global merge.conflictstyle zdiff3`
                }
              ]
            },
            {
              heading: 'Пошаговое разрешение',
              steps: [
                'Проверьте список конфликтных файлов через <span class="inline-code">git status</span>.',
                'Откройте файлы, выберите верный код и удалите маркеры <span class="inline-code">&lt;&lt;&lt;</span>, <span class="inline-code">===</span>, <span class="inline-code">&gt;&gt;&gt;</span>.',
                'Прогоните тесты, выполните <span class="inline-code">git add</span> и <span class="inline-code">git commit</span>.'
              ],
              code: {
                lang: 'bash',
                title: 'Полезные команды и отмена',
                content: `git diff --name-only --diff-filter=U
git merge --abort   # Полный откат до начала merge`
              }
            }
          ],
          quiz: {
            question: 'Как полностью отменить начатый merge с конфликтами и вернуться в исходное состояние?',
            options: ['git reset --soft HEAD', 'git merge --abort', 'git branch -D HEAD', 'git stash clear'],
            correct: 1,
            explanation: 'git merge --abort безопасно прерывает слияние и восстанавливает файлы.'
          }
        },
        {
          id: '2-4',
          title: 'Удалённые репозитории: clone, fetch, pull, push',
          duration: '12 мин',
          lead: 'Разница между fetch и pull, настройка upstream и безопасный force-with-lease для командной работы.',
          sections: [
            {
              heading: 'fetch vs pull',
              diagram: 'fetch-vs-pull',
              text: `<span class="inline-code">git fetch</span> скачивает обновления с сервера, не трогая ваши файлы. <span class="inline-code">git pull</span> делает <span class="inline-code">fetch + merge</span> (или <span class="inline-code">rebase</span>).`,
              code: {
                lang: 'bash',
                title: 'Безопасный командный цикл',
                content: `git fetch origin --prune
git log HEAD..origin/main --oneline
git pull --rebase origin main
git push -u origin feat/payment
# После rebase личной ветки используйте:
git push --force-with-lease origin feat/payment`
              },
              callout: {
                type: 'danger',
                title: 'Правило безопасности',
                body: 'Никогда не делайте <code>git push --force</code> в общие ветки <code>main</code>/<code>develop</code>. В личной ветке используйте <code>--force-with-lease</code>.'
              }
            }
          ],
          quiz: {
            question: 'Почему git push --force-with-lease безопаснее обычного --force?',
            options: [
              'Он работает быстрее',
              'Он запрещает перезапись, если кто-то другой уже успел запушить новые коммиты в удалённую ветку',
              'Он пушит также .gitignore',
              'Не требует SSH-ключа'
            ],
            correct: 1,
            explanation: '--force-with-lease проверяет, совпадает ли удалённая ветка с вашим последним fetch, защищая коммиты коллег.'
          }
        }
      ]
    },
    {
      id: 'tier-3',
      level: 'Этап 3',
      title: 'Мощные инструменты (Middle)',
      shortTitle: '3. Middle Tools',
      color: '#6366f1',
      badgeBg: 'rgba(99, 102, 241, 0.14)',
      description: 'Стек stash, reset vs revert, interactive rebase, cherry-pick и Semantic Versioning.',
      lessons: [
        {
          id: '3-1',
          title: 'git stash — безопасное сохранение незавершённой работы',
          duration: '9 мин',
          lead: 'Нужно срочно переключиться на другую ветку для hotfix, а текущий код ещё не готов к коммиту? Используйте stash.',
          sections: [
            {
              heading: 'Стек LIFO и основные команды',
              diagram: 'stash-stack',
              code: {
                lang: 'bash',
                title: 'Полная шпаргалка по stash',
                content: `git stash push -u -m "wip: avatar validation"   # -u включает untracked файлы!
git stash list
git stash show -p stash@{0}
git stash pop                                   # Применить и удалить из списка
git stash apply stash@{0}                       # Применить и оставить в списке
git stash branch feat/avatar stash@{0}          # Создать новую ветку из stash`
              }
            }
          ],
          quiz: {
            question: 'Какой флаг добавляет новые (untracked) файлы в git stash?',
            options: ['-a', '-u (--include-untracked)', '-f', '-r'],
            correct: 1,
            explanation: 'По умолчанию git stash игнорирует untracked файлы; флаг -u включает их в сохранение.'
          }
        },
        {
          id: '3-2',
          title: 'Искусство отката: restore, reset и revert',
          duration: '13 мин',
          lead: 'Один из главных вопросов на собеседованиях: когда применять reset (--soft, --mixed, --hard), а когда revert.',
          sections: [
            {
              heading: 'Визуальное сравнение',
              image: {
                src: 'assets/git-reset-revert.jpg',
                alt: 'Сравнение git reset --soft, --mixed, --hard и git revert',
                caption: 'Рис. 3. Три режима reset и безопасный для команды git revert.'
              },
              codes: [
                {
                  lang: 'bash',
                  title: 'restore и reset (локально)',
                  content: `git restore app.js                 # Откатить незакоммиченные правки в файле
git restore --staged app.js        # Убрать из staging (код сохраняется)
git reset --soft HEAD~2            # Объединить 2 локальных коммита в один`
                },
                {
                  lang: 'bash',
                  title: 'revert (для уже запушенных коммитов)',
                  content: `git revert a1b2c3d
git push origin main`
                }
              ],
              callout: {
                type: 'danger',
                title: 'Золотое правило',
                body: 'Коммит ещё <strong>локальный</strong> → можно <code>reset</code>. Коммит уже <strong>запушен в общую ветку</strong> → только <code>revert</code>!'
              }
            }
          ],
          quiz: {
            question: 'В общую ветку main запушен ошибочный коммит. Какое решение правильное?',
            options: [
              'git reset --hard HEAD~1 и git push --force',
              'git revert <commit-hash> и git push',
              'Удалить через git rebase -i',
              'Создать новый репозиторий'
            ],
            correct: 1,
            explanation: 'git revert не переписывает историю, а создаёт новый коммит, отменяющий изменения.'
          }
        },
        {
          id: '3-3',
          title: 'git rebase и Interactive Rebase (-i)',
          duration: '14 мин',
          lead: 'Линейная, чистая и понятная история коммитов с помощью rebase и интерактивного редактирования.',
          sections: [
            {
              heading: 'git merge vs git rebase',
              image: {
                src: 'assets/git-merge-rebase.jpg',
                alt: 'Визуальное сравнение git merge и git rebase',
                caption: 'Рис. 4. Merge создаёт merge-коммит; Rebase переносит ваши коммиты поверх актуального main.'
              },
              codes: [
                {
                  lang: 'bash',
                  title: 'Обновление ветки через rebase',
                  content: `git fetch origin
git switch feat/profile
git rebase origin/main`
                },
                {
                  lang: 'bash',
                  title: 'Чистка последних 4 коммитов перед PR',
                  content: `git rebase -i HEAD~4`,
                  output: `pick 1a2b3c4 feat: profile layout\nfixup 5d6e7f8 wip typo\nreword 9a0b1c2 fix api\ndrop 2c3d4e5 debug log`
                }
              ]
            }
          ],
          quiz: {
            question: 'Какая команда в git rebase -i объединяет коммит с предыдущим и отбрасывает его сообщение?',
            options: ['drop', 'fixup', 'reword', 'pick'],
            correct: 1,
            explanation: 'fixup объединяет изменения с предыдущим коммитом и удаляет старое сообщение ("wip").'
          }
        },
        {
          id: '3-4',
          title: 'cherry-pick, tag и Semantic Versioning (SemVer)',
          duration: '10 мин',
          lead: 'Точечный перенос коммита между ветками и профессиональное версионирование релизов.',
          sections: [
            {
              heading: 'git cherry-pick и релизные теги',
              diagram: 'cherry-pick',
              code: {
                lang: 'bash',
                title: 'cherry-pick и Annotated Tags',
                content: `git switch main
git cherry-pick 7f8e9d0
git tag -a v1.4.0 -m "Release v1.4.0"
git push origin v1.4.0`
              }
            }
          ],
          quiz: {
            question: 'По SemVer добавлена обратно совместимая функция к версии v1.2.3. Какой будет новая версия?',
            options: ['v2.0.0', 'v1.3.0', 'v1.2.4', 'v1.2.3-beta'],
            correct: 1,
            explanation: 'Обратно совместимая новая функциональность увеличивает MINOR-версию и сбрасывает PATCH: v1.3.0.'
          }
        }
      ]
    },
    {
      id: 'tier-4',
      level: 'Этап 4',
      title: 'Внутреннее устройство (Internals)',
      shortTitle: '4. Internals',
      color: '#f59e0b',
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      description: 'Объектная модель (blob, tree, commit, tag), Detached HEAD, спасение через reflog и поиск багов через bisect.',
      lessons: [
        {
          id: '4-1',
          title: 'Папка .git и объектная модель Git',
          duration: '12 мин',
          lead: 'Под капотом Git — это content-addressable filesystem. Поняв 4 объекта, вы перестанете бояться любых сбоев.',
          sections: [
            {
              heading: '4 основных объекта Git',
              image: {
                src: 'assets/git-object-model.jpg',
                alt: 'Объектная модель Git: HEAD, branch, commit, tree, blob, annotated tag',
                caption: 'Рис. 5. Внутренний граф объектов Git: HEAD → main → commit → tree → blob.'
              },
              code: {
                lang: 'bash',
                title: 'Низкоуровневые (plumbing) команды',
                content: `git cat-file -t HEAD
git cat-file -p HEAD
git ls-tree HEAD`
              }
            }
          ],
          quiz: {
            question: 'В каком объекте Git хранятся имена файлов и структура папок?',
            options: ['blob', 'tree', 'commit message', '.gitignore'],
            correct: 1,
            explanation: 'blob хранит только содержимое файла, а имена файлов, права доступа и иерархия папок хранятся в tree.'
          }
        },
        {
          id: '4-2',
          title: 'HEAD, refs и состояние Detached HEAD',
          duration: '9 мин',
          lead: 'Detached HEAD — не ошибка, а ситуация, когда HEAD указывает напрямую на хеш коммита вместо имени ветки.',
          sections: [
            {
              heading: 'Работа в Detached HEAD и выход из него',
              code: {
                lang: 'bash',
                title: 'Сохранение коммитов или возврат в main',
                content: `cat .git/HEAD
git switch -c saved-experiment   # Сохранить работу в новой ветке
git switch main                  # Или просто вернуться в main`
              }
            }
          ],
          quiz: {
            question: 'Как сохранить коммиты, сделанные в состоянии Detached HEAD?',
            options: [
              'Создать новую ветку: git switch -c <имя>',
              'Заново выполнить git init',
              'Сделать git push --force',
              'Удалить файлы и переписать заново'
            ],
            correct: 0,
            explanation: 'Создание ветки привязывает текущий коммит к имени ветки и защищает его от сборки мусора.'
          }
        },
        {
          id: '4-3',
          title: 'reflog — спасение потерянных коммитов и веток',
          duration: '11 мин',
          lead: 'Случайно сделали git reset --hard или git branch -D? Почти всё закоммиченное можно восстановить через reflog.',
          sections: [
            {
              heading: 'Восстановление через git reflog',
              code: {
                lang: 'bash',
                title: 'Поиск и восстановление',
                content: `git reflog
git switch -c recovery-branch HEAD@{2}
# Или вернуть удалённую ветку по хешу:
git branch feat/lost 4c8d2a1`
              }
            }
          ],
          quiz: {
            question: 'С какой команды нужно начать восстановление случайно удалённой ветки (git branch -D)?',
            options: ['git status', 'git reflog', 'git blame', 'git clean -fd'],
            correct: 1,
            explanation: 'git reflog хранит историю перемещений HEAD и покажет хеш последнего коммита удалённой ветки.'
          }
        },
        {
          id: '4-4',
          title: 'git bisect — поиск бага бинарным поиском',
          duration: '10 мин',
          lead: 'Находите коммит, сломавший код среди 1000+ коммитов, всего за ~10 шагов O(log n).',
          sections: [
            {
              heading: 'Ручной и автоматический bisect',
              diagram: 'bisect-search',
              code: {
                lang: 'bash',
                title: 'Автоматический поиск с тестами',
                content: `git bisect start HEAD v1.2.0
git bisect run npm test
git bisect reset`
              }
            }
          ],
          quiz: {
            question: 'За сколько примерно шагов git bisect найдёт баг среди 1024 коммитов?',
            options: ['512 шагов', '102 шага', '10 шагов (log2(1024))', '1024 шага'],
            correct: 2,
            explanation: 'Бинарный поиск делит диапазон пополам на каждом шаге: log2(1024) = 10.'
          }
        }
      ]
    },
    {
      id: 'tier-5',
      level: 'Этап 5',
      title: 'Senior-уровень и Best Practices',
      shortTitle: '5. Senior & Scale',
      color: '#f05032',
      badgeBg: 'rgba(240, 80, 50, 0.14)',
      description: 'Архитектура workflow, культура Pull Request, Conventional Commits, Git Hooks и масштабирование.',
      lessons: [
        {
          id: '5-1',
          title: 'Стратегии Workflow: GitFlow vs GitHub Flow vs Trunk-Based',
          duration: '12 мин',
          lead: 'Senior-инженер подбирает стратегию ветвления под размер команды, частоту релизов и зрелость CI/CD.',
          sections: [
            {
              heading: 'Сравнение трёх подходов',
              image: {
                src: 'assets/git-workflows.jpg',
                alt: 'Сравнение GitFlow, GitHub Flow и Trunk-Based Development',
                caption: 'Рис. 6. Выбор Git-workflow в зависимости от размера команды и скорости релизов.'
              },
              table: {
                headers: ['Стратегия', 'Ветки', 'Когда подходит', 'Риски'],
                rows: [
                  ['GitFlow', 'main, develop, release/*, hotfix/*', 'Версионируемое ПО (mobile, enterprise)', 'Тяжеловесно, частые конфликты'],
                  ['GitHub Flow', 'main + короткие feature/*', 'Web SaaS, стартапы', 'Сложно поддерживать несколько версий'],
                  ['Trunk-Based Dev', 'Частые коммиты в main', 'High-velocity CI/CD команды', 'Требуются автотесты и Feature Flags']
                ]
              }
            }
          ],
          quiz: {
            question: 'Какая стратегия лучше всего подходит команде с 10+ деплоями в продакшен в день?',
            options: ['Сложный GitFlow', 'Trunk-Based Development (или GitHub Flow) + Feature Flags', 'Без Git', 'Вечные личные ветки'],
            correct: 1,
            explanation: 'Trunk-Based Development с короткими ветками и Feature Flags минимизирует конфликты и ускоряет доставку.'
          }
        },
        {
          id: '5-2',
          title: 'Культура Pull Request и Conventional Commits',
          duration: '10 мин',
          lead: 'Понятные сообщения коммитов и компактные PR ускоряют командную разработку вдвое.',
          sections: [
            {
              heading: 'Стандарт Conventional Commits',
              code: {
                lang: 'text',
                title: 'Формат: <type>(<scope>): <краткое описание>',
                content: `feat(auth): add Google OAuth2 login
fix(cart): prevent NaN when discount is 0%
perf(api): add Redis cache for product catalog
refactor(ui): migrate Button to Tailwind variants`
              }
            }
          ],
          quiz: {
            question: 'Какое сообщение соответствует стандарту Conventional Commits?',
            options: ['updated files', 'fix bug please', 'fix(auth): redirect on expired token', 'FINAL_v3'],
            correct: 2,
            explanation: 'Формат type(scope): description чётко определяет тип изменения и затронутый модуль.'
          }
        },
        {
          id: '5-3',
          title: 'Git Hooks (pre-commit, commit-msg) и автоматизация',
          duration: '10 мин',
          lead: 'Ловите ошибки линтинга, форматирования и утечки секретов локально до отправки в CI.',
          sections: [
            {
              heading: 'Полезные хуки и командный шаринг',
              code: {
                lang: 'bash',
                title: '.git/hooks/pre-commit и core.hooksPath',
                content: `#!/bin/sh
npm run lint || exit 1
git config core.hooksPath .githooks`
              }
            }
          ],
          quiz: {
            question: 'Почему скрипты внутри .git/hooks не передаются коллегам при git push?',
            options: [
              'Они слишком большие',
              'Сама папка .git не отслеживается и не пушится',
              'GitHub их блокирует',
              'Работают только на Windows'
            ],
            correct: 1,
            explanation: 'Настройки внутри .git локальные, поэтому команды используют Husky или .githooks + core.hooksPath.'
          }
        },
        {
          id: '5-4',
          title: 'Масштабирование: worktree, sparse-checkout, rebase --onto',
          duration: '13 мин',
          lead: 'Продвинутые инструменты Senior-уровня для больших монорепозиториев и параллельных hotfix-задач.',
          sections: [
            {
              heading: 'git worktree и подпись коммитов SSH',
              code: {
                lang: 'bash',
                title: 'Senior-команды',
                content: `git worktree add ../my-app-hotfix hotfix/urgent
git rebase --onto main old-feature my-subfeature
git clone --filter=blob:none --sparse git@github.com:org/monorepo.git
git config --global gpg.format ssh
git config --global commit.gpgsign true`
              }
            }
          ],
          quiz: {
            question: 'Какая команда позволяет открыть вторую ветку того же репозитория в соседней папке без stash?',
            options: ['git worktree add', 'git submodule init', 'git stash branch', 'git bisect start'],
            correct: 0,
            explanation: 'git worktree создаёт дополнительную рабочую директорию с общей базой .git.'
          }
        }
      ]
    },
    {
      id: 'tier-6',
      level: 'Этап 6',
      title: 'CI/CD и управление проектом',
      shortTitle: '6. CI/CD & Roadmap',
      color: '#14b8a6',
      badgeBg: 'rgba(20, 184, 166, 0.14)',
      description: 'Continuous Integration/Delivery/Deployment, GitHub Actions YAML, дорожная карта управления проектом от 0 до Production, DevSecOps и мониторинг.',
      lessons: [
        {
          id: '6-1',
          title: 'Что такое CI/CD? Integration, Delivery и Deployment',
          duration: '10 мин',
          lead: 'CI/CD автоматизирует путь кода от git push до проверок, сборки и безопасного выката на продакшен.',
          sections: [
            {
              heading: 'Поток современного CI/CD Pipeline',
              diagram: 'cicd-pipeline',
              table: {
                headers: ['Этап', 'Расшифровка', 'Главная задача'],
                rows: [
                  ['CI', 'Continuous Integration', 'Автоматический lint, type-check, тесты и сборка на каждый push/PR'],
                  ['CD (1)', 'Continuous Delivery', 'Автовыкат на staging; на production — с подтверждением человека'],
                  ['CD (2)', 'Continuous Deployment', 'Зелёные проверки сразу выкатывают код в production без ручных шагов']
                ]
              }
            }
          ],
          quiz: {
            question: 'В чём главное отличие Continuous Delivery от Continuous Deployment?',
            options: [
              'В Delivery нет тестов',
              'В Delivery релиз в production подтверждает человек, а в Deployment он полностью автоматический',
              'Deployment работает только локально',
              'Разницы нет'
            ],
            correct: 1,
            explanation: 'Continuous Delivery держит сборку готовой к релизу на staging; Continuous Deployment автоматически выкатывает её в production.'
          }
        },
        {
          id: '6-2',
          title: 'GitHub Actions: реальный ci-cd.yml pipeline',
          duration: '12 мин',
          lead: 'Один YAML-файл проверяет каждый Pull Request и автоматически деплоит main в production.',
          sections: [
            {
              heading: 'Пример .github/workflows/ci-cd.yml',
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
                title: 'Безопасность секретов',
                body: 'Никогда не храните пароли и API-ключи в YAML — используйте только <strong>GitHub Secrets</strong>.'
              }
            }
          ],
          quiz: {
            question: 'Какой ключ в GitHub Actions заставляет deploy ждать успешного завершения job ci?',
            options: ['after: ci', 'needs: ci', 'wait: ci', 'depends: ci'],
            correct: 1,
            explanation: 'Ключ needs: ci блокирует запуск deploy до успешного прохождения ci.'
          }
        },
        {
          id: '6-3',
          title: 'Roadmap управления проектом от 0 до Production',
          duration: '13 мин',
          lead: '7-этапный план, который помогает системно вести любой проект от идеи до продакшена.',
          sections: [
            {
              heading: '7 этапов жизненного цикла проекта',
              diagram: 'project-roadmap',
              steps: [
                '<strong>План и Repo:</strong> Issues/Projects, README, <code>.gitignore</code>, <code>.env.example</code>.',
                '<strong>Локальное качество:</strong> линтер, форматтер, Husky/pre-commit и Conventional Commits.',
                '<strong>Branch & PR:</strong> GitHub Flow / Trunk-Based + Branch Protection на <code>main</code>.',
                '<strong>CI Pipeline:</strong> lint → test → build с кэшированием (2–5 минут).',
                '<strong>CD и окружения:</strong> Docker + разделение <code>dev → staging → production</code>.',
                '<strong>DevSecOps:</strong> сканирование секретов (<code>gitleaks</code>), Dependabot, минимум прав.',
                '<strong>Мониторинг и Rollback:</strong> Sentry, <code>/health</code>, логи и быстрый откат.'
              ]
            }
          ],
          quiz: {
            question: 'Какое правило Branch Protection наиболее важно для ветки main?',
            options: [
              'Разрешить всем force push',
              'Требовать Code Review и зелёные проверки CI перед merge',
              'Отключить тесты',
              'Хранить пароли в README'
            ],
            correct: 1,
            explanation: 'Защита ветки не позволяет сломанному коду попасть в main.'
          }
        },
        {
          id: '6-4',
          title: 'DevSecOps, мониторинг, логи и быстрый Rollback',
          duration: '10 мин',
          lead: 'Деплой — это только начало. Стабильность в продакшене обеспечивают алерты, безопасность и проверенный откат.',
          sections: [
            {
              heading: 'Чеклист стабильного продакшена',
              bullets: [
                '<strong>Secret scanning:</strong> <code>gitleaks</code> / GitHub Secret Scanning.',
                '<strong>Обновление зависимостей:</strong> Dependabot или Renovate.',
                '<strong>Ошибки и метрики:</strong> Sentry, <code>/health</code>, Prometheus + Grafana.',
                '<strong>Откат:</strong> быстрый возврат на прошлый Docker-образ или <code>git revert</code> за 1–2 минуты.'
              ]
            }
          ],
          quiz: {
            question: 'Какой самый безопасный способ восстановить сервис после неудачного релиза?',
            options: [
              'Править файлы вручную на сервере',
              'Выполнить rollback на прошлый стабильный образ или git revert',
              'Удалить историю Git',
              'Ждать следующего релиза'
            ],
            correct: 1,
            explanation: 'Проверенный rollback возвращает рабочий сервис за 1–2 минуты.'
          }
        },
        {
          id: '6-5',
          title: 'Case Study: от 0 до Production и Hotfix (10 шагов)',
          duration: '18 мин',
          lead: 'Полный пошаговый жизненный цикл реального проекта (shop-api): от mkdir и git init до PR, Docker, CI/CD, релиза v1.0.0, отката и hotfix v1.0.1.',
          sections: [
            {
              heading: 'Шаги 1–3: Старт репозитория, защита main и ветка фичи',
              codes: [
                {
                  lang: 'bash',
                  title: 'Шаг 1: Инициализация и первый коммит',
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
                  title: 'Шаг 2–3: Branch Protection + Issue #1 + ветка фичи',
                  content: `# В GitHub Settings → Branches защищаем main (PR + CI checks + запрет force push)
git switch -c feat/products-api`
                }
              ]
            },
            {
              heading: 'Шаги 4–5: Проверки, коммит и Pull Request',
              code: {
                lang: 'bash',
                title: 'Линтер, тесты, diff и PR',
                content: `npm run lint && npm test
git add src/products.js tests/products.test.js
git diff --staged --stat
git commit -m "feat(products): add GET /api/products endpoint"
git push -u origin feat/products-api
gh pr create --title "feat(products): GET /api/products" --body "Closes #1"`
              }
            },
            {
              heading: 'Шаги 6–8: Docker, CI/CD, Squash Merge и релиз v1.0.0',
              codes: [
                {
                  lang: 'dockerfile',
                  title: 'Шаг 6: Dockerfile',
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
                  title: 'Шаг 7–8: После зелёного CI и Squash Merge ставим тег v1.0.0',
                  content: `git switch main && git pull --rebase origin main
git tag -a v1.0.0 -m "Release v1.0.0: Products API"
git push origin v1.0.0`
                }
              ]
            },
            {
              heading: 'Шаги 9–10: Баг в продакшене — Rollback, Hotfix и v1.0.1',
              codes: [
                {
                  lang: 'bash',
                  title: 'Шаг 9: Быстрый откат (1 минута)',
                  content: `git revert HEAD --no-edit
git push origin main`
                },
                {
                  lang: 'bash',
                  title: 'Шаг 10: Hotfix + regression-тест + v1.0.1 + очистка',
                  content: `git switch -c hotfix/price-null-check
npm test && git add .
git commit -m "fix(products): handle null price"
git push -u origin hotfix/price-null-check
# После PR → CI → Merge:
git switch main && git pull --rebase origin main
git tag -a v1.0.1 -m "Hotfix v1.0.1" && git push origin v1.0.1
git branch -d feat/products-api hotfix/price-null-check`
                }
              ],
              callout: {
                type: 'tip',
                title: 'Весь цикл одной цепочкой',
                body: '<code>Issue → Branch → Tests → Commit → PR → Review → CI → Merge → CD → v1.0.0 → Monitor → Revert/Hotfix → v1.0.1 → Cleanup</code>'
              }
            }
          ],
          quiz: {
            question: 'Что обязательно добавить вместе с исправлением бага в hotfix на шаге 10?',
            options: [
              'Ничего, только ручную правку',
              'Regression unit-тест, чтобы этот баг больше не вернулся',
              'Удалить все старые теги',
              'Отключить линтер'
            ],
            correct: 1,
            explanation: 'Regression-тест гарантирует, что CI поймает эту ошибку, если кто-то снова её внесёт.'
          }
        }
      ]
    }
  ],

  cheatsheet: [
    {
      category: 'Основы',
      icon: '◈',
      items: [
        { cmd: 'git init', desc: 'Создать новый Git-репозиторий в текущей папке' },
        { cmd: 'git clone <url>', desc: 'Клонировать удалённый репозиторий' },
        { cmd: 'git status', desc: 'Статус изменённых, staged и новых файлов' },
        { cmd: 'git add .', desc: 'Добавить все изменения в Staging Area' },
        { cmd: 'git add -p', desc: 'Выборочно добавить фрагменты файла (patch)' },
        { cmd: 'git commit -m "сообщение"', desc: 'Зафиксировать staged-изменения в коммите' },
        { cmd: 'git diff --staged', desc: 'Показать изменения, готовые к коммиту' }
      ]
    },
    {
      category: 'Ветки & Merge',
      icon: '⎇',
      items: [
        { cmd: 'git branch -a', desc: 'Список всех локальных и удалённых веток' },
        { cmd: 'git switch -c feat/name', desc: 'Создать новую ветку и перейти в неё' },
        { cmd: 'git switch -', desc: 'Быстро вернуться на предыдущую ветку' },
        { cmd: 'git merge feat/name', desc: 'Слить указанную ветку в текущую' },
        { cmd: 'git merge --no-ff feat/name', desc: 'Слияние с обязательным merge-коммитом' },
        { cmd: 'git merge --abort', desc: 'Отменить конфликтный merge' },
        { cmd: 'git branch -d feat/name', desc: 'Безопасно удалить слитую ветку' }
      ]
    },
    {
      category: 'Remote & Команда',
      icon: '⇄',
      items: [
        { cmd: 'git remote -v', desc: 'Список подключённых удалённых серверов' },
        { cmd: 'git fetch origin', desc: 'Скачать обновления с сервера без изменения кода' },
        { cmd: 'git pull --rebase', desc: 'Подтянуть изменения без лишних merge-коммитов' },
        { cmd: 'git push -u origin <branch>', desc: 'Запушить ветку и привязать upstream' },
        { cmd: 'git push --force-with-lease', desc: 'Безопасный force-push после rebase' }
      ]
    },
    {
      category: 'Откат & Спасение',
      icon: '↺',
      items: [
        { cmd: 'git restore <file>', desc: 'Отменить незакоммиченные изменения в файле' },
        { cmd: 'git restore --staged <file>', desc: 'Убрать файл из staging (код сохраняется)' },
        { cmd: 'git reset --soft HEAD~1', desc: 'Отменить последний коммит, оставив код в staging' },
        { cmd: 'git reset --hard HEAD~1', desc: 'Удалить последний коммит и все локальные правки' },
        { cmd: 'git revert <hash>', desc: 'Безопасно отменить запушенный коммит новым коммитом' },
        { cmd: 'git reflog', desc: 'Журнал HEAD для восстановления потерянных коммитов' }
      ]
    },
    {
      category: 'Middle & Senior',
      icon: '⚡',
      items: [
        { cmd: 'git stash push -u -m "wip"', desc: 'Временно сохранить работу с untracked файлами' },
        { cmd: 'git stash pop', desc: 'Вернуть последний stash и удалить из стека' },
        { cmd: 'git rebase -i HEAD~4', desc: 'Интерактивный rebase (squash/reword/drop)' },
        { cmd: 'git cherry-pick <hash>', desc: 'Скопировать один коммит в текущую ветку' },
        { cmd: 'git bisect start', desc: 'Найти баг бинарным поиском по истории' },
        { cmd: 'git worktree add ../fix hotfix', desc: 'Открыть другую ветку в отдельной папке' }
      ]
    },
    {
      category: 'Инспекция & Internals',
      icon: '◎',
      items: [
        { cmd: 'git show <hash>', desc: 'Показать все изменения внутри одного коммита' },
        { cmd: 'git blame -L 10,25 <file>', desc: 'Узнать, кто и когда написал конкретные строки' },
        { cmd: 'git log -S "keyword"', desc: 'Найти коммит, где добавили или удалили текст' },
        { cmd: 'git cat-file -p HEAD', desc: 'Посмотреть внутреннее содержимое объекта HEAD' },
        { cmd: 'git tag -a v1.0.0 -m "Release"', desc: 'Создать аннотированный релизный тег' }
      ]
    }
  ],

  rescue: [
    {
      title: 'Опечатался в сообщении последнего коммита (ещё не пушил)',
      severity: 'safe',
      severityLabel: 'Безопасно',
      solution: 'Пока коммит не отправлен на сервер, измените сообщение через <code>--amend</code>.',
      commands: `git commit --amend -m "feat(auth): исправленное сообщение"`
    },
    {
      title: 'Забыл добавить файл в последний коммит (ещё не пушил)',
      severity: 'safe',
      severityLabel: 'Безопасно',
      solution: 'Добавьте файл в staging и объедините с последним коммитом без смены текста.',
      commands: `git add забытый-файл.js\ngit commit --amend --no-edit`
    },
    {
      title: 'Закоммитил не в ту ветку (например, прямо в main)',
      severity: 'warn',
      severityLabel: 'Осторожно',
      solution: 'Создайте новую ветку на текущем коммите, затем откатите <code>main</code> на 1 коммит назад.',
      commands: `git branch feat/my-work\ngit reset --hard HEAD~1\ngit switch feat/my-work`
    },
    {
      title: 'Нужно отменить УЖЕ ЗАПУШЕННЫЙ коммит',
      severity: 'warn',
      severityLabel: 'Для команды',
      solution: 'В общей ветке используйте только <code>git revert</code> — он безопасен для всех.',
      commands: `git revert <commit-hash>\ngit push origin main`
    },
    {
      title: 'Случайно выполнил git reset --hard или git branch -D!',
      severity: 'high',
      severityLabel: 'Спасение',
      solution: 'Все закоммиченные изменения хранятся в <code>git reflog</code> 30+ дней.',
      commands: `git reflog\ngit switch -c recovered-branch HEAD@{2}`
    },
    {
      title: 'Попал в состояние Detached HEAD',
      severity: 'safe',
      severityLabel: 'Безопасно',
      solution: 'Сохраните коммиты в новой ветке или просто вернитесь на <code>main</code>.',
      commands: `git switch -c saved-work\n# Или вернуться:\ngit switch main`
    },
    {
      title: 'Случайно закоммитил .env или секретный ключ',
      severity: 'high',
      severityLabel: 'Безопасность',
      solution: 'Удалите из отслеживания и добавьте в <code>.gitignore</code>. Если уже запушили — немедленно перевыпустите (rotate) ключи!',
      commands: `git rm --cached .env\necho ".env" >> .gitignore\ngit add .gitignore\ngit commit -m "chore: remove .env"`
    }
  ],

  interview: [
    {
      level: 'Junior',
      q: 'В чём разница между Git и GitHub?',
      a: 'Git — локальная распределённая система контроля версий (CLI-инструмент). GitHub — облачная платформа для хостинга Git-репозиториев, Pull Request, Issues и CI/CD.'
    },
    {
      level: 'Junior',
      q: 'Чем git fetch отличается от git pull?',
      a: 'git fetch лишь скачивает новые коммиты и ссылки с сервера в локальный .git, не меняя рабочие файлы. git pull выполняет fetch + merge (или rebase) сразу в вашу текущую ветку.'
    },
    {
      level: 'Junior',
      q: 'Назовите 3 основные зоны в Git.',
      a: '1) Working Directory (редактируемые файлы), 2) Staging Area / Index (изменения, подготовленные к коммиту), 3) Repository (папка .git — постоянная история коммитов).'
    },
    {
      level: 'Middle',
      q: 'В чём разница между git stash pop и git stash apply?',
      a: 'Обе команды возвращают изменения из stash в рабочую папку. Разница в том, что pop при успешном применении удаляет запись из стека stash, а apply оставляет её там.'
    },
    {
      level: 'Middle',
      q: 'В чём разница между git merge и git rebase? Когда что применять?',
      a: 'merge сохраняет историю как есть и создаёт merge-коммит. rebase переносит ваши коммиты поверх целевой ветки, создавая линейную историю и новые хеши. Личную ветку удобно обновлять через rebase, а общие запушенные ветки ребейзить нельзя.'
    },
    {
      level: 'Middle',
      q: 'Чем отличаются git reset (--soft, --mixed, --hard) и git revert?',
      a: 'reset сдвигает указатель HEAD назад, переписывая локальную историю (--soft сохраняет staging, --mixed очищает staging, --hard стирает и рабочие правки). revert создаёт новый коммит, отменяющий старый — безопасно для общих веток.'
    },
    {
      level: 'Senior',
      q: 'Как устроена объектная модель Git (blob, tree, commit, tag)?',
      a: 'Git — это content-addressable filesystem. blob хранит содержимое файла без имени, tree — структуру папок и имена файлов, commit — ссылку на корневой tree, родителей, автора и сообщение, annotated tag — метаданные релиза. Всё адресуется по SHA-хешу.'
    },
    {
      level: 'Senior',
      q: 'Зачем нужен git push --force-with-lease вместо --force?',
      a: '--force слепо перезаписывает удалённую ветку. --force-with-lease проверяет, что на сервере нет новых коммитов коллег после вашего последнего fetch, предотвращая потерю чужой работы.'
    },
    {
      level: 'Senior',
      q: 'Когда git reflog спасёт, а когда не сможет помочь?',
      a: 'reflog записывает локальные перемещения HEAD (обычно 30–90 дней) и спасает после reset --hard, неудачного rebase или branch -D, если код был закоммичен. Но незакоммиченные правки и действия на чужом ПК reflog не восстанавливает.'
    },
    {
      level: 'Senior',
      q: 'Как выбрать между Trunk-Based Development и GitFlow в большой команде?',
      a: 'Если команда часто деплоит в продакшен через CI/CD, лучше подходит Trunk-Based Development (или GitHub Flow) + Feature Flags — минимум конфликтов. Если нужно долго поддерживать несколько версий продукта параллельно (v1.x, v2.x), лучше GitFlow или release-ветки.'
    }
  ],

  missions: [
    { id: 'm-commit', title: '1. Первый новый коммит', desc: 'Создайте файл, добавьте в staging и сделайте коммит.', hint: 'touch app.js → git add . → git commit -m "feat: app"' },
    { id: 'm-branch', title: '2. Создайте ветку', desc: 'Создайте новую ветку помимо main и перейдите в неё.', hint: 'git switch -c feat/login' },
    { id: 'm-branch-commit', title: '3. Коммит в ветке', desc: 'Сделайте хотя бы 1 коммит в новой ветке.', hint: 'touch login.js → git add . → git commit -m "feat: login"' },
    { id: 'm-merge', title: '4. Практика Merge', desc: 'Вернитесь в main и слейте feature-ветку.', hint: 'git switch main → git merge feat/login' },
    { id: 'm-stash', title: '5. Использование Stash', desc: 'Временно сохраните изменения командой git stash.', hint: 'touch wip.js → git stash' }
  ]
};
