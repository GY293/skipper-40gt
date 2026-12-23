# Project context

Read this first. It is written for an AI agent or a new developer. Update it when something here changes.
Last updated: 2026-12-23.

## 1. Purpose
A free study app for two Bulgarian skipper theory exams, used mostly on phones, also offline.
A start screen offers two courses with the same look and separate progress:

| Id | Course | Questions | Pictures |
|---|---|---|---|
| `k40` | Водач на кораб до 40 БТ (vessel up to 40 GT, sea) | 848 | 258 |
| `vvpe` | Водач на малък кораб за спорт и развлечение по ВВПЕ (small vessel, European inland waterways, Danube) | 146 | 64 |

Questions, answers and pictures are official, from ИА „Морска администрация" (ИАМА, the Bulgarian Maritime
Administration). Sections, explanations and the English translation were added and are unofficial.

Live: https://gy293.github.io/skipper-40gt/ (GitHub Pages, published from `main`).

## 2. Quick start
```bash
node tools/build.mjs     # after every change to index.html or img/
npm install && npm test  # Chromium
```
In a Claude cloud session do not install Playwright; link the preinstalled one, then run `npm test`:
```bash
mkdir -p node_modules && ln -sfn "$(npm root -g)/playwright" node_modules/playwright
```
The suite takes about a minute. WebKit (Safari's engine) runs only in GitHub Actions.

To release: edit `index.html` → build → raise `CACHE` in `sw.js` → test → push to `main`.
GitHub Actions tests in both browsers and publishes only if everything passes (about 5 minutes).
Users see a new version the second time they open the app, because the first opening comes from the cache.

## 3. Files
| Path | Role |
|---|---|
| `index.html` | The whole app: styles, data and code. **The only file to edit by hand for the app** |
| `captain_40_GT.html` | Generated. Same app as one file, pictures embedded as base64 |
| `tools/build.mjs` | Generates the file above and the picture list `PICS` in `sw.js` |
| `img/` | WebP pictures. `k40`: `q<N>` question, `a<N>_<k>` answer. `vvpe`: `w<N>` |
| `sw.js` | Offline cache. `CACHE` is its version |
| `manifest.webmanifest`, `icon-*.png` | Installable app |
| `tests/` | `node --test` + Playwright; `tests/README.md` lists what each file checks |
| `tests/answer-key*.json` | Official correct answers: `number: [index, text]` |
| `.github/workflows/test-and-publish.yml` | Tests, then publishes the listed files |
| `AGENTS.md`, `README.md` | Short pointers to this file. README is deliberately neutral (see 7) |

## 4. Inside `index.html`
Order: head and styles, `<script>` with the data, `<script>` with `VVPE`, `<script>` with the code.
Three lines are very long (100–500 KB). **Never print them whole**; use `cut -c1-200` or parse them with Node.

### Data
- `DATA` = `{groups:[[name,[topic ids]]], topics:[names], q:[question]}`
- question = `[number, topic, text, [4 answers], correctIndex, picture|null, [4 answer pictures]?]`;
  a missing answer is `""`
- `IMG` picture key → path (base64 in the single file), `IMGD` key → `[width, height]`
- `EXPL` number → Bulgarian explanation
- `EN` = `{topics, groups, q:{number:[text,[4 answers]]}, expl:{number:text}}`
- `VVPE` = `{data, img, imgd, expl, en}`: the second course in the same shapes

### Code
- `COURSES[id]`: everything that differs per course: storage key, exam defaults (`cfg`), exam split
  (`exam`, `examEn`), similar questions (`rel`), answers never shuffled (`fixed`), replaced texts (`str`)
  and notes (`notes`). Texts of the second course: `STR_VVPE`, `NOTES_VVPE`.
- `useCourse(id)` points the globals (`C`, `CID`, `Q`, `BYN`, `GROUPS`, `EXAM`, `store`...) at a course.
  `openCourse(id)` does that and resets the screen. `openStart()` shows the start screen.
- `STR` interface texts bg/en, read with `t(key, ...args)`; a course text wins over a shared one.
- `NOTES_BG` / `NOTES_EN` in-app guide (More → Notes). The first group is shared by both courses.
- `view` is the current screen: `start`, the tabs `home practice stats find more`, or
  `quiz browse result excluded`. `render()` redraws it with the matching `render*` function. `h()` makes elements.
- `opts(q)` lists the answers that exist, `ansOrder(id)` their order on screen, `good(q,k)` judges an answer.

To add a course: add its data, an entry in `COURSES`, its texts and notes, an answer key and an entry in
`COURSES` in `tests/helpers.mjs`. The start screen lists it by itself.

### Saved data (`localStorage`, only on the device)
| Key | Content |
|---|---|
| `kapitan40.v1` | Progress and settings of `k40` |
| `kapitan.vvpe.v2` | Progress and settings of `vvpe` |
| `kapitan.vvpe.v1` | Same with the old question numbers (first hours of 2026-12-23). Read once by `readSaved()` when `v2` is missing, never written |
| `kapitan.app.v1` | Shared `{lang, theme}` |

In `sessionStorage`, `kapitan.app.v1` holds the open course, so a reload stays in it; a new visit shows the start screen.
Course fields, by question number `n`: `stats[n]=[right, wrong, last was right]`, `mem[n]=[right in a row, last time ms]`,
`star[n]=1`, `qnote[n]=text` (max 500), `excluded[n]=time`, `drawn[n]=times in exams`; plus
`hist=[[time, total, right, pass %, duration ms]]` (last 200), `cfg` (settings), `session` (one running exam or practice) and `v`.
In a session, an id of 10000·k + n is the k-th repeat of question n. `load()` checks and repairs everything it reads.

## 5. Exam and learning rules
- `k40` exam: 60 questions, 60 minutes, 85%. Split 15 COLREG and IALA, 20 navigation, 15 seamanship, 5 technical, 5 legislation.
- `vvpe` exam: 30 questions, 30 minutes, 85%, split 4/11/2/5/8 by section size. **Our choice, not official** (see 9).
- Both can be changed in the settings; the split keeps its proportions. Questions drawn least often come first.
- Smart review: wrong first, then due (after 1 day, 3 days), then new. Mastered = right 3 times in a row, back every 10 days.
- `k40` sections: МППСМ и ЯЛА 338, Корабоводене 254, Морско дело 143 (19 of them have no topic in the official file),
  Техническа подготовка 51, Законодателство 62.
- `vvpe` sections: rules and sound signals 19, general training 54, legislation 8, vessel lights and day signals 25,
  fairway, bridges and signs 40.

## 6. Rules for changes
1. Never "fix" an official answer, even a wrong one. Known problems go in the in-app notes.
2. Every visible text needs Bulgarian and English. Unofficial content must stay labelled as unofficial.
3. Do not change storage keys or formats without a migration; people have progress saved.
4. Must fit a 320 px screen; tap targets at least 40 px.
5. The two courses must never share progress. `tests/courses.test.mjs` guards this.
6. Pushing to `main` publishes. Ask the owner first unless they asked for it.
7. A change to `.github/workflows/` cannot be pushed from a Claude cloud session (no `workflow` permission);
   the owner has to make it on GitHub.

## 7. Privacy
The owner wants the site hard to find in search engines and AI (2026-12-23); the repository may stay public.
- Keep the `robots`, `googlebot`, `bingbot` and `referrer` meta tags. A test checks them.
- Add no sharing descriptions, sitemap or analytics. Keep `README.md`, the manifest description and the
  repository description neutral, without exam names.
- A `robots.txt` here has no effect: crawlers read it only at the root of `gy293.github.io`.
- Never write the owner's name or email into files.
- The owner chose to leave the commit history as it is.

## 8. Sources and checks
### `k40`
Official file "Водач на кораб до 40 БТ", dated 14.01.2016. Question numbers are those of the file.
- Checked against the file on 2026-10-03 in three ways: all 848 answers match. On 2026-12-23, 847 could be compared with
  the third-party set named below: no different answers.
- Known problems in the file, kept as they are: 6 and 653 (different bulletin times), 843 (meaning of flag M),
  462 (picture of another signal), 257 (correct answer written twice, both accepted), 567 (one answer is only a faded picture).
- Bulgarian on purpose in the English version: 705–714 and 823–837.

### `vvpe`
Official file https://www.marad.bg/sites/default/files/upload/documents/2019-10/VMK_sport_razvl_VVPE.xlsx,
linked from https://www.marad.bg/bg/node/1250. Not stored here.
- One sheet, from row 3: section (only on its first row), question, answers а–г. The correct one is bold blue (`FF0000FF`).
  A picture is anchored one row **below** its question. The file has no numbers.
- **Numbering: exactly as shown on https://captain-questionnaire-beta.netlify.app/course/3** (Обучение → Всички теми,
  "Въпрос N / 146"), at the owner's request. Do not go back to the file order. The site groups by topic, so neither its
  internal `ID` nor the file order is the number: file 1–14 → 1–14, 69–76 → 15–22, 85–146 → 23–84, 15–68 → 85–138, 77–84 → 139–146.
  All 146 pages compared on 2026-12-23: number, text, answers and picture match.
- Checked on 2026-12-23: all 146 answers match the file and an independent set
  (https://captain-questionnaire-beta.netlify.app/course/3). Every picture was reviewed against its answer; only white margins were cropped.
- Only two or three answers: 53, 54, 55, 58, 122, 123, 125, 131, 143, 145.
- Never shuffled, because the answers refer to letters: 15–22, 121. Bulgarian letters on purpose in English: 15–22.
- Fairway drawings (15–22): red and white bank signs mark the right bank, green ones the left bank. That gives the
  direction of travel, and with it the side on which to leave each buoy.
- "Обща подготовка" is split into four topics in the app for convenience.

## 9. Open points
- **Is `vvpe` still a separate exam?** Наредба № 6 (17.06.2021, amended to 06.01.2026), чл. 53, names only
  "водач на малък кораб"; the 2012 ordinance had a separate sport and recreation one. ИАМА's exam note of 17.01.2022
  describes one test: 60 questions, 60 minutes, 85%; 30 from Danube rules and European inland navigation rules,
  30 from general training and sport and recreation. The owner should confirm with ИАМА or a training centre.
- That test also uses two files from the same page that are not in the app: `VMK_obsta_podg.xlsx` (118 questions)
  and `VMK_OPPD.xlsx` (183, one without a marked answer). Some of the 146 questions also appear in them. They could become more sections.
- Holders of "водач на кораб до 40 БТ" do not need the preparatory course for "водач на малък кораб" (чл. 54).
- Explanations have not been checked by a specialist. The files are from 2016 and 2019, so fines, deadlines and
  registration rules may be outdated.
- No export or import of progress; it lives on one device.
- Data and code share one large file, so diffs are hard to read.
- The workflow still publishes `README.md` with the site; harmless while the README is neutral.

## 10. History
- Until 2026-11: `k40` trainer, tests, publishing, installation guide.
- 2026-12-23: second course and start screen; build script; site closed to search engines; cleanup of unused code and docs.
