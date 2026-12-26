(function () {
  'use strict';
  var Q = window.Quiz, $ = function (id) { return document.getElementById(id); }, data = null, items = [], i = 0, correct = 0, log = [], answered = false, r = Q.rng(Date.now() % 99991 + 1);
  function t(v) { var l = $('lang').value; return l === 'both' ? (Q.text(v, 'ml') !== Q.text(v, 'en') ? Q.text(v, 'ml') + ' / ' + Q.text(v, 'en') : Q.text(v, 'en')) : Q.text(v, l); }
  function use(d, from) {
    var errs = Q.validate(d); if (errs.length) { $('msg').textContent = 'This file has problems: ' + errs.slice(0, 3).join(' '); return; }
    data = d; $('title').textContent = Q.text(d.title, 'en') || 'Quiz';
    var box = $('cats'); box.textContent = '';
    Q.categories(d).forEach(function (c) { var l = document.createElement('label'), x = document.createElement('input'); x.type = 'checkbox'; x.value = c; x.checked = true; l.appendChild(x); l.appendChild(document.createTextNode(' ' + c)); box.appendChild(l); });
    $('start').disabled = false; $('msg').textContent = d.questions.length + ' questions ready' + (from ? ' from ' + from : '') + '.';
  }
  function load() {
    var done = function (txt) { try { use(JSON.parse(txt)); } catch (e) { $('msg').textContent = 'Could not read questions.json.'; } };
    if (window.fetch) fetch('questions.json').then(function (res) { return res.text(); }).then(done).catch(function () { $('msg').textContent = 'Open this page from a web server (or GitHub Pages) to load the questions, or choose a quiz file.'; });
    else { var x = new XMLHttpRequest(); x.open('GET', 'questions.json'); x.onload = function () { done(x.responseText); }; x.send(); }
  }
  function show() {
    var it = items[i]; answered = false; $('next').hidden = true;
    $('pos').textContent = 'Question ' + (i + 1) + ' of ' + items.length + (it.category ? ' · ' + it.category : '');
    $('score').textContent = 'Score ' + correct; $('bar').style.width = (i / items.length * 100) + '%';
    $('q').textContent = t(it.question); $('q').className = $('lang').value === 'en' ? '' : 'ml';
    var box = $('opts'); box.textContent = '';
    it.options.forEach(function (o, k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = String.fromCharCode(65 + k) + '. ' + t(o); b.className = $('lang').value === 'en' ? '' : 'ml'; b.onclick = function () { pick(k, b); }; box.appendChild(b); });
  }
  function pick(k, b) {
    if (answered) return; answered = true; var it = items[i], ok = k === it.answer;
    if (ok) correct++; b.classList.add(ok ? 'right' : 'wrong'); $('opts').children[it.answer].classList.add('right');
    log.push({ q: t(it.question), a: t(it.options[it.answer]), ok: ok }); $('score').textContent = 'Score ' + correct;
    $('next').hidden = false; $('next').textContent = i + 1 < items.length ? 'Next' : 'See result'; $('next').focus();
  }
  function finish() {
    $('play').hidden = true; $('done').hidden = false; var g = Q.grade(correct, log.length);
    $('final').textContent = correct + ' / ' + log.length; $('praise').textContent = $('lang').value === 'en' ? g.en : g.ml + ' ' + g.en;
    var ol = $('review'); ol.textContent = ''; log.forEach(function (x) { var li = document.createElement('li'); li.textContent = (x.ok ? '✓ ' : '✕ ') + x.q + ' → ' + x.a; ol.appendChild(li); });
  }
  $('start').onclick = function () {
    var cats = Array.prototype.filter.call($('cats').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; });
    items = Q.round(data, +$('n').value, cats, r); if (!items.length) { $('msg').textContent = 'Pick at least one topic.'; return; }
    i = 0; correct = 0; log = []; $('setup').hidden = true; $('done').hidden = true; $('play').hidden = false; show();
  };
  $('next').onclick = function () { i++; if (i < items.length) show(); else finish(); };
  $('quit').onclick = finish;
  $('again').onclick = function () { $('done').hidden = true; $('setup').hidden = false; };
  $('share').onclick = function () { var s = 'I scored ' + $('final').textContent + ' in the Puranic Quiz! ' + location.href; if (navigator.share) navigator.share({ text: s }).catch(function () {}); else navigator.clipboard.writeText(s).then(function () { $('share').textContent = 'Copied'; }); };
  $('file').addEventListener('change', function () { var f = $('file').files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { try { use(JSON.parse(rd.result), f.name); } catch (e) { $('msg').textContent = f.name + ' is not valid JSON: ' + e.message; } }; rd.readAsText(f); });
  load();
})();
