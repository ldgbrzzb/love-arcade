/* 20 个问题 · 只能问是非题，20 题内猜中 */
(function () {
  'use strict';

  var App = window.App;

  function mount(root) {
    var names = App.names();
    var thinker = 'z';
    var guesser = 'w';
    var asked = 0;
    var over = false;

    root.innerHTML = App.frame(
      'TWENTY QUESTIONS',
      '20 个问题',
      '一个人想一个词，另一个人只能问是非题。20 题内猜中算赢。',
      '<div id="stage"></div>'
    );

    var stage = root.querySelector('#stage');

    function renderCover() {
      stage.innerHTML =
        '<div class="cover-card">' +
          '<div class="cover-icon">❓</div>' +
          '<p class="prompt-kicker">先想一个词</p>' +
          '<h2>' + App.esc(names.b) + ' 想一个词<br>别让 ' + App.esc(names.a) + ' 看到</h2>' +
          '<p>地点、物品、动作都行，越具体越好。<br>想好了再把手机交给 ' + App.esc(names.a) + '。</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="readyBtn">想好了，开始问</button>' +
        '</div>' +
        '<p class="mini-note">只能问「是 / 不是」的问题，20 题内猜中算 ' + App.esc(names.a) + ' 赢。</p>';
      stage.querySelector('#readyBtn').addEventListener('click', renderPlay);
    }

    function renderPlay() {
      stage.innerHTML =
        '<div class="mini-panel">' +
          '<p class="prompt-kicker">' + App.esc(names.a) + ' 问 · ' + App.esc(names.b) + ' 答</p>' +
          '<div class="prompt-topic">第 <span id="count">1</span> / 20 问</div>' +
          '<p class="prompt-role">' + App.esc(names.a) + ' 问一个问题，' + App.esc(names.b) + ' 只能回答「是」「不是」或「接近」。</p>' +
          '<div class="big-choices three">' +
            '<button type="button" class="choice ok" id="yesBtn">是</button>' +
            '<button type="button" class="choice" id="nearBtn">接近</button>' +
            '<button type="button" class="choice no" id="noBtn">不是</button>' +
          '</div>' +
          '<div class="mini-actions">' +
            '<button type="button" class="btn btn--primary btn--block" id="guessBtn">猜中了！</button>' +
          '</div>' +
        '</div>' +
        '<p class="mini-note">猜中直接点上面的按钮；20 题用完还没中，算 ' + App.esc(names.b) + ' 赢。</p>';

      var count = stage.querySelector('#count');

      function next() {
        asked++;
        if (asked >= 20) { finish(thinker, '20 题用完了，没猜中'); return; }
        count.textContent = asked + 1;
        App.sfx.tap();
      }

      stage.querySelector('#yesBtn').addEventListener('click', next);
      stage.querySelector('#noBtn').addEventListener('click', next);
      stage.querySelector('#nearBtn').addEventListener('click', next);
      stage.querySelector('#guessBtn').addEventListener('click', function () {
        finish(guesser, '第 ' + (asked + 1) + ' 题猜中了');
      });
    }

    function finish(winner, reason) {
      if (over) return;
      over = true;
      App.endMini({
        winner: winner,
        points: 2,
        penalty: true,
        kicker: '20 个问题',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 赢了',
        text: reason
      });
    }

    renderCover();
  }

  App.register('twenty', { title: '20 个问题', en: 'TWENTY QUESTIONS', mount: mount });
})();
