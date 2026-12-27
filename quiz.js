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
      return { id: q.id, level: q.level, category: q.category, question: q.question, note: q.note, options: order.map(function (i) { return q.options[i]; }), answer: order.indexOf(q.answer) };
    });
  }
  function grade(correct, total) {
    var p = total ? correct / total : 0;
    return { pct: Math.round(p * 100), en: p === 1 ? 'Perfect score!' : p >= 0.8 ? 'Excellent!' : p >= 0.5 ? 'Good effort!' : 'Keep reading the stories and try again.', ml: p === 1 ? 'മുഴുവൻ മാർക്കും!' : p >= 0.8 ? 'മികച്ചത്!' : p >= 0.5 ? 'നല്ല ശ്രമം!' : 'കഥകൾ വായിച്ച് വീണ്ടും ശ്രമിക്കൂ.' };
  }
  var LEVELS = ['easy', 'medium', 'hard'];
  /** same as round(), limited to one level when level is set */
  function roundAt(data, n, cats, r, level) { if (!level || level === 'all') return round(data, n, cats, r); return round({ questions: (data.questions || []).filter(function (q) { return (q.level || 'medium') === level; }) }, n, cats, r); }
  /** 50:50 — two wrong options to hide */
  function fifty(item, r) { var wrong = item.options.map(function (_, i) { return i; }).filter(function (i) { return i !== item.answer; }); return shuffle(wrong, r).slice(0, Math.max(0, Math.min(2, item.options.length - 2))).sort(); }
  /** points for an answer: 10 for right, plus up to 5 for speed when timed */
  function points(ok, secLeft, secTotal) { if (!ok) return 0; return 10 + (secTotal ? Math.round(5 * Math.max(0, secLeft) / secTotal) : 0); }
  /** the same question for everyone on a given day */
  function daily(data, ymd) { var qs = data.questions || [], h = 0, s = String(ymd); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; var q = qs[h % qs.length]; return round({ questions: [q] }, 1, null, rng(h + 1))[0]; }
  /** team play: whose turn it is and the scores */
  function teams(names) { return { names: names.slice(), scores: names.map(function () { return 0; }), turn: 0 }; }
  function teamAnswer(t, pts) { t.scores[t.turn] += pts; t.turn = (t.turn + 1) % t.names.length; return t; }
  function leader(t) { var best = Math.max.apply(null, t.scores), who = t.names.filter(function (_, i) { return t.scores[i] === best; }); return { best: best, who: who, tie: who.length > 1 }; }
  /** best score per topic, kept as { topic: { best, played } } */
  function record(stats, topic, correct, total) { stats = stats || {}; var k = topic || 'All', s = stats[k] || { best: 0, played: 0 }, pct = total ? Math.round(correct / total * 100) : 0; s.played++; if (pct > s.best) s.best = pct; stats[k] = s; return stats; }
  /** questions a player got wrong, for a retry round */
  function wrongOnly(data, ids) { return { questions: (data.questions || []).filter(function (q) { return ids.indexOf(q.id) >= 0; }) }; }
  /** build a question from a simple form; returns { question } or { error } */
  function makeQuestion(f, n) {
    var opts = (f.options || []).map(function (o) { return { en: String(o.en || '').trim(), ml: String(o.ml || '').trim() }; }).filter(function (o) { return o.en || o.ml; });
    if (!String(f.en || '').trim() && !String(f.ml || '').trim()) return { error: 'Write the question.' };
    if (opts.length < 2) return { error: 'Give at least 2 options.' };
    var ans = +f.answer || 0; if (ans >= opts.length) return { error: 'The right answer must be one of the options you filled in.' };
    function pair(o) { return o.ml && o.en ? o : (o.en || o.ml); }
    return { question: { id: 'my' + (n || 1), category: String(f.category || 'My questions').trim() || 'My questions', level: LEVELS.indexOf(f.level) >= 0 ? f.level : 'medium', question: pair({ en: String(f.en || '').trim(), ml: String(f.ml || '').trim() }), options: opts.map(pair), answer: ans } };
  }
  return { LEVELS: LEVELS, roundAt: roundAt, fifty: fifty, points: points, daily: daily, teams: teams, teamAnswer: teamAnswer, leader: leader, record: record, wrongOnly: wrongOnly, makeQuestion: makeQuestion, text: text, validate: validate, categories: categories, rng: rng, shuffle: shuffle, round: round, grade: grade };
});
