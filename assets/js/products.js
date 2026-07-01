/* ===================================================================
   Products page hero — living PCB.
   Copper traces route in from the edge with 45° jogs and end in
   pads; signal pulses travel along them with a glowing tail.
   =================================================================== */

(function () {
  "use strict";

  var canvas = document.getElementById("pcb");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var traces = [];
  var vias = [];
  var dim = 1;

  function buildTraces(s) {
    traces = [];
    vias = [];
    var narrow = s.w < 820;
    dim = narrow ? 0.4 : 1;
    var n = narrow ? 10 : 16;
    var bandTop = s.h * 0.16;
    var bandH = s.h * 0.68;
    var minX = narrow ? s.w * 0.15 : s.w * 0.5;

    for (var i = 0; i < n; i++) {
      var y0 = bandTop + (bandH * i) / (n - 1) + (Math.random() - 0.5) * 14;
      var x = s.w + 10;
      var pts = [[x, y0]];
      var y = y0;

      var segs = 1 + Math.floor(Math.random() * 2); // 1–2 jogs
      for (var j = 0; j < segs; j++) {
        var run = s.w * (0.06 + Math.random() * 0.13);
        x -= run;
        pts.push([x, y]);
        var jog = (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 38);
        x -= Math.abs(jog); // 45 degrees
        y += jog;
        pts.push([x, y]);
      }
      var tail = s.w * (0.04 + Math.random() * 0.12);
      x = Math.max(x - tail, minX + Math.random() * 60);
      pts.push([x, y]);

      // cumulative lengths for pulse interpolation
      var lens = [0];
      var total = 0;
      for (j = 1; j < pts.length; j++) {
        total += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
        lens.push(total);
      }

      traces.push({
        pts: pts,
        lens: lens,
        total: total,
        speed: 90 + Math.random() * 130,            // px/s
        offset: Math.random() * 1800,
        gap: 500 + Math.random() * 1300             // px of silence between pulses
      });

      if (Math.random() < 0.5) {
        var vp = pts[pts.length - 2];
        vias.push([vp[0] + (Math.random() - 0.5) * 60, vp[1] + (Math.random() - 0.5) * 40]);
      }
    }
  }

  var view = AXIO.fitCanvas(canvas, function (s) {
    buildTraces(s);
    if (AXIO.reduceMotion) drawFrame(1400);
  });

  function pointAt(tr, dist) {
    var pts = tr.pts, lens = tr.lens;
    for (var i = 1; i < lens.length; i++) {
      if (dist <= lens[i]) {
        var f = (dist - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
        return [
          pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f,
          pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f
        ];
      }
    }
    return pts[pts.length - 1];
  }

  function drawFrame(now) {
    ctx.clearRect(0, 0, view.w, view.h);

    /* traces */
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (var i = 0; i < traces.length; i++) {
      var tr = traces[i];
      ctx.beginPath();
      ctx.strokeStyle = "rgba(120, 190, 215, " + 0.1 * dim + ")";
      ctx.moveTo(tr.pts[0][0], tr.pts[0][1]);
      for (var j = 1; j < tr.pts.length; j++) ctx.lineTo(tr.pts[j][0], tr.pts[j][1]);
      ctx.stroke();

      /* pad at the end of the trace */
      var end = tr.pts[tr.pts.length - 1];
      ctx.beginPath();
      ctx.strokeStyle = "rgba(120, 190, 215, " + 0.45 * dim + ")";
      ctx.lineWidth = 1.4;
      ctx.arc(end[0], end[1], 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;

      /* pulse + tail */
      var travel = (now / 1000) * tr.speed + tr.offset;
      var span = tr.total + tr.gap;
      var s = travel % span;
      if (s <= tr.total) {
        for (var k = 0; k < 6; k++) {
          var d = s - k * 7;
          if (d < 0) break;
          var p = pointAt(tr, d);
          var a = (1 - k / 6) * 0.85 * dim;
          ctx.beginPath();
          ctx.fillStyle = "rgba(255, 122, 70, " + a + ")";
          ctx.shadowColor = "rgba(255, 72, 20, 0.9)";
          ctx.shadowBlur = k === 0 ? 12 * dim : 0;
          ctx.arc(p[0], p[1], k === 0 ? 2.6 : 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        /* light the pad up as the pulse arrives */
        if (tr.total - s < 26) {
          var glow = (1 - (tr.total - s) / 26) * dim;
          ctx.beginPath();
          ctx.fillStyle = "rgba(255, 122, 70, " + glow * 0.8 + ")";
          ctx.shadowColor = "rgba(255, 72, 20, 0.9)";
          ctx.shadowBlur = 14 * glow;
          ctx.arc(end[0], end[1], 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }

    /* vias */
    for (i = 0; i < vias.length; i++) {
      ctx.beginPath();
      ctx.fillStyle = "rgba(120, 190, 215, " + 0.3 * dim + ")";
      ctx.arc(vias[i][0], vias[i][1], 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(now) {
    drawFrame(now);
    requestAnimationFrame(loop);
  }

  if (AXIO.reduceMotion) {
    drawFrame(1400);
  } else {
    requestAnimationFrame(loop);
  }
})();
