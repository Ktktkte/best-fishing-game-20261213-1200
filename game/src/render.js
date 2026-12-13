// Golden Hour Pier — render.js
// Everything the player reads: the HUD (coins, creel, clock, spot, time),
// the day-log panel, the shop panel, the title and day-end screens, and
// canvas overlays (tension meter, bite flash, catch card, hints).
(function (global) {
  'use strict';

  function Render(game) {
    this.game = game;
    this._biteFlashUntil = 0;
    this._els = {};
  }

  Render.prototype.bind = function () {
    var ids = ['hud-coins', 'hud-creel', 'hud-clock', 'hud-spot', 'hud-time',
      'log-list', 'log-empty', 'shop-list', 'shop-coins', 'shop-panel',
      'title-screen', 'dayend-screen', 'dayend-stats', 'btn-begin',
      'btn-again', 'btn-mute', 'btn-shop', 'catch-card', 'hint-line',
      'lost-line'];
    var self = this;
    ids.forEach(function (id) { self._els[id] = document.getElementById(id); });
    this._els['btn-begin'].addEventListener('click', function () { self.game.beginDay(); });
    this._els['btn-again'].addEventListener('click', function () { self.game.restartDay(); });
    this._els['btn-mute'].addEventListener('click', function () { self.game.toggleMute(); });
    this._els['btn-shop'].addEventListener('click', function () { self.game.toggleShop(); });
  };

  Render.prototype.flashBite = function () {
    this._biteFlashUntil = performance.now() + 900;
  };

  Render.prototype.fmtClock = function (seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  };

  Render.prototype.refreshAll = function () {
    this.refreshHud();
    this.refreshLog();
    this.refreshShop();
    this.refreshScreens();
  };

  Render.prototype.refreshHud = function () {
    var g = this.game;
    var f = g.fishing;
    this._els['hud-coins'].textContent = g.fishing.coins + ' coins';
    this._els['hud-creel'].textContent = 'Creel: ' + f.creel.length + '/' + g.config.DAY_CATCH_LIMIT;
    this._els['hud-clock'].textContent = this.fmtClock(f.timeLeft);
    this._els['hud-spot'].textContent = f.spot().label;
    this._els['hud-time'].textContent = f.timeOfDay().label;
    var gear = g.config.GEAR;
    this._els['hint-line'].textContent = this._hintText();
    var lost = this._els['lost-line'];
    if (f.lostReason && f.phase === g.PHASE.IDLE) {
      lost.textContent = f.lostReason;
      lost.style.display = 'block';
    } else {
      lost.style.display = 'none';
    }
  };

  Render.prototype._hintText = function () {
    var f = this.game.fishing;
    switch (f.phase) {
      case 'title': return '';
      case 'idle': return 'Aim with the mouse, click or Space to cast.  1/2/3 spot · B shop · M mute · R restart';
      case 'casting': return 'Line away…';
      case 'waiting': return 'Waiting for a bite… watch the bobber.';
      case 'hooked': return 'FISH ON! Hold mouse / Space to reel — release to ease the tension!';
      case 'caught': return 'Nice catch!';
      case 'dayend': return '';
      default: return '';
    }
  };

  Render.prototype.refreshLog = function () {
    var f = this.game.fishing;
    var list = this._els['log-list'];
    list.innerHTML = '';
    f.creel.forEach(function (c, i) {
      var li = document.createElement('li');
      li.textContent = c.species.name + ' — ' +
        c.kg.toFixed(2) + ' kg · ' + c.value + ' coins';
      list.appendChild(li);
    });
    this._els['log-empty'].style.display = f.creel.length ? 'none' : 'block';
  };

  Render.prototype.refreshShop = function () {
    var f = this.game.fishing;
    var list = this._els['shop-list'];
    list.innerHTML = '';
    this._els['shop-coins'].textContent = f.coins + ' coins';
    var self = this;
    f.shopItems().forEach(function (item) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.className = 'shop-btn';
      btn.textContent = item.maxed ? item.name : ('Buy ' + item.name + ' — ' + item.price + ' coins');
      btn.disabled = item.maxed || !item.canAfford;
      if (!item.maxed) {
        btn.addEventListener('click', function () { f.buy(item.kind); });
      }
      var label = document.createElement('span');
      label.textContent = item.kind.toUpperCase() + ': ' + item.owned + '  ';
      li.appendChild(label);
      li.appendChild(btn);
      list.appendChild(li);
    });
    this._els['shop-panel'].classList.toggle('open', this.game.shopOpen);
  };

  Render.prototype.refreshScreens = function () {
    var f = this.game.fishing;
    this._els['title-screen'].style.display = f.phase === 'title' ? 'flex' : 'none';
    var dayend = this._els['dayend-screen'];
    if (f.phase === 'dayend') {
      dayend.style.display = 'flex';
      this._els['dayend-stats'].innerHTML =
        '<p><strong>' + f.creel.length + '</strong> fish landed</p>' +
        '<p>Total weight: <strong>' + f.totalWeight().toFixed(2) + ' kg</strong></p>' +
        '<p>Day\u2019s worth: <strong>' + f.totalValue() + ' coins</strong></p>' +
        '<p>Best catch: <strong>' + this._bestCatch() + '</strong></p>';
    } else {
      dayend.style.display = 'none';
    }
  };

  Render.prototype._bestCatch = function () {
    var best = null;
    this.game.fishing.creel.forEach(function (c) {
      if (!best || c.value > best.value) best = c;
    });
    return best ? best.species.name + ' (' + best.kg.toFixed(2) + ' kg)' : '—';
  };

  // --- canvas overlays ------------------------------------------------------
  Render.prototype.drawOverlays = function (ctx, W, H) {
    var f = this.game.fishing;
    if (f.phase === 'hooked' && f.hookedFish) this._drawTension(ctx, W, H, f);
    if (performance.now() < this._biteFlashUntil && f.phase === 'hooked') this._drawBiteFlash(ctx, W, H);
    if (f.phase === 'caught' && f.lastCatch) this._drawCatchCard(ctx, W, H, f.lastCatch);
    if (f.phase === 'waiting') this._drawWaitingHint(ctx, W, H);
  };

  Render.prototype._drawTension = function (ctx, W, H, f) {
    var bw = Math.min(420, W * 0.4);
    var bx = (W - bw) / 2;
    var by = H * 0.06;
    var ratio = f.tension / f.snapLimit();
    ctx.fillStyle = 'rgba(10,16,26,0.72)';
    ctx.beginPath();
    ctx.roundRect(bx - 10, by - 8, bw + 20, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TENSION', bx, by + 4);
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.roundRect(bx, by + 10, bw, 14, 7);
    ctx.fill();
    var col = ratio < 0.55 ? '#4caf50' : (ratio < 0.8 ? '#ffb300' : '#e23b2e');
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(bx, by + 10, Math.max(4, bw * ratio), 14, 7);
    ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.textAlign = 'right';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(f.hookedFish.species.name + ' · stamina ' + Math.max(0, Math.round(f.hookedFish.stamina)) + '%', bx + bw, by + 4);
    ctx.textAlign = 'left';
  };

  Render.prototype._drawBiteFlash = function (ctx, W, H) {
    var bob = this.game.fishing.bobber;
    var x = bob ? bob.x : W / 2;
    var y = bob ? bob.y - 60 : H / 2;
    var pulse = 1 + Math.sin(performance.now() / 90) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffdf3d';
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 4;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
  };

  Render.prototype._drawCatchCard = function (ctx, W, H, c) {
    var cw = 340, ch = 110;
    var cx = (W - cw) / 2;
    var cy = H * 0.14;
    ctx.fillStyle = 'rgba(12,20,32,0.88)';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 12);
    ctx.fill();
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Caught a ' + c.species.name + '!', W / 2, cy + 32);
    ctx.fillStyle = '#e8e2d2';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(c.kg.toFixed(2) + ' kg  ·  +' + c.value + ' coins', W / 2, cy + 62);
    ctx.fillText('Creel: ' + this.game.fishing.creel.length + ' / ' + this.game.config.DAY_CATCH_LIMIT, W / 2, cy + 88);
    ctx.textAlign = 'left';
  };

  Render.prototype._drawWaitingHint = function (ctx, W, H) {
    var bob = this.game.fishing.bobber;
    if (!bob) return;
    ctx.fillStyle = 'rgba(232,226,210,0.85)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('…waiting for a bite…', bob.x, bob.y + 34);
    ctx.textAlign = 'left';
  };

  global.GHP_Render = Render;
})(window);
