/* 盲摸猜猜 · 闭眼，让对方在你手心写一个字 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var pool = App.shuffle((DATA.mini && DATA.mini.touchWords) || ['月亮']);
    var parts = (DATA.mini && DATA.mini.touchParts) || ['手心'];
    var wi = 0;
    var round = 0;
    var total = 6;
    var scores = { w: 0, z: 0 };

    root.innerHTML = App.frame(
      'BLIND TOUCH',
      '盲摸猜猜',
      '一个人闭眼，另一个人用指尖在 TA 手心写字，猜对得分。写的人不能出声。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function nextWord() {
      if (wi >= pool.length) { pool = App.shuffle(pool); wi = 0; }
      return pool[wi++];
    }

    function renderWord() {
      var writer = round % 2 === 0 ? names.a : names.b;
      var guesser = round % 2 === 0 ? names.b : names.a;
      var word = nextWord();
      var part = App.pick(parts);
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">第 ' + (round + 1) + ' / ' + total + ' 轮</p>' +
          '<p class="prompt-role">只给 ' + App.esc(writer) + ' 看，' + App.esc(guesser) + ' 闭眼。</p>' +
          '<div class="prompt-word">' + App.esc(word) + '</div>' +
          '<div class="touch-part">写在 ' + App.esc(guesser) + ' 的「' + App.esc(part) + '」</div>' +
          '<p class="prompt-role">用手指一笔一画写，不能出声。</p>' +
          '<div class="mini-actions">' +
            '<button type="button" class="btn btn--primary btn--block" id="readyBtn">开始写</button>' +
          '</div>' +
        '</div>' +
        '<div class="mini-score"><span class="is-w">' + scores.w + '</span><span class="vs">:</span><span class="is-z">' + scores.z + '</span></div>';

      stage.querySelector('#readyBtn').addEventListener('click', function () {
        renderGuess(writer, guesser, word, part);
      });
    }

    function renderGuess(writer, guesser, word, part) {
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">' + App.esc(guesser) + ' 猜</p>' +
          '<div class="prompt-topic">TA 在「' + App.esc(part) + '」写的是什么？</div>' +
          '<p class="prompt-role">' + App.esc(guesser) + ' 说出来后，' + App.esc(writer) + ' 点结果。</p>' +
          '<div class="big-choices">' +
            '<button type="button" class="choice ok" id="hitBtn">猜对了</button>' +
            '<button type="button" class="choice no" id="missBtn">没猜对</button>' +
          '</div>' +
        '</div>' +
        '<div class="mini-score"><span class="is-w">' + scores.w + '</span><span class="vs">:</span><span class="is-z">' + scores.z + '</span></div>';

      stage.querySelector('#hitBtn').addEventListener('click', function () {
        scores[guesser === names.a ? 'w' : 'z'] += 2;
        App.award(guesser === names.a ? 'w' : 'z', 2);
        App.sfx.ok();
        next();
      });
      stage.querySelector('#missBtn').addEventListener('click', function () {
        App.sfx.tap();
        next();
      });
    }

    function next() {
      round++;
      if (round >= total) { finish(); return; }
      renderWord();
    }

    function finish() {
      if (scores.w === scores.z) {
        App.awardBoth(3);
        App.sheet({
          emoji: '✋',
          kicker: '盲摸猜猜',
          title: '平了',
          text: '两人各 +3 ♥。',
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
        points: 6,
        kicker: '盲摸猜猜',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 更会摸',
        text: '猜对得分 ' + scores.w + ' : ' + scores.z
      });
    }

    renderWord();
  }

  App.register('touch', { title: '盲摸猜猜', en: 'BLIND TOUCH', mount: mount });
})();
