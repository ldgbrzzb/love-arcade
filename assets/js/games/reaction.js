/* 反应对决 · 随机亮灯，先拍的人得分 */
(function () {
  'use strict';

  var App = window.App;

  function mount(root) {
    var names = App.names();
    var score = { w: 0, z: 0 };
    var running = false;
    var active = false;
    var locked = false;
    var waitTimer = null;

    root.innerHTML = App.frame(
      'QUICK DRAW',
      '反应对决',
      '随机亮灯，先拍到自己那一边的人得分。五局三胜，抢跑算输。',
      '<div class="duel" id="duel">' +
        '<button type="button" class="duel-side duel-w" data-side="w">' +
          '<span class="duel-name">' + App.esc(names.a) + '</span><span class="duel-hint">上半屏 · 拍</span>' +
        '</button>' +
        '<button type="button" class="duel-side duel-z" data-side="z">' +
          '<span class="duel-name">' + App.esc(names.b) + '</span><span class="duel-hint">下半屏 · 拍</span>' +
        '</button>' +
        '<div class="duel-flash" id="flash"><span id="flashText">准备好了吗</span></div>' +
      '</div>' +
      '<div class="mini-score" id="scoreLine"><span class="is-w">0</span><span class="vs">:</span><span class="is-z">0</span></div>' +
      '<div class="g-actions"><button type="button" class="btn btn--primary btn--block" id="goBtn">开始第一局</button></div>' +
      '<p class="mini-note">先到 3 分赢；抢跑直接送对方 1 分。输家抽一张惩罚。</p>'
    );

    var duel = root.querySelector('#duel');
    var flash = root.querySelector('#flash');
    var flashText = root.querySelector('#flashText');
    var scoreLine = root.querySelector('#scoreLine');
    var goBtn = root.querySelector('#goBtn');

    function renderScore() {
      scoreLine.innerHTML =
        '<span class="is-w">' + score.w + '</span><span class="vs">:</span><span class="is-z">' + score.z + '</span>';
    }

    function setFlash(text) { flashText.textContent = text; }

    function finish() {
      var winner = score.w > score.z ? 'w' : 'z';
      App.endMini({
        winner: winner,
        points: 2,
        penalty: true,
        kicker: '五局三胜',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 手更快',
        text: '比分 ' + score.w + ' : ' + score.z
      });
    }

    function roundWin(side, reason) {
      if (locked) return;
      locked = true;
      running = false;
      active = false;
      score[side]++;
      renderScore();
      App.sfx.ok();
      var who = App.names()[side === 'w' ? 'a' : 'b'];
      setFlash(reason ? (reason + ' · ' + who + ' 得分') : (who + ' 得分'));
      setTimeout(function () {
        locked = false;
        if (score.w >= 3 || score.z >= 3) { finish(); return; }
        goBtn.disabled = false;
        goBtn.textContent = '下一局';
      }, 750);
    }

    function startRound() {
      if (running || locked) return;
      running = true;
      active = false;
      goBtn.disabled = true;
      goBtn.textContent = '等灯…';
      duel.classList.remove('hot');
      setFlash('准备');
      var delay = 1500 + Math.random() * 2600;
      waitTimer = setTimeout(function () {
        if (!running) return;
        active = true;
        duel.classList.add('hot');
        setFlash('拍！');
        App.sfx.tap();
      }, delay);
    }

    function tap(side) {
      if (!running) return;
      App.buzz(12);
      App.sfx.tap();
      if (!active) {
        App.buzz([25, 40, 25]);
        roundWin(side === 'w' ? 'z' : 'w', '抢跑');
        return;
      }
      roundWin(side);
    }

    duel.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('.duel-side');
      if (btn) tap(btn.dataset.side);
    });

    goBtn.addEventListener('click', startRound);

    renderScore();

    return function () { clearTimeout(waitTimer); };
  }

  App.register('reaction', { title: '反应对决', en: 'QUICK DRAW', mount: mount });
})();
