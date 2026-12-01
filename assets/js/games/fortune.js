/* 情话盲盒 · 每天一件小事，把喜欢落到实处 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = App.DATA;

  function today() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function prettyDate() {
    var d = new Date();
    var week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 · ' + week;
  }

  function mount(root) {
    var date = today();
    var box = App.state.fortune;
    if (!box || box.date !== date) {
      box = { date: date, idx: null };
      App.state.fortune = box;
      App.save();
    }
    var opened = box.idx !== null && box.idx !== undefined;
    var pool = DATA.fortune || [];

    root.innerHTML =
      '<div class="game-view">' +
        '<header class="g-head">' +
          '<p class="overline">LOVE BOX</p>' +
          '<h1 class="g-h1">情话盲盒</h1>' +
          '<p class="g-sub">每天一件小事，今天也要喜欢得具体一点。</p>' +
        '</header>' +
        '<p class="fort-date">' + prettyDate() + '</p>' +
        '<div class="fort-stage" id="stage"></div>' +
      '</div>';

    var stage = root.querySelector('#stage');

    function cardText() {
      return pool[box.idx] || pool[0] || '';
    }

    function renderEnvelope() {
      stage.innerHTML =
        '<div class="env-wrap">' +
          '<button type="button" class="env" id="env" aria-label="拆开今天的盲盒">' +
            '<span class="env-flap" aria-hidden="true"></span>' +
            '<span class="env-body">' +
              '<span class="env-seal" aria-hidden="true">♥</span>' +
              '<span class="env-label">TODAY\'S LETTER</span>' +
            '</span>' +
          '</button>' +
          '<p class="env-hint">今天的那一张，还没拆</p>' +
          '<button type="button" class="btn btn--primary btn--block" id="openBtn">拆开今天的盲盒</button>' +
        '</div>';

      function openBox() {
        if (box.idx === null || box.idx === undefined) {
          box.idx = Math.floor(Math.random() * pool.length);
          App.save();
        }
        App.sfx.card();
        renderCard(true);
      }

      stage.querySelector('#env').addEventListener('click', openBox);
      stage.querySelector('#openBtn').addEventListener('click', openBox);
    }

    function renderCard(animate) {
      stage.innerHTML =
        '<div class="fort-card' + (animate ? ' in' : '') + '">' +
          '<div class="fort-card-top">' +
            '<span class="fc-kicker">今日份 · ' + prettyDate() + '</span>' +
            '<span class="fc-heart" aria-hidden="true">♥</span>' +
          '</div>' +
          '<p class="fort-text">' + App.esc(cardText()) + '</p>' +
          '<div class="fort-card-foot">' +
            '<span>做完就算数</span>' +
            '<span>' + App.esc(App.names().a) + ' & ' + App.esc(App.names().b) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="g-actions">' +
          '<button type="button" class="btn btn--primary btn--block" id="didBtn">今天这件，做完了 · +2 ♥</button>' +
          '<div class="g-actions-row">' +
            '<button type="button" class="btn btn--ghost" id="nextBtn">换一张</button>' +
            '<button type="button" class="btn btn--ghost" id="againBtn">回大厅</button>' +
          '</div>' +
        '</div>' +
        '<p class="fort-note">每天只会有一张，明天打开会是新的。换一张也没关系，开心最重要。</p>';

      stage.querySelector('#didBtn').addEventListener('click', function () {
        App.awardBoth(2);
        App.confetti(14);
        App.sfx.ok();
        App.toast('今天也认真喜欢了', '♥');
        this.disabled = true;
        this.textContent = '已完成 ✓';
      });

      stage.querySelector('#nextBtn').addEventListener('click', function () {
        var next = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && next === box.idx) next = (next + 1) % pool.length;
        box.idx = next;
        App.save();
        App.sfx.card();
        renderCard(true);
      });

      stage.querySelector('#againBtn').addEventListener('click', function () {
        App.go('home');
      });
    }

    if (opened) renderCard(false);
    else renderEnvelope();
  }

  App.register('fortune', { title: '情话盲盒', en: 'LOVE BOX', mount: mount });
})();
