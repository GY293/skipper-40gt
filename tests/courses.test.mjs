// The start screen and the two courses: each keeps its own progress, language and
// theme are shared, and progress saved before there were two courses is kept.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { serve, launch, newPage, openApp } from './helpers.mjs';

let srv, browser;
before(async () => { srv = await serve(); browser = await launch(); });
after(async () => { await browser.close(); await srv.close(); });

const saved = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const seen = (page, course) => page.textContent(`.course[data-course=${course}] .tile b >> nth=0`);

test('a new visit starts with the choice of course; the button leads back to it', async () => {
  const page = await newPage(browser);
  await page.goto(srv.url);
  await page.waitForSelector('.course');
  assert.equal(await page.locator('.course').count(), 2);
  assert.equal(await page.locator('.tabbar').count(), 0);
  await page.click('.course[data-course=vvpe] .btn.accent');
  assert.deepEqual(await page.evaluate(() => [CID, view, Q.length]), ['vvpe', 'home', 146]);
  for (const tab of ['home', 'practice', 'stats', 'find', 'more']) {
    await page.evaluate(t => goTab(t), tab);
    await page.click('.courses');
    assert.equal(await page.evaluate(() => view), 'start', `back from ${tab}`);
    await page.click('.course[data-course=vvpe] .btn.accent');
  }
  await page.reload(); await page.waitForSelector('.tabbar');
  assert.equal(await page.evaluate(() => CID), 'vvpe', 'reloading stays in the course');
  assert.deepEqual(page.errors, []);
  await page.ctx.close();
});

test('progress, stars, notes, excluded, settings, exams and a running session are separate', async () => {
  const page = await newPage(browser);
  await openApp(page, srv.url, 'bg', 'k40');
  await page.evaluate(() => { openNumber(5); choose(QQ(5).c); store.star[5] = 1; store.qnote[5] = 'first'; setEx(6, true); store.cfg.examN = 40; startSession('exam', examPick(), { k: 'exam' }); finish(); startSession('practice', [1, 2], { k: 'all' }); openStart(); });
  const first = await saved(page, 'kapitan40.v1');
  await page.click('.course[data-course=vvpe] .btn.accent');
  assert.deepEqual(await page.evaluate(() => [store.stats, store.star, store.qnote, store.excluded, store.hist, store.session, store.cfg.examN]), [{}, {}, {}, {}, [], null, 30]);
  await page.evaluate(() => { openNumber(5); choose([0, 1, 2, 3].find(k => k !== QQ(5).c)); store.qnote[5] = 'second'; save(); });
  await page.evaluate(() => { startSession('exam', examPick(), { k: 'exam' }); finish(); openStart(); });
  assert.deepEqual(await saved(page, 'kapitan40.v1'), first, 'first course untouched');
  assert.equal((await saved(page, 'kapitan.vvpe.v2')).qnote[5], 'second');
  assert.deepEqual([await seen(page, 'k40'), await seen(page, 'vvpe')], ['1', '1']);
  assert.equal(await page.locator('.course[data-course=k40] .live').count(), 1);
  assert.equal(await page.locator('.course[data-course=vvpe] .live').count(), 0);
  // deleting the progress of one course leaves the other
  await page.click('.course[data-course=vvpe] .btn.accent');
  await page.evaluate(() => { settingsOpen = true; goTab('more'); });
  await page.click('.panel .row .btn.quiet');
  assert.deepEqual((await saved(page, 'kapitan.vvpe.v2')).stats, {});
  assert.deepEqual(await saved(page, 'kapitan40.v1'), first);
  assert.deepEqual(page.errors, []);
  await page.ctx.close();
});

test('a note still being saved goes to its own course', async () => {
  const page = await newPage(browser);
  await openApp(page, srv.url, 'bg', 'k40');
  await page.evaluate(() => { openNumber(7); document.querySelector('.qnote .link').click(); const ta = document.querySelector('.qnote textarea'); ta.value = 'mine'; ta.dispatchEvent(new Event('input')); openCourse('vvpe'); });
  await page.waitForTimeout(600);
  assert.equal((await saved(page, 'kapitan40.v1')).qnote[7], 'mine');
  assert.deepEqual(await page.evaluate(() => store.qnote), {});
  await page.ctx.close();
});

test('progress saved before the second course existed is still there', async () => {
  const page = await newPage(browser);
  await page.goto(srv.url);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('kapitan40.v1', JSON.stringify({ stats: { 1: [3, 0, 1], 2: [0, 1, 0] }, mem: { 1: [3, Date.now()], 2: [0, Date.now()] }, star: { 9: 1 }, hist: [[Date.now(), 60, 55, 85, 1e6]], lang: 'en', theme: 'dark', v: 4 })); });
  await page.reload(); await page.waitForSelector('.course');
  assert.equal(await seen(page, 'k40'), '2');
  assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dataset.theme]), ['en', 'dark']);
  await page.click('.course[data-course=k40] .btn.accent');
  assert.deepEqual(await page.evaluate(() => [store.stats[1], store.star[9], store.hist.length]), [[3, 0, 1], 1, 1]);
  await page.ctx.close();
});

test('language and theme are shared', async () => {
  const page = await newPage(browser);
  await page.goto(srv.url); await page.waitForSelector('.course');
  await page.click('.langbtn'); await page.click('.themebtn');
  const dark = await page.evaluate(() => isDark());
  for (const c of ['k40', 'vvpe']) {
    await page.evaluate(id => openCourse(id), c);
    assert.deepEqual(await page.evaluate(() => [store.lang, isDark()]), ['en', dark]);
  }
  await page.click('.topbar .langbtn');
  await page.evaluate(() => openCourse('k40'));
  assert.equal(await page.evaluate(() => store.lang), 'bg');
  await page.ctx.close();
});

test('second course: practice exam split, answers never shuffled where they are letters', async () => {
  const page = await newPage(browser);
  await openApp(page, srv.url, 'bg', 'vvpe');
  assert.deepEqual(await page.evaluate(() => examQuota(30)), [4, 11, 2, 5, 8]);
  await page.click('.card .btn.accent');
  assert.equal(await page.evaluate(() => store.session.ids.length), 30);
  const bad = await page.evaluate(() => { const out = []; for (let i = 0; i < 20; i++) { for (const n of C.fixed) if (ansOrder(n).join() !== '0,1,2,3') out.push(n); if (ansOrder(143).length !== 2 || ansOrder(122).length !== 3) out.push('count'); } return out; });
  assert.deepEqual(bad, []);
  // a key for an answer that does not exist does nothing
  await page.evaluate(() => { store.session = null; openNumber(143); });
  await page.keyboard.press('4');
  assert.deepEqual(await page.evaluate(() => browse.ans), {});
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(() => Object.keys(browse.ans).length), 1);
  assert.deepEqual(page.errors, []);
  await page.ctx.close();
});

test('second course: progress saved under the old numbers moves to the current ones, once', async () => {
  const page = await newPage(browser);
  await openApp(page, srv.url, 'bg', 'k40');
  const old = {
    v: 4, stats: { 1: [1, 0, 1], 15: [2, 1, 0], 69: [3, 0, 1], 146: [0, 1, 0] }, mem: { 69: [3, 5] }, star: { 77: 1 }, qnote: { 85: 'моя' },
    excluded: { 68: 9 }, drawn: { 84: 2 }, hist: [[1, 30, 27, 90, 5]],
    session: { mode: 'practice', ids: [69, 15, 10069], ans: { 69: 1 }, perm: { 69: [0, 1, 2, 3] }, flags: {}, i: 1, lab: { k: 'all' }, start: 1 },
  };
  await page.evaluate(o => localStorage.setItem('kapitan.vvpe.v1', JSON.stringify(o)), old);
  await page.reload();
  await page.evaluate(() => openCourse('vvpe'));
  const get = () => page.evaluate(() => { const { stats, mem, star, qnote, excluded, drawn, hist, session: s } = store; return { stats, mem, star, qnote, excluded, drawn, hist, ids: s.ids, ans: s.ans, perm: s.perm, i: s.i }; });
  const want = {
    stats: { 1: [1, 0, 1], 85: [2, 1, 0], 15: [3, 0, 1], 84: [0, 1, 0] }, mem: { 15: [3, 5] }, star: { 139: 1 }, qnote: { 23: 'моя' },
    excluded: { 138: 9 }, drawn: { 146: 2 }, hist: old.hist, ids: [15, 85, 10015], ans: { 15: 1 }, perm: { 15: [0, 1, 2, 3] }, i: 1,
  };
  assert.deepEqual(await get(), want);
  await page.evaluate(() => save());
  await page.reload();
  await page.evaluate(() => openCourse('vvpe'));
  assert.deepEqual(await get(), want, 'converted only once');
  assert.deepEqual(await saved(page, 'kapitan.vvpe.v1'), old, 'the old copy is untouched');
  assert.deepEqual(page.errors, []);
  await page.ctx.close();
});
