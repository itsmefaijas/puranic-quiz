(function () {
  'use strict';
  var Q = window.Quiz, $ = function (id) { return document.getElementById(id); }, data = null, items = [], i = 0, correct = 0, log = [], answered = false, r = Q.rng(Date.now() % 99991 + 1), mode = 'solo', team = null, timer = null, left = 0, usedFifty = false, wrongIds = [], SK = 'pq-bests', bests = {}, mine = [], baseData = null, curTopic = 'All';
  try { bests = JSON.parse(localStorage.getItem(SK)) || {}; mine = JSON.parse(localStorage.getItem('pq-mine')) || []; } catch (e) {}
  var TIME = 20;
  function t(v) { var l = $('lang').value; return l === 'both' ? (Q.text(v, 'ml') !== Q.text(v, 'en') ? Q.text(v, 'ml') + ' / ' + Q.text(v, 'en') : Q.text(v, 'en')) : Q.text(v, l); }
  function use(d, from) {
    var errs = Q.validate(d); if (errs.length) { $('msg').textContent = 'This file has problems: ' + errs.slice(0, 3).join(' '); return; }
    data = d; $('title').textContent = Q.text(d.title, 'en') || 'Quiz';
    var box = $('cats'); box.textContent = '';
    Q.categories(d).forEach(function (c) { var l = document.createElement('label'), x = document.createElement('input'); x.type = 'checkbox'; x.value = c; x.checked = true; l.appendChild(x); l.appendChild(document.createTextNode(' ' + c)); box.appendChild(l); });
    if (!baseData) { baseData = d; dailyQ(); } paintBests();
    $('start').disabled = false; $('msg').textContent = d.questions.length + (d.questions.length === 1 ? ' question' : ' questions') + ' ready' + (from ? ' from ' + from : '') + '.';
  }
  function load() {
    var done = function (txt) { try { use(JSON.parse(txt)); } catch (e) { $('msg').textContent = 'Could not read questions.json.'; } };
    if (window.fetch) fetch('questions.json').then(function (res) { return res.text(); }).then(done).catch(function () { $('msg').textContent = 'Open this page from a web server (or GitHub Pages) to load the questions, or choose a quiz file.'; });
    else { var x = new XMLHttpRequest(); x.open('GET', 'questions.json'); x.onload = function () { done(x.responseText); }; x.send(); }
  }
  function show() {
    var it = items[i]; answered = false; $('next').hidden = true; $('fifty').disabled = usedFifty;
    $('turn').textContent = team ? '▶ ' + team.names[team.turn] + "'s turn" : '';
    clearInterval(timer); $('timer').hidden = mode !== 'timed';
    if (mode === 'timed') { left = TIME; $('timer').textContent = left + 's'; timer = setInterval(function () { left--; $('timer').textContent = left + 's'; $('timer').classList.toggle('low', left <= 5); if (left <= 0) { clearInterval(timer); timeUp(); } }, 1000); }
    $('pos').textContent = 'Question ' + (i + 1) + ' of ' + items.length + (it.category ? ' · ' + it.category : '');
    $('score').textContent = 'Score ' + correct; $('bar').style.width = (i / items.length * 100) + '%';
    $('q').textContent = t(it.question); $('q').className = $('lang').value === 'en' ? '' : 'ml';
    var box = $('opts'); box.textContent = '';
    it.options.forEach(function (o, k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = String.fromCharCode(65 + k) + '. ' + t(o); b.className = $('lang').value === 'en' ? '' : 'ml'; b.onclick = function () { pick(k, b); }; box.appendChild(b); });
  }
  function pick(k, b) {
    if (answered) return; answered = true; var it = items[i], ok = k === it.answer;
    clearInterval(timer); var pts = Q.points(ok, left, mode === 'timed' ? TIME : 0);
    if (team) Q.teamAnswer(team, pts); else points += pts;
    if (!ok) wrongIds.push(it.id);
    if (ok) correct++; b.classList.add(ok ? 'right' : 'wrong'); $('opts').children[it.answer].classList.add('right');
    log.push({ q: t(it.question), a: t(it.options[it.answer]), ok: ok }); $('score').textContent = team ? team.names.map(function (n, k) { return n + ' ' + team.scores[k]; }).join(' · ') : 'Score ' + correct + (mode === 'timed' ? ' · ' + points + ' points' : '');
    $('next').hidden = false; $('next').textContent = i + 1 < items.length ? 'Next' : 'See result'; $('next').focus();
  }
  var points = 0;
  function timeUp() { if (answered) return; answered = true; var it = items[i]; if (team) Q.teamAnswer(team, 0); wrongIds.push(it.id); $('opts').children[it.answer].classList.add('right'); log.push({ q: t(it.question), a: t(it.options[it.answer]), ok: false, late: true }); $('next').hidden = false; $('next').textContent = i + 1 < items.length ? 'Next' : 'See result'; $('timer').textContent = "Time's up"; }
  function finish() {
    clearInterval(timer);
    bests = Q.record(bests, curTopic, correct, log.length); try { localStorage.setItem(SK, JSON.stringify(bests)); } catch (e) {} paintBests();
    var tr = $('teamRes'); tr.textContent = '';
    if (team) { var L = Q.leader(team); tr.textContent = (L.tie ? '🤝 A tie! ' : '🏆 ' + L.who[0] + ' wins! ') + team.names.map(function (n, k) { return n + ': ' + team.scores[k]; }).join(' · '); }
    else if (mode === 'timed') tr.textContent = '⏱ ' + points + ' points (10 for each right answer, up to 5 more for speed)';
    $('retry').hidden = !wrongIds.length;
    $('play').hidden = true; $('done').hidden = false; var g = Q.grade(correct, log.length);
    $('final').textContent = correct + ' / ' + log.length; $('praise').textContent = $('lang').value === 'en' ? g.en : g.ml + ' ' + g.en;
    var ol = $('review'); ol.textContent = ''; log.forEach(function (x) { var li = document.createElement('li'); li.textContent = (x.ok ? '✓ ' : '✕ ') + x.q + ' → ' + x.a; ol.appendChild(li); });
  }
  $('start').onclick = function () {
    var cats = Array.prototype.filter.call($('cats').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; });
    items = Q.roundAt(data, +$('n').value, cats, r, $('level').value); if (!items.length) { $('msg').textContent = 'No questions for that topic and level. Pick another.'; return; }
    curTopic = cats.length === 1 ? cats[0] : 'All'; begin();
  };
  function begin() {
    mode = $('mode').value; team = mode === 'teams' ? Q.teams([$('t1').value.trim() || 'Team 1', $('t2').value.trim() || 'Team 2']) : null; usedFifty = false; wrongIds = []; points = 0;
    i = 0; correct = 0; log = []; $('setup').hidden = true; $('done').hidden = true; $('play').hidden = false; show();
  }
  $('retry').onclick = function () { var d = Q.wrongOnly(data, wrongIds); items = Q.round(d, 999, null, r); curTopic = 'Retry'; if (items.length) begin(); };
  $('fifty').onclick = function () { if (usedFifty || answered) return; usedFifty = true; $('fifty').disabled = true; Q.fifty(items[i], r).forEach(function (k) { var b = $('opts').children[k]; b.disabled = true; b.classList.add('gone'); }); };
  $('mode').onchange = function () { $('teamRow').hidden = $('mode').value !== 'teams'; };
  function paintBests() { var k = Object.keys(bests); $('bests').textContent = k.length ? 'Your best: ' + k.map(function (x) { return x + ' ' + bests[x].best + '% (' + bests[x].played + ' played)'; }).join(' · ') : ''; }
  function dailyQ() {
    var today = new Date(), ymd = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate(), q = Q.daily(baseData, ymd), DK = 'pq-daily-' + ymd, done = null;
    try { done = localStorage.getItem(DK); } catch (e) {}
    $('dq').textContent = t(q.question); $('dq').className = $('lang').value === 'en' ? '' : 'ml'; var box = $('dopts'); box.textContent = '';
    q.options.forEach(function (o, k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t(o); b.className = $('lang').value === 'en' ? '' : 'ml'; b.onclick = function () { if (box.dataset.done) return; box.dataset.done = 1; b.classList.add(k === q.answer ? 'right' : 'wrong'); box.children[q.answer].classList.add('right'); var en = $('lang').value === 'en'; $('dmsg').textContent = k === q.answer ? (en ? '✓ Right! Come back tomorrow for a new one.' : '✓ ശരി! നാളെ പുതിയ ചോദ്യം. · Right! Come back tomorrow.') : (en ? 'The answer is ' + t(q.options[q.answer]) + '. A new question comes tomorrow.' : 'ഉത്തരം: ' + t(q.options[q.answer]) + '. നാളെ പുതിയ ചോദ്യം.'); try { localStorage.setItem(DK, String(k)); } catch (e) {} }; box.appendChild(b); });
    if (done != null && box.children[+done]) { box.children[+done].click(); }
  }
  $('lang').addEventListener('change', function () { if (baseData) { var b = $('dopts'); delete b.dataset.done; $('dmsg').textContent = ''; dailyQ(); } });
  $('print').onclick = function () {
    var cats = Array.prototype.filter.call($('cats').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; }), list = Q.roundAt(data, +$('n').value, cats, r, $('level').value), sh = $('sheet'); sh.textContent = '';
    if (!list.length) { $('msg').textContent = 'No questions for that topic and level to print.'; return; }
    var h = document.createElement('h2'); h.textContent = Q.text(data.title, 'en') + ' · ' + list.length + ' questions'; sh.appendChild(h);
    var ol = document.createElement('ol'); list.forEach(function (it) { var li = document.createElement('li'); li.className = 'ml'; li.appendChild(document.createTextNode(t(it.question))); var ul = document.createElement('div'); ul.className = 'popts'; it.options.forEach(function (o, k) { var sp = document.createElement('span'); sp.textContent = String.fromCharCode(65 + k) + '. ' + t(o); ul.appendChild(sp); }); li.appendChild(ul); ol.appendChild(li); }); sh.appendChild(ol);
    var key = document.createElement('p'); key.className = 'key'; key.textContent = 'Answers: ' + list.map(function (it, k) { return (k + 1) + '-' + String.fromCharCode(65 + it.answer); }).join('  '); sh.appendChild(key);
    document.body.classList.add('printSheet'); try { window.print(); } catch (e) {} setTimeout(function () { document.body.classList.remove('printSheet'); }, 600);
  };
  // question builder
  for (var oi = 0; oi < 4; oi++) { var row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<label class="field">Option ' + String.fromCharCode(65 + oi) + ' (English)<input data-o="' + oi + '" data-l="en"></label><label class="field">(മലയാളം)<input class="ml" data-o="' + oi + '" data-l="ml"></label>'; $('mOpts').appendChild(row); }
  function mineData() { return { title: { en: 'My quiz', ml: 'എന്റെ ക്വിസ്' }, questions: mine }; }
  function paintMine() {
    var ol = $('mList'); ol.textContent = ''; mine.forEach(function (q, k) { var li = document.createElement('li'); li.textContent = Q.text(q.question, 'en') + ' → ' + Q.text(q.options[q.answer], 'en') + ' '; var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.className = 'mini'; x.onclick = function () { mine.splice(k, 1); saveMine(); }; li.appendChild(x); ol.appendChild(li); });
    $('mUse').disabled = mine.length < 1; $('mDl').disabled = !mine.length;
  }
  function saveMine() { try { localStorage.setItem('pq-mine', JSON.stringify(mine)); } catch (e) {} paintMine(); }
  $('mAdd').onclick = function () {
    var opts = [0, 1, 2, 3].map(function (k) { return { en: document.querySelector('[data-o="' + k + '"][data-l=en]').value, ml: document.querySelector('[data-o="' + k + '"][data-l=ml]').value }; });
    var res = Q.makeQuestion({ en: $('mEn').value, ml: $('mMl').value, options: opts, answer: $('mAns').value, category: $('mCat').value, level: $('mLvl').value }, Date.now() % 1e7);
    if (res.error) { $('mMsg').textContent = res.error; return; }
    mine.push(res.question); saveMine(); $('mMsg').textContent = 'Added. ' + mine.length + ' question' + (mine.length > 1 ? 's' : '') + ' so far.';
    ['mEn', 'mMl'].forEach(function (id) { $(id).value = ''; }); Array.prototype.forEach.call($('mOpts').querySelectorAll('input'), function (x) { x.value = ''; });
  };
  $('mUse').onclick = function () { use(mineData(), 'your questions'); window.scrollTo(0, 0); };
  $('mDl').onclick = function () { var b = new Blob([JSON.stringify(mineData(), null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-quiz.json'; document.body.appendChild(a); a.click(); a.remove(); };
  paintMine();
  $('next').onclick = function () { i++; if (i < items.length) show(); else finish(); };
  $('quit').onclick = finish;
  $('again').onclick = function () { $('done').hidden = true; $('setup').hidden = false; };
  document.addEventListener('keydown', function (e) { if ($('play').hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; var k = '1234abcd'.indexOf(e.key.toLowerCase()); if (k >= 0 && !answered) { var b = $('opts').children[k % 4]; if (b && !b.disabled) b.click(); } else if (e.key === 'Enter' && answered && !$('next').hidden) $('next').click(); });
  $('share').onclick = function () { var s = 'I scored ' + $('final').textContent + ' in the Puranic Quiz! ' + location.href; if (navigator.share) navigator.share({ text: s }).catch(function () {}); else navigator.clipboard.writeText(s).then(function () { $('share').textContent = 'Copied'; }); };
  $('file').addEventListener('change', function () { var f = $('file').files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { try { use(JSON.parse(rd.result), f.name); } catch (e) { $('msg').textContent = f.name + ' is not valid JSON: ' + e.message; } }; rd.readAsText(f); });
  load();
})();
