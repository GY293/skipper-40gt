# Project context: Капитан 40 БТ (Skipper up to 40 GT)

Read this first. It records purpose, structure, rules and the state of the work.
Last evaluated: 2026-12-23, at commit 10f5340 (all 50 tests passed in Chromium).

## Purpose
A free, offline trainer for the Bulgarian theory exam "Водач на кораб до 40 БТ".
All 848 official questions of ИА „Морска администрация" (file dated 14.01.2016),
in Bulgarian and unofficial English, with explanations. Used mostly on phones.
Live: https://gy293.github.io/skipper-40gt/

## Structure
No framework, no build step, no backend. Plain HTML/CSS/JS.

| Path | Role |
|---|---|
| `index.html` (~1 MB) | The website: styles, data, app code. Pictures load from `img/` |
| `captain_40_GT.html` (~1.9 MB) | Same app as one downloadable file, pictures embedded as base64 |
| `img/` | 258 WebP pictures: `q<N>` for a question, `a<N>_<k>` for an answer |
| `sw.js` | Offline cache. `CACHE` is the version, `PICS` lists every picture |
| `manifest.webmanifest`, `icon-*.png` | Installable app |
| `tests/` | Playwright + `node --test`; see `tests/README.md` |
| `.github/workflows/test-and-publish.yml` | Tests in Chromium and WebKit, then publishes `main` to Pages |

Inside `index.html`, two very long lines hold the data (never print them whole):
- `DATA`: `groups`, `topics`, `q`. A question is
  `[number, topic, text, [4 answers], correctIndex, picture|null, [answer pictures]|absent]`
- `IMG` (picture paths or base64), `IMGD` (sizes), `EXPL` (Bulgarian explanations)
- `EN`: `topics`, `groups`, `q[number]=[text,[4 answers]]`, `expl[number]`

App code follows: `EXAM` (exam distribution), `REL_G` (similar questions),
`STR` (interface text bg/en), `NOTES_BG`/`NOTES_EN` (in-app guide), then `render*` functions.
Progress is in `localStorage` under `kapitan40.v1`; nothing leaves the device.

## Exam and learning rules
- 60 questions, 60 minutes, 85% to pass (adjustable in settings).
- Distribution weights 15/20/15/5/5: COLREG+IALA, navigation, seamanship, technical, legislation.
- Smart review: wrong first, then due (1 day, 3 days), then new; learned = 3 in a row, back every 10 days.

| Section | Questions |
|---|---|
| Корабоводене | 254 |
| Морско дело | 124, plus 19 stability questions with no topic in the official file |
| Техническа подготовка | 51 |
| Законодателство | 62 |
| МППСМ и ЯЛА | 338 |

## Rules for changes
1. Never "fix" an official answer. `tests/answer-key.json` is the reference; known errors in
   the official file (6 and 653, 843, 462, 257, 567) are described in the in-app guide.
2. Everything except `IMG` must be identical in `index.html` and `captain_40_GT.html`. A test enforces it.
3. Bump `CACHE` in `sw.js` when published files change; add new pictures to `PICS`.
4. Every visible text needs Bulgarian and English. Sections, explanations and translation
   are unofficial and must stay labelled so.
5. Must fit a 320 px screen, with tap targets of at least 40 px.
6. Keep saved progress readable: do not change `kapitan40.v1` without a migration.
7. Pushing to `main` publishes the site once tests pass.

Run tests: `npm install && npm test`. In a Claude cloud session, do not install Playwright;
link the preinstalled one instead:
`mkdir -p node_modules && ln -sfn "$(npm root -g)/playwright" node_modules/playwright && npm test`
(about 40 s). WebKit runs in GitHub Actions.

## Evaluation
Strong: complete question set, answers guarded by a key, bilingual, offline, good test
coverage, publishing gated on tests, no dependencies at run time.

Weak spots and risks:
- The app is kept twice and there is no script in the repo that generates one file from the other.
- Data and code share one large file, so diffs are hard to review.
- The course is hard-coded: 848, title, storage key, exam distribution, REL_G, tests, cache list.
- The question file is from 2016; legislation and fines may be outdated.
- Explanations have not been checked by a specialist.
- Progress exists on one device only; there is no export or import.

## Planned second course: ВМК за спорт и развлечение по ВВПЕ
Goal: the same trainer for "ВОДАЧ НА МАЛЪК КОРАБ ЗА СПОРТ И РАЗВЛЕЧЕНИЕ ПО ВВПЕ"
(ВВПЕ = вътрешни водни пътища на Европа, European inland waterways).
Status 2026-12-23: source found and checked, nothing built. Waiting for the owner's go-ahead.

### Source
Official file: https://www.marad.bg/sites/default/files/upload/documents/2019-10/VMK_sport_razvl_VVPE.xlsx
(linked as "ВМК за спорт и развлечение" from https://www.marad.bg/bg/node/1250). Not stored in this repo.
- One sheet, columns: section, question, answers а–г. Section is filled only on its first row.
- **146 questions**, 64 with a picture. The picture is anchored one row BELOW its question.
- The correct answer is the one in bold blue (FF0000FF); every question has exactly one.
- 10 questions have fewer than 4 answers (rows 54, 55, 57, 63, 91, 93, 150, 152, 154, 160); the current app
  and tests expect 4. Only 108 question texts are unique, because picture questions repeat the text.
- Cross-check: https://captain-questionnaire-beta.netlify.app/course/3 (kapitani.bg, third party) has the
  same 146 questions, answers and correct answers, 0 differences. Pictures were not compared.

| Section in the file | Questions |
|---|---|
| ОППД общи положения, термини и определения | 14 |
| Обща подготовка | 54 |
| ОППД изображения фарватер | 8 |
| Законодателство | 8 |
| ОППД звукова сигнализация | 5 |
| ОППД зрителна нощна | 12 |
| ОППД зрителна дневна | 13 |
| ОППД сигнализация мостове | 6 |
| ОППД сигнализация воден път | 26 |

Only 2 question texts also occur in the 848, so translation and explanations must be written anew.

### Open point: is this still a separate exam?
Наредба № 6 (17.06.2021, amended to 06.01.2026), чл. 53, names only "водач на малък кораб";
the sport and recreation qualification was a separate one in the 2012 ordinance. The official exam note
(17.01.2022) describes one "водач на малък кораб" test: 60 questions, 60 minutes, 85%,
30 from Danube rules + European inland navigation rules, 30 from general training + sport and recreation.
That test also draws on two more files on the same page: `VMK_obsta_podg.xlsx` (118 questions) and
`VMK_OPPD.xlsx` (183, one without a marked answer), which overlap partly with the 146.
The third-party site uses 30 questions and a pass at 26 for the 146-question course; no official source
for that was found. Confirm the exam with ИАМА or the training centre before fixing the exam mode.
Чл. 54: holders of "водач на кораб до 40 БТ" do not need the preparatory course for "водач на малък кораб".

### Suggested approach
Move course-specific values into a course definition; give the new course its own storage key and
answer key; add a script that builds the single file. Decide with the owner whether it is a second
course in this app or a separate page.
