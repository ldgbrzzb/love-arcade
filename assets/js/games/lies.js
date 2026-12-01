/* 眼神说谎 · 三句话，两真一假 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;

  function mount(root) {
    var names = App.names();
    var topics = App.shuffle((DATA.mini && DATA.mini.topics) || ['秘密']);
    var ti = 0;
    var round = 0;
    var total = 6;
    var scores = { w: 0, z: 0 };
    var currentTopic = topics[0];

    root.innerHTML = App.frame(
      'TWO LIES',
      '眼神说谎',
      '围绕一个话题说三句话，两真一假。对方猜中哪句是假，猜错就你得分。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function nextTopic() {
      ti++;
      if (ti >= topics.length) { topics = App.shuffle(topics); ti = 0; }
      return topics[ti];
    }

    function renderTurn() {
      var speaker = round % 2 === 0 ? names.a : names.b;
      var guesser = round % 2 === 0 ? names.b : names.a;
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">第 ' + (round + 1) + ' / ' + total + ' 轮</p>' +
          '<p class="prompt-role">' + App.esc(speaker) + ' 说三句关于「' + App.esc(currentTopic) + '」的话，两真一假。</p>' +
          '<div class="prompt-topic">' + App.esc(currentTopic) + '</div>' +
          '<p class="prompt-role">' + App.esc(guesser) + ' 听完，说出哪一句是假。</p>' +
          '<div class="mini-actions">' +
            '<button type="button" class="btn btn--primary btn--block" id="saidBtn">说完了，让 TA 猜</button>' +
            '<button type="button" class="btn btn--ghost btn--block" id="topicBtn">想不出来，换一个话题</button>' +
            '<button type="button" class="btn btn--ghost btn--block" id="skipBtn">这轮跳过</button>' +
          '</div>' +
        '</div>' +
        '<div class="mini-score"><span class="is-w">' + scores.w + '</span><span class="vs">:</span><span class="is-z">' + scores.z + '</span></div>';

      stage.querySelector('#saidBtn').addEventListener('click', function () { renderGuess(speaker, guesser); });
      stage.querySelector('#topicBtn').addEventListener('click', function () {
        currentTopic = nextTopic();
        App.sfx.tap();
        renderTurn();
      });
      stage.querySelector('#skipBtn').addEventListener('click', function () {
        round++;
        currentTopic = nextTopic();
        if (round >= total) finish();
        else renderTurn();
      });
    }

    function renderGuess(speaker, guesser) {
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">' + App.esc(guesser) + ' 猜</p>' +
          '<div class="prompt-topic">哪一句是假？</div>' +
          '<p class="prompt-role">' + App.esc(guesser) + ' 说出来，' + App.esc(speaker) + ' 点结果。</p>' +
          '<div class="big-choices">' +
            '<button type="button" class="choice ok" id="hitBtn">猜中了</button>' +
            '<button type="button" class="choice no" id="missBtn">没猜中</button>' +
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
        scores[speaker === names.a ? 'w' : 'z'] += 2;
        App.award(speaker === names.a ? 'w' : 'z', 2);
        App.sfx.ok();
        next();
      });
    }

    function next() {
      round++;
      currentTopic = nextTopic();
      if (round >= total) { finish(); return; }
      renderTurn();
    }

    function finish() {
      if (scores.w === scores.z) {
        App.awardBoth(3);
        App.sheet({
          emoji: '🎭',
          kicker: '眼神说谎',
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
        kicker: '眼神说谎',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 更会看穿',
        text: '得分 ' + scores.w + ' : ' + scores.z
      });
    }

    renderTurn();
  }

  App.register('lies', { title: '眼神说谎', en: 'TWO LIES', mount: mount });
})();
