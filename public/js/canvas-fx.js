/**
 * MITU — Particle, Ribbon, Dreamy Bokeh, Starlight, Fireworks, Confetti & Balloon Engine
 * Optimized for smooth 60fps mobile & desktop performance with reduced-motion support.
 */
(function (global) {
  'use strict';

  var prefersReduced =
    global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var openingCanvas, ambientCanvas, celebCanvas;
  var openingCtx, ambientCtx, celebCtx;
  var openingActive = true;
  var rafId = null;

  var openingParticles = [];
  var openingRibbons = [];
  var openingOrbs = [];
  var ambientParticles = [];
  var ambientOrbs = [];
  var ambientStars = [];
  var fireworks = [];
  var fireworkSparks = [];
  var confettiPieces = [];

  var CELEBRATION_PALETTE = ['#ffb8df', '#ff82c4', '#f6e29b', '#d9b24c', '#ffdcf0', '#d8a6ff'];

  var lastWinW = 0;
  var lastWinH = 0;
  var resizeTimer = null;
  var pinkOrbSprite = null;
  var goldOrbSprite = null;

  function buildOrbSprite(rgb) {
    var size = 128;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var cx = c.getContext('2d');
    if (!cx) return c;
    var half = size / 2;
    var grad = cx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(' + rgb + ', 1)');
    grad.addColorStop(0.45, 'rgba(' + rgb + ', 0.45)');
    grad.addColorStop(1, 'rgba(' + rgb + ', 0)');
    cx.fillStyle = grad;
    cx.beginPath();
    cx.arc(half, half, half, 0, Math.PI * 2);
    cx.fill();
    return c;
  }

  function ensureOrbSprites() {
    if (!pinkOrbSprite) pinkOrbSprite = buildOrbSprite('255, 122, 194');
    if (!goldOrbSprite) goldOrbSprite = buildOrbSprite('246, 218, 148');
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function resizeCanvas(canvas) {
    if (!canvas) return;
    var w = global.innerWidth;
    var h = global.innerHeight;
    var rawDpr = global.devicePixelRatio || 1;
    var dpr = w * h > 1300000 ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    var ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedOpeningScene() {
    openingParticles = [];
    openingRibbons = [];
    openingOrbs = [];
    var w = global.innerWidth;
    var h = global.innerHeight;
    var pCount = w < 640 ? 58 : 110;
    var rCount = w < 640 ? 24 : 42;
    var orbCount = w < 640 ? 8 : 15;

    for (var o = 0; o < orbCount; o++) {
      openingOrbs.push({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(26, 72),
        vx: rand(-0.2, 0.2),
        vy: rand(-0.25, 0.15),
        hue: o % 2 === 0 ? '255, 125, 195' : '246, 210, 145',
        alpha: rand(0.08, 0.2),
        phase: rand(0, Math.PI * 2)
      });
    }

    for (var i = 0; i < pCount; i++) {
      openingParticles.push({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(1.2, 3.6),
        vx: rand(-0.25, 0.25),
        vy: rand(-0.55, -0.14),
        alpha: rand(0.3, 0.95),
        pulse: rand(0, Math.PI * 2),
        isPink: i % 2 === 0
      });
    }

    for (var j = 0; j < rCount; j++) {
      openingRibbons.push({
        x: rand(0, w),
        y: rand(-h, h),
        w: rand(6, 13),
        h: rand(14, 30),
        vy: rand(1.15, 2.7),
        vx: rand(-0.45, 0.45),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.045, 0.045),
        wave: rand(0, Math.PI * 2),
        color: CELEBRATION_PALETTE[j % CELEBRATION_PALETTE.length],
        isRibbon: j % 2 === 0
      });
    }
  }

  function seedAmbientScene() {
    ambientParticles = [];
    ambientOrbs = [];
    ambientStars = [];
    var w = global.innerWidth;
    var h = global.innerHeight;
    var count = w < 640 ? 40 : 75;
    var orbCount = w < 640 ? 6 : 12;
    var starCount = w < 640 ? 12 : 24;

    for (var o = 0; o < orbCount; o++) {
      ambientOrbs.push({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(30, 82),
        vx: rand(-0.14, 0.14),
        vy: rand(-0.18, 0.12),
        alpha: rand(0.06, 0.15),
        phase: rand(0, Math.PI * 2),
        isPink: o % 3 !== 0
      });
    }

    for (var i = 0; i < count; i++) {
      ambientParticles.push({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(1, 2.8),
        vy: rand(-0.35, -0.08),
        vx: rand(-0.18, 0.18),
        alpha: rand(0.2, 0.65),
        pulse: rand(0, Math.PI * 2),
        isPink: i % 2 === 0
      });
    }

    for (var s = 0; s < starCount; s++) {
      ambientStars.push({
        x: rand(0, w),
        y: rand(0, h),
        size: rand(3, 7),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.025, 0.055),
        vy: rand(-0.16, -0.04)
      });
    }
  }

  function drawFourPointStar(ctx, x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffe5f3';
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(0, 0, size, 0);
    ctx.quadraticCurveTo(0, 0, 0, size);
    ctx.quadraticCurveTo(0, 0, -size, 0);
    ctx.quadraticCurveTo(0, 0, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawOpeningFrame() {
    if (!openingActive || !openingCtx) return;
    var w = global.innerWidth;
    var h = global.innerHeight;
    openingCtx.clearRect(0, 0, w, h);

    ensureOrbSprites();

    // Dreamy glowing pink & gold bokeh orbs (cached sprite draw, zero flicker)
    for (var o = 0; o < openingOrbs.length; o++) {
      var orb = openingOrbs[o];
      orb.x += orb.vx;
      orb.y += orb.vy;
      orb.phase += 0.015;
      if (orb.x < -orb.r) orb.x = w + orb.r;
      if (orb.x > w + orb.r) orb.x = -orb.r;
      if (orb.y < -orb.r) orb.y = h + orb.r;
      if (orb.y > h + orb.r) orb.y = -orb.r;

      var a = orb.alpha * (0.7 + 0.3 * Math.sin(orb.phase));
      var sprite = orb.hue.indexOf('255') === 0 ? pinkOrbSprite : goldOrbSprite;
      openingCtx.globalAlpha = a;
      openingCtx.drawImage(sprite, orb.x - orb.r, orb.y - orb.r, orb.r * 2, orb.r * 2);
    }
    openingCtx.globalAlpha = 1;

    // Pink & golden glowing dust (fast two-pass glow halo without shadowBlur stall)
    for (var i = 0; i < openingParticles.length; i++) {
      var p = openingParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.035;
      if (p.y < -10) p.y = h + 10;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;

      var glowAlpha = p.alpha * (0.6 + 0.4 * Math.sin(p.pulse));
      openingCtx.beginPath();
      openingCtx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
      openingCtx.fillStyle = p.isPink
        ? 'rgba(255, 130, 196, ' + (glowAlpha * 0.24).toFixed(3) + ')'
        : 'rgba(246, 226, 155, ' + (glowAlpha * 0.22).toFixed(3) + ')';
      openingCtx.fill();

      openingCtx.beginPath();
      openingCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      openingCtx.fillStyle = p.isPink
        ? 'rgba(255, 175, 220, ' + glowAlpha.toFixed(3) + ')'
        : 'rgba(246, 226, 155, ' + glowAlpha.toFixed(3) + ')';
      openingCtx.fill();
    }

    // Falling golden & rose ribbons & confetti
    for (var j = 0; j < openingRibbons.length; j++) {
      var r = openingRibbons[j];
      r.wave += 0.045;
      r.x += r.vx + Math.sin(r.wave) * 0.52;
      r.y += r.vy;
      r.rot += r.vRot;
      if (r.y > h + 40) {
        r.y = -30;
        r.x = rand(0, w);
      }

      openingCtx.save();
      openingCtx.translate(r.x, r.y);
      openingCtx.rotate(r.rot);
      openingCtx.fillStyle = r.color;
      openingCtx.globalAlpha = 0.85;
      if (r.isRibbon) {
        openingCtx.beginPath();
        openingCtx.moveTo(-r.w / 2, -r.h / 2);
        openingCtx.quadraticCurveTo(r.w * 0.8, 0, -r.w / 2, r.h / 2);
        openingCtx.lineTo(r.w / 2, r.h / 2);
        openingCtx.quadraticCurveTo(r.w * 1.4, 0, r.w / 2, -r.h / 2);
        openingCtx.closePath();
        openingCtx.fill();
      } else {
        openingCtx.fillRect(-r.w / 2, -r.h / 4, r.w, r.h / 2);
      }
      openingCtx.restore();
    }
  }

  function drawAmbientFrame() {
    if (!ambientCtx) return;
    var w = global.innerWidth;
    var h = global.innerHeight;
    ambientCtx.clearRect(0, 0, w, h);

    ensureOrbSprites();

    // Soft dreamy bokeh orbs (cached sprite draw)
    for (var o = 0; o < ambientOrbs.length; o++) {
      var orb = ambientOrbs[o];
      orb.x += orb.vx;
      orb.y += orb.vy;
      orb.phase += 0.012;
      if (orb.x < -orb.r) orb.x = w + orb.r;
      if (orb.x > w + orb.r) orb.x = -orb.r;
      if (orb.y < -orb.r) orb.y = h + orb.r;
      if (orb.y > h + orb.r) orb.y = -orb.r;

      var oa = orb.alpha * (0.65 + 0.35 * Math.sin(orb.phase));
      var sprite = orb.isPink ? pinkOrbSprite : goldOrbSprite;
      ambientCtx.globalAlpha = oa;
      ambientCtx.drawImage(sprite, orb.x - orb.r, orb.y - orb.r, orb.r * 2, orb.r * 2);
    }
    ambientCtx.globalAlpha = 1;

    // Floating pink & gold fireflies
    for (var i = 0; i < ambientParticles.length; i++) {
      var p = ambientParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.03;
      if (p.y < -10) p.y = h + 10;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;

      var pa = p.alpha * (0.55 + 0.45 * Math.sin(p.pulse));
      ambientCtx.beginPath();
      ambientCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ambientCtx.fillStyle = p.isPink
        ? 'rgba(255, 178, 222, ' + pa.toFixed(3) + ')'
        : 'rgba(246, 226, 155, ' + pa.toFixed(3) + ')';
      ambientCtx.fill();
    }

    // Twinkling four-point stars
    for (var s = 0; s < ambientStars.length; s++) {
      var st = ambientStars[s];
      st.phase += st.speed;
      st.y += st.vy;
      if (st.y < -12) {
        st.y = h + 12;
        st.x = rand(0, w);
      }
      var sa = Math.max(0, Math.sin(st.phase)) * 0.72;
      if (sa > 0.05) {
        drawFourPointStar(ambientCtx, st.x, st.y, st.size, sa);
      }
    }
  }

  function createBurst(x, y) {
    var count = 56;
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
      var speed = rand(1.6, 6.2);
      fireworkSparks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: rand(0.012, 0.022),
        radius: rand(1.7, 3.4),
        color: CELEBRATION_PALETTE[i % CELEBRATION_PALETTE.length]
      });
    }
  }

  var celebCanvasDirty = false;

  function drawCelebrationFrame() {
    if (!celebCtx) return;
    var hasActive =
      fireworks.length > 0 ||
      fireworkSparks.length > 0 ||
      confettiPieces.length > 0 ||
      scrollSparkles.length > 0;
    if (!hasActive && !celebCanvasDirty) return;

    var w = global.innerWidth;
    var h = global.innerHeight;
    celebCtx.clearRect(0, 0, w, h);
    celebCanvasDirty = hasActive;
    if (!hasActive) return;

    // Rising firework rockets
    for (var i = fireworks.length - 1; i >= 0; i--) {
      var fw = fireworks[i];
      fw.x += fw.vx;
      fw.y += fw.vy;
      fw.vy += 0.09;

      celebCtx.beginPath();
      celebCtx.arc(fw.x, fw.y, 2.8, 0, Math.PI * 2);
      celebCtx.fillStyle = '#ffb8df';
      celebCtx.fill();

      if (fw.vy >= -0.8 || fw.y <= fw.targetY) {
        createBurst(fw.x, fw.y);
        fireworks.splice(i, 1);
      }
    }

    // Explosion sparks
    for (var j = fireworkSparks.length - 1; j >= 0; j--) {
      var sp = fireworkSparks[j];
      sp.vx *= 0.98;
      sp.vy *= 0.98;
      sp.vy += 0.05;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= sp.decay;

      if (sp.alpha <= 0) {
        fireworkSparks.splice(j, 1);
        continue;
      }

      celebCtx.globalAlpha = sp.alpha;
      celebCtx.beginPath();
      celebCtx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      celebCtx.fillStyle = sp.color;
      celebCtx.fill();
    }
    celebCtx.globalAlpha = 1;

    // Celebration confetti
    for (var k = confettiPieces.length - 1; k >= 0; k--) {
      var c = confettiPieces[k];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.06;
      c.vx *= 0.99;
      c.rot += c.vRot;

      if (c.y > h + 30) {
        confettiPieces.splice(k, 1);
        continue;
      }

      celebCtx.save();
      celebCtx.translate(c.x, c.y);
      celebCtx.rotate(c.rot);
      celebCtx.fillStyle = c.color;
      celebCtx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      celebCtx.restore();
    }
  }

  function loop() {
    drawOpeningFrame();
    drawAmbientFrame();
    drawCelebrationFrame();
    rafId = global.requestAnimationFrame(loop);
  }

  function launchFireworks(salvos) {
    if (prefersReduced) return;
    var total = salvos || 5;
    var w = global.innerWidth;
    var h = global.innerHeight;
    for (var i = 0; i < total; i++) {
      (function (idx) {
        setTimeout(function () {
          fireworks.push({
            x: rand(w * 0.18, w * 0.82),
            y: h + 10,
            targetY: rand(h * 0.16, h * 0.44),
            vx: rand(-1.1, 1.1),
            vy: rand(-11.5, -8.5)
          });
        }, idx * 260);
      })(i);
    }
  }

  function burstConfetti(count) {
    if (prefersReduced) return;
    var total = count || 90;
    var w = global.innerWidth;
    for (var i = 0; i < total; i++) {
      confettiPieces.push({
        x: rand(w * 0.1, w * 0.9),
        y: rand(-40, 60),
        vx: rand(-3.6, 3.6),
        vy: rand(1.4, 5.2),
        size: rand(7, 13),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.12, 0.12),
        color: CELEBRATION_PALETTE[i % CELEBRATION_PALETTE.length]
      });
    }
  }

  function releaseBalloons(count) {
    if (prefersReduced) return;
    var stage = document.getElementById('balloon-stage');
    if (!stage) return;
    var total = count || 12;
    var colors = [
      'radial-gradient(circle at 30% 30%, #ffe6f2, #ff7ec2 65%, #b23779)',
      'radial-gradient(circle at 30% 30%, #fff4cb, #d9b24c 65%, #8f6916)',
      'radial-gradient(circle at 30% 30%, #ecc7ff, #8b36a8 65%, #47145c)',
      'radial-gradient(circle at 30% 30%, #ffffff, #ffdff0 68%, #d49bb8)'
    ];
    for (var i = 0; i < total; i++) {
      var b = document.createElement('div');
      b.className = 'floating-balloon';
      b.style.left = rand(6, 92) + '%';
      b.style.background = colors[i % colors.length];
      b.style.animationDuration = rand(7.2, 11.2).toFixed(2) + 's';
      b.style.animationDelay = rand(0, 1.8).toFixed(2) + 's';
      stage.appendChild(b);
      setTimeout(
        (function (node) {
          return function () {
            if (node.parentNode) node.parentNode.removeChild(node);
          };
        })(b),
        13500
      );
    }
  }

  function spawnFriendshipHearts(count) {
    if (prefersReduced) return;
    var stage = document.getElementById('floating-hearts-stage');
    if (!stage) return;
    var total = count || 8;
    for (var i = 0; i < total; i++) {
      var heart = document.createElement('i');
      heart.className = 'fa-solid fa-heart floating-heart';
      heart.style.left = rand(8, 92) + '%';
      heart.style.fontSize = rand(13, 22).toFixed(0) + 'px';
      heart.style.color = i % 2 === 0 ? '#ffb8df' : '#f6e29b';
      heart.style.animationDuration = rand(6.2, 9.8).toFixed(2) + 's';
      heart.style.animationDelay = rand(0, 2).toFixed(2) + 's';
      stage.appendChild(heart);
      setTimeout(
        (function (node) {
          return function () {
            if (node.parentNode) node.parentNode.removeChild(node);
          };
        })(heart),
        12500
      );
    }
  }

  var scrollSparkles = [];

  function emitScrollSparkle(count) {
    if (prefersReduced) return;
    var total = count || 5;
    var w = global.innerWidth;
    var h = global.innerHeight;
    for (var i = 0; i < total; i++) {
      scrollSparkles.push({
        x: rand(w * 0.08, w * 0.92),
        y: rand(h * 0.15, h * 0.85),
        size: rand(3.5, 7.5),
        vx: rand(-0.6, 0.6),
        vy: rand(-1.4, -0.35),
        alpha: rand(0.65, 1),
        decay: rand(0.018, 0.032),
        isPink: i % 2 === 0
      });
    }
  }

  function drawScrollSparkles() {
    if (!celebCtx || !scrollSparkles.length) return;
    for (var i = scrollSparkles.length - 1; i >= 0; i--) {
      var sp = scrollSparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= sp.decay;
      if (sp.alpha <= 0) {
        scrollSparkles.splice(i, 1);
        continue;
      }
      celebCtx.save();
      celebCtx.translate(sp.x, sp.y);
      celebCtx.globalAlpha = sp.alpha;
      celebCtx.fillStyle = sp.isPink ? '#ffb8df' : '#f6e29b';
      celebCtx.beginPath();
      celebCtx.moveTo(0, -sp.size);
      celebCtx.quadraticCurveTo(0, 0, sp.size, 0);
      celebCtx.quadraticCurveTo(0, 0, 0, sp.size);
      celebCtx.quadraticCurveTo(0, 0, -sp.size, 0);
      celebCtx.quadraticCurveTo(0, 0, 0, -sp.size);
      celebCtx.closePath();
      celebCtx.fill();
      celebCtx.restore();
    }
  }

  var origLoop = loop;
  loop = function () {
    drawOpeningFrame();
    drawAmbientFrame();
    drawCelebrationFrame();
    drawScrollSparkles();
    rafId = global.requestAnimationFrame(loop);
  };

  global.MituFX = {
    init: function () {
      openingCanvas = document.getElementById('opening-canvas');
      ambientCanvas = document.getElementById('ambient-canvas');
      celebCanvas = document.getElementById('celebration-canvas');

      openingCtx = openingCanvas ? openingCanvas.getContext('2d') : null;
      ambientCtx = ambientCanvas ? ambientCanvas.getContext('2d') : null;
      celebCtx = celebCanvas ? celebCanvas.getContext('2d') : null;

      function applyResize() {
        var nw = global.innerWidth;
        var nh = global.innerHeight;
        if (Math.abs(nw - lastWinW) < 2 && Math.abs(nh - lastWinH) < 2) return;
        lastWinW = nw;
        lastWinH = nh;

        resizeCanvas(openingCanvas);
        resizeCanvas(ambientCanvas);
        resizeCanvas(celebCanvas);
        seedOpeningScene();
        seedAmbientScene();
        drawOpeningFrame();
        drawAmbientFrame();
      }

      applyResize();
      global.addEventListener('resize', function () {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(applyResize, 120);
      });

      if (!prefersReduced && !rafId) {
        loop();
      }
    },
    setOpeningActive: function (active) {
      openingActive = !!active;
      if (!openingActive && openingCtx) {
        openingCtx.clearRect(0, 0, global.innerWidth, global.innerHeight);
      }
    },
    launchFireworks: launchFireworks,
    burstConfetti: burstConfetti,
    releaseBalloons: releaseBalloons,
    spawnFriendshipHearts: spawnFriendshipHearts,
    emitScrollSparkle: emitScrollSparkle
  };
})(window);
