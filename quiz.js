/* Quiz engine: validate a quiz file, build rounds, score. Browser: window.Quiz. Node: require('./quiz.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Quiz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function text(v, lang) { return v == null ? '' : typeof v === 'string' ? v : (v[lang] || v.en || v[Object.keys(v)[0]] || ''); }
  /** returns a list of problems; empty means the file is fine */
  function validate(data) {
    var errs = [], qs = data && data.questions;
    if (!Array.isArray(qs) || !qs.length) return ['The file needs a "questions" list.'];
    var ids = {};
    qs.forEach(function (q, i) {
      var at = 'Question ' + (i + 1) + ': ';
      if (!q || !text(q.question, 'en')) errs.push(at + 'missing "question".');
      if (!q || !Array.isArray(q.options) || q.options.length < 2) errs.push(at + 'needs at least 2 options.');
      else if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length || q.answer % 1) errs.push(at + '"answer" must be the number of the right option, counting from 0.');
      if (q && q.id) { if (ids[q.id]) errs.push(at + 'id "' + q.id + '" is used twice.'); ids[q.id] = 1; }
    });
    return errs;
  }
  function categories(data) { var c = []; (data.questions || []).forEach(function (q) { if (q.category && c.indexOf(q.category) < 0) c.push(q.category); }); return c; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /** n questions from chosen categories, options shuffled; each item keeps its correct index */
  function round(data, n, cats, r) {
    var pool = (data.questions || []).filter(function (q) { return !cats || !cats.length || cats.indexOf(q.category) >= 0; });
    return shuffle(pool, r).slice(0, n || 10).map(function (q) {
      var order = shuffle(q.options.map(function (_, i) { return i; }), r);
      return { id: q.id, category: q.category, question: q.question, note: q.note, options: order.map(function (i) { return q.options[i]; }), answer: order.indexOf(q.answer) };
    });
  }
  function grade(correct, total) {
    var p = total ? correct / total : 0;
    return { pct: Math.round(p * 100), en: p === 1 ? 'Perfect score!' : p >= 0.8 ? 'Excellent!' : p >= 0.5 ? 'Good effort!' : 'Keep reading the stories and try again.', ml: p === 1 ? 'മുഴുവൻ മാർക്കും!' : p >= 0.8 ? 'മികച്ചത്!' : p >= 0.5 ? 'നല്ല ശ്രമം!' : 'കഥകൾ വായിച്ച് വീണ്ടും ശ്രമിക്കൂ.' };
  }
  return { text: text, validate: validate, categories: categories, rng: rng, shuffle: shuffle, round: round, grade: grade };
});
