/* 禁词挑战 · 各有一个不能说的词 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var words = App.shuffle(((DATA.mini && DATA.mini.bannedWords) || ['你', '爱'])).slice(0, 2);
    var lives = { w: 3, z: 3 };
    var step = 0;
    var timeLeft = 300;
    var timer = null;
    var over = false;

    root.innerHTML = App.frame(
      'FORBIDDEN',
      '禁词挑战',
      '各有一个不能说的词，说了就掉一条命。命先掉光的人输。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function renderReveal() {
      var side = step === 0 ? 'w' : 'z';
      var word = words[step];
      var owner = side === 'w' ? names.a : names.b;
      var other = side === 'w' ? names.b : names.a;
      stage.innerHTML =
        '<div class="cover-card">' +
          '<div class="cover-icon">🤐</div>' +
          '<p class="prompt-kicker">' + App.esc(owner) + ' 的禁词</p>' +
          '<div class="prompt-word">' + App.esc(word) + '</div>' +
          '<p>别让 ' + App.esc(other) + ' 看到。<br>记住了就交给 ' + App.esc(other) + '。</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="nextBtn">' +
            (step === 0 ? '记住了，给 ' + App.esc(other) + ' 看' : '开始 5 分钟') +
          '</button>' +
        '</div>' +
        '<p class="mini-note">聊天时不能说出这个词，说了就掉一条命。</p>';
      stage.querySelector('#nextBtn').addEventListener('click', function () {
        step++;
        if (step < 2) renderReveal();
        else renderPlay();
      });
    }

    function renderPlay() {
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">5 分钟 · 各 3 条命</p>' +
          '<div class="timer-strip"><div class="timer-fill" id="fill"></div></div>' +
          '<div class="timer-label"><span>剩余</span><span id="clock">05:00</span></div>' +
          '<div class="big-choices">' +
            '<div class="choice">' + App.esc(names.a) + '<br><b>' + App.esc(words[0]) + '</b><div class="lives" id="livesW"></div></div>' +
            '<div class="choice">' + App.esc(names.b) + '<br><b>' + App.esc(words[1]) + '</b><div class="lives" id="livesZ"></div></div>' +
          '</div>' +
          '<div class="mini-actions">' +
            '<button type="button" class="btn btn--ghost btn--block" id="saidW">' + App.esc(names.a) + ' 说了</button>' +
            '<button type="button" class="btn btn--ghost btn--block" id="saidZ">' + App.esc(names.b) + ' 说了</button>' +
          '</div>' +
        '</div>' +
        '<p class="mini-note">听到对方说了禁词，就点 TA 的按钮。别耍赖。</p>';

      var fill = stage.querySelector('#fill');
      var clock = stage.querySelector('#clock');
      var livesW = stage.querySelector('#livesW');
      var livesZ = stage.querySelector('#livesZ');

      function renderLives() {
        livesW.innerHTML = [0, 1, 2].map(function (i) {
          return '<span class="life' + (i < lives.w ? ' on' : '') + '">♥</span>';
        }).join('');
        livesZ.innerHTML = [0, 1, 2].map(function (i) {
          return '<span class="life' + (i < lives.z ? ' on' : '') + '">♥</span>';
        }).join('');
      }

      function tick() {
        timeLeft = Math.max(0, timeLeft - 0.1);
        fill.style.width = (timeLeft / 300 * 100) + '%';
        fill.classList.toggle('low', timeLeft <= 30);
        var m = Math.floor(timeLeft / 60);
        var s = Math.floor(timeLeft % 60);
        clock.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        if (timeLeft <= 0) finish();
      }

      function lose(side) {
        if (over) return;
        lives[side]--;
        if (lives[side] < 0) lives[side] = 0;
        renderLives();
        App.sfx.tap();
        if (lives[side] === 0) finish();
      }

      stage.querySelector('#saidW').addEventListener('click', function () { lose('w'); });
      stage.querySelector('#saidZ').addEventListener('click', function () { lose('z'); });

      renderLives();
      timer = setInterval(tick, 100);
    }

    function finish() {
      if (over) return;
      over = true;
      if (timer) { clearInterval(timer); timer = null; }
      if (lives.w === lives.z) {
        App.awardBoth(1);
        App.sheet({
          emoji: '🤝',
          kicker: '禁词挑战',
          title: '都没说漏',
          text: '两人各 +1 ♥。',
          actions: [
            { label: '再来一局', primary: true, onClick: function () { App.route(); } },
            { label: '回大厅', onClick: function () { App.go('home'); } }
          ]
        });
        return;
      }
      var winner = lives.w > lives.z ? 'w' : 'z';
      App.endMini({
        winner: winner,
        points: 2,
        penalty: true,
        kicker: '禁词挑战',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 嘴更严',
        text: '命数 ' + lives.w + ' : ' + lives.z
      });
    }

    renderReveal();
    return function () { if (timer) clearInterval(timer); };
  }

  App.register('banned', { title: '禁词挑战', en: 'FORBIDDEN', mount: mount });
})();
