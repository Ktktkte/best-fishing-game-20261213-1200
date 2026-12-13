// Golden Hour Pier — fishing.js
// The fishing state machine: title -> idle -> casting -> waiting -> hooked
// -> caught -> day end. Bite timing, tension, stamina, line snap, catch
// valuation, spot/time filtering of species, and the shop economy.
(function (global) {
  'use strict';

  var PHASE = {
    TITLE: 'title',
    IDLE: 'idle',
    CASTING: 'casting',
    WAITING: 'waiting',
    HOOKED: 'hooked',
    CAUGHT: 'caught',
    DAYEND: 'dayend'
  };

  function Fishing(game) {
    this.game = game;
    this.phase = PHASE.TITLE;
    this.spotIndex = 0;
    this.timeIndex = 2; // start at dusk: golden hour
    this.coins = 0;
    this.creel = []; // landed catches: {species, kg, value}
    this.timeLeft = game.config.DAY_LENGTH_SECONDS;
    this.dayOver = false;

    this.bobber = null;      // {x, y, dipping}
    this.castFrom = null;
    this.castTo = null;
    this.castT = 0;
    this.biteAt = 0;
    this.biteWindow = 0;
    this.hookedFish = null;  // {species, kg, value, stamina}
    this.tension = 0;
    this.reeling = false;
    this.lastCatch = null;
    this.lostReason = '';
    this.caughtT = 0;

    // Ambient fish shadows swimming under the surface.
    this.shadows = [];
    this._seedShadows();
  }

  Fishing.prototype.config = function () { return this.game.config; };

  Fishing.prototype.spot = function () {
    return this.game.config.SPOTS[this.spotIndex];
  };

  Fishing.prototype.timeOfDay = function () {
    return this.game.config.TIMES_OF_DAY[this.timeIndex];
  };

  Fishing.prototype.gearLevel = function (kind) {
    return this.game.gear[kind];
  };

  Fishing.prototype.gearCastBonus = function () {
    return this.game.config.GEAR.rod[this.game.gear.rod - 1].castBonus;
  };

  Fishing.prototype.snapLimit = function () {
    return this.game.config.TENSION.snapAt +
      this.game.config.GEAR.line[this.game.gear.line - 1].snapBonus;
  };

  Fishing.prototype._seedShadows = function () {
    var cfg = this.game.config;
    this.shadows = [];
    for (var i = 0; i < 7; i++) {
      var sp = cfg.SPECIES[i % cfg.SPECIES.length];
      this.shadows.push({
        x: 300 + Math.random() * 700,
        depth: sp.depth[0] + Math.random() * (sp.depth[1] - sp.depth[0]),
        size: sp.size,
        color: sp.color,
        dir: Math.random() < 0.5 ? 1 : -1,
        speed: 12 + Math.random() * 26,
        phase: Math.random() * 6.28
      });
    }
  };

  // --- day lifecycle ------------------------------------------------------
  Fishing.prototype.beginDay = function () {
    this.phase = PHASE.IDLE;
    this.coins = 0;
    this.creel = [];
    this.timeLeft = this.game.config.DAY_LENGTH_SECONDS;
    this.dayOver = false;
    this.bobber = null;
    this.hookedFish = null;
    this.tension = 0;
    this.lastCatch = null;
    this.lostReason = '';
    this._seedShadows();
    this.game.render.refreshAll();
  };

  Fishing.prototype.endDay = function () {
    this.phase = PHASE.DAYEND;
    this.dayOver = true;
    this.bobber = null;
    this.hookedFish = null;
    this.game.audio.dayEnd();
    this.game.render.refreshAll();
  };

  Fishing.prototype.totalWeight = function () {
    return this.creel.reduce(function (s, c) { return s + c.kg; }, 0);
  };

  Fishing.prototype.totalValue = function () {
    return this.creel.reduce(function (s, c) { return s + c.value; }, 0);
  };

  // --- casting ------------------------------------------------------------
  Fishing.prototype.cast = function (distance) {
    if (this.phase !== PHASE.IDLE) return;
    var tip = this.game.pierTip();
    var W = this.game.canvas.width;
    var H = this.game.canvas.height;
    var wy = this.game.world.waterY(H);
    var bx = Math.min(W - 30, tip.x + distance);
    var by = wy + 24 + Math.random() * 40;
    this.castFrom = { x: tip.x + 120, y: tip.y - 60 };
    this.castTo = { x: bx, y: by };
    this.bobber = { x: this.castFrom.x, y: this.castFrom.y, dipping: false };
    this.castT = 0;
    this.phase = PHASE.CASTING;
    this.game.audio.cast();
    this.game.render.refreshAll();
  };

  Fishing.prototype._finishCast = function () {
    this.phase = PHASE.WAITING;
    this.game.audio.plop();
    var baitBonus = this.game.config.GEAR.bait[this.game.gear.bait - 1].biteBonus;
    var b = this.game.config.BITE;
    var span = b.maxSeconds - b.minSeconds;
    this.biteAt = b.minSeconds + Math.random() * span * (1 - baitBonus * 0.5);
    this.biteWindow = 0;
  };

  // --- biting -------------------------------------------------------------
  Fishing.prototype._pickSpecies = function () {
    var cfg = this.game.config;
    var spot = this.spot().id;
    var time = this.timeOfDay().id;
    var depth = this.bobber ? (this.bobber.y - this.game.world.waterY(this.game.canvas.height)) / 120 : 0.5;
    var pool = cfg.SPECIES.filter(function (sp) {
      return sp.spots.indexOf(spot) !== -1 && sp.times.indexOf(time) !== -1;
    });
    if (pool.length === 0) pool = cfg.SPECIES.slice();
    // Prefer species whose depth band contains the bobber's depth.
    var scored = pool.map(function (sp) {
      var mid = (sp.depth[0] + sp.depth[1]) / 2;
      return { sp: sp, score: 1 / (0.15 + Math.abs(mid - Math.min(1, Math.max(0, depth)))) };
    });
    var total = scored.reduce(function (s, e) { return s + e.score; }, 0);
    var roll = Math.random() * total;
    for (var i = 0; i < scored.length; i++) {
      roll -= scored[i].score;
      if (roll <= 0) return scored[i].sp;
    }
    return scored[scored.length - 1].sp;
  };

  Fishing.prototype._bite = function () {
    var sp = this._pickSpecies();
    var kg = sp.minKg + Math.random() * (sp.maxKg - sp.minKg);
    var value = Math.max(1, Math.round(kg * sp.valuePerKg));
    this.hookedFish = {
      species: sp,
      kg: kg,
      value: value,
      stamina: 100,
      size: sp.size
    };
    this.phase = PHASE.HOOKED;
    this.tension = 25;
    this.bobber.dipping = true;
    this.game.audio.bite();
    this.game.render.flashBite();
    this.game.render.refreshAll();
  };

  // --- reeling / fight ------------------------------------------------------
  Fishing.prototype.setReeling = function (on) {
    this.reeling = !!on;
    if (on && this.phase === PHASE.HOOKED) this.game.audio.reelClick();
  };

  Fishing.prototype._loseFish = function (reason) {
    this.lostReason = reason;
    this.hookedFish = null;
    this.bobber = null;
    this.tension = 0;
    this.phase = PHASE.IDLE;
    this.game.audio.snap();
    this.game.render.refreshAll();
  };

  Fishing.prototype._landFish = function () {
    var f = this.hookedFish;
    var landed = { species: f.species, kg: f.kg, value: f.value };
    this.creel.push(landed);
    this.coins += f.value;
    this.lastCatch = landed;
    this.caughtT = 0;
    this.hookedFish = null;
    this.bobber = null;
    this.tension = 0;
    this.phase = PHASE.CAUGHT;
    this.game.audio.catchFanfare();
    this.game.audio.coin();
    this.game.render.refreshAll();
    if (this.creel.length >= this.game.config.DAY_CATCH_LIMIT) {
      this._dayEndSoon = true;
    }
  };

  // --- shop -----------------------------------------------------------------
  Fishing.prototype.shopItems = function () {
    var cfg = this.game.config;
    var self = this;
    var out = [];
    ['rod', 'line', 'bait'].forEach(function (kind) {
      var levels = cfg.GEAR[kind];
      var cur = self.game.gear[kind];
      var next = levels[cur]; // levels are 0-indexed; cur is 1-based level
      if (next) {
        out.push({
          kind: kind,
          name: next.name,
          price: next.price,
          owned: levels[cur - 1].name,
          canAfford: self.coins >= next.price
        });
      } else {
        out.push({ kind: kind, name: 'MAXED OUT', price: 0, owned: levels[cur - 1].name, canAfford: false, maxed: true });
      }
    });
    return out;
  };

  Fishing.prototype.buy = function (kind) {
    var cfg = this.game.config;
    var cur = this.game.gear[kind];
    var next = cfg.GEAR[kind][cur];
    if (!next) return false;
    if (this.coins < next.price) return false;
    this.coins -= next.price;
    this.game.gear[kind] = cur + 1;
    this.game.audio.buy();
    this.game.render.refreshAll();
    return true;
  };

  // --- per-frame update -------------------------------------------------------
  Fishing.prototype.update = function (dt) {
    if (this.phase === PHASE.TITLE || this.phase === PHASE.DAYEND) return;

    // Ambient shadows drift in every live phase.
    var W = this.game.canvas.width;
    for (var i = 0; i < this.shadows.length; i++) {
      var sh = this.shadows[i];
      sh.x += sh.dir * sh.speed * dt;
      if (sh.x > W + 60) { sh.x = -60; sh.dir = 1; }
      if (sh.x < -60) { sh.x = W + 60; sh.dir = -1; }
    }

    // Day clock runs whenever the day is live.
    if (!this.dayOver) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.endDay();
        return;
      }
    }

    if (this.phase === PHASE.CASTING) {
      this.castT += dt * 1000;
      var f = Math.min(1, this.castT / this.game.config.CAST.flightTimeMs);
      this.bobber.x = this.castFrom.x + (this.castTo.x - this.castFrom.x) * f;
      this.bobber.y = this.castFrom.y + (this.castTo.y - this.castFrom.y) * f
        - Math.sin(f * Math.PI) * 70;
      if (f >= 1) this._finishCast();
      return;
    }

    if (this.phase === PHASE.WAITING) {
      this.biteWindow += dt;
      // Bobber bobs gently; dip hard in the last half-second before the bite.
      this.bobber.dipping = this.biteWindow > this.biteAt - 0.5;
      if (this.biteWindow >= this.biteAt) this._bite();
      return;
    }

    if (this.phase === PHASE.HOOKED) {
      var cfg = this.game.config;
      var fish = this.hookedFish;
      var T = cfg.TENSION;
      var S = cfg.STAMINA;
      var rodBonus = cfg.GEAR.rod[this.game.gear.rod - 1].staminaBonus;

      if (this.reeling) {
        this.tension += (T.reelRate + T.fightRate * fish.species.fight) * dt;
        fish.stamina -= S.drainRate * (1 + rodBonus) * dt;
        this.game.audio.reelClick();
      } else {
        this.tension -= T.relaxRate * dt;
        fish.stamina += S.recoverRate * dt;
      }
      if (this.tension < 0) this.tension = 0;
      if (fish.stamina > 100) fish.stamina = 100;

      if (this.tension >= this.snapLimit()) {
        this._loseFish('The line snapped! Too much tension.');
        return;
      }
      if (fish.stamina <= 0) {
        this._landFish();
        return;
      }
      return;
    }

    if (this.phase === PHASE.CAUGHT) {
      this.caughtT += dt;
      if (this.caughtT > 2.6) {
        this.phase = PHASE.IDLE;
        if (this._dayEndSoon) {
          this._dayEndSoon = false;
          this.endDay();
        }
        this.game.render.refreshAll();
      }
      return;
    }
  };

  global.GHP_Fishing = Fishing;
  global.GHP_PHASE = PHASE;
})(window);
