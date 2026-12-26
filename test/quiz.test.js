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
  const r = Q.round(data, 10, ['Kerala'], Q.rng(4));
  assert.equal(r.length, 4);
  r.forEach(item => { const orig = data.questions.find(q => q.id === item.id); assert.equal(item.options[item.answer].en, orig.options[orig.answer].en); });
  assert.equal(Q.text({ en: 'a', ml: 'ബ' }, 'ml'), 'ബ'); assert.equal(Q.text('plain', 'ml'), 'plain');
  assert.equal(Q.grade(9, 10).en, 'Excellent!'); assert.equal(Q.grade(0, 0).pct, 0);
});
