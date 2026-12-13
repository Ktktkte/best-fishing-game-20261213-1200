// Golden Hour Pier — main.js
// Boot + game loop + state glue. Owns the canvas, the clock, and the
// connection between input, fishing logic, world drawing and the HUD.
(function (global) {
  'use strict';

  function Game() {
    this.config = global.GHP_CONFIG;
    this.PHASE = global.GHP_PHASE;
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.audio = global.GHP_Audio;
    this.world = global.GHP_World;
    this.fishing = new global.GHP_Fishing(this);
    this.render = new global.GHP_Render(this);
    this.input = new global.GHP_Input(this);
    this.gear = { rod: 1, line: 1, bait: 1 };
    this.shopOpen = false;
    this.muted = false;
    this._t = 0;
    this._last = 0;
    this._shotMode = false;
  }

  Game.prototype.pierTip = function () {
    return this.world.pierTip(this.canvas.width, this.canvas.height);
  };

  Game.prototype.spot = function () { return this.fishing.spot(); };

  Game.prototype.gearCastBonus = function () {
    return this.config.GEAR.rod[this.gear.rod - 1].castBonus;
  };

  Game.prototype.resize = function () {
    var w = global.innerWidth;
    var h = global.innerHeight;
    // Cap the backing store so huge monitors do not blow up the fill rate.
    var scale = Math.min(1.5, (global.devicePixelRatio || 1));
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this._viewW = w;
    this._viewH = h;
  };

  // --- player actions -------------------------------------------------------
  Game.prototype.onPress = function () {
    this.audio.ensure();
    var f = this.fishing;
    if (f.phase === this.PHASE.TITLE) { this.beginDay(); return; }
    if (f.phase === this.PHASE.DAYEND) { this.restartDay(); return; }
    if (f.phase === this.PHASE.IDLE) {
      f.cast(this.input.castDistance());
      return;
    }
    if (f.phase === this.PHASE.HOOKED) {
      f.setReeling(true);
      return;
    }
    if (f.phase === this.PHASE.CAUGHT) {
      f.caughtT = 99; // skip the catch card
      return;
    }
  };

  Game.prototype.onRelease = function () {
    this.fishing.setReeling(false);
  };

  Game.prototype.beginDay = function () {
    this.audio.ensure();
    this.fishing.beginDay();
  };

  Game.prototype.restartDay = function () {
    this.audio.ensure();
    this.fishing.beginDay();
  };

  Game.prototype.switchSpot = function (i) {
    if (i < 0 || i >= this.config.SPOTS.length) return;
    if (this.fishing.phase !== this.PHASE.IDLE) return;
    this.fishing.spotIndex = i;
    this.audio.coin();
    this.render.refreshHud();
  };

  Game.prototype.toggleShop = function () {
    this.shopOpen = !this.shopOpen;
    this.render.refreshShop();
  };

  Game.prototype.toggleMute = function () {
    this.muted = !this.muted;
    this.audio.setMuted(this.muted);
    var btn = document.getElementById('btn-mute');
    btn.textContent = this.muted ? 'Unmute (M)' : 'Mute (M)';
  };

  // --- frame ------------------------------------------------------------------
  Game.prototype.drawFrame = function (force) {
    var ctx = this.ctx;
    var W = this._viewW;
    var H = this._viewH;
    var f = this.fishing;
    var time = f.timeOfDay();
    var t = this._t;

    this.world.drawSky(ctx, W, H, time, t);
    this.world.drawWater(ctx, W, H, time, t);
    this.world.drawPier(ctx, W, H, t);
    this.world.drawFishShadows(ctx, W, H, f.shadows, t);

    var rod = this.world.drawAngler(ctx, W, H, this.input.aimAngle, f.reeling, t);

    if (f.bobber) {
      var lineState = f.phase === this.PHASE.CASTING ? 'flying' : 'down';
      this.world.drawLineAndBobber(ctx, W, H, { x: rod.rodTipX, y: rod.rodTipY }, f.bobber, lineState, t);
    }
    if (f.phase === this.PHASE.HOOKED && f.hookedFish) {
      this.world.drawHookedFish(ctx, W, H, f.hookedFish, f.bobber, t);
    }
    this.render.drawOverlays(ctx, W, H);
  };

  Game.prototype.loop = function (now) {
    var self = this;
    global.requestAnimationFrame(function (n) { self.loop(n); });
    if (!this._last) this._last = now;
    var dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    this._t += dt;
    if (!this._shotMode) {
      this.fishing.update(dt);
      this.render.refreshHud();
    } else if (this.fishing.phase === this.PHASE.HOOKED) {
      // Keep the bite "!" flashing in staged screenshots (it is time-based).
      this.render.flashBite();
    }
    this.drawFrame();
  };

  Game.prototype.boot = function () {
    var self = this;
    this.resize();
    global.addEventListener('resize', function () { self.resize(); });
    this.input.attach(this.canvas);
    this.render.bind();
    this.render.refreshAll();
    // Staged screenshot state freezes the clock (no day timer running).
    this._shotMode = !!global.GHP_Shots.apply(this);
    if (this._shotMode) {
      // Draw once; the loop still runs so waves shimmer, but the fishing
      // state machine stays frozen for a stable screenshot.
      this._t = 1.2;
    }
    global.requestAnimationFrame(function (n) { self.loop(n); });
  };

  global.addEventListener('DOMContentLoaded', function () {
    var game = new Game();
    global.GHP_GAME = game;
    game.boot();
  });
})(window);
