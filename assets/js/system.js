/* ===================================================================
   System page hero — UWB positioning playground.
   A top-down venue: anchors on the perimeter emit ranging pulses,
   drones fly inside with light trails, and the ranging lines lock
   onto the pointer (or the lead drone) with a live position readout.
   =================================================================== */

(function () {
  "use strict";

  var canvas = document.getElementById("rtls");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var VENUE_M = { w: 12, h: 8 };   // metres, for the readout
  var DRONES = 5;
  var RIPPLE_PERIOD = 2600;        // ms per anchor pulse
  var dim = 1;
  var narrowMode = false;
  var rect = { x: 0, y: 0, w: 0, h: 0 };
  var anchors = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var focus = { x: 0, y: 0 };

  var view = AXIO.fitCanvas(canvas, function (s) {
    narrowMode = s.w < 820;
    dim = narrowMode ? 0.4 : 1;
    var rw = narrowMode ? s.w * 0.86 : Math.min(s.w * 0.46, 640);
    var rh = Math.min(s.h * (narrowMode ? 0.42 : 0.62), rw * (VENUE_M.h / VENUE_M.w));
    var cx = narrowMode ? s.w * 0.5 : s.w * 0.68;
    var cy = narrowMode ? s.h * 0.62 : s.h * 0.52;
    rect = { x: cx - rw / 2, y: cy - rh / 2, w: rw, h: rh };

    anchors = [
      [rect.x, rect.y], [rect.x + rect.w, rect.y],
      [rect.x + rect.w, rect.y + rect.h], [rect.x, rect.y + rect.h],
      [rect.x + rect.w / 2, rect.y], [rect.x + rect.w / 2, rect.y + rect.h]
    ];
    focus.x = cx;
    focus.y = cy;
    if (AXIO.reduceMotion) drawFrame(0);
  });

  var drones = [];
  for (var i = 0; i < DRONES; i++) {
    drones.push({
      fx: 0.13 + Math.random() * 0.1,    // lissajous frequencies (rad/s-ish)
      fy: 0.17 + Math.random() * 0.1,
      px: Math.random() * Math.PI * 2,   // phases
      py: Math.random() * Math.PI * 2,
      cx: 0.5,
      ax: 0.4,
      trail: []
    });
  }
  // the lead drone carries the position readout — keep it right of the
  // hero copy so the label never sits on top of the text
  drones[0].cx = 0.62;
  drones[0].ax = 0.3;

  function dronePos(d, tSec) {
    return [
      rect.x + rect.w * (d.cx + d.ax * Math.sin(tSec * d.fx * 2 + d.px)),
      rect.y + rect.h * (0.5 + 0.38 * Math.sin(tSec * d.fy * 2 + d.py))
    ];
  }

  var hero = canvas.closest(".page-hero") || canvas.parentElement;
  hero.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.active = true;
  });
  hero.addEventListener("pointerleave", function () { mouse.active = false; });

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function drawFrame(now) {
    var tSec = now / 1000;
    ctx.clearRect(0, 0, view.w, view.h);

    /* venue outline + grid */
    ctx.strokeStyle = "rgba(255, 255, 255, " + 0.12 * dim + ")";
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.strokeStyle = "rgba(255, 255, 255, " + 0.04 * dim + ")";
    ctx.beginPath();
    for (var gx = 1; gx < 12; gx++) {
      var x = rect.x + (rect.w * gx) / 12;
      ctx.moveTo(x, rect.y); ctx.lineTo(x, rect.y + rect.h);
    }
    for (var gy = 1; gy < 8; gy++) {
      var y = rect.y + (rect.h * gy) / 8;
      ctx.moveTo(rect.x, y); ctx.lineTo(rect.x + rect.w, y);
    }
    ctx.stroke();

    /* focus target: pointer (clamped to the venue) or the lead drone */
    var target;
    if (mouse.active && !AXIO.reduceMotion) {
      target = [
        clamp(mouse.x, rect.x + 8, rect.x + rect.w - 8),
        clamp(mouse.y, rect.y + 8, rect.y + rect.h - 8)
      ];
    } else {
      target = dronePos(drones[0], tSec);
    }
    focus.x += (target[0] - focus.x) * 0.08;
    focus.y += (target[1] - focus.y) * 0.08;

    /* anchor ripples */
    var maxR = Math.min(rect.w, rect.h) * 0.55;
    for (var a = 0; a < anchors.length; a++) {
      var phase = ((now + a * (RIPPLE_PERIOD / anchors.length)) % RIPPLE_PERIOD) / RIPPLE_PERIOD;
      var rr = AXIO.reduceMotion ? maxR * (0.2 + a / anchors.length * 0.6) : maxR * phase;
      var alpha = (1 - rr / maxR) * 0.35 * dim;
      if (alpha > 0.01) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(80, 170, 200, " + alpha + ")";
        ctx.lineWidth = 1.2;
        ctx.arc(anchors[a][0], anchors[a][1], rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    /* ranging lines anchor -> focus */
    ctx.setLineDash([3, 7]);
    ctx.lineDashOffset = -now * 0.02;
    ctx.lineWidth = 1;
    for (a = 0; a < anchors.length; a++) {
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255, 122, 70, " + 0.3 * dim + ")";
      ctx.moveTo(anchors[a][0], anchors[a][1]);
      ctx.lineTo(focus.x, focus.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    /* anchors */
    for (a = 0; a < anchors.length; a++) {
      ctx.fillStyle = "#244c5a";
      ctx.strokeStyle = "rgba(120, 190, 215, " + 0.9 * dim + ")";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.rect(anchors[a][0] - 5, anchors[a][1] - 5, 10, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(157, 176, 189, " + 0.75 * dim + ")";
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("A" + (a + 1), anchors[a][0] + 9, anchors[a][1] - 8);
    }

    /* drones + trails */
    for (var d = 0; d < drones.length; d++) {
      var dr = drones[d];
      var pos = dronePos(dr, tSec);
      if (!AXIO.reduceMotion) {
        dr.trail.push([pos[0], pos[1]]);
        if (dr.trail.length > 14) dr.trail.shift();
      }
      for (var k = 1; k < dr.trail.length; k++) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(255, 122, 70, " + (k / dr.trail.length) * 0.22 * dim + ")";
        ctx.lineWidth = 1.4;
        ctx.moveTo(dr.trail[k - 1][0], dr.trail[k - 1][1]);
        ctx.lineTo(dr.trail[k][0], dr.trail[k][1]);
        ctx.stroke();
      }
      var tw = 0.6 + 0.4 * Math.sin(now * 0.003 + d * 1.7);
      ctx.beginPath();
      ctx.fillStyle = "rgba(255, 140, 90, " + (0.65 + 0.35 * tw) * dim + ")";
      ctx.shadowColor = "rgba(255, 72, 20, 0.9)";
      ctx.shadowBlur = 12 * tw * dim;
      ctx.arc(pos[0], pos[1], 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    /* focus crosshair + live readout (desktop only — too busy on phones) */
    if (narrowMode) return;
    ctx.beginPath();
    ctx.strokeStyle = "rgba(233, 239, 244, " + 0.8 * dim + ")";
    ctx.lineWidth = 1.2;
    ctx.arc(focus.x, focus.y, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (var c = 0; c < 4; c++) {
      var ang = (c * Math.PI) / 2;
      ctx.moveTo(focus.x + Math.cos(ang) * 12, focus.y + Math.sin(ang) * 12);
      ctx.lineTo(focus.x + Math.cos(ang) * 17, focus.y + Math.sin(ang) * 17);
    }
    ctx.stroke();

    var mx = ((focus.x - rect.x) / rect.w) * VENUE_M.w;
    var my = ((rect.y + rect.h - focus.y) / rect.h) * VENUE_M.h;
    var mz = 1.5 + 0.7 * Math.sin(now * 0.0009);
    var label = "x " + mx.toFixed(2) + "  y " + my.toFixed(2) + "  z " + mz.toFixed(2) + " m";
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    var tx = clamp(focus.x + 16, rect.x, rect.x + rect.w - 150);
    var ty = clamp(focus.y - 16, rect.y + 14, rect.y + rect.h - 8);
    ctx.fillStyle = "rgba(11, 23, 34, 0.75)";
    ctx.fillRect(tx - 4, ty - 11, ctx.measureText(label).width + 8, 16);
    ctx.fillStyle = "rgba(233, 239, 244, " + 0.9 * dim + ")";
    ctx.fillText(label, tx, ty);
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
