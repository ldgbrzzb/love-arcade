/* 心动骰子 · 摇一下，今晚的随机指令 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = App.DATA;
  var TIER_NOTES = ['轻轻来一下', '有点心跳', '今晚别装睡'];
  var PIPS = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  function pips(v) {
    var on = PIPS[v] || [];
    var html = '';
    for (var i = 0; i < 9; i++) {
      html += '<span class="pip' + (on.indexOf(i) > -1 ? ' on' : '') + '"></span>';
    }
    return html;
  }

  function mount(root) {
    var tier = 0;
    var turn = 0;
    var busy = false;
    var current = null;
    var history = [];

    root.innerHTML =
      '<div class="game-view">' +
        '<header class="g-head">' +
          '<p class="overline">HEART ROLL</p>' +
          '<h1 class="g-h1">心动骰子</h1>' +
          '<p class="g-sub">甜的走心，酥的心跳，辣的别装睡。摇到几点，就做第几条。</p>' +
        '</header>' +

        '<div class="seg seg--tier seg--center" id="tierSeg" role="tablist" aria-label="选择尺度">' +
          '<button type="button" class="on" data-tier="0">甜</button>' +
          '<button type="button" data-tier="1">酥</button>' +
          '<button type="button" data-tier="2">辣</button>' +
        '</div>' +
        '<p class="tier-note" id="tierNote">' + TIER_NOTES[0] + '</p>' +

        '<div class="turnbar turnbar--center">' +
          '<span class="turn-dot" aria-hidden="true"></span>' +
          '<span>轮到 <b id="turnName">' + App.esc(App.names().a) + '</b> 摇骰子</span>' +
        '</div>' +

        '<div class="dice-stage">' +
          '<div class="die" id="die" aria-label="骰子">' + pips(6) + '</div>' +
          '<button type="button" class="btn btn--primary btn--roll" id="rollBtn">摇一下</button>' +
          '<p class="dice-tip" id="diceTip">摇到什么，就做什么</p>' +
        '</div>' +

        '<div class="dice-result" id="diceResult" hidden>' +
          '<p class="dr-kicker">第 <b id="drFace">1</b> 条 · <span id="drTier">甜</span></p>' +
          '<p class="dr-text" id="drText"></p>' +
          '<div class="g-actions-row">' +
            '<button type="button" class="btn btn--primary" id="didBtn">做完了 · +1 ♥</button>' +
            '<button type="button" class="btn btn--ghost" id="passBtn">跳过 · 换人</button>' +
          '</div>' +
        '</div>' +

        '<div class="hist" id="hist" hidden>' +
          '<p class="hist-title">今晚摇到过</p>' +
          '<ul class="hist-list" id="histList"></ul>' +
        '</div>' +
      '</div>';

    var die = root.querySelector('#die');
    var rollBtn = root.querySelector('#rollBtn');
    var result = root.querySelector('#diceResult');
    var drFace = root.querySelector('#drFace');
    var drTier = root.querySelector('#drTier');
    var drText = root.querySelector('#drText');
    var tierNote = root.querySelector('#tierNote');
    var turnName = root.querySelector('#turnName');
    var hist = root.querySelector('#hist');
    var histList = root.querySelector('#histList');

    function who() { return turn === 0 ? App.names().a : App.names().b; }

    function syncTurn() {
      turnName.textContent = who();
      turnName.classList.add('pop');
      setTimeout(function () { turnName.classList.remove('pop'); }, 300);
    }

    function showResult(v) {
      var line = (DATA.dice[tier] || [])[v - 1] || '';
      current = { v: v, text: line, who: who() };
      drFace.textContent = v;
      drTier.textContent = ['甜', '酥', '辣'][tier];
      drText.textContent = line;
      result.hidden = false;
      result.classList.remove('in');
      void result.offsetWidth;
      result.classList.add('in');
      App.sfx.card();
    }

    function roll() {
      if (busy) return;
      busy = true;
      rollBtn.disabled = true;
      result.hidden = true;
      die.classList.add('rolling');
      App.sfx.roll();

      var ticks = 0;
      var spin = setInterval(function () {
        die.innerHTML = pips(1 + Math.floor(Math.random() * 6));
        ticks++;
      }, 70);

      setTimeout(function () {
        clearInterval(spin);
        var v = 1 + Math.floor(Math.random() * 6);
        die.innerHTML = pips(v);
        die.classList.remove('rolling');
        die.classList.add('settle');
        setTimeout(function () { die.classList.remove('settle'); }, 420);
        showResult(v);
        rollBtn.disabled = false;
        rollBtn.textContent = '再摇一次';
        busy = false;
      }, 760);
    }

    function pushHistory(item) {
      history.unshift(item);
      histList.innerHTML = history.slice(0, 4).map(function (h) {
        return '<li><span class="hl-who">' + App.esc(h.who) + '</span>' +
          '<span class="hl-face">' + h.v + '</span>' +
          '<span class="hl-text">' + App.esc(h.text) + '</span></li>';
      }).join('');
      hist.hidden = false;
    }

    function nextTurn() {
      turn = 1 - turn;
      syncTurn();
      result.hidden = true;
      current = null;
      rollBtn.textContent = '摇一下';
      App.sfx.tap();
    }

    rollBtn.addEventListener('click', roll);

    root.querySelector('#didBtn').addEventListener('click', function () {
      if (!current) return;
      pushHistory(current);
      App.award(turn === 0 ? 'w' : 'z', tier + 1);
      App.confetti(6);
      App.sfx.ok();
      nextTurn();
    });

    root.querySelector('#passBtn').addEventListener('click', function () {
      if (!current) return;
      pushHistory(current);
      App.toast('换一个，这次不算');
      nextTurn();
    });

    root.querySelector('#tierSeg').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tier]');
      if (!btn) return;
      tier = Number(btn.dataset.tier);
      root.querySelectorAll('#tierSeg button').forEach(function (b) {
        b.classList.toggle('on', b === btn);
      });
      var did = root.querySelector('#didBtn');
      if (did) did.textContent = '做完了 · +' + (tier + 1) + ' ♥';
      tierNote.textContent = TIER_NOTES[tier];
      result.hidden = true;
      current = null;
      rollBtn.textContent = '摇一下';
      App.sfx.tap();
    });

    syncTurn();
  }

  App.register('dice', { title: '心动骰子', en: 'HEART ROLL', mount: mount });
})();
