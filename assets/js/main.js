// mlahoud.github.io: interactive arm, publication filter, active nav link.
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Robot arm (planar 3R, inverse kinematics) ---------------- */
  var svg = document.getElementById("arm");
  if (svg) {
    var BASE = { x: 140, y: 310 };      // joint 1 in SVG coordinates
    var L1 = 130, L2 = 110, L3 = 50;    // link 3 runs to the gripper's fingertips
    var j1 = document.getElementById("j1");
    var j2 = document.getElementById("j2");
    var j3 = document.getElementById("j3");
    var angleEls = [1, 2, 3].map(function (n) {
      return { arc: document.getElementById("arc-q" + n), label: document.getElementById("label-q" + n) };
    });
    var ref2 = document.getElementById("ref-q2");
    var ref3 = document.getElementById("ref-q3");
    var target = document.getElementById("target");
    var readout = document.getElementById("readout");

    var DEG = 180 / Math.PI;
    var rest = { x: 205, y: 20 };        // resting fingertip target, base frame (y up)
    var q = [Math.PI / 2, 0, 0];         // start pointing straight up
    var goal = solve(rest.x, rest.y, 1);
    var elbowSign = 1;

    // Fingertip points straight down; solve the 2-link problem for the wrist.
    function solve(x, y, sign) {
      y = Math.max(y, -22);                         // stay above the floor
      var wx = x, wy = y + L3;
      var r = Math.hypot(wx, wy);
      var maxR = L1 + L2 - 0.5, minR = Math.abs(L1 - L2) + 0.5;
      if (r > maxR) { wx *= maxR / r; wy *= maxR / r; r = maxR; }
      if (r < minR) { var s = minR / (r || 1); wx *= s; wy *= s; r = minR; }
      var c2 = (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2);
      c2 = Math.min(1, Math.max(-1, c2));
      var q2 = -sign * Math.acos(c2);
      var q1 = Math.atan2(wy, wx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
      var q3 = -Math.PI / 2 - q1 - q2;
      return [q1, q2, wrap(q3)];
    }
    function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; }

    function render() {
      j1.setAttribute("transform", "translate(" + BASE.x + " " + BASE.y + ") rotate(" + (-q[0] * DEG).toFixed(2) + ")");
      j2.setAttribute("transform", "translate(" + L1 + " 0) rotate(" + (-q[1] * DEG).toFixed(2) + ")");
      j3.setAttribute("transform", "translate(" + L2 + " 0) rotate(" + (-q[2] * DEG).toFixed(2) + ")");

      // Forward kinematics (base frame, y up) for the joint positions.
      var a1 = q[0], a12 = q[0] + q[1];
      var p2 = { x: L1 * Math.cos(a1), y: L1 * Math.sin(a1) };
      var p3 = { x: p2.x + L2 * Math.cos(a12), y: p2.y + L2 * Math.sin(a12) };

      // Dashed extension of the previous link: the zero line for q2 and q3.
      setRef(ref2, p2, a1, 62);
      setRef(ref3, p3, a12, 44);

      // Each arc runs from its zero line to the next link, stopping just short of it
      // (gap ≈ half the link's stroke) so the arrowhead stays visible.
      drawAngle(angleEls[0], { x: 0, y: 0 }, 0, q[0], 46, 8, true); // below x0 is the floor
      drawAngle(angleEls[1], p2, a1, q[1], 36, 8);
      drawAngle(angleEls[2], p3, a12, q[2], 27, 6);

      readout.textContent = "q₁ " + fmt(q[0]) + "   q₂ " + fmt(q[1]) + "   q₃ " + fmt(q[2]);
    }
    // Base frame (y up) to SVG coordinates (y down).
    function sx(p) { return (BASE.x + p.x).toFixed(1); }
    function sy(p) { return (BASE.y - p.y).toFixed(1); }
    function polar(c, ang, r) { return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang) }; }

    function setRef(el, c, ang, len) {
      var e = polar(c, ang, len);
      el.setAttribute("x1", sx(c)); el.setAttribute("y1", sy(c));
      el.setAttribute("x2", sx(e)); el.setAttribute("y2", sy(e));
    }

    function drawAngle(els, c, start, sweep, R, gap, labelPastLink) {
      var trim = gap / R;                       // angle taken off the end of the arc
      var shown = Math.abs(sweep) > trim + 0.15; // too small to draw cleanly: hide it
      els.arc.style.display = shown ? "" : "none";
      els.label.style.display = Math.abs(sweep) > 0.05 ? "" : "none";
      if (shown) {
        var dir = sweep >= 0 ? 1 : -1;
        var end = start + sweep - dir * trim;
        var s = polar(c, start, R), e = polar(c, end, R);
        var large = Math.abs(sweep - dir * trim) > Math.PI ? 1 : 0;
        var flag = dir > 0 ? 0 : 1;              // counter-clockwise on screen for positive angles
        els.arc.setAttribute("d", "M" + sx(s) + " " + sy(s) + " A" + R + " " + R + " 0 " + large + " " + flag + " " + sx(e) + " " + sy(e));
      }
      // Label in the middle of the arc. For small angles there's no room between
      // the zero line and the link, so put it just outside one of them.
      var side = sweep >= 0 ? 1 : -1;
      var labelAng = Math.abs(sweep) > 0.7 ? start + sweep / 2
        : labelPastLink ? start + sweep + side * 0.42
        : start - side * 0.38;
      var l = polar(c, labelAng, R + 14);
      els.label.setAttribute("x", sx(l));
      els.label.setAttribute("y", sy(l));
    }

    function fmt(rad) {
      var d = Math.round(rad * DEG);
      return (d < 0 ? "−" + (-d) : String(d)).padStart(4, " ") + "°";
    }

    var raf = null;
    function step() {
      var moving = false;
      for (var i = 0; i < 3; i++) {
        var diff = wrap(goal[i] - q[i]);
        if (Math.abs(diff) > 0.0015) { q[i] += diff * 0.12; moving = true; }
        else q[i] = goal[i];
      }
      render();
      raf = moving ? requestAnimationFrame(step) : null;
    }
    function setGoal(g) {
      goal = g;
      if (reduceMotion) { q = g.slice(); render(); return; }
      if (!raf) raf = requestAnimationFrame(step);
    }

    function toBase(evt) {
      var pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      return { x: p.x - BASE.x, y: BASE.y - p.y, sx: p.x, sy: p.y };
    }
    function aimAt(evt) {
      var p = toBase(evt);
      // Keep the elbow up: flip the solution when the target crosses the base.
      if (p.x > 25) elbowSign = 1; else if (p.x < -25) elbowSign = -1;
      setGoal(solve(p.x, p.y, elbowSign));
      target.setAttribute("transform", "translate(" + p.sx.toFixed(1) + " " + Math.min(p.sy, BASE.y + 22).toFixed(1) + ")");
      target.setAttribute("opacity", "1");
    }

    svg.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.pointerType === "pen") aimAt(e); });
    svg.addEventListener("pointerdown", aimAt);
    svg.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      target.setAttribute("opacity", "0");
      elbowSign = 1;
      setGoal(solve(rest.x, rest.y, 1));
    });

    render();
    // One load moment: the arm unfolds from upright into its resting pose.
    setTimeout(function () { setGoal(goal); }, reduceMotion ? 0 : 350);
  }

  /* ---------------- Publication filter ---------------- */
  var buttons = document.querySelectorAll(".filter button");
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var firstOnly = btn.dataset.filter === "first";
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      document.querySelectorAll(".year").forEach(function (year) {
        var visible = 0;
        year.querySelectorAll("li").forEach(function (li) {
          var show = !firstOnly || li.hasAttribute("data-first");
          li.hidden = !show;
          if (show) visible++;
        });
        year.hidden = visible === 0;
      });
    });
  });

  /* ---------------- Highlight the section in view ---------------- */
  var navLinks = document.querySelectorAll(".site-header nav a");
  if ("IntersectionObserver" in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          navLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
          byId[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
