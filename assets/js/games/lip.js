/* 读唇猜词 · 只做口型不出声 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var pool = App.shuffle((DATA.mini && DATA.mini.lipWords) || []);
    var scores = { w: 0, z: 0 };
    var round = 0;
    var wi = 0;
    var timeLeft = 60;
    var timer = null;
    var playing = false;

    root.innerHTML = App.frame(
      'LIP READ',
      '读唇猜词',
      '只做口型，不出声。60 秒内猜对最多的人赢。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function nextWord() {
      if (wi >= pool.length) { pool = App.shuffle(pool); wi = 0; }
      return pool[wi++];
    }

    function renderCover() {
      var speaker = round === 0 ? names.a : names.b;
      var guesser = round === 0 ? names.b : names.a;
      stage.innerHTML =
        '<div class="cover-card">' +
          '<div class="cover-icon">👄</div>' +
          '<p class="prompt-kicker">第 ' + (round + 1) + ' / 2 轮</p>' +
          '<h2>' + App.esc(speaker) + ' 只动嘴<br>' + App.esc(guesser) + ' 猜</h2>' +
          '<p>手机由 ' + App.esc(speaker) + ' 拿着看词，不能出声。<br>' +
            App.esc(guesser) + ' 看口型猜，猜对就点一下。</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="roundBtn">开始 60 秒</button>' +
        '</div>' +
        '<p class="mini-note">猜对 +1，猜不出就跳过；60 秒后换人。</p>';
      stage.querySelector('#roundBtn').addEventListener('click', startRound);
    }

    function renderPlay() {
      var speaker = round === 0 ? names.a : names.b;
      var guesser = round === 0 ? names.b : names.a;
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">只给 ' + App.esc(speaker) + ' 看 · ' + App.esc(guesser) + ' 猜</p>' +
          '<div class="prompt-word" id="word">' + App.esc(nextWord()) + '</div>' +
          '<div class="timer-strip"><div class="timer-fill" id="fill"></div></div>' +
          '<div class="timer-label"><span>剩余</span><span id="clock">60.0s</span></div>' +
          '<div class="mini-score"><span class="is-' + (round === 0 ? 'w' : 'z') + '" id="roundScore">0</span></div>' +
          '<div class="big-choices">' +
            '<button type="button" class="choice ok" id="hitBtn">猜对了</button>' +
            '<button type="button" class="choice" id="skipBtn">跳过</button>' +
          '</div>' +
        '</div>' +
        '<p class="mini-note">别出声，只做口型。</p>';

      var word = stage.querySelector('#word');
      var fill = stage.querySelector('#fill');
      var clock = stage.querySelector('#clock');
      var roundScore = stage.querySelector('#roundScore');

      function tick() {
        timeLeft = Math.max(0, timeLeft - 0.1);
        fill.style.width = (timeLeft / 60 * 100) + '%';
        fill.classList.toggle('low', timeLeft <= 15);
        clock.textContent = timeLeft.toFixed(1) + 's';
        if (timeLeft <= 0) endRound();
      }

      function hit(ok) {
        if (!playing) return;
        if (ok) {
          scores[round === 0 ? 'w' : 'z']++;
          roundScore.textContent = scores[round === 0 ? 'w' : 'z'];
          App.sfx.ok();
        } else {
          App.sfx.tap();
        }
        word.textContent = nextWord();
      }

      playing = true;
      timeLeft = 60;
      timer = setInterval(tick, 100);
      stage.querySelector('#hitBtn').addEventListener('click', function () { hit(true); });
      stage.querySelector('#skipBtn').addEventListener('click', function () { hit(false); });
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
          kicker: '读唇猜词',
          title: '平了',
          text: '两人各 +1 ♥。再来一局？',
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
        kicker: '读唇猜词',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 更会看嘴',
        text: '猜对 ' + scores.w + ' : ' + scores.z + ' 个'
      });
    }

    function startRound() {
      App.sfx.tap();
      renderPlay();
    }

    renderCover();
    return function () { if (timer) clearInterval(timer); };
  }

  App.register('lip', { title: '读唇猜词', en: 'LIP READ', mount: mount });
})();
