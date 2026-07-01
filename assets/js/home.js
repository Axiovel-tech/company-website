/* ===================================================================
   Home hero — drone swarm morphing between formations:
   brand V → ring → "AXIOVEL" → wave. Particles drift gently and
   scatter away from the pointer, like drones avoiding an obstacle.
   =================================================================== */

(function () {
  "use strict";

  var canvas = document.getElementById("swarm");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var N = 400;
  var HOLD = 3000;
  var MORPH = 2200;
  // per-formation drift damping — the word needs steadier drones to stay legible
  var FORM_DAMP = [1, 1, 1, 1];

  // pre-rendered glow sprites: drawImage is far cheaper than per-dot shadowBlur
  function makeSprite(core, glow) {
    var s = document.createElement("canvas");
    s.width = s.height = 64;
    var g = s.getContext("2d").createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, core);
    g.addColorStop(0.16, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    var c = s.getContext("2d");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    return s;
  }
  var warmSprite = makeSprite("rgba(255,235,225,1)", "rgba(255,98,45,0.55)");
  var coolSprite = makeSprite("rgba(230,248,255,1)", "rgba(90,180,210,0.5)");
  var particles = [];
  var formations = [];
  var formationIdx = 0;
  var phaseStart = 0;
  var morphing = false;
  var dim = 1;
  var mouse = { x: -9999, y: -9999 };

  /* --- formations: N points in [-1, 1] space --- */

  function shapeV(n) {
    var pts = [];
    var arm = Math.floor(n / 2);
    for (var i = 0; i < n; i++) {
      var side = i < arm ? -1 : 1;
      var t = i < arm ? i / (arm - 1) : (i - arm) / (n - arm - 1);
      var x = side * (0.62 - 0.6 * t) * (1 - 0.12 * Math.sin(t * Math.PI));
      var y = -0.55 + 1.15 * t;
      pts.push([x, y]);
    }
    return pts;
  }

  function shapeRing(n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var r = 0.62 + 0.05 * Math.sin(a * 3);
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }

  function shapeWave(n) {
    var pts = [];
    var half = Math.floor(n / 2);
    for (var i = 0; i < n; i++) {
      var strand = i < half ? 0 : 1;
      var t = i < half ? i / (half - 1) : (i - half) / (n - half - 1);
      var x = -0.75 + 1.5 * t;
      var y = Math.sin(t * Math.PI * 2 + strand * Math.PI) * 0.4 + (strand ? 0.12 : -0.12);
      pts.push([x, y]);
    }
    return pts;
  }

  // Sample the word from an offscreen canvas so the swarm can spell it.
  function shapeText(n, text) {
    var off = document.createElement("canvas");
    var W = 1100, H = 260;
    off.width = W;
    off.height = H;
    var octx = off.getContext("2d");
    octx.fillStyle = "#fff";
    octx.font = "900 175px " + '"Inter", system-ui, "Segoe UI", Arial, sans-serif';
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillText(text, W / 2, H / 2);
    var data = octx.getImageData(0, 0, W, H).data;
    var cands = [];
    for (var y = 0; y < H; y += 3) {
      for (var x = 0; x < W; x += 3) {
        if (data[(y * W + x) * 4 + 3] > 128) cands.push([x, y]);
      }
    }
    if (!cands.length) return shapeRing(n);
    var pts = [];
    for (var i = 0; i < n; i++) {
      var c = cands[Math.floor((i * cands.length) / n)];
      // wider than the other shapes on purpose — it's a word
      pts.push([((c[0] - W / 2) / (W / 2)) * 1.2, ((c[1] - H / 2) / (W / 2)) * 1.2]);
    }
    return pts;
  }

  /* --- layout --- */

  var view = AXIO.fitCanvas(canvas, function (s) {
    var narrow = s.w < 820;
    var wide = s.w >= 1100; // the word only stays legible with room to spread
    dim = narrow ? 0.38 : 1;
    var cx = narrow ? s.w * 0.5 : s.w * 0.71;
    var cy = narrow ? s.h * 0.42 : s.h * 0.5;
    var scale = narrow ? Math.min(s.w * 0.46, s.h * 0.32) : Math.min(s.w * 0.21, s.h * 0.38);

    var raw = wide
      ? [
          { pts: shapeV(N) },
          { pts: shapeRing(N) },
          // tucked into the open lower-right, clear of headline and lead
          { pts: shapeText(N, "AXIOVEL"), dx: 0.06, dy: 0.16, damp: 0.25 },
          { pts: shapeWave(N) }
        ]
      : [{ pts: shapeV(N) }, { pts: shapeRing(N) }, { pts: shapeWave(N) }];

    FORM_DAMP = raw.map(function (f) { return f.damp || 1; });
    formations = raw.map(function (f) {
      var ox = cx + (f.dx || 0) * s.w;
      var oy = cy + (f.dy || 0) * s.h;
      return f.pts.map(function (p) {
        return [ox + p[0] * scale, oy + p[1] * scale];
      });
    });
    formationIdx = 0;
    morphing = false;
    phaseStart = 0;
    if (AXIO.reduceMotion) drawStatic();
  });

  for (var i = 0; i < N; i++) {
    var warm = Math.random() < 0.78;
    particles.push({
      r: 1.2 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      floatAmp: 2 + Math.random() * 3,
      floatSpd: 0.0006 + Math.random() * 0.0008,
      sprite: warm ? warmSprite : coolSprite
    });
  }

  /* --- pointer: particles scatter around the cursor --- */

  var hero = canvas.closest(".hero") || canvas.parentElement;
  hero.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  hero.addEventListener("pointerleave", function () {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  var AVOID = 110;

  function draw(now) {
    if (!phaseStart) phaseStart = now;
    var elapsed = now - phaseStart;

    var from = formations[formationIdx];
    var to = formations[(formationIdx + 1) % formations.length];
    var t = 0;

    if (morphing) {
      t = easeInOut(Math.min(elapsed / MORPH, 1));
      if (elapsed >= MORPH) {
        formationIdx = (formationIdx + 1) % formations.length;
        morphing = false;
        phaseStart = now;
        t = 0;
        from = formations[formationIdx];
      }
    } else if (elapsed >= HOLD) {
      morphing = true;
      phaseStart = now;
    }

    ctx.clearRect(0, 0, view.w, view.h);

    var dampFrom = FORM_DAMP[formationIdx];
    var dampTo = FORM_DAMP[(formationIdx + 1) % formations.length];
    var damp = morphing ? dampFrom + (dampTo - dampFrom) * t : dampFrom;

    for (var i = 0; i < N; i++) {
      var p = particles[i];
      var fx = from[i][0], fy = from[i][1];
      var tx = morphing ? to[i][0] : fx;
      var ty = morphing ? to[i][1] : fy;
      var x = fx + (tx - fx) * t + Math.sin(now * p.floatSpd + p.phase) * p.floatAmp * damp;
      var y = fy + (ty - fy) * t + Math.cos(now * p.floatSpd * 1.3 + p.phase) * p.floatAmp * damp;

      // collision avoidance around the pointer
      var dx = x - mouse.x, dy = y - mouse.y;
      var d2 = dx * dx + dy * dy;
      if (d2 < AVOID * AVOID && d2 > 0.01) {
        var d = Math.sqrt(d2);
        var push = ((AVOID - d) / AVOID) * 34;
        push *= push / 34; // ease the falloff
        x += (dx / d) * push;
        y += (dy / d) * push;
      }

      var twinkle = 0.55 + 0.45 * Math.sin(now * 0.002 + p.phase * 3);
      var size = (7 + p.r * 6) * (0.75 + 0.35 * twinkle);

      ctx.globalAlpha = (0.55 + 0.45 * twinkle) * dim;
      ctx.drawImage(p.sprite, x - size / 2, y - size / 2, size, size);
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  function drawStatic() {
    ctx.clearRect(0, 0, view.w, view.h);
    var pts = formations[0];
    for (var i = 0; i < N; i++) {
      var p = particles[i];
      var size = 7 + p.r * 6;
      ctx.globalAlpha = 0.85 * dim;
      ctx.drawImage(p.sprite, pts[i][0] - size / 2, pts[i][1] - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  if (AXIO.reduceMotion) {
    drawStatic();
  } else {
    requestAnimationFrame(draw);
  }
})();
