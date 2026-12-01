/* 反向指令 · 说「抬手」要做「放手」 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var pool = App.shuffle((DATA.mini && DATA.mini.commands) || []);
    var scores = { w: 0, z: 0 };
    var round = 0;
    var ci = 0;
    var timeLeft = 30;
    var timer = null;
    var playing = false;

    root.innerHTML = App.frame(
      'OPPOSITE',
      '反向指令',
      '屏幕说「抬手」，你就要「放手」。做反了才算对，做错就换人。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function nextCommand() {
      if (ci >= pool.length) { pool = App.shuffle(pool); ci = 0; }
      return pool[ci++];
    }

    function renderCover() {
      var performer = round === 0 ? names.a : names.b;
      var judge = round === 0 ? names.b : names.a;
      stage.innerHTML =
        '<div class="cover-card">' +
          '<div class="cover-icon">🔄</div>' +
          '<p class="prompt-kicker">第 ' + (round + 1) + ' / 2 轮</p>' +
          '<h2>' + App.esc(performer) + ' 做动作<br>' + App.esc(judge) + ' 当裁判</h2>' +
          '<p>屏幕给一个指令，' + App.esc(performer) + ' 必须做相反的动作。<br>' +
            App.esc(judge) + ' 看着办，做对点「对」，做错点「错」。</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="roundBtn">开始 30 秒</button>' +
        '</div>' +
        '<p class="mini-note">越做越快，30 秒后换人。</p>';
      stage.querySelector('#roundBtn').addEventListener('click', startRound);
    }

    function renderPlay() {
      var performer = round === 0 ? names.a : names.b;
      var judge = round === 0 ? names.b : names.a;
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">' + App.esc(performer) + ' 做 · ' + App.esc(judge) + ' 判</p>' +
          '<div class="prompt-topic" id="cmdText">' + App.esc(nextCommand()) + '</div>' +
          '<div class="timer-strip"><div class="timer-fill" id="fill"></div></div>' +
          '<div class="timer-label"><span>剩余</span><span id="clock">30.0s</span></div>' +
          '<div class="mini-score"><span class="is-' + (round === 0 ? 'w' : 'z') + '" id="roundScore">0</span></div>' +
          '<div class="big-choices">' +
            '<button type="button" class="choice ok" id="yesBtn">做反了</button>' +
            '<button type="button" class="choice no" id="noBtn">做错了</button>' +
          '</div>' +
        '</div>' +
        '<p class="mini-note">做对 +1；做错不加分，继续下一条。</p>';

      var cmdText = stage.querySelector('#cmdText');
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

      function judgePoint(ok) {
        if (!playing) return;
        if (ok) {
          scores[round === 0 ? 'w' : 'z']++;
          roundScore.textContent = scores[round === 0 ? 'w' : 'z'];
          App.sfx.ok();
        } else {
          App.sfx.tap();
        }
        cmdText.textContent = nextCommand();
      }

      playing = true;
      timeLeft = 30;
      timer = setInterval(tick, 100);
      stage.querySelector('#yesBtn').addEventListener('click', function () { judgePoint(true); });
      stage.querySelector('#noBtn').addEventListener('click', function () { judgePoint(false); });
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
          kicker: '反向指令',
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
        kicker: '反向指令',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 更会反着来',
        text: '做对 ' + scores.w + ' : ' + scores.z + ' 次'
      });
    }

    function startRound() {
      App.sfx.tap();
      renderPlay();
    }

    renderCover();
    return function () { if (timer) clearInterval(timer); };
  }

  App.register('reverse', { title: '反向指令', en: 'OPPOSITE', mount: mount });
})();
