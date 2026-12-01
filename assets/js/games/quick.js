/* 快问快答 · 30 秒连答，停顿和答错都算失误 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var pool = App.shuffle((DATA.mini && DATA.mini.quickQuestions) || []);
    var scores = { w: 0, z: 0 };
    var round = 0;
    var qi = 0;
    var timeLeft = 30;
    var timer = null;
    var playing = false;

    root.innerHTML = App.frame(
      'QUICK FIRE',
      '快问快答',
      '30 秒连答，停顿和答错都算失误。两个人各来一轮，分高的赢。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function nextQuestion() {
      if (qi >= pool.length) { pool = App.shuffle(pool); qi = 0; }
      return pool[qi++];
    }

    function renderCover() {
      var asker = round === 0 ? names.a : names.b;
      var answer = round === 0 ? names.b : names.a;
      stage.innerHTML =
        '<div class="cover-card">' +
          '<div class="cover-icon">💬</div>' +
          '<p class="prompt-kicker">第 ' + (round + 1) + ' / 2 轮</p>' +
          '<h2>' + App.esc(asker) + ' 提问<br>' + App.esc(answer) + ' 回答</h2>' +
          '<p>问题会一张张跳出来，答不下去就点「错」。<br>30 秒，答对越多越好。</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="roundBtn">开始 30 秒</button>' +
        '</div>' +
        '<p class="mini-note">' + App.esc(asker) + ' 负责点「对 / 错」，' + App.esc(answer) + ' 只管答。</p>';
      stage.querySelector('#roundBtn').addEventListener('click', startRound);
    }

    function renderPlay() {
      var asker = round === 0 ? names.a : names.b;
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">' + App.esc(asker) + ' 提问 · 第 ' + (round + 1) + ' 轮</p>' +
          '<div class="prompt-topic" id="qText">' + App.esc(nextQuestion()) + '</div>' +
          '<div class="timer-strip"><div class="timer-fill" id="fill"></div></div>' +
          '<div class="timer-label"><span>剩余</span><span id="clock">30.0s</span></div>' +
          '<div class="mini-score"><span class="is-' + (round === 0 ? 'w' : 'z') + '" id="roundScore">0</span></div>' +
          '<div class="big-choices">' +
            '<button type="button" class="choice ok" id="yesBtn">答对了</button>' +
            '<button type="button" class="choice no" id="noBtn">没答上</button>' +
          '</div>' +
        '</div>' +
        '<p class="mini-note">答对 +1，答错 0；时间到自动结算。</p>';

      var qText = stage.querySelector('#qText');
      var fill = stage.querySelector('#fill');
      var clock = stage.querySelector('#clock');
      var roundScore = stage.querySelector('#roundScore');

      function tick() {
        timeLeft = Math.max(0, timeLeft - 0.1);
        fill.style.width = (timeLeft / 30 * 100) + '%';
        fill.classList.toggle('low', timeLeft <= 10);
        clock.textContent = timeLeft.toFixed(1) + 's';
        if (timeLeft <= 0) endRound();
      }

      function scorePoint(ok) {
        if (!playing) return;
        if (ok) {
          scores[round === 0 ? 'w' : 'z']++;
          roundScore.textContent = scores[round === 0 ? 'w' : 'z'];
          App.sfx.ok();
        } else {
          App.sfx.tap();
        }
        qText.textContent = nextQuestion();
      }

      playing = true;
      timeLeft = 30;
      fill.style.width = '100%';
      timer = setInterval(tick, 100);
      stage.querySelector('#yesBtn').addEventListener('click', function () { scorePoint(true); });
      stage.querySelector('#noBtn').addEventListener('click', function () { scorePoint(false); });
    }

    function endRound() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      round++;
      if (round < 2) { renderCover(); return; }
      finish();
    }

    function finish() {
      if (scores.w === scores.z) {
        App.awardBoth(1);
        App.sheet({
          emoji: '🤝',
          kicker: '快问快答',
          title: '平了',
          text: '两人各 +1 ♥。要不要再来一局？',
          actions: [
            { label: '再来一局', primary: true, onClick: function () { App.route(); } },
            { label: '回大厅', onClick: function () { App.go('home'); } }
          ]
        });
        return;
      }
      var winner = scores.w > scores.z ? 'w' : 'z';
      App.endMini({
        winner: winner,
        points: 2,
        penalty: true,
        kicker: '快问快答',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 嘴更快',
        text: '得分 ' + scores.w + ' : ' + scores.z
      });
    }

    function startRound() {
      App.sfx.tap();
      renderPlay();
    }

    renderCover();
    return function () { if (timer) clearInterval(timer); };
  }

  App.register('quick', { title: '快问快答', en: 'QUICK FIRE', mount: mount });
})();
