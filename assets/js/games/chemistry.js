/* 心有灵犀 · 同一道题，你们会选同一个答案吗 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = App.DATA;
  var TOTAL = 8;

  function mount(root) {
    var questions = App.shuffle(DATA.chemistry || []).slice(0, TOTAL);
    var idx = 0;
    var ansA = null;
    var ansB = null;
    var score = 0;
    var phase = 'a';
    var results = [];

    root.innerHTML =
      '<div class="game-view">' +
        '<header class="g-head">' +
          '<p class="overline">SAME PAGE</p>' +
          '<h1 class="g-h1">心有灵犀</h1>' +
          '<p class="g-sub">同一道题，各自偷偷选一个答案。选完再给对方看——' +
            '看看你们是不是同一条脑回路。</p>' +
        '</header>' +
        '<div class="chem-progress" id="progress" aria-hidden="true"></div>' +
        '<div class="chem-stage" id="stage"></div>' +
      '</div>';

    var stage = root.querySelector('#stage');
    var progress = root.querySelector('#progress');

    function dots() {
      progress.innerHTML = questions.map(function (_, i) {
        var cls = 'cdot';
        if (i < results.length) cls += results[i].match ? ' ok' : ' no';
        else if (i === idx) cls += ' now';
        return '<span class="' + cls + '"></span>';
      }).join('');
    }

    function head() {
      return '<div class="chem-meta">' +
        '<span>第 <b>' + Math.min(idx + 1, TOTAL) + '</b> / ' + TOTAL + ' 题</span>' +
        '<span>' + (phase === 'done' ? '今晚的默契报告' : '先别偷看对方的答案') + '</span>' +
        '</div>';
    }

    function options(q, active) {
      return '<div class="opts">' +
        '<button type="button" class="opt" data-opt="a"><span class="opt-key">A</span><span>' + App.esc(q.a) + '</span></button>' +
        '<button type="button" class="opt" data-opt="b"><span class="opt-key">B</span><span>' + App.esc(q.b) + '</span></button>' +
        '</div>';
    }

    function renderQuestion() {
      var q = questions[idx];
      var isA = phase === 'a';
      var me = isA ? App.names().a : App.names().b;
      var other = isA ? App.names().b : App.names().a;

      stage.innerHTML = head() +
        '<div class="qcard" data-side="' + (isA ? 'a' : 'b') + '">' +
          '<p class="qcard-kicker">' + App.esc(me) + ' 的答案</p>' +
          '<h2 class="qcard-q">' + App.esc(q.q) + '</h2>' +
          options(q, isA) +
          '<p class="qcard-note">' + App.esc(other) + '，先看别处 3 秒。</p>' +
        '</div>';
      dots();
    }

    function renderHandoff() {
      var next = App.names().b;
      stage.innerHTML = head() +
        '<div class="handoff">' +
          '<div class="handoff-icon" aria-hidden="true">🤝</div>' +
          '<p class="handoff-kicker">换人了</p>' +
          '<h2>把手机交给<br><em>' + App.esc(next) + '</em></h2>' +
          '<p class="handoff-text">刚才的答案已经藏好了，' + App.esc(next) + ' 看不到。<br>准备好就翻开下一面。</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="readyBtn">我准备好了</button>' +
        '</div>';
      dots();

      stage.querySelector('#readyBtn').addEventListener('click', function () {
        phase = 'b';
        App.sfx.tap();
        renderQuestion();
      });
    }

    function renderReveal() {
      var q = questions[idx];
      var match = ansA === ansB;
      if (match) score++;
      results.push({ match: match });

      stage.innerHTML = head() +
        '<div class="qcard qcard--reveal" data-side="' + (match ? 'match' : 'miss') + '">' +
          '<p class="qcard-kicker">' + App.esc(q.q) + '</p>' +
          '<div class="verdict ' + (match ? 'yes' : 'no') + '">' +
            (match ? '同频 ✓' : '没对上 ✗') +
          '</div>' +
          '<div class="answers">' +
            '<div class="answer ' + (match ? 'yes' : '') + '">' +
              '<span class="who">' + App.esc(App.names().a) + '</span>' +
              '<b>' + App.esc(ansA === 'a' ? q.a : q.b) + '</b>' +
            '</div>' +
            '<div class="answer ' + (match ? 'yes' : '') + '">' +
              '<span class="who">' + App.esc(App.names().b) + '</span>' +
              '<b>' + App.esc(ansB === 'a' ? q.a : q.b) + '</b>' +
            '</div>' +
          '</div>' +
          '<p class="qcard-note">' + (match
            ? '这个也能撞上，有点东西。'
            : '不一样也挺好，正好知道对方怎么想。') + '</p>' +
        '</div>' +
        '<div class="g-actions">' +
          '<button type="button" class="btn btn--primary btn--block" id="nextBtn">' +
            (idx + 1 >= TOTAL ? '看看今晚的默契报告' : '下一题') +
          '</button>' +
        '</div>';

      if (match) {
        App.sfx.ok();
        App.awardBoth(1);
        App.confetti(6);
      } else {
        App.sfx.tap();
      }
      dots();

      stage.querySelector('#nextBtn').addEventListener('click', function () {
        if (idx + 1 >= TOTAL) {
          phase = 'done';
          renderResult();
        } else {
          idx++;
          phase = 'a';
          ansA = null;
          ansB = null;
          App.sfx.card();
          renderQuestion();
        }
      });
    }

    function tierFor(s) {
      var tiers = DATA.chemistryTiers || [];
      for (var i = 0; i < tiers.length; i++) {
        if (s >= tiers[i].min) return tiers[i];
      }
      return tiers[tiers.length - 1] || { title: '继续聊', line: '' };
    }

    function renderResult() {
      var tier = tierFor(score);
      var bonus = score >= 6 ? 5 : 0;
      stage.innerHTML = head() +
        '<div class="chem-result">' +
          '<p class="result-kicker">你们答对了</p>' +
          '<p class="result-score"><b>' + score + '</b><span>/ ' + TOTAL + '</span></p>' +
          '<div class="result-tier">' + App.esc(tier.title) + '</div>' +
          '<p class="result-line">' + App.esc(tier.line) + '</p>' +
          '<div class="result-hearts">' + (bonus ? '每人额外 +' + bonus + ' ♥' : '本局已按答对题数累计') + '</div>' +
          '<div class="g-actions">' +
            '<button type="button" class="btn btn--primary btn--block" id="againBtn">再来一局</button>' +
            '<button type="button" class="btn btn--ghost btn--block" id="homeBtn">去玩别的</button>' +
          '</div>' +
        '</div>';

      if (bonus) App.awardBoth(bonus);
      if (score >= 6) App.confetti(20);

      stage.querySelector('#againBtn').addEventListener('click', function () {
        App.sfx.tap();
        App.route();
      });
      stage.querySelector('#homeBtn').addEventListener('click', function () {
        App.go('home');
      });
    }

    function choose(opt) {
      if (phase === 'a') {
        ansA = opt;
        App.sfx.card();
        phase = 'handoff';
        renderHandoff();
      } else if (phase === 'b') {
        ansB = opt;
        App.sfx.tap();
        renderReveal();
      }
    }

    stage.addEventListener('click', function (e) {
      var btn = e.target.closest('.opt');
      if (btn) choose(btn.dataset.opt);
    });

    function onKey(e) {
      if (e.key === 'a' || e.key === 'A' || e.key === '1') {
        var a = stage.querySelector('.opt[data-opt="a"]');
        if (a) a.click();
      }
      if (e.key === 'b' || e.key === 'B' || e.key === '2') {
        var b = stage.querySelector('.opt[data-opt="b"]');
        if (b) b.click();
      }
    }
    document.addEventListener('keydown', onKey);

    phase = 'a';
    renderQuestion();

    return function () {
      document.removeEventListener('keydown', onKey);
    };
  }

  App.register('chemistry', { title: '心有灵犀', en: 'SAME PAGE', mount: mount });
})();
