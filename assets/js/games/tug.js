/* 双人拔河 · 上下半屏连点，把绳结拉过自己这一边 */
(function () {
  'use strict';

  var App = window.App;

  function mount(root) {
    var names = App.names();
    var pos = 0;
    var running = false;
    var decay = null;

    root.innerHTML = App.frame(
      'TUG OF WAR',
      '双人拔河',
      '屏幕分上下两半。各自连点自己那半，把绳结拉过界。先到顶或底的赢。',
      '<div class="tug-arena" id="arena">' +
        '<button type="button" class="tug-half tug-top" data-pull="w">' +
          '<span class="tug-name">' + App.esc(names.a) + '</span><span class="tug-hint">上半屏 · 连点</span>' +
        '</button>' +
        '<button type="button" class="tug-half tug-bottom" data-pull="z">' +
          '<span class="tug-name">' + App.esc(names.b) + '</span><span class="tug-hint">下半屏 · 连点</span>' +
        '</button>' +
        '<div class="tug-meter" aria-hidden="true">' +
          '<div class="tug-line"><div class="tug-knot" id="knot"></div></div>' +
        '</div>' +
        '<div class="tug-overlay" id="overlay">' +
          '<button type="button" class="btn btn--primary" id="startBtn">开始拔河</button>' +
        '</div>' +
      '</div>' +
      '<p class="mini-note" id="status">松手就会被拉回去；先到顶或底的人赢，输家抽惩罚。</p>'
    );

    var arena = root.querySelector('#arena');
    var knot = root.querySelector('#knot');
    var overlay = root.querySelector('#overlay');
    var startBtn = root.querySelector('#startBtn');
    var status = root.querySelector('#status');

    function render() {
      knot.style.top = (50 + pos / 2) + '%';
      if (running) {
        var lead = pos < 0 ? names.a : names.b;
        status.textContent = '绳结偏 ' + lead + ' · ' + Math.abs(Math.round(pos)) + '%';
      }
    }

    function end(winner) {
      running = false;
      if (decay) { clearInterval(decay); decay = null; }
      App.buzz([20, 40, 20]);
      App.endMini({
        winner: winner,
        points: 2,
        penalty: true,
        kicker: '拔河',
        title: App.names()[winner === 'w' ? 'a' : 'b'] + ' 把绳结拉过去了',
        text: '输的人抽一张惩罚。'
      });
    }

    function pull(side) {
      if (!running) return;
      pos += side === 'w' ? -5 : 5;
      pos = Math.max(-105, Math.min(105, pos));
      App.buzz(10);
      App.sfx.tap();
      render();
      if (Math.abs(pos) >= 100) end(pos < 0 ? 'w' : 'z');
    }

    arena.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('.tug-half');
      if (!btn) return;
      e.preventDefault();
      pull(btn.dataset.pull);
    });

    startBtn.addEventListener('click', function () {
      if (running) return;
      pos = 0;
      running = true;
      overlay.classList.add('hidden');
      App.sfx.ok();
      App.buzz(20);
      render();
      decay = setInterval(function () {
        if (!running) return;
        pos *= 0.982;
        if (Math.abs(pos) < 0.6) pos = 0;
        render();
      }, 60);
    });

    render();
    return function () { if (decay) clearInterval(decay); };
  }

  App.register('tug', { title: '双人拔河', en: 'TUG OF WAR', mount: mount });
})();
