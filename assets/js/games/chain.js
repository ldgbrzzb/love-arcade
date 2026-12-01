/* 词语接龙 · 接得上就继续，接不上就受罚 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var seeds = (DATA.mini && DATA.mini.chainSeeds) || ['心动'];
    var word = App.pick(seeds);
    var used = {};
    var scores = { w: 0, z: 0 };
    var turn = 'w';
    var timeLeft = 15;
    var timer = null;
    var over = false;
    used[word] = true;

    root.innerHTML = App.frame(
      'WORD CHAIN',
      '词语接龙',
      '用上一个词的最后一个字开头，接一个新词。15 秒接不上，对方得 1 分。',
      '<div class="mini-panel">' +
        '<p class="prompt-kicker">从这个词开始</p>' +
        '<div class="chain-word" id="word">' + App.esc(word) + '</div>' +
        '<p class="prompt-role" id="turnLine">轮到 ' + App.esc(names.a) + '：以「' + App.esc(Array.from(word).pop()) + '」开头</p>' +
        '<form class="chain-form" id="form">' +
          '<input id="input" maxlength="8" autocomplete="off" placeholder="接一个词…" />' +
          '<button type="submit" class="btn btn--primary" id="submitBtn">接上</button>' +
        '</form>' +
        '<p class="chain-error" id="err"></p>' +
        '<div class="timer-strip"><div class="timer-fill" id="fill"></div></div>' +
        '<div class="timer-label"><span>这一轮</span><span id="clock">15.0s</span></div>' +
        '<div class="mini-score" id="scoreLine"></div>' +
      '</div>' +
      '<p class="mini-note">先到 5 分赢；接不上或超时，对方 +1。</p>'
    );

    var wordEl = root.querySelector('#word');
    var turnLine = root.querySelector('#turnLine');
    var form = root.querySelector('#form');
    var input = root.querySelector('#input');
    var err = root.querySelector('#err');
    var fill = root.querySelector('#fill');
    var clock = root.querySelector('#clock');
    var scoreLine = root.querySelector('#scoreLine');

    function renderScore() {
      scoreLine.innerHTML = '<span class="is-w">' + scores.w + '</span><span class="vs">:</span><span class="is-z">' + scores.z + '</span>';
    }

    function whoseTurn() { return turn === 'w' ? names.a : names.b; }

    function renderTurn() {
      var lastChar = Array.from(word).pop();
      wordEl.textContent = word;
      turnLine.innerHTML = '轮到 <b>' + App.esc(whoseTurn()) + '</b>：以「' + App.esc(lastChar) + '」开头';
      input.value = '';
      input.placeholder = '以「' + lastChar + '」开头…';
      input.focus();
      timeLeft = 15;
      fill.style.width = '100%';
      clock.textContent = '15.0s';
      renderScore();
      err.textContent = '';
    }

    function tick() {
      if (over) return;
      timeLeft = Math.max(0, timeLeft - 0.1);
      fill.style.width = (timeLeft / 15 * 100) + '%';
      fill.classList.toggle('low', timeLeft <= 5);
      clock.textContent = timeLeft.toFixed(1) + 's';
      if (timeLeft <= 0) {
        scores[turn === 'w' ? 'z' : 'w']++;
        err.textContent = '超时，对方 +1';
        App.sfx.tap();
        turn = turn === 'w' ? 'z' : 'w';
        if (checkEnd()) return;
        renderTurn();
      }
    }

    function checkEnd() {
      if (scores.w >= 5 || scores.z >= 5) {
        over = true;
        if (timer) { clearInterval(timer); timer = null; }
        var winner = scores.w > scores.z ? 'w' : 'z';
        App.endMini({
          winner: winner,
          points: 2,
          penalty: true,
          kicker: '词语接龙',
          title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 接住了',
          text: '比分 ' + scores.w + ' : ' + scores.z
        });
        return true;
      }
      return false;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (over) return;
      var val = input.value.trim();
      var lastChar = Array.from(word).pop();
      if (val.length < 2) { err.textContent = '至少两个字。'; return; }
      if (Array.from(val)[0] !== lastChar) {
        err.textContent = '要用「' + lastChar + '」开头。';
        return;
      }
      if (used[val]) { err.textContent = '这个词已经用过了。'; return; }

      used[val] = true;
      word = val;
      scores[turn]++;
      err.textContent = '';
      App.sfx.ok();
      turn = turn === 'w' ? 'z' : 'w';
      if (checkEnd()) return;
      renderTurn();
    });

    timer = setInterval(tick, 100);
    renderTurn();

    return function () { if (timer) clearInterval(timer); };
  }

  App.register('chain', { title: '词语接龙', en: 'WORD CHAIN', mount: mount });
})();
