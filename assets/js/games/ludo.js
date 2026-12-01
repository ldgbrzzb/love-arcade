/* 心形飞行棋 · 每一格都有任务，越靠近心里越辣 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = App.DATA;

  var CELLS = 40;
  var LAST = CELLS - 1;
  var CENTER = [200, 196];

  /* 经典心形参数方程，用它在板子上铺一条跑道 */
  function heartPoint(t) {
    return [
      16 * Math.pow(Math.sin(t), 3),
      13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    ];
  }

  function buildTrack() {
    var raw = [];
    var N = 900;
    var i;
    for (i = 0; i < N; i++) raw.push(heartPoint(i / N * Math.PI * 2));

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    raw.forEach(function (p) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    });

    var boxW = 318, boxH = 316;
    var sx = boxW / (maxX - minX);
    var sy = boxH / (maxY - minY);
    var midX = (minX + maxX) / 2;
    var midY = (minY + maxY) / 2;

    function toScreen(p) {
      return [
        200 + (p[0] - midX) * sx,
        206 - (p[1] - midY) * sy
      ];
    }

    var screen = raw.map(toScreen);
    var closed = screen.concat([screen[0]]);

    var lengths = [0];
    for (i = 1; i < closed.length; i++) {
      var dx = closed[i][0] - closed[i - 1][0];
      var dy = closed[i][1] - closed[i - 1][1];
      lengths.push(lengths[i - 1] + Math.sqrt(dx * dx + dy * dy));
    }
    var total = lengths[lengths.length - 1];

    var cells = [];
    var j = 0;
    for (i = 0; i < CELLS; i++) {
      var target = total * i / CELLS;
      while (j < lengths.length - 2 && lengths[j + 1] < target) j++;
      var span = lengths[j + 1] - lengths[j] || 1;
      var r = (target - lengths[j]) / span;
      var p0 = closed[j];
      var p1 = closed[Math.min(j + 1, closed.length - 1)];
      cells.push([p0[0] + (p1[0] - p0[0]) * r, p0[1] + (p1[1] - p0[1]) * r]);
    }

    var d = closed.map(function (p, k) {
      return (k === 0 ? 'M' : 'L') + p[0].toFixed(2) + ' ' + p[1].toFixed(2);
    }).join(' ') + ' Z';

    return { cells: cells, d: d, total: total };
  }

  function tierOf(index) {
    var tiers = (DATA.ludo && DATA.ludo.tiers) || [];
    for (var i = 0; i < tiers.length; i++) {
      if (index >= tiers[i].from && index <= tiers[i].to) return i;
    }
    return index < 13 ? 0 : index < 26 ? 1 : 2;
  }

  function tierName(t) {
    var tiers = (DATA.ludo && DATA.ludo.tiers) || [];
    return (tiers[t] && tiers[t].name) || ['甜', '酥', '辣'][t] || '甜';
  }

  function tierNote(t) {
    var tiers = (DATA.ludo && DATA.ludo.tiers) || [];
    return (tiers[t] && tiers[t].note) || '';
  }

  function tierEmoji(t) {
    return ['💗', '💜', '🔥'][t] || '💗';
  }

  function dicePips(v) {
    var map = {
      1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
    };
    var on = map[v] || [];
    var out = '';
    for (var i = 0; i < 9; i++) out += '<span class="pip' + (on.indexOf(i) > -1 ? ' on' : '') + '"></span>';
    return out;
  }

  function makeCards() {
    var pools = (DATA.ludo && DATA.ludo.cards) || {};
    var keys = ['sweet', 'warm', 'hot'];
    var byTier = [[], [], []];
    var cellCard = new Array(CELLS);
    var i;
    for (i = 0; i < CELLS; i++) byTier[tierOf(i)].push(i);

    byTier.forEach(function (cells, t) {
      var pool = App.shuffle((pools[keys[t]] || []).slice());
      cells.forEach(function (cell, idx) {
        if (pool.length) cellCard[cell] = pool[idx % pool.length];
      });
    });
    return cellCard;
  }

  function mount(root) {
    var track = buildTrack();
    var names = App.names();
    var cellCard = makeCards();
    var st = { pos: [0, 0], turn: 0, over: false, busy: false, home: null };
    var dead = false;
    var log = [];

    var cellsHtml = track.cells.map(function (p, i) {
      var t = tierOf(i);
      var r = t === 2 ? 9.5 : (t === 1 ? 7.5 : 5.5);
      return '<g class="cell tier-' + t + '" data-i="' + i + '">' +
        '<circle class="cell-dot" cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r="' + r + '"/>' +
        (t === 2 ? '<circle class="cell-glow" cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r="' + (r + 5) + '"/>' : '') +
        '</g>';
    }).join('');

    root.innerHTML =
      '<div class="game-view">' +
        '<header class="g-head">' +
          '<p class="overline">LOVE FLIGHT</p>' +
          '<h1 class="g-h1">心形飞行棋</h1>' +
          '<p class="g-sub">一颗骰子，每格都有任务，越靠近心里越辣。关上门，把手机调成静音——' +
            '先到「心里」的人赢，然后是三连终局：真心话、大冒险、一起收尾。</p>' +
        '</header>' +

        '<div class="ludo-players" id="players"></div>' +

        '<div class="board-wrap">' +
          '<svg class="board" viewBox="0 0 400 400" role="img" aria-label="心形飞行棋棋盘">' +
            '<defs>' +
              '<linearGradient id="trail" x1="0" y1="0" x2="1" y2="1">' +
                '<stop offset="0" stop-color="#ff8fa8" stop-opacity=".55"/>' +
                '<stop offset=".55" stop-color="#c9a8ff" stop-opacity=".4"/>' +
                '<stop offset="1" stop-color="#ff6b6b" stop-opacity=".55"/>' +
              '</linearGradient>' +
              '<radialGradient id="heartGlow" cx="50%" cy="50%" r="50%">' +
                '<stop offset="0" stop-color="#ff8fa8" stop-opacity=".35"/>' +
                '<stop offset="1" stop-color="#ff8fa8" stop-opacity="0"/>' +
              '</radialGradient>' +
            '</defs>' +
            '<path class="board-heart" d="' + track.d + '"/>' +
            '<path class="board-trail" d="' + track.d + '"/>' +
            '<circle class="goal-glow" cx="200" cy="196" r="46" fill="url(#heartGlow)"/>' +
            '<g class="goal">' +
              '<text x="200" y="200" text-anchor="middle" class="goal-text">♥</text>' +
              '<text x="200" y="222" text-anchor="middle" class="goal-label">心里</text>' +
            '</g>' +
            cellsHtml +
            '<g class="tk tk-a" id="tkA"><circle class="tk-halo" r="13"/><circle class="tk-body" r="10"/><text class="tk-label" y="3.4" text-anchor="middle" id="tkALabel">A</text></g>' +
            '<g class="tk tk-b" id="tkB"><circle class="tk-halo" r="13"/><circle class="tk-body" r="10"/><text class="tk-label" y="3.4" text-anchor="middle" id="tkBLabel">B</text></g>' +
          '</svg>' +
        '</div>' +

        '<div class="ludo-legend">' +
          '<span class="lg tier-0">💗 甜 · 走心</span>' +
          '<span class="lg tier-1">💜 酥 · 心跳</span>' +
          '<span class="lg tier-2">🔥 辣 · 别装睡</span>' +
        '</div>' +

        '<div class="turnbar turnbar--center">' +
          '<span class="turn-dot" aria-hidden="true"></span>' +
          '<span>轮到 <b id="turnName">' + App.esc(names.a) + '</b></span>' +
        '</div>' +

        '<div class="ludo-controls">' +
          '<div class="die die--board" id="die1" aria-label="骰子">' + dicePips(1) + '</div>' +
          '<button type="button" class="btn btn--primary btn--roll" id="rollBtn">掷骰子</button>' +
        '</div>' +
        '<p class="ludo-tip">一颗骰子 · 落在哪格就做哪张卡 · 没有空格</p>' +

        '<div class="ludo-log" id="logBox" hidden>' +
          '<p class="hist-title">这一局</p>' +
          '<ul class="hist-list" id="logList"></ul>' +
        '</div>' +
      '</div>';

    var tkA = root.querySelector('#tkA');
    var tkB = root.querySelector('#tkB');
    var tkALabel = root.querySelector('#tkALabel');
    var tkBLabel = root.querySelector('#tkBLabel');
    var die1 = root.querySelector('#die1');
    var rollBtn = root.querySelector('#rollBtn');
    var turnName = root.querySelector('#turnName');
    var playersEl = root.querySelector('#players');
    var logBox = root.querySelector('#logBox');
    var logList = root.querySelector('#logList');

    tkALabel.textContent = (names.a || '吴').slice(0, 1);
    tkBLabel.textContent = (names.b || '周').slice(0, 1);

    function who(i) { return i === 0 ? App.names().a : App.names().b; }

    function renderPlayers() {
      playersEl.innerHTML = [0, 1].map(function (i) {
        return '<button type="button" class="lplayer lplayer--' + (i === 0 ? 'a' : 'b') +
          (st.turn === i && !st.over ? ' on' : '') + '" data-p="' + i + '">' +
          '<span class="lp-heart" aria-hidden="true">♥</span>' +
          '<span class="lp-name">' + App.esc(who(i)) + '</span>' +
          '<span class="lp-pos">' + Math.min(st.pos[i], LAST) + ' / ' + LAST + '</span>' +
          '</button>';
      }).join('');
    }

    function paint() {
      var a = st.home === 0 ? CENTER : track.cells[Math.min(st.pos[0], LAST)];
      var b = st.home === 1 ? CENTER : track.cells[Math.min(st.pos[1], LAST)];
      var same = st.pos[0] === st.pos[1] && st.home === null;
      var ax = a[0] + (same ? -7 : 0), ay = a[1] + (same ? -7 : 0);
      var bx = b[0] + (same ? 7 : 0), by = b[1] + (same ? 7 : 0);
      tkA.setAttribute('transform', 'translate(' + ax.toFixed(2) + ',' + ay.toFixed(2) + ')');
      tkB.setAttribute('transform', 'translate(' + bx.toFixed(2) + ',' + by.toFixed(2) + ')');
      tkA.classList.toggle('turn', st.turn === 0 && !st.over);
      tkB.classList.toggle('turn', st.turn === 1 && !st.over);
      renderPlayers();
    }

    function setTurn(i) {
      st.turn = i;
      turnName.textContent = who(i);
      paint();
    }

    function addLog(text) {
      log.unshift(text);
      logBox.hidden = false;
      logList.innerHTML = log.slice(0, 8).map(function (t) {
        return '<li><span class="hl-text">' + App.esc(t) + '</span></li>';
      }).join('');
    }

    function showDie(el, v) {
      el.innerHTML = dicePips(v);
      el.classList.remove('settle');
      void el.offsetWidth;
      el.classList.add('settle');
    }

    function rollDice() {
      return new Promise(function (resolve) {
        die1.classList.add('rolling');
        App.sfx.roll();
        var spin = setInterval(function () {
          die1.innerHTML = dicePips(1 + Math.floor(Math.random() * 6));
        }, 70);
        setTimeout(function () {
          clearInterval(spin);
          die1.classList.remove('rolling');
          resolve();
        }, 720);
      });
    }

    function moveTo(player, target) {
      return new Promise(function (resolve) {
        target = Math.min(target, LAST);
        function step() {
          if (dead) return resolve();
          if (st.pos[player] === target) return resolve();
          st.pos[player] += st.pos[player] < target ? 1 : -1;
          paint();
          setTimeout(step, 110);
        }
        if (st.pos[player] === target) return resolve();
        step();
      });
    }

    function glideToCenter(player) {
      return new Promise(function (resolve) {
        var from = track.cells[LAST];
        var el = player === 0 ? tkA : tkB;
        var t0 = null;
        var dur = 760;
        var settled = false;
        function done() {
          if (settled) return;
          settled = true;
          resolve();
        }
        function frame(now) {
          if (dead) return done();
          if (t0 === null) t0 = now;
          var k = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(1 - k, 3);
          var x = from[0] + (CENTER[0] - from[0]) * e;
          var y = from[1] + (CENTER[1] - from[1]) * e;
          el.setAttribute('transform', 'translate(' + x.toFixed(2) + ',' + y.toFixed(2) + ')');
          if (k < 1) requestAnimationFrame(frame);
          else done();
        }
        requestAnimationFrame(frame);
        setTimeout(done, dur + 400);
      });
    }

    function showCard(player) {
      var idx = st.pos[player];
      var t = tierOf(idx);
      var card = cellCard[idx] || { k: '任务', t: '抱一下对方，十秒。' };
      var hearts = t + 1;
      addLog(who(player) + ' 停在第 ' + (idx + 1) + ' 格「' + card.k + '」');

      return App.sheet({
        emoji: tierEmoji(t),
        kicker: '第 ' + (idx + 1) + ' 格 · ' + tierName(t),
        title: card.k,
        text: card.t,
        note: tierNote(t) + ' · 完成加 ' + hearts + ' 点心动值，也可以跳过。',
        actions: [
          {
            label: '完成了 · +' + hearts + ' ♥',
            primary: true,
            onClick: function () { App.award(player === 0 ? 'w' : 'z', hearts); }
          },
          { label: '跳过这张' }
        ]
      });
    }

    function endTurn() {
      if (dead) return;
      st.busy = false;
      rollBtn.disabled = false;
      rollBtn.textContent = '掷骰子';
      setTurn(1 - st.turn);
    }

    function playEndgame() {
      if (dead) return;
      var cards = (DATA.ludo && DATA.ludo.endgame) || {};
      var plan = [
        { key: 'truth', emoji: '💬', kicker: '终局 1/3 · 真心话', title: '留在今晚的一句话', hearts: 2 },
        { key: 'dare', emoji: '🎯', kicker: '终局 2/3 · 大冒险', title: '最后一张大冒险', hearts: 3 },
        { key: 'together', emoji: '🫶', kicker: '终局 3/3 · 一起做', title: '收尾的任务', hearts: 3 }
      ];
      var i = 0;

      function closing() {
        App.sheet({
          emoji: '🌙',
          kicker: '今晚到这里',
          title: '灯关了，就别急着睡',
          text: '赢的人负责关灯，输的人负责抱着。今晚的账，明天再算。',
          actions: [
            { label: '再来一局', primary: true, onClick: function () { App.route(); } },
            { label: '回大厅', onClick: function () { App.go('home'); } }
          ]
        });
      }

      function step() {
        if (dead) return;
        if (i >= plan.length) return closing();
        var p = plan[i++];
        var pool = cards[p.key] || [];
        if (!pool.length) return step();
        App.sheet({
          emoji: p.emoji,
          kicker: p.kicker,
          title: p.title,
          text: App.pick(pool),
          note: '完成了加 ' + p.hearts + ' 点心动值；不想做就跳过，不影响输赢。',
          actions: [
            {
              label: '完成了 · +' + p.hearts + ' ♥',
              primary: true,
              onClick: function () {
                if (p.key === 'together') {
                  App.awardBoth(p.hearts);
                } else {
                  var side = (p.key === 'truth' ? st.home : 1 - st.home) === 0 ? 'w' : 'z';
                  App.award(side, p.hearts);
                }
                App.confetti(10);
              }
            },
            { label: '跳过这一步' }
          ]
        }).then(function () {
          if (!dead) step();
        });
      }

      step();
    }

    function finish(player) {
      if (st.over) return;
      st.over = true;
      st.home = player;
      var winner = who(player);
      var loser = who(1 - player);
      AddWinnerHearts();
      App.sfx.win();
      App.confetti(30);
      paint();

      glideToCenter(player).then(function () {
        if (dead) return;
        paint();
        rollBtn.disabled = false;
        rollBtn.textContent = '再来一局';
        App.sheet({
          emoji: '🏁',
          kicker: '走到心里了',
          title: winner + ' 先到',
          text: winner + ' 赢了这一局，结束奖励 +10 ♥。接下来是三张终局卡：一张真心话、一张大冒险、一张一起收尾——' +
            '做完，今晚就到这里。' + loser + ' 负责心动。',
          actions: [
            { label: '进入终局', primary: true, onClick: playEndgame },
            { label: '跳过，直接休息', onClick: function () { App.go('home'); } },
            { label: '再来一局', onClick: function () { App.route(); } }
          ]
        });
      });
    }

    function AddWinnerHearts() {
      App.award(st.home === 0 ? 'w' : 'z', 10);
    }

    function takeTurn() {
      if (dead) return;
      if (st.over) { App.route(); return; }
      if (st.busy) return;
      st.busy = true;
      rollBtn.disabled = true;
      rollBtn.textContent = '骰子飞着…';

      var player = st.turn;
      var value = 1 + Math.floor(Math.random() * 6);

      rollDice()
        .then(function () {
          if (dead) return;
          showDie(die1, value);
          addLog(who(player) + ' 掷出 ' + value);
          return moveTo(player, st.pos[player] + value);
        })
        .then(function () {
          if (dead) return;
          if (st.pos[player] >= LAST) { finish(player); return; }
          return showCard(player).then(function () {
            if (!dead) endTurn();
          });
        })
        .catch(function () {
          st.busy = false;
          rollBtn.disabled = false;
          rollBtn.textContent = '掷骰子';
        });
    }

    rollBtn.addEventListener('click', takeTurn);

    playersEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.lplayer');
      if (!btn) return;
      App.sfx.tap();
      App.toast(who(Number(btn.dataset.p)) + ' 在走第 ' + Math.min(st.pos[Number(btn.dataset.p)], LAST) + ' 格');
    });

    paint();
    setTurn(0);

    return function () {
      dead = true;
    };
  }

  App.register('ludo', { title: '心形飞行棋', en: 'LOVE FLIGHT', mount: mount });
})();
