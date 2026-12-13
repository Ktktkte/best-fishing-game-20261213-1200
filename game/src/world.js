// Golden Hour Pier — world.js
// Draws the whole scene on the canvas: sky, sun, water, pier, angler,
// fish shadows under the surface, the rod, the line and the bobber.
// All art is canvas code (gradients and shapes). No image files.
(function (global) {
  'use strict';

  var World = {
    // Seeded pseudo-random so ?shot= screenshots are deterministic.
    _seed: 1,
    rand: function () {
      this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
      return this._seed / 4294967296;
    },
    reseed: function (s) { this._seed = (s || 1) >>> 0; },

    waterY: function (H) { return Math.round(H * 0.60); },

    pierTip: function (W, H) {
      // The pier juts out from the left bank; the angler stands near its end.
      return { x: Math.round(W * 0.24), y: this.waterY(H) - Math.round(H * 0.10) };
    },

    drawSky: function (ctx, W, H, time, t) {
      var g = ctx.createLinearGradient(0, 0, 0, this.waterY(H));
      g.addColorStop(0, time.skyTop);
      g.addColorStop(0.55, time.skyMid);
      g.addColorStop(1, time.skyBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, this.waterY(H) + 1);

      // Sun with a soft halo.
      var sunX = W * 0.72;
      var sunY = H * time.sunY;
      var sunR = Math.round(H * 0.055);
      var halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.2);
      halo.addColorStop(0, time.sunColor);
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = halo;
      ctx.fillRect(sunX - sunR * 3.2, sunY - sunR * 3.2, sunR * 6.4, sunR * 6.4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = time.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // A few slow clouds.
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (var i = 0; i < 4; i++) {
        var cx = ((i * 0.27 + t * 0.004 * (i + 1)) % 1.15) * W - W * 0.08;
        var cy = H * (0.10 + i * 0.07);
        this._cloud(ctx, cx, cy, 46 + i * 12, H);
      }
    },

    _cloud: function (ctx, x, y, s, H) {
      ctx.beginPath();
      ctx.ellipse(x, y, s, s * 0.32, 0, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.7, y + s * 0.06, s * 0.7, s * 0.26, 0, 0, Math.PI * 2);
      ctx.ellipse(x - s * 0.7, y + s * 0.08, s * 0.6, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    },

    drawWater: function (ctx, W, H, time, t) {
      var wy = this.waterY(H);
      var g = ctx.createLinearGradient(0, wy, 0, H);
      g.addColorStop(0, time.water);
      g.addColorStop(1, '#12283e');
      ctx.fillStyle = g;
      ctx.fillRect(0, wy, W, H - wy);

      // Sun glitter: a shimmering column under the sun.
      var sunX = W * 0.72;
      for (var i = 0; i < 26; i++) {
        var gx = sunX + (this._glitterX(i, t) - 0.5) * W * 0.30;
        var gy = wy + 8 + (i * 13.7) % (H - wy - 14);
        var gw = 26 + (i % 5) * 14;
        ctx.fillStyle = 'rgba(255, 214, 130,' + (0.10 + (i % 3) * 0.08).toFixed(2) + ')';
        ctx.fillRect(gx - gw / 2, gy, gw, 3);
      }

      // Rolling wave lines.
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (var w = 0; w < 4; w++) {
        var baseY = wy + 14 + w * ((H - wy) / 4.4);
        ctx.beginPath();
        for (var x = 0; x <= W; x += 16) {
          var y = baseY + Math.sin(x * 0.012 + t * 1.4 + w * 1.7) * 3.5;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },

    _glitterX: function (i, t) {
      return 0.5 + 0.5 * Math.sin(i * 2.399 + t * 0.9 + Math.sin(i * 1.3 + t * 0.5));
    },

    drawPier: function (ctx, W, H, t) {
      var wy = this.waterY(H);
      var tip = this.pierTip(W, H);
      var plankH = Math.round(H * 0.035);

      // Support posts going into the water.
      ctx.fillStyle = '#5d4126';
      var posts = [0.05, 0.13, 0.21];
      posts.forEach(function (fx) {
        var px = W * fx;
        ctx.fillRect(px - 7, wy - H * 0.10, 14, H - wy + H * 0.10);
      });

      // Plank deck from the left bank out to the tip.
      var deckY = tip.y;
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(0, deckY, tip.x + 14, plankH);
      ctx.fillStyle = '#a97a48';
      for (var x = 0; x < tip.x + 14; x += 34) {
        ctx.fillRect(x, deckY, 30, plankH);
        ctx.fillStyle = x % 68 === 0 ? '#a97a48' : '#96693c';
      }
      // Deck edge highlight + nails.
      ctx.fillStyle = 'rgba(255,220,160,0.35)';
      ctx.fillRect(0, deckY, tip.x + 14, 2);
      ctx.fillStyle = '#3a2a16';
      for (var nx = 8; nx < tip.x; nx += 34) {
        ctx.fillRect(nx, deckY + plankH / 2 - 1, 3, 3);
      }
      // A rope railing along the deck.
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, deckY - 26);
      ctx.quadraticCurveTo(tip.x * 0.5, deckY - 18 + Math.sin(t * 0.8) * 2, tip.x, deckY - 26);
      ctx.stroke();
      ctx.fillStyle = '#5d4126';
      [0, tip.x * 0.5, tip.x].forEach(function (rx) {
        ctx.fillRect(rx - 3, deckY - 28, 6, 28);
      });
    },

    drawAngler: function (ctx, W, H, aimAngle, reeling, t) {
      var tip = this.pierTip(W, H);
      var ax = tip.x - 34;
      var ay = tip.y;
      var s = H / 720; // scale factor

      // Legs.
      ctx.strokeStyle = '#2e3a4d';
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(ax, ay - 34 * s);
      ctx.lineTo(ax - 6 * s, ay);
      ctx.moveTo(ax, ay - 34 * s);
      ctx.lineTo(ax + 8 * s, ay);
      ctx.stroke();

      // Body: warm jacket.
      ctx.fillStyle = '#c65f3d';
      ctx.beginPath();
      ctx.roundRect(ax - 13 * s, ay - 72 * s, 26 * s, 42 * s, 8 * s);
      ctx.fill();

      // Head + hat.
      ctx.fillStyle = '#e8b98a';
      ctx.beginPath();
      ctx.arc(ax + 2 * s, ay - 82 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5a34';
      ctx.beginPath();
      ctx.ellipse(ax + 2 * s, ay - 90 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(ax - 8 * s, ay - 100 * s, 20 * s, 10 * s);

      // Rod: from the hands out toward the aim angle.
      var hx = ax + 10 * s;
      var hy = ay - 58 * s;
      var rodLen = 150 * s;
      var bend = reeling ? 0.16 : 0.05;
      var ex = hx + Math.cos(aimAngle) * rodLen;
      var ey = hy + Math.sin(aimAngle) * rodLen + bend * rodLen * 0.4;
      var mx = hx + Math.cos(aimAngle) * rodLen * 0.55;
      var my = hy + Math.sin(aimAngle) * rodLen * 0.55 + bend * rodLen * 0.3;
      ctx.strokeStyle = '#4a2f18';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      // Arms reaching to the rod.
      ctx.strokeStyle = '#c65f3d';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(ax + 4 * s, ay - 62 * s);
      ctx.lineTo(hx + 16 * s, hy + 6 * s);
      ctx.stroke();

      return { rodTipX: ex, rodTipY: ey, handX: hx, handY: hy };
    },

    drawFishShadows: function (ctx, W, H, fishes, t) {
      var wy = this.waterY(H);
      fishes.forEach(function (f) {
        var depth01 = f.depth;
        var fy = wy + 26 + depth01 * (H - wy - 60);
        var fx = f.x;
        var size = f.size;
        var alpha = 0.28 + depth01 * 0.25;
        ctx.save();
        ctx.translate(fx, fy + Math.sin(t * 2 + f.phase) * 3);
        ctx.scale(f.dir, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        // Body.
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tail.
        ctx.beginPath();
        ctx.moveTo(-size * 0.8, 0);
        ctx.lineTo(-size * 1.35, -size * 0.42);
        ctx.lineTo(-size * 1.35, size * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    },

    drawLineAndBobber: function (ctx, W, H, rodTip, bobber, lineState, t) {
      if (!bobber) return;
      var wy = this.waterY(H);
      ctx.strokeStyle = 'rgba(240,240,230,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rodTip.x, rodTip.y);
      if (lineState === 'flying') {
        // Sagging arc while the line is in the air.
        var mx = (rodTip.x + bobber.x) / 2;
        var my = Math.min(rodTip.y, bobber.y) - 40;
        ctx.quadraticCurveTo(mx, my, bobber.x, bobber.y);
      } else {
        // Straight-ish line down to the water, slight slack curve.
        var slack = bobber.y > wy ? 14 : 0;
        ctx.quadraticCurveTo(
          (rodTip.x + bobber.x) / 2, (rodTip.y + bobber.y) / 2 + slack,
          bobber.x, bobber.y
        );
      }
      ctx.stroke();

      // Bobber: red-white float, dipping when a fish bites.
      var dip = bobber.dipping ? 6 + Math.sin(t * 14) * 2 : 0;
      var by = bobber.y + dip;
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath();
      ctx.arc(bobber.x, by - 4, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath();
      ctx.arc(bobber.x, by + 4, 7, 0, Math.PI);
      ctx.fill();
      // Ripple rings around the bobber.
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      for (var r = 0; r < 2; r++) {
        var rr = 10 + ((t * 22 + r * 18) % 36);
        ctx.globalAlpha = 0.5 - rr / 90;
        ctx.beginPath();
        ctx.ellipse(bobber.x, bobber.y + 6, rr, rr * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },

    drawHookedFish: function (ctx, W, H, fish, bobber, t) {
      // The hooked fish thrashes near the surface by the bobber.
      if (!fish || !bobber) return;
      var fx = bobber.x + Math.sin(t * 9) * 26;
      var fy = this.waterY(H) + 26 + Math.abs(Math.sin(t * 6)) * 10;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.sin(t * 9) * 0.35);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = fish.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, fish.size, fish.size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-fish.size * 0.8, 0);
      ctx.lineTo(-fish.size * 1.35, -fish.size * 0.45);
      ctx.lineTo(-fish.size * 1.35, fish.size * 0.45);
      ctx.closePath();
      ctx.fill();
      // Splash droplets.
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (var i = 0; i < 5; i++) {
        var dx = Math.sin(t * 7 + i * 1.7) * 18;
        var dy = -Math.abs(Math.cos(t * 5 + i)) * 14;
        ctx.fillRect(fx + dx - 1, fy + dy - 1, 3, 3);
      }
      ctx.restore();
    }
  };

  global.GHP_World = World;
})(window);
