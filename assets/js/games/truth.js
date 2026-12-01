/* 真心话大冒险 · 抽卡 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = App.DATA;
  var MODE_NAMES = { truth: '真心话', dare: '大冒险' };
  var TIER_NAMES = ['甜', '酥', '辣'];
  var TIER_NOTES = ['走心，慢慢聊', '有点心跳', '今晚别装睡'];

  function newDeck() {
    return { order: [], i: 0, key: '' };
  }

  function mount(root) {
    var tier = 0;
    var mode = 'truth';
    var turn = 0;
    var card = null;
    var decks = {};

    root.innerHTML =
      '<div class="game-view">' +
        '<header class="g-head">' +
          '<p class="overline">TRUTH OR DARE</p>' +
          '<h1 class="g-h1">真心话大冒险</h1>' +
          '<p class="g-sub">甜的走心，酥的心跳，辣的别装睡。玩之前先约一句安全词，' +
            '任何一张都可以跳过——舒服比完成任务重要。</p>' +
        '</header>' +

        '<div class="seg-row">' +
          '<div class="seg" id="modeSeg" role="tablist" aria-label="选择真心话或大冒险">' +
            '<button type="button" class="on" data-mode="truth">真心话</button>' +
            '<button type="button" data-mode="dare">大冒险</button>' +
            '<button type="button" data-mode="random">随机</button>' +
          '</div>' +
          '<div class="seg seg--tier" id="tierSeg" role="tablist" aria-label="选择尺度">' +
            '<button type="button" class="on" data-tier="0">甜</button>' +
            '<button type="button" data-tier="1">酥</button>' +
            '<button type="button" data-tier="2">辣</button>' +
          '</div>' +
        '</div>' +

        '<div class="turnbar">' +
          '<span class="turn-dot" aria-hidden="true"></span>' +
          '<span>轮到 <b id="turnName">' + App.esc(App.names().a) + '</b></span>' +
          '<button type="button" class="linkbtn" id="switchBtn">换个人抽</button>' +
        '</div>' +

        '<div class="deck">' +
          '<article class="drawcard" id="card" data-mode="truth">' +
            '<div class="drawcard-top">' +
              '<span class="dc-mode" id="dcMode">真心话</span>' +
              '<span class="dc-tier" id="dcTier">甜 · 轻轻试探</span>' +
            '</div>' +
            '<div class="drawcard-body">' +
              '<span class="dc-quote" aria-hidden="true">“</span>' +
              '<p class="dc-text" id="cardText">把手机放在你们中间，点一下「抽一张」，今晚就开始了。</p>' +
            '</div>' +
            '<div class="drawcard-foot">' +
              '<span>牌堆还剩 <b id="leftCount">—</b> 张</span>' +
              '<span class="dc-hint" id="dcHint">轻轻一点，抽到什么算什么</span>' +
            '</div>' +
          '</article>' +
        '</div>' +

        '<div class="g-actions">' +
          '<button class="btn btn--primary btn--block" type="button" id="drawBtn">抽一张</button>' +
          '<div class="g-actions-row">' +
            '<button class="btn btn--ghost" type="button" id="doneBtn" disabled>完成 · +1 ♥</button>' +
            '<button class="btn btn--ghost" type="button" id="skipBtn" disabled>跳过</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var cardEl = root.querySelector('#card');
    var cardText = root.querySelector('#cardText');
    var dcMode = root.querySelector('#dcMode');
    var dcTier = root.querySelector('#dcTier');
    var leftCount = root.querySelector('#leftCount');
    var dcHint = root.querySelector('#dcHint');
    var turnName = root.querySelector('#turnName');
    var drawBtn = root.querySelector('#drawBtn');
    var doneBtn = root.querySelector('#doneBtn');
    var skipBtn = root.querySelector('#skipBtn');

    function names() { return App.names(); }

    function syncTurn() {
      turnName.textContent = turn === 0 ? names().a : names().b;
      turnName.classList.add('pop');
      setTimeout(function () { turnName.classList.remove('pop'); }, 300);
    }

    function tierNote() { return TIER_NOTES[tier]; }

    function currentPool() {
      return mode === 'dare' ? DATA.dare[tier] : DATA.truth[tier];
    }

    function deckFor(m) {
      var key = m + '-' + tier;
      if (!decks[key] || decks[key].key !== key) {
        decks[key] = { key: key, order: App.shuffle(currentPool().map(function (_, i) { return i; })), i: 0 };
      }
      return decks[key];
    }

    function nextCard(m) {
      var pool = m === 'dare' ? DATA.dare[tier] : DATA.truth[tier];
      var deck = deckFor(m);
      if (deck.i >= deck.order.length) {
        deck.order = App.shuffle(pool.map(function (_, i) { return i; }));
        deck.i = 0;
      }
      var idx = deck.order[deck.i++];
      return { mode: m, text: pool[idx], left: deck.order.length - deck.i };
    }

    function syncMeta() {
      var m = card ? card.mode : (mode === 'random' ? 'truth' : mode);
      dcMode.textContent = MODE_NAMES[m];
      dcTier.textContent = TIER_NAMES[tier] + ' · ' + tierNote();
      cardEl.dataset.mode = m;
      leftCount.textContent = card ? card.left : '—';
    }

    function draw() {
      var m = mode === 'random' ? App.pick(['truth', 'dare']) : mode;
      card = nextCard(m);
      App.sfx.card();

      cardEl.classList.remove('flip');
      void cardEl.offsetWidth;
      cardEl.classList.add('flip');

      cardText.textContent = '';
      dcHint.textContent = '抽到了，就认真一点';

      setTimeout(function () {
        cardText.textContent = card.text;
        cardEl.classList.add('has-card');
        syncMeta();
        doneBtn.disabled = false;
        skipBtn.disabled = false;
        doneBtn.textContent = '完成 · +' + (tier + 1) + ' ♥';
        drawBtn.textContent = '再抽一张';
      }, 180);
    }

    function finish(completed) {
      if (!card) return;
      if (completed) {
        App.award(turn === 0 ? 'w' : 'z', tier + 1);
        App.confetti(8);
      }
      card = null;
      doneBtn.disabled = true;
      skipBtn.disabled = true;
      drawBtn.textContent = '抽一张';
      cardEl.classList.remove('has-card');
      cardEl.classList.remove('flip');
      cardText.textContent = completed
        ? '这一张做完了，换 ' + (turn === 0 ? names().b : names().a) + ' 来抽。'
        : '没事，换一张。';
      dcHint.textContent = '轻轻一点，抽到什么算什么';
      leftCount.textContent = '—';
      turn = 1 - turn;
      syncTurn();
    }

    drawBtn.addEventListener('click', function () {
      App.sfx.tap();
      draw();
    });

    doneBtn.addEventListener('click', function () {
      App.sfx.ok();
      finish(true);
    });

    skipBtn.addEventListener('click', function () {
      App.sfx.tap();
      finish(false);
    });

    root.querySelector('#switchBtn').addEventListener('click', function () {
      turn = 1 - turn;
      syncTurn();
      App.toast('换 ' + (turn === 0 ? names().a : names().b) + ' 来抽');
    });

    root.querySelector('#modeSeg').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      mode = btn.dataset.mode;
      root.querySelectorAll('#modeSeg button').forEach(function (b) {
        b.classList.toggle('on', b === btn);
      });
      card = null;
      doneBtn.disabled = true;
      skipBtn.disabled = true;
      drawBtn.textContent = '抽一张';
      cardEl.classList.remove('has-card');
      App.sfx.tap();
      syncMeta();
    });

    root.querySelector('#tierSeg').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tier]');
      if (!btn) return;
      tier = Number(btn.dataset.tier);
      root.querySelectorAll('#tierSeg button').forEach(function (b) {
        b.classList.toggle('on', b === btn);
      });
      card = null;
      doneBtn.disabled = true;
      skipBtn.disabled = true;
      drawBtn.textContent = '抽一张';
      cardEl.classList.remove('has-card');
      App.sfx.tap();
      syncMeta();
    });

    syncTurn();
    syncMeta();
  }

  App.register('truth', { title: '真心话大冒险', en: 'TRUTH OR DARE', mount: mount });
})();
