const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const Q = require('../quiz.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'questions.json'), 'utf8'));
test('bundled questions are valid and bilingual', () => {
  assert.deepEqual(Q.validate(data), []);
  assert.ok(data.questions.length >= 30);
  data.questions.forEach(q => { assert.ok(/[\u0D00-\u0D7F]/.test(q.question.ml), q.id); q.options.forEach(o => assert.ok(o.en && o.ml, q.id)); assert.equal(new Set(q.options.map(o => o.en)).size, q.options.length, q.id); });
  assert.deepEqual(Q.categories(data), ['Ramayana', 'Mahabharata', 'Puranas', 'Kerala']);
});
test('validation messages', () => {
  assert.deepEqual(Q.validate({}), ['The file needs a "questions" list.']);
  const e = Q.validate({ questions: [{ id: 'a', question: 'x', options: ['1'], answer: 0 }, { id: 'a', question: 'y', options: ['1', '2'], answer: 5 }] });
  assert.equal(e.length, 3); assert.match(e[1], /counting from 0/); assert.match(e[2], /used twice/);
});
test('rounds keep the right answer', () => {
  const r = Q.round(data, 20, ['Kerala'], Q.rng(4));
  assert.equal(r.length, 9);
  r.forEach(item => { const orig = data.questions.find(q => q.id === item.id); assert.equal(item.options[item.answer].en, orig.options[orig.answer].en); });
  assert.equal(Q.text({ en: 'a', ml: 'ബ' }, 'ml'), 'ബ'); assert.equal(Q.text('plain', 'ml'), 'plain');
  assert.equal(Q.grade(9, 10).en, 'Excellent!'); assert.equal(Q.grade(0, 0).pct, 0);
});
test('levels, 50:50, points and daily', () => {
  data.questions.forEach(q => assert.ok(Q.LEVELS.includes(q.level), q.id));
  assert.ok(data.questions.length >= 60);
  const e = Q.roundAt(data, 99, null, Q.rng(2), 'easy'); assert.ok(e.length >= 15); e.forEach(x => assert.equal(x.level, 'easy'));
  const it = Q.round(data, 1, null, Q.rng(5))[0], hide = Q.fifty(it, Q.rng(1)); assert.equal(hide.length, 2); assert.ok(!hide.includes(it.answer));
  assert.equal(Q.points(false, 10, 15), 0); assert.equal(Q.points(true, 0, 0), 10); assert.equal(Q.points(true, 15, 15), 15); assert.equal(Q.points(true, 6, 15), 12);
  assert.deepEqual(Q.daily(data, '2026-12-27'), Q.daily(data, '2026-12-27')); const dq = Q.daily(data, '2026-12-27'); assert.equal(dq.options.length, 4);
});
test('teams, records, retry and builder', () => {
  const t = Q.teams(['Amma', 'Kids']); Q.teamAnswer(t, 10); Q.teamAnswer(t, 15); Q.teamAnswer(t, 0); assert.deepEqual(t.scores, [10, 15]); assert.equal(t.turn, 1);
  assert.deepEqual(Q.leader(t), { best: 15, who: ['Kids'], tie: false });
  let s = Q.record({}, 'Ramayana', 7, 10); s = Q.record(s, 'Ramayana', 5, 10); assert.deepEqual(s.Ramayana, { best: 70, played: 2 });
  assert.equal(Q.wrongOnly(data, ['q1', 'k2']).questions.length, 2);
  assert.match(Q.makeQuestion({ en: 'x', options: [{ en: 'a' }] }).error, /2 options/);
  const m = Q.makeQuestion({ en: 'Who?', ml: 'ആര്?', options: [{ en: 'A', ml: 'എ' }, { en: 'B' }, {}], answer: 1, level: 'hard' }, 3).question;
  assert.deepEqual(m, { id: 'my3', category: 'My questions', level: 'hard', question: { en: 'Who?', ml: 'ആര്?' }, options: [{ en: 'A', ml: 'എ' }, 'B'], answer: 1 });
  assert.deepEqual(Q.validate({ questions: [m] }), []);
});
