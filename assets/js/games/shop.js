/* 点单台 · 用攒下来的心动值点对方做一件事 */
(function () {
  'use strict';

  var App = window.App;
  var DATA = window.DATA;
  var sold = {}; /* 本局限一次；刷新即清空 */

  function mount(root) {
    var payer = 'w';

    root.innerHTML = App.frame(
      'HEART SHOP',
      '点单台',
      '攒下来的心动值，在这里花。一口价，没有反买，每项本局限一次。',
      '<div class="shop-top">' +
        '<div class="shop-balance" id="balance"></div>' +
        '<div class="seg shop-payer" id="payerSeg">' +
          '<button type="button" data-side="w" class="on">' + App.esc(App.names().a) + ' 点单</button>' +
          '<button type="button" data-side="z">' + App.esc(App.names().b) + ' 点单</button>' +
        '</div>' +
      '</div>' +
      '<div class="shop-list" id="list"></div>' +
      '<p class="mini-note">点单后对方可以接受，或用安全词终止；分数不退。刷新即清零，不保存。</p>'
    );

    var balance = root.querySelector('#balance');
    var list = root.querySelector('#list');
    var payerSeg = root.querySelector('#payerSeg');

    function render() {
      balance.innerHTML =
        '<span class="is-w">' + App.esc(App.names().a) + ' ' + App.session.w + '</span>' +
        '<span class="is-z">' + App.esc(App.names().b) + ' ' + App.session.z + '</span>';

      Array.prototype.forEach.call(payerSeg.querySelectorAll('button'), function (b) {
        b.classList.toggle('on', b.dataset.side === payer);
      });

      list.innerHTML = (DATA.shop || []).map(function (item) {
        var isSold = !!sold[item.id];
        var afford = App.session[payer] >= item.price;
        var label = isSold ? '已点' : (afford ? '点单' : '还差 ' + (item.price - App.session[payer]));
        return '<div class="shop-item' + (isSold ? ' sold' : '') + '">' +
          '<div class="si-main">' +
            '<div class="si-price">' + item.price + ' ♥</div>' +
            '<div class="si-name">' + App.esc(item.name) + '</div>' +
            (item.note ? '<div class="si-note">' + App.esc(item.note) + '</div>' : '') +
          '</div>' +
          '<button type="button" class="btn btn--sm ' + (isSold ? 'btn--ghost' : 'btn--primary') + '"' +
            ' data-buy="' + App.esc(item.id) + '"' + (isSold || !afford ? ' disabled' : '') + '>' + label + '</button>' +
        '</div>';
      }).join('');
    }

    function confirmBuy(item) {
      var from = payer === 'w' ? App.names().a : App.names().b;
      var to = payer === 'w' ? App.names().b : App.names().a;

      App.sheet({
        emoji: '🎟️',
        kicker: '点单确认',
        title: from + ' 花 ' + item.price + ' ♥',
        text: '向 ' + to + ' 点：' + item.name + (item.note ? '（' + item.note + '）' : ''),
        note: '对方可以接受，也可以用安全词终止；分数不退。',
        actions: [
          {
            label: '确认点单',
            primary: true,
            onClick: function () {
              if (sold[item.id] || !App.spendScore(payer, item.price)) {
                App.toast('分数不够或已经点过了');
                return;
              }
              sold[item.id] = true;
              render();
              App.sheet({
                emoji: '💗',
                kicker: '点单成功',
                title: '现在就可以兑现',
                text: to + '，' + item.name + '。',
                note: '本局有效，刷新就重新开始。',
                actions: [{ label: '知道了', primary: true }]
              });
            }
          },
          { label: '再想想' }
        ]
      });
    }

    payerSeg.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-side]');
      if (!btn) return;
      payer = btn.dataset.side;
      App.sfx.tap();
      render();
    });

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-buy]');
      if (!btn || btn.disabled) return;
      var item = (DATA.shop || []).filter(function (x) { return x.id === btn.dataset.buy; })[0];
      if (item) confirmBuy(item);
    });

    render();
  }

  App.register('shop', { title: '点单台', en: 'HEART SHOP', mount: mount });
})();
