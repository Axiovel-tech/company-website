/* ===================================================================
   Company page hero — drone dome.
   A hemisphere of glowing drones in slow rotation, depth-cued:
   the classic show formation, rendered as a living point cloud.
   =================================================================== */

(function () {
  "use strict";

  var canvas = document.getElementById("dome");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var points = [];
  var dim = 1;
  var cx = 0, cy = 0, R = 0;

  /* hemisphere rings: more drones near the base, an apex on top */
  (function build() {
    var elevations = [0, 15, 30, 45, 60, 75];
    for (var e = 0; e < elevations.length; e++) {
      var elev = (elevations[e] * Math.PI) / 180;
      var count = Math.max(6, Math.round(30 * Math.cos(elev)));
      for (var i = 0; i < count; i++) {
        var warm = Math.random() < 0.75;
        points.push({
          elev: elev,
          az: (i / count) * Math.PI * 2,
          phase: Math.random() * Math.PI * 2,
          color: warm ? "255, 122, 70" : "120, 190, 215",
          glow: warm ? "rgba(255, 72, 20, 0.9)" : "rgba(80, 170, 200, 0.9)"
        });
      }
    }
    points.push({ elev: Math.PI / 2, az: 0, phase: 0, color: "255, 160, 110", glow: "rgba(255, 72, 20, 1)" });
  })();

  var view = AXIO.fitCanvas(canvas, function (s) {
    var narrow = s.w < 820;
    dim = narrow ? 0.4 : 1;
    cx = narrow ? s.w * 0.5 : s.w * 0.7;
    cy = narrow ? s.h * 0.45 : s.h * 0.6;
    R = narrow ? Math.min(s.w * 0.36, s.h * 0.3) : Math.min(s.w * 0.17, s.h * 0.34);
    if (AXIO.reduceMotion) drawFrame(0);
  });

  function drawFrame(now) {
    ctx.clearRect(0, 0, view.w, view.h);
    var rot = now * 0.00022;
    var f = R * 2.6; // perspective focal length

    /* ground ellipse */
    ctx.beginPath();
    ctx.strokeStyle = "rgba(255, 255, 255, " + 0.08 * dim + ")";
    ctx.lineWidth = 1;
    ctx.ellipse(cx, cy, R * 1.04, R * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();

    /* depth-sort so near drones draw over far ones */
    var projected = [];
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      var a = p.az + rot;
      var x3 = R * Math.cos(p.elev) * Math.cos(a);
      var z3 = R * Math.cos(p.elev) * Math.sin(a);
      var y3 = R * Math.sin(p.elev);
      var s = f / (f + z3);
      projected.push({
        p: p,
        x: cx + x3 * s,
        y: cy - y3 * 0.92 * s + (1 - s) * R * 0.18,
        s: s,
        z: z3
      });
    }
    projected.sort(function (a, b) { return b.z - a.z; });

    for (i = 0; i < projected.length; i++) {
      var q = projected[i];
      var depth = (q.z + R) / (2 * R);            // 0 = near, 1 = far
      var tw = 0.6 + 0.4 * Math.sin(now * 0.002 + q.p.phase * 3);
      var alpha = (0.25 + 0.75 * (1 - depth)) * (0.6 + 0.4 * tw) * dim;
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + q.p.color + ", " + alpha + ")";
      ctx.shadowColor = q.p.glow;
      ctx.shadowBlur = (4 + 10 * (1 - depth)) * tw * dim;
      ctx.arc(q.x, q.y, 1.1 + 1.5 * q.s * q.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function loop(now) {
    drawFrame(now);
    requestAnimationFrame(loop);
  }

  if (AXIO.reduceMotion) {
    drawFrame(0);
  } else {
    requestAnimationFrame(loop);
  }
})();
