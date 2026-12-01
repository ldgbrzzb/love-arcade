/* =========================================================
   恋爱游戏厅 · 核心
   路由 / 存档 / 弹层 / 音效 / 首页
   ========================================================= */
(function () {
  'use strict';

  var DATA = window.DATA || { games: [] };
  var KEY = 'love-arcade/v1';

  var DEFAULTS = {
    sound: true,
    memoryBest: 0,
    fortune: null
  };

  /* ---------------- 存档 ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var saved = raw ? JSON.parse(raw) : {};
      return Object.assign({}, DEFAULTS, saved);
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }

  var state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式也无所谓 */ }
  }

  /* ---------------- 工具 ---------------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function wait(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  function nameA() { return (DATA.couple && DATA.couple.a) || '小吴'; }
  function nameB() { return (DATA.couple && DATA.couple.b) || '小周'; }

  /* ---------------- 音效 ---------------- */
  var ac = null;

  function audio() {
    if (!state.sound) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = ac || new AC();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }

  function beep(freq, dur, type, vol, delay) {
    var a = audio();
    if (!a) return;
    var t0 = a.currentTime + (delay || 0);
    var osc = a.createOscillator();
    var gain = a.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  var sfx = {
    tap: function () {
      beep(920, 0.055, 'triangle', 0.028);
      beep(1380, 0.07, 'sine', 0.02, 0.04);
    },
    roll: function () {
      var a = audio();
      if (!a) return;
      var len = 0.26;
      var buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
      }
      var src = a.createBufferSource();
      src.buffer = buf;
      var bp = a.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1500;
      bp.Q.value = 0.9;
      var g = a.createGain();
      g.gain.value = 0.16;
      src.connect(bp); bp.connect(g); g.connect(a.destination);
      src.start();
    },
    card: function () {
      beep(520, 0.09, 'triangle', 0.035);
      beep(780, 0.12, 'sine', 0.028, 0.05);
    },
    ok: function () {
      beep(523, 0.1, 'sine', 0.035);
      beep(659, 0.12, 'sine', 0.035, 0.08);
      beep(784, 0.16, 'sine', 0.035, 0.16);
    },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        beep(f, 0.24, 'triangle', 0.045, i * 0.11);
      });
    }
  };

  /* ---------------- Toast ---------------- */
  function toast(msg, icon) {
    var layer = document.getElementById('toastLayer');
    if (!layer) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = (icon ? '<span>' + icon + '</span>' : '') + '<span>' + esc(msg) + '</span>';
    layer.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 340);
    }, 2300);
  }

  /* ---------------- 本局双色心动值 ---------------- */
  var session = { w: 0, z: 0 };

  function scoreSide(side) { return side === 'w' ? nameA() : nameB(); }

  function updateScoreUI(bumpSide) {
    var w = document.getElementById('scoreW');
    var z = document.getElementById('scoreZ');
    if (w) w.textContent = session.w;
    if (z) z.textContent = session.z;

    if (bumpSide === 'w' || bumpSide === 'z') {
      var el = document.getElementById(bumpSide === 'w' ? 'scoreW' : 'scoreZ');
      if (el) {
        el.classList.remove('bump');
        void el.offsetWidth;
        el.classList.add('bump');
      }
    }
  }

  function floatScore(side, n) {
    var host = document.getElementById(side === 'w' ? 'scoreW' : 'scoreZ');
    if (!host) return;
    var rect = host.getBoundingClientRect();
    var el = document.createElement('span');
    el.className = 'score-float ' + (side === 'w' ? 'is-w' : 'is-z');
    el.textContent = '+' + n;
    el.style.left = (rect.left + rect.width / 2) + 'px';
    el.style.top = (rect.top + rect.height / 2) + 'px';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 920);
  }

  function award(side, n, opts) {
    n = Number(n) || 0;
    if (!n || (side !== 'w' && side !== 'z')) return;
    session[side] += n;
    updateScoreUI(side);
    floatScore(side, n);
    beep(660 + (side === 'w' ? 60 : 0), 0.08, 'sine', 0.03);
    if (!opts || opts.toast !== false) {
      toast(scoreSide(side) + ' +' + n + ' ♥', side === 'w' ? '💗' : '💜');
    }
  }

  function awardBoth(n, opts) {
    n = Number(n) || 0;
    if (!n) return;
    award('w', n, { toast: false });
    award('z', n, { toast: false });
    if (!opts || opts.toast !== false) toast('两人各 +' + n + ' ♥', '💞');
  }

  function spendScore(side, n) {
    n = Number(n) || 0;
    if (!n || session[side] < n) return false;
    session[side] -= n;
    updateScoreUI();
    return true;
  }

  /* ---------------- 弹层 ---------------- */
  var activeClose = null;

  function sheet(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var ov = document.getElementById('overlay');
      if (!ov) { resolve(); return; }
      var acts = (opts.actions && opts.actions.length) ? opts.actions : [{ label: '好', primary: true }];
      var buttons = acts.map(function (a, i) {
        return '<button class="btn ' + (a.primary ? 'btn--primary' : 'btn--ghost') +
          '" type="button" data-act="' + i + '">' + esc(a.label) + '</button>';
      }).join('');

      ov.innerHTML =
        '<div class="sheet sheet-body-rel" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '提示') + '">' +
          '<button class="iconbtn sheet-close" type="button" data-close aria-label="关闭">✕</button>' +
          (opts.emoji ? '<div class="sheet-emoji">' + opts.emoji + '</div>' : '') +
          (opts.kicker ? '<p class="sheet-kicker">' + esc(opts.kicker) + '</p>' : '') +
          '<h3>' + esc(opts.title || '') + '</h3>' +
          (opts.html || '') +
          (opts.text ? '<p class="sheet-text">' + esc(opts.text) + '</p>' : '') +
          (opts.note ? '<p class="sheet-note">' + esc(opts.note) + '</p>' : '') +
          '<div class="sheet-actions">' + buttons + '</div>' +
        '</div>';

      ov.classList.add('on');
      document.body.classList.add('locked');

      var done = false;

      function close() {
        if (done) return;
        done = true;
        ov.classList.remove('on');
        document.body.classList.remove('locked');
        ov.innerHTML = '';
        ov.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        activeClose = null;
        if (typeof opts.onClose === 'function') {
          try { opts.onClose(); } catch (e) { /* 面板自己处理 */ }
        }
        resolve();
      }

      function onBackdrop(e) { if (e.target === ov) close(); }
      function onKey(e) { if (e.key === 'Escape') close(); }

      activeClose = close;
      ov.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);

      ov.querySelectorAll('[data-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var act = acts[Number(btn.dataset.act)] || {};
          if (act.close !== false) close();
          if (typeof act.onClick === 'function') act.onClick();
        });
      });

      var x = ov.querySelector('[data-close]');
      if (x) x.addEventListener('click', close);

      if (typeof opts.onOpen === 'function') {
        try { opts.onOpen(ov.querySelector('.sheet')); } catch (e) { /* 面板自己处理 */ }
      }
    });
  }

  function closeSheet() {
    if (typeof activeClose === 'function') activeClose();
  }

  /* ---------------- 撒花 ---------------- */
  function confetti(count) {
    var layer = document.querySelector('.confetti-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'confetti-layer';
      document.body.appendChild(layer);
    }
    var glyphs = ['♥', '♡', '✦', '♥', '🌙', '♡'];
    var colors = ['#ff8fa8', '#ffd39a', '#e0a8ff', '#9fe8d4'];
    var n = count || 16;
    for (var i = 0; i < n; i++) {
      var el = document.createElement('span');
      el.className = 'confetti-heart';
      el.textContent = glyphs[i % glyphs.length];
      el.style.left = (4 + Math.random() * 92) + '%';
      el.style.fontSize = (12 + Math.random() * 18) + 'px';
      el.style.color = colors[i % colors.length];
      el.style.setProperty('--rot', (Math.random() * 140 - 70) + 'deg');
      el.style.animationDelay = (Math.random() * 0.45) + 's';
      el.style.animationDuration = (2 + Math.random() * 1.4) + 's';
      layer.appendChild(el);
      (function (node) {
        setTimeout(function () { node.remove(); }, 4400);
      })(el);
    }
  }

  /* ---------------- 震动 ---------------- */
  function canVibrate() {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  function buzz(pattern) {
    if (!canVibrate()) return false;
    try {
      navigator.vibrate(pattern);
      return true;
    } catch (e) { return false; }
  }

  var VIBE_PATTERNS = {
    soft: { name: '弱 · 连续', hint: '轻而密', pattern: [180, 70] },
    mid: { name: '中 · 连续', hint: '明显但不吵', pattern: [450, 90] },
    hard: { name: '强 · 连续', hint: '不中断', pattern: [4000, 20], gap: 20 },
    heart: { name: '心跳', hint: '咚—咚', pattern: [90, 150, 90, 330] },
    rise: { name: '渐强', hint: '越来越重', pattern: [40, 70, 90, 70, 150, 70, 220, 70] },
    double: { name: '双拍', hint: '两下、停一下', pattern: [110, 90, 110, 520] },
    slow: { name: '断续 · 慢', hint: '长长停停', pattern: [130, 460] },
    fast: { name: '断续 · 快', hint: '急促', pattern: [55, 115] }
  };

  function patternLength(p) {
    if (typeof p === 'number') return p;
    return p.reduce(function (sum, n) { return sum + n; }, 0);
  }

  /* ---------------- 计时器 ---------------- */
  var timer = { mode: 'down', total: 60, left: 60, up: 0, running: false, endAt: 0, startAt: 0, tick: null };

  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function timerStopTick() {
    if (timer.tick) { clearInterval(timer.tick); timer.tick = null; }
  }

  function timerDone() {
    sfx.win();
    confetti(12);
    toast('时间到', '⏱');
  }

  function timerTick() {
    if (!timer.running) return;
    if (timer.mode === 'down') {
      timer.left = Math.max(0, (timer.endAt - Date.now()) / 1000);
      if (timer.left <= 0) {
        timer.running = false;
        timer.left = 0;
        timerStopTick();
        updateTimerUI();
        timerDone();
        return;
      }
    } else {
      timer.up = (Date.now() - timer.startAt) / 1000;
    }
    updateTimerUI();
  }

  function timerStart() {
    if (timer.mode === 'down') {
      if (timer.left <= 0) timer.left = timer.total;
      timer.endAt = Date.now() + timer.left * 1000;
    } else {
      timer.startAt = Date.now() - timer.up * 1000;
    }
    timer.running = true;
    timerStopTick();
    timer.tick = setInterval(timerTick, 200);
    sfx.tap();
    updateTimerUI();
  }

  function timerPause() {
    if (!timer.running) return;
    if (timer.mode === 'down') {
      timer.left = Math.max(0, (timer.endAt - Date.now()) / 1000);
    } else {
      timer.up = (Date.now() - timer.startAt) / 1000;
    }
    timer.running = false;
    timerStopTick();
    sfx.tap();
    updateTimerUI();
  }

  function timerReset() {
    timer.running = false;
    timerStopTick();
    if (timer.mode === 'down') timer.left = timer.total;
    else timer.up = 0;
    updateTimerUI();
  }

  function timerSetMode(mode) {
    timer.running = false;
    timerStopTick();
    timer.mode = mode;
    if (mode === 'down') timer.left = timer.total;
    else timer.up = 0;
    updateTimerUI();
  }

  function timerSet(sec) {
    timer.mode = 'down';
    timer.total = sec;
    timer.left = sec;
    timer.running = false;
    timerStopTick();
    updateTimerUI();
  }

  function updateTimerUI() {
    var isDown = timer.mode === 'down';
    var shown = isDown ? timer.left : timer.up;
    var time = document.getElementById('tdTime');
    if (time) time.textContent = fmtTime(shown);

    var fg = document.getElementById('tdFg');
    if (fg) {
      var C = 2 * Math.PI * 52;
      var progress = isDown
        ? (timer.total ? timer.left / timer.total : 0)
        : (timer.up % 60) / 60;
      fg.style.strokeDasharray = C.toFixed(1);
      fg.style.strokeDashoffset = (C * (1 - progress)).toFixed(1);
    }

    var start = document.getElementById('tStart');
    if (start) {
      var progressed = isDown ? (timer.left > 0 && timer.left < timer.total) : timer.up > 0;
      start.textContent = timer.running ? '暂停' : (progressed ? '继续' : '开始');
    }

    Array.prototype.forEach.call(document.querySelectorAll('#tm button'), function (b) {
      b.classList.toggle('on', b.dataset.mode === timer.mode);
    });

    var presetWrap = document.getElementById('tp');
    if (presetWrap) presetWrap.hidden = !isDown;

    Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (b) {
      b.classList.toggle('on', isDown && Number(b.dataset.sec) === timer.total);
    });

    var pill = document.getElementById('timerPill');
    if (pill) {
      var active = timer.running || (isDown ? timer.left < timer.total : timer.up > 0);
      pill.hidden = !active;
      if (active) {
        pill.innerHTML = '<span class="tp-ico">⏱</span><span id="pillTime">' + fmtTime(shown) + '</span>';
        pill.classList.toggle('paused', !timer.running);
      }
    }
  }

  function timerHTML() {
    return '<div class="timer-panel">' +
      '<div class="timer-dial">' +
        '<svg viewBox="0 0 120 120" aria-hidden="true">' +
          '<defs><linearGradient id="timerGrad" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#ffd6df"/><stop offset="1" stop-color="#ff6f91"/>' +
          '</linearGradient></defs>' +
          '<circle class="td-bg" cx="60" cy="60" r="52"/>' +
          '<circle class="td-fg" id="tdFg" cx="60" cy="60" r="52" transform="rotate(-90 60 60)"/>' +
        '</svg>' +
        '<div class="td-time" id="tdTime">' + fmtTime(timer.mode === 'down' ? timer.left : timer.up) + '</div>' +
      '</div>' +
      '<p class="timer-kicker">对视、按摩、停手之前，先掐个表</p>' +
      '<div class="seg timer-modes" id="tm">' +
        '<button type="button" data-mode="down" class="' + (timer.mode === 'down' ? 'on' : '') + '">倒计时</button>' +
        '<button type="button" data-mode="up" class="' + (timer.mode === 'up' ? 'on' : '') + '">正计时</button>' +
      '</div>' +
      '<div class="seg timer-presets" id="tp">' +
        '<button type="button" data-sec="10">10 秒</button>' +
        '<button type="button" data-sec="30">30 秒</button>' +
        '<button type="button" data-sec="60">1 分钟</button>' +
        '<button type="button" data-sec="120">2 分钟</button>' +
        '<button type="button" data-sec="300">5 分钟</button>' +
      '</div>' +
      '<div class="timer-row">' +
        '<button type="button" class="btn btn--primary" id="tStart">' + (timer.running ? '暂停' : '开始') + '</button>' +
        '<button type="button" class="btn btn--ghost" id="tReset">重置</button>' +
      '</div>' +
      '<p class="timer-note">倒计时结束会响铃；正计时只记录时间，不打扰。震动在首页工具箱里单独玩。</p>' +
    '</div>';
  }

  function bindTimer(el) {
    if (!el) return;

    el.querySelector('#tStart').addEventListener('click', function () {
      if (timer.running) timerPause();
      else timerStart();
    });

    el.querySelector('#tReset').addEventListener('click', timerReset);

    Array.prototype.forEach.call(el.querySelectorAll('#tm button'), function (b) {
      b.addEventListener('click', function () {
        timerSetMode(b.dataset.mode);
        sfx.tap();
      });
    });

    Array.prototype.forEach.call(el.querySelectorAll('#tp button'), function (b) {
      b.addEventListener('click', function () {
        timerSet(Number(b.dataset.sec));
        sfx.tap();
      });
    });

    updateTimerUI();
  }

  var vibeActive = null;
  var vibeTimer = null;

  function updateVibeUI() {
    Array.prototype.forEach.call(document.querySelectorAll('#vg button'), function (b) {
      b.classList.toggle('on', b.dataset.v === vibeActive);
      b.setAttribute('aria-pressed', b.dataset.v === vibeActive ? 'true' : 'false');
    });
    var status = document.getElementById('vibeStatus');
    if (status) {
      status.classList.toggle('on', !!vibeActive);
      status.textContent = vibeActive
        ? '正在震动 · 再点一次同一个按钮停止'
        : '选一个模式，点一下开始，一直震到你叫停';
    }
  }

  function stopVibe() {
    vibeActive = null;
    if (vibeTimer) { clearTimeout(vibeTimer); vibeTimer = null; }
    if (canVibrate()) { try { navigator.vibrate(0); } catch (e) { /* 忽略 */ } }
    updateVibeUI();
  }

  function cycleVibe(key) {
    if (vibeActive !== key) return;
    var p = VIBE_PATTERNS[key];
    if (!p) return;
    buzz(p.pattern);
    var gap = typeof p.gap === 'number' ? p.gap : 120;
    vibeTimer = setTimeout(function () { cycleVibe(key); }, patternLength(p.pattern) + gap);
  }

  function startVibe(key) {
    if (!canVibrate()) { toast('这台设备不支持网页震动', '📳'); return; }
    stopVibe();
    vibeActive = key;
    updateVibeUI();
    cycleVibe(key);
  }

  function vibeHTML() {
    var keys = ['soft', 'mid', 'hard', 'heart', 'rise', 'double', 'slow', 'fast'];
    var buttons = keys.map(function (k) {
      var p = VIBE_PATTERNS[k];
      return '<button type="button" data-v="' + k + '" aria-pressed="false">' +
        '<b>' + p.name + '</b><span>' + p.hint + '</span></button>';
    }).join('');

    return '<div class="vibe-panel">' +
      '<p class="vibe-lead">点一下开始持续震动，再点一次同一个按钮就停。没有计时，不会自己停。</p>' +
      '<div class="vibe-grid" id="vg">' + buttons + '</div>' +
      '<p class="vibe-status" id="vibeStatus">选一个模式，点一下开始，一直震到你叫停</p>' +
      '<p class="vibe-note" id="vibeNote">iPhone 的 Safari 不支持网页震动，安卓 Chrome 可以；关掉面板也会停。</p>' +
    '</div>';
  }

  function bindVibe(el) {
    if (!el) return;
    var supported = canVibrate();
    var note = el.querySelector('#vibeNote');

    if (!supported) {
      Array.prototype.forEach.call(el.querySelectorAll('#vg button'), function (b) { b.disabled = true; });
      note.textContent = '这台浏览器不支持网页震动，换安卓 Chrome 试试。';
    }

    Array.prototype.forEach.call(el.querySelectorAll('#vg button'), function (b) {
      b.addEventListener('click', function () {
        if (!supported) return;
        if (vibeActive === b.dataset.v) { stopVibe(); return; }
        startVibe(b.dataset.v);
        sfx.tap();
      });
    });

    updateVibeUI();
  }

  function openVibe() {
    sheet({
      emoji: '📳',
      kicker: '工具箱 · 震动',
      title: '一直震，直到你叫停',
      html: vibeHTML(),
      actions: [{ label: '收起来' }],
      onOpen: bindVibe,
      onClose: stopVibe
    });
  }

  function openTimer() {
    sheet({
      emoji: '⏱',
      kicker: '工具箱 · 计时器',
      title: '先掐个表',
      html: timerHTML(),
      actions: [{ label: '收起来' }],
      onOpen: bindTimer
    });
  }

  /* ---------------- 卡片插画 ---------------- */
  function art(id) {
    var open = '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">';
    var heart = 'M100 168C60 140 22 108 22 74c0-30 24-48 48-48 16 0 26 10 30 22 4-12 14-22 30-22 24 0 48 18 48 48 0 34-38 66-78 94z';
    var body = '';

    if (id === 'ludo') {
      body =
        '<path d="' + heart + '" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".5"/>' +
        '<path d="' + heart + '" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9" opacity=".75"/>' +
        '<circle cx="100" cy="112" r="4" fill="currentColor" opacity=".7"/>' +
        '<path d="M152 58l10 3-5 9" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".7"/>';
    } else if (id === 'truth') {
      body =
        '<path d="M28 48h144v78H96l-30 24 6-24H28z" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".55"/>' +
        '<path d="M100 66c-5-8-18-6-20 3-2 8 7 14 20 24 13-10 22-16 20-24-2-9-15-11-20-3z" fill="currentColor" opacity=".55"/>' +
        '<circle cx="60" cy="88" r="2.4" fill="currentColor" opacity=".4"/>' +
        '<circle cx="140" cy="88" r="2.4" fill="currentColor" opacity=".4"/>';
    } else if (id === 'chemistry') {
      body =
        '<circle cx="74" cy="100" r="40" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".6"/>' +
        '<circle cx="126" cy="100" r="40" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".6"/>' +
        '<path d="M100 78c-3-5-11-4-12 2-1 5 4 9 12 15 8-6 13-10 12-15-1-6-9-7-12-2z" fill="currentColor" opacity=".65"/>';
    } else if (id === 'dice') {
      body =
        '<rect x="46" y="46" width="108" height="108" rx="26" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".6"/>' +
        '<circle cx="76" cy="76" r="5" fill="currentColor" opacity=".6"/>' +
        '<circle cx="124" cy="76" r="5" fill="currentColor" opacity=".6"/>' +
        '<circle cx="100" cy="100" r="5" fill="currentColor" opacity=".85"/>' +
        '<circle cx="76" cy="124" r="5" fill="currentColor" opacity=".6"/>' +
        '<circle cx="124" cy="124" r="5" fill="currentColor" opacity=".6"/>';
    } else {
      body =
        '<rect x="34" y="58" width="132" height="90" rx="12" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".55"/>' +
        '<path d="M34 66l66 48 66-48" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".7"/>' +
        '<circle cx="100" cy="112" r="15" fill="currentColor" opacity=".22"/>' +
        '<path d="M100 118c-3-4-9-4-9 1 0 4 4 6 9 10 5-4 9-6 9-10 0-5-6-5-9-1z" fill="currentColor" opacity=".8"/>';
    }

    return open + body + '</svg>';
  }

  /* ---------------- 小游戏公共件 ---------------- */
  function frame(kicker, title, sub, body) {
    return '<div class="game-view">' +
      '<header class="g-head">' +
        '<p class="overline">' + esc(kicker) + '</p>' +
        '<h1 class="g-h1">' + esc(title) + '</h1>' +
        '<p class="g-sub">' + esc(sub) + '</p>' +
      '</header>' +
      body +
    '</div>';
  }

  function penalty(loserSide) {
    var pool = DATA.penalties || [];
    if (!pool.length) return Promise.resolve();
    return sheet({
      emoji: '🎴',
      kicker: '输家惩罚 · ' + scoreSide(loserSide),
      title: '抽到这一张',
      text: pick(pool),
      actions: [
        { label: '做了', primary: true },
        {
          label: '再抽一张',
          onClick: function () {
            setTimeout(function () { penalty(loserSide); }, 80);
          }
        }
      ]
    });
  }

  function endMini(opts) {
    opts = opts || {};
    var winner = opts.winner || null;
    var loser = winner ? (winner === 'w' ? 'z' : 'w') : null;
    if (winner) award(winner, opts.points || 2);

    var actions = [];
    if (opts.penalty && loser) {
      actions.push({
        label: '让 ' + scoreSide(loser) + ' 抽惩罚',
        primary: true,
        onClick: function () { penalty(loser); }
      });
    }
    actions.push({ label: '再来一局', primary: !opts.penalty, onClick: function () { route(); } });
    actions.push({ label: '回大厅', onClick: function () { go('home'); } });

    return sheet({
      emoji: opts.emoji || '🎉',
      kicker: opts.kicker || '这一局',
      title: opts.title || (winner ? scoreSide(winner) + ' 赢了' : '结束'),
      text: opts.text || '',
      actions: actions
    });
  }

  /* ---------------- 首页 ---------------- */
  function mountHome(root) {
    var games = DATA.games || [];
    var groups = DATA.groups || [{ id: 'glance', name: '一瞥', time: '3–5 分钟', note: '先碰一下' }];
    var current = groups[0].id;

    function cardOf(g, i) {
      return '' +
        '<a class="gcard" data-tone="' + esc(g.tone || 'rose') + '" href="#/' + esc(g.id) + '">' +
          '<span class="gnum">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="gicon" aria-hidden="true">' + g.icon + '</span>' +
          '<span class="gtitle">' + esc(g.title) + '</span>' +
          '<span class="gdesc">' + esc(g.desc) + '</span>' +
          '<span class="gtags">' + (g.tags || []).map(function (t) {
            return '<span class="tag">' + esc(t) + '</span>';
          }).join('') +
          (g.reward ? '<span class="tag tag--reward">' + esc(g.reward) + '</span>' : '') +
          '</span>' +
          '<span class="gcard-go">进入 →</span>' +
          '<span class="gcard-art" aria-hidden="true">' + art(g.id) + '</span>' +
        '</a>';
    }

    var tabsHTML = groups.map(function (g, i) {
      return '<button type="button" class="cat-tab' + (i === 0 ? ' on' : '') + '" data-group="' + esc(g.id) + '">' +
        '<b>' + esc(g.name) + '</b><span>' + esc(g.time) + '</span></button>';
    }).join('');

    root.innerHTML = '' +
      '<div class="hero">' +
        '<p class="overline">TWO PLAYERS · ONE ROOM</p>' +
        '<p class="hero-hello">今晚只有 ' + esc(nameA()) + ' 和 ' + esc(nameB()) + '。</p>' +
        '<h1>关上门，<br>玩点<em>真的</em></h1>' +
        '<p class="hero-lead">一瞥、耳语、长夜——按你们今晚有多少时间挑。输赢不重要，' +
          '别装睡就行。任何一张都可以跳过，安全词优先。</p>' +
        '<div class="hero-actions">' +
          '<button class="btn btn--primary" type="button" id="randomBtn"><span class="btn-ico">🎲</span>随机来一局</button>' +
        '</div>' +
      '</div>' +

      '<div class="cat-tabs" id="catTabs" role="tablist">' + tabsHTML + '</div>' +

      '<section class="section-head">' +
        '<h2 id="groupName">' + esc(groups[0].name) + '</h2>' +
        '<span id="groupMeta">' + esc(groups[0].time + ' · ' + groups[0].note) + '</span>' +
      '</section>' +
      '<div class="game-grid" id="gameGrid"></div>' +

      '<a class="shop-banner" href="#/shop">' +
        '<span class="shop-banner-ico" aria-hidden="true">🎟️</span>' +
        '<span class="shop-banner-main"><b>点单台</b><span>本局攒的 ♥，在这里花</span></span>' +
        '<span class="shop-banner-go">进去 →</span>' +
      '</a>' +

      '<section class="how">' +
        '<div class="how-step"><b>01</b><span>关上门<br>手机调成静音</span></div>' +
        '<div class="how-step"><b>02</b><span>挑一个游戏<br>放在两个人中间</span></div>' +
        '<div class="how-step"><b>03</b><span>输赢不重要<br>别装睡就行</span></div>' +
      '</section>' +

      '<section class="tools">' +
        '<div class="section-head"><h2>工具箱</h2><span>TOOLS</span></div>' +
        '<div class="tool-grid">' +
          '<button class="tool-card" type="button" id="toolTimer">' +
            '<span class="tool-ico" aria-hidden="true">⏱</span>' +
            '<span class="tool-main"><b>计时器</b><span>倒计时 · 正计时，随时调出</span></span>' +
            '<span class="tool-go">打开 →</span>' +
          '</button>' +
          '<button class="tool-card" type="button" id="toolVibe">' +
            '<span class="tool-ico" aria-hidden="true">📳</span>' +
            '<span class="tool-main"><b>震动</b><span>弱 / 中 / 强 · 心跳 · 断续</span></span>' +
            '<span class="tool-go">打开 →</span>' +
          '</button>' +
        '</div>' +
      '</section>' +

      '<p class="home-note">✧ 安全词优先，任何一张都可以跳过 ✧</p>';

    var grid = root.querySelector('#gameGrid');
    var nameEl = root.querySelector('#groupName');
    var metaEl = root.querySelector('#groupMeta');
    var tabBar = root.querySelector('#catTabs');

    function renderGroup() {
      var g = null;
      for (var i = 0; i < groups.length; i++) {
        if (groups[i].id === current) { g = groups[i]; break; }
      }
      if (!g) g = groups[0];
      var list = games.filter(function (x) { return x.group === current; });
      list.sort(function (a, b) { return (a.minutes || 99) - (b.minutes || 99); });
      grid.innerHTML = list.length
        ? list.map(cardOf).join('')
        : '<p class="mini-note">这一类还在准备，先玩别的。</p>';
      nameEl.textContent = g.name;
      metaEl.textContent = g.time + ' · ' + g.note;
      Array.prototype.forEach.call(tabBar.querySelectorAll('button'), function (b) {
        b.classList.toggle('on', b.dataset.group === current);
      });
    }

    tabBar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-group]');
      if (!btn) return;
      current = btn.dataset.group;
      sfx.tap();
      renderGroup();
    });

    renderGroup();

    var randomBtn = root.querySelector('#randomBtn');
    if (randomBtn) {
      randomBtn.addEventListener('click', function () {
        sfx.tap();
        var g = pick(games);
        if (g) go(g.id);
      });
    }
    var toolTimer = root.querySelector('#toolTimer');
    if (toolTimer) toolTimer.addEventListener('click', function () { sfx.tap(); openTimer(); });
    var toolVibe = root.querySelector('#toolVibe');
    if (toolVibe) toolVibe.addEventListener('click', function () { sfx.tap(); openVibe(); });
  }

  /* ---------------- 心动值说明 ---------------- */
  function scoreInfo() {
    sheet({
      emoji: '💗',
      kicker: '本局心动值',
      title: nameA() + ' ' + session.w + ' · ' + session.z + ' ' + nameB(),
      text: '谁做的卡、谁赢的局，分就进谁的颜色。刷新页面即清零，不保存任何记录。',
      note: [
        '主局：完成卡片按档 +1 / +2 / +3，赢家额外 +10。',
        '热场：赢家 +2，输家抽一张惩罚。',
        '点单台：3–30 ♥，每项本局限一次，一口价。'
      ].join('\n'),
      actions: [
        { label: '去点单台', primary: true, onClick: function () { go('shop'); } },
        { label: '继续玩' }
      ]
    });
  }

  /* ---------------- 声音 ---------------- */
  function toggleSound() {
    state.sound = !state.sound;
    save();
    var btn = document.getElementById('soundBtn');
    if (btn) {
      btn.textContent = state.sound ? '🔊' : '🔇';
      btn.setAttribute('aria-label', state.sound ? '关闭声音' : '打开声音');
    }
    if (state.sound) sfx.ok();
    toast(state.sound ? '声音开了' : '安静模式');
  }

  /* ---------------- 路由 ---------------- */
  var views = {};
  var destroyCurrent = null;
  var currentId = 'home';

  function go(id) {
    if (!id) id = 'home';
    if (('#/' + id) === location.hash) route();
    else location.hash = '#/' + id;
  }

  function route() {
    var raw = location.hash.replace(/^#\/?/, '');
    var id = raw.split('?')[0] || 'home';
    var view = views[id];

    if (!view) {
      if (id !== 'home') location.replace('#/');
      view = views.home;
      id = 'home';
    }

    if (typeof destroyCurrent === 'function') {
      try { destroyCurrent(); } catch (e) { /* 忽略 */ }
      destroyCurrent = null;
    }

    currentId = id;
    var host = document.getElementById('view');
    host.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'view-in';
    host.appendChild(wrap);
    destroyCurrent = view.mount(wrap) || null;

    var back = document.getElementById('back');
    if (back) back.hidden = (id === 'home');
    var sub = document.getElementById('brandSub');
    if (sub) sub.textContent = view.en || 'LOVE ARCADE';
    document.title = (id === 'home' ? '恋爱游戏厅 · 今晚玩点什么' : (view.title || '恋爱游戏厅') + ' · 恋爱游戏厅');

    window.scrollTo(0, 0);
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    document.getElementById('back').addEventListener('click', function () {
      sfx.tap();
      go('home');
    });
    var scoreBtn = document.getElementById('scoreBtn');
    if (scoreBtn) scoreBtn.addEventListener('click', scoreInfo);
    document.getElementById('soundBtn').addEventListener('click', toggleSound);

    var timerBtn = document.getElementById('timerBtn');
    if (timerBtn) timerBtn.addEventListener('click', openTimer);

    var pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'timerPill';
    pill.className = 'timer-pill';
    pill.hidden = true;
    pill.setAttribute('aria-label', '计时器');
    pill.addEventListener('click', openTimer);
    document.body.appendChild(pill);
    updateTimerUI();

    var soundBtn = document.getElementById('soundBtn');
    soundBtn.textContent = state.sound ? '🔊' : '🔇';

    updateScoreUI();
    route();
    window.addEventListener('hashchange', route);
  }

  window.App = {
    DATA: DATA,
    state: state,
    save: save,
    esc: esc,
    pick: pick,
    shuffle: shuffle,
    wait: wait,
    go: go,
    sheet: sheet,
    closeSheet: closeSheet,
    toast: toast,
    confetti: confetti,
    award: award,
    awardBoth: awardBoth,
    spendScore: spendScore,
    session: session,
    frame: frame,
    penalty: penalty,
    endMini: endMini,
    buzz: buzz,
    openTimer: openTimer,
    openVibe: openVibe,
    sfx: sfx,
    art: art,
    names: function () { return { a: nameA(), b: nameB() }; },
    register: function (id, view) { views[id] = view; },
    route: route
  };

  views.home = { title: '恋爱游戏厅', en: 'LOVE ARCADE', mount: mountHome };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
