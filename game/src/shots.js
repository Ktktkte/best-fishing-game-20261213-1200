// Golden Hour Pier — shots.js
// Screenshot staging: reads ?shot= (and ?seed=) from the URL and jumps the
// game into a fixed, deterministic state so screenshots are reproducible.
//   ?shot=start  — title screen over the pier at dusk
//   ?shot=cast   — line in the water, bobber down, fish shadows below
//   ?shot=hooked — fish on the line, tension mid-fight, bite "!" flashing
//   ?shot=catch  — a catch in the creel, day log + shop panel visible
// No shot param: the game starts normally on the title screen.
(function (global) {
  'use strict';

  var Shots = {
    apply: function (game) {
      var params = new URLSearchParams(global.location.search);
      var shot = params.get('shot');
      if (!shot) return false;
      var seed = parseInt(params.get('seed') || '7', 10) || 7;
      game.world.reseed(seed);
      // Deterministic shadows for the staged states.
      var rng = (function (s) {
        return function () {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
      })(seed);
      var f = game.fishing;
      var W = game.canvas.width;
      var H = game.canvas.height;
      var wy = game.world.waterY(H);
      var tip = game.pierTip();

      function stageShadows() {
        f.shadows = [];
        var cfg = game.config;
        for (var i = 0; i < 6; i++) {
          var sp = cfg.SPECIES[(i * 2 + 1) % cfg.SPECIES.length];
          f.shadows.push({
            x: W * (0.35 + i * 0.11),
            depth: sp.depth[0] + rng() * (sp.depth[1] - sp.depth[0]),
            size: sp.size,
            color: sp.color,
            dir: i % 2 ? 1 : -1,
            speed: 18,
            phase: rng() * 6
          });
        }
      }

      if (shot === 'start') {
        f.phase = game.PHASE.TITLE;
        stageShadows();
      } else if (shot === 'cast') {
        f.beginDay();
        f.phase = game.PHASE.WAITING;
        f.bobber = { x: tip.x + 320, y: wy + 40, dipping: false };
        f.biteWindow = 0;
        f.biteAt = 30;
        stageShadows();
      } else if (shot === 'hooked') {
        f.beginDay();
        var sp = game.config.SPECIES[4]; // Sunset Bass
        f.phase = game.PHASE.HOOKED;
        f.bobber = { x: tip.x + 340, y: wy + 40, dipping: true };
        f.hookedFish = { species: sp, kg: 2.4, value: 43, stamina: 58, size: sp.size };
        f.tension = 62;
        f.reeling = true;
        game.render.flashBite();
        stageShadows();
      } else if (shot === 'catch') {
        f.beginDay();
        var sp2 = game.config.SPECIES[4];
        f.creel.push({ species: sp2, kg: 2.4, value: 43 });
        var sp3 = game.config.SPECIES[1];
        f.creel.push({ species: sp3, kg: 0.8, value: 10 });
        f.coins = 53;
        f.lastCatch = { species: sp2, kg: 2.4, value: 43 };
        f.phase = game.PHASE.CAUGHT;
        f.caughtT = 0.4;
        game.shopOpen = true;
        stageShadows();
      } else {
        return false;
      }
      game.render.refreshAll();
      game.drawFrame(true);
      return true;
    }
  };

  global.GHP_Shots = Shots;
})(window);
