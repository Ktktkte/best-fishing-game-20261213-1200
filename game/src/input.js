// Golden Hour Pier — input.js
// Mouse + keyboard. The mouse aims the cast; click or Space casts and,
// while a fish is hooked, holding mouse/Space reels. Keys 1/2/3 switch
// spot, B toggles the shop, M mutes, R restarts the day.
(function (global) {
  'use strict';

  function Input(game) {
    this.game = game;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.aimAngle = -0.35; // radians, up-right from the rod
    this._bound = false;
  }

  Input.prototype.attach = function (canvas) {
    if (this._bound) return;
    this._bound = true;
    var self = this;

    function toCanvas(e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width),
               y: (e.clientY - r.top) * (canvas.height / r.height) };
    }

    canvas.addEventListener('mousemove', function (e) {
      var p = toCanvas(e);
      self.mouseX = p.x;
      self.mouseY = p.y;
      self._updateAim();
    });
    canvas.addEventListener('mousedown', function (e) {
      var p = toCanvas(e);
      self.mouseX = p.x;
      self.mouseY = p.y;
      self.mouseDown = true;
      self._updateAim();
      self.game.onPress();
    });
    global.addEventListener('mouseup', function () {
      self.mouseDown = false;
      self.game.onRelease();
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    global.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      var k = e.key;
      if (k === ' ' || k === 'Spacebar') {
        e.preventDefault();
        self.game.onPress();
      } else if (k === '1' || k === '2' || k === '3') {
        self.game.switchSpot(parseInt(k, 10) - 1);
      } else if (k === 'b' || k === 'B') {
        self.game.toggleShop();
      } else if (k === 'm' || k === 'M') {
        self.game.toggleMute();
      } else if (k === 'r' || k === 'R') {
        self.game.restartDay();
      } else if (k === 'Enter') {
        self.game.onPress();
      }
    });
    global.addEventListener('keyup', function (e) {
      if (e.key === ' ' || e.key === 'Spacebar') self.game.onRelease();
    });
  };

  Input.prototype._updateAim = function () {
    var game = this.game;
    var tip = game.pierTip();
    var dx = this.mouseX - tip.x;
    var dy = this.mouseY - tip.y;
    if (dx < 20 && dy < 0) return; // keep the rod pointing out over the water
    var a = Math.atan2(dy, dx);
    // Clamp the aim to a fan over the water: -75deg .. +10deg.
    var min = -1.35, max = 0.18;
    if (a < min) a = min;
    if (a > max) a = max;
    this.aimAngle = a;
  };

  // Cast distance grows with how far right the mouse is from the pier tip.
  Input.prototype.castDistance = function () {
    var game = this.game;
    var cfg = game.config.CAST;
    var tip = game.pierTip();
    var reach = Math.max(0, this.mouseX - tip.x);
    var span = Math.max(1, game.canvas.width - tip.x - 40);
    var f = Math.min(1, reach / span);
    var maxD = cfg.maxDistance + game.spot().castBonus + game.gearCastBonus();
    return cfg.minDistance + f * (maxD - cfg.minDistance);
  };

  global.GHP_Input = Input;
})(window);
