/**
 * MITU — Interactive Scratch-to-Reveal Secret Date Card
 * Supports smooth finger rubbing on mobile and mouse scratching on desktop,
 * prevents page scrolling while scratching, emits emoji sparkles, and reveals 8 DECEMBER 2026.
 */
(function (global) {
  'use strict';

  var REVEAL_THRESHOLD = 0.42;
  var SCRATCH_EMOJIS = ['✨', '💖', '🌸', '🎉', '⭐'];

  var calendarEl, wrapperEl, canvasEl, ctx, sparkLayerEl, tapBtn, proceedBtn, hintTextEl, progressTextEl;
  var isScratching = false;
  var isRevealed = false;
  var lastX = 0;
  var lastY = 0;
  var lastSparkAt = 0;
  var checkCounter = 0;
  var lastFoilW = 0;
  var lastFoilH = 0;
  var onRevealCallback = null;

  function drawScratchFoil() {
    if (!canvasEl || !wrapperEl) return;
    var rect = wrapperEl.getBoundingClientRect();
    var hasLayout = rect.width > 20 && rect.height > 20;
    var w = hasLayout ? Math.round(rect.width) : 338;
    var h = hasLayout ? Math.round(rect.height) : 255;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);

    lastFoilW = hasLayout ? w : 0;
    lastFoilH = hasLayout ? h : 0;

    canvasEl.width = w * dpr;
    canvasEl.height = h * dpr;
    ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Metallic rose-gold & champagne shimmer foil
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#5a1e52');
    grad.addColorStop(0.28, '#b96499');
    grad.addColorStop(0.5, '#f6e29b');
    grad.addColorStop(0.72, '#d882b4');
    grad.addColorStop(1, '#4b1745');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle shimmer diagonal stripes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    for (var x = -h; x < w + h; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.65, h);
      ctx.stroke();
    }

    // Inner dashed gold border
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.52)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.setLineDash([]);

    // Decorative foil stars
    ctx.fillStyle = 'rgba(255, 248, 232, 0.65)';
    var dots = [
      [0.16, 0.22],
      [0.84, 0.2],
      [0.2, 0.8],
      [0.82, 0.78],
      [0.5, 0.16]
    ];
    dots.forEach(function (pt) {
      ctx.beginPath();
      ctx.arc(w * pt[0], h * pt[1], 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Prompt text & emoji flair painted onto the scratch foil
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '28px sans-serif';
    ctx.fillText('✨ 🎁 ✨', w / 2, h * 0.34);

    ctx.fillStyle = '#240922';
    ctx.font = '700 24px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Rub / Scratch Here', w / 2, h * 0.52);

    ctx.fillStyle = 'rgba(36, 9, 34, 0.85)';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Gently rub with finger or mouse to reveal', w / 2, h * 0.66);
  }

  function spawnSparkEmoji(x, y) {
    if (!sparkLayerEl) return;
    var now = Date.now();
    if (now - lastSparkAt < 55) return;
    lastSparkAt = now;

    var el = document.createElement('span');
    el.className = 'scratch-spark';
    el.textContent = SCRATCH_EMOJIS[Math.floor(Math.random() * SCRATCH_EMOJIS.length)];
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    sparkLayerEl.appendChild(el);

    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 720);
  }

  function getClearedRatio() {
    if (!ctx || !canvasEl) return 0;
    var w = canvasEl.width;
    var h = canvasEl.height;
    if (!w || !h) return 0;

    try {
      var data = ctx.getImageData(0, 0, w, h).data;
      var totalSamples = 0;
      var clearedSamples = 0;
      // Sample every 16th pixel for fast mobile performance
      for (var i = 3; i < data.length; i += 64) {
        totalSamples++;
        if (data[i] < 128) clearedSamples++;
      }
      return totalSamples ? clearedSamples / totalSamples : 0;
    } catch (e) {
      return 0;
    }
  }

  function scratchLine(x1, y1, x2, y2) {
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    spawnSparkEmoji(x2, y2);

    checkCounter++;
    if (checkCounter % 6 === 0) {
      var ratio = getClearedRatio();
      var pct = Math.min(100, Math.round((ratio / REVEAL_THRESHOLD) * 100));
      if (progressTextEl && !isRevealed) {
        progressTextEl.textContent =
          pct >= 75 ? 'Almost there... keep rubbing! ✨' : 'Revealing magic: ' + pct + '%';
      }
      if (ratio >= REVEAL_THRESHOLD) {
        completeReveal();
      }
    }
  }

  function getLocalCoords(e) {
    var rect = canvasEl.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function completeReveal() {
    if (isRevealed) return;
    isRevealed = true;
    isScratching = false;

    if (calendarEl) calendarEl.classList.add('is-revealed');
    if (hintTextEl) hintTextEl.textContent = 'The golden birthday date is revealed! 🎉';
    if (progressTextEl) progressTextEl.textContent = '8 December 2026 Unlocked! 💖';
    if (tapBtn) tapBtn.classList.add('is-hidden');
    if (proceedBtn) proceedBtn.classList.remove('is-hidden');

    if (typeof onRevealCallback === 'function') {
      onRevealCallback();
    }
  }

  function onPointerDown(e) {
    if (isRevealed || !canvasEl) return;
    if (e.cancelable) e.preventDefault();
    isScratching = true;
    var pt = getLocalCoords(e);
    lastX = pt.x;
    lastY = pt.y;
    scratchLine(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1);

    if (canvasEl.setPointerCapture && e.pointerId !== undefined) {
      try {
        canvasEl.setPointerCapture(e.pointerId);
      } catch (err) {
        // ignore if unsupported
      }
    }
  }

  function onPointerMove(e) {
    if (!isScratching || isRevealed) return;
    if (e.cancelable) e.preventDefault();
    var pt = getLocalCoords(e);
    scratchLine(lastX, lastY, pt.x, pt.y);
    lastX = pt.x;
    lastY = pt.y;
  }

  function onPointerUp() {
    if (!isScratching) return;
    isScratching = false;
    if (!isRevealed && getClearedRatio() >= REVEAL_THRESHOLD) {
      completeReveal();
    }
  }

  function parseDateParts(dateString) {
    var clean = String(dateString || '8 December 2026').trim();
    var parts = clean.split(/\s+/);
    var day = parts[0] || '8';
    var month = (parts[1] || 'DECEMBER').toUpperCase();
    var year = parts[2] || '2026';
    return {
      day: day,
      monthYear: month + ' ' + year,
      year: year,
      full: clean.toUpperCase()
    };
  }

  global.MituCalendar = {
    init: function (dateString, onReveal) {
      onRevealCallback = onReveal;
      calendarEl = document.getElementById('hanging-calendar');
      wrapperEl = document.getElementById('calendar-leaves-wrapper');
      canvasEl = document.getElementById('secret-scratch-canvas');
      sparkLayerEl = document.getElementById('scratch-spark-layer');
      tapBtn = document.getElementById('calendar-tap-btn');
      proceedBtn = document.getElementById('calendar-proceed-btn');
      hintTextEl = document.getElementById('calendar-hint-text');
      progressTextEl = document.getElementById('scratch-progress-text');

      this.setDate(dateString);
      drawScratchFoil();

      // Re-draw foil cleanly once fonts settle or on resize if unrevealed
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          if (!isRevealed) drawScratchFoil();
        });
      }

      if (canvasEl && !canvasEl.dataset.bound) {
        canvasEl.dataset.bound = '1';
        canvasEl.addEventListener('pointerdown', onPointerDown);
        canvasEl.addEventListener('pointermove', onPointerMove, { passive: false });
        canvasEl.addEventListener('pointerup', onPointerUp);
        canvasEl.addEventListener('pointercancel', onPointerUp);
        canvasEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            completeReveal();
          }
        });
      }

      if (tapBtn && !tapBtn.dataset.bound) {
        tapBtn.dataset.bound = '1';
        tapBtn.addEventListener('click', completeReveal);
      }

      if (proceedBtn && !proceedBtn.dataset.bound) {
        proceedBtn.dataset.bound = '1';
        proceedBtn.addEventListener('click', function () {
          var target = document.getElementById('celebration-section');
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }

      if (!global.__mituScratchResizeBound) {
        global.__mituScratchResizeBound = true;
        global.addEventListener('resize', function () {
          if (isRevealed || !wrapperEl) return;
          var rect = wrapperEl.getBoundingClientRect();
          if (rect.width <= 20 || rect.height <= 20) return;
          var w = Math.round(rect.width);
          var h = Math.round(rect.height);
          if (lastFoilW === 0 || Math.abs(w - lastFoilW) > 4 || Math.abs(h - lastFoilH) > 4) {
            drawScratchFoil();
          }
        });
      }
    },

    refreshFoil: function () {
      if (isRevealed || !wrapperEl) return;
      var rect = wrapperEl.getBoundingClientRect();
      if (rect.width <= 20 || rect.height <= 20) return;
      var w = Math.round(rect.width);
      var h = Math.round(rect.height);
      if (lastFoilW === 0 || Math.abs(w - lastFoilW) > 2 || Math.abs(h - lastFoilH) > 2) {
        drawScratchFoil();
      }
    },

    setDate: function (dateString) {
      var parsed = parseDateParts(dateString);
      var monthEl = document.getElementById('calendar-month-display');
      var dayEl = document.getElementById('calendar-day-display');
      var fullEl = document.getElementById('calendar-full-date-display');
      var yearBadge = document.getElementById('calendar-year-badge');

      if (monthEl) monthEl.textContent = parsed.monthYear;
      if (dayEl) dayEl.textContent = parsed.day;
      if (fullEl) fullEl.textContent = parsed.full;
      if (yearBadge) yearBadge.textContent = parsed.year + ' EDITION';
    },

    reset: function () {
      isRevealed = false;
      isScratching = false;
      checkCounter = 0;
      if (calendarEl) calendarEl.classList.remove('is-revealed');
      if (hintTextEl) {
        hintTextEl.textContent = 'Rub or Scratch the Golden Foil to Discover Something Special ✨';
      }
      if (progressTextEl) progressTextEl.textContent = 'Swipe across the gold foil to reveal';
      if (tapBtn) tapBtn.classList.remove('is-hidden');
      if (proceedBtn) proceedBtn.classList.add('is-hidden');
      drawScratchFoil();
    }
  };

  /* ========================================================================
     SECRET SCRATCH-TO-REVEAL PHOTO CARDS ENGINE
     ======================================================================== */
  var scratchCardControllers = [];

  function escapeCardText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function paintPhotoFoil(canvas, frameEl, cardNumber) {
    if (!canvas || !frameEl) return null;
    var rect = frameEl.getBoundingClientRect();
    var hasLayout = rect.width > 20 && rect.height > 20;
    var w = hasLayout ? Math.round(rect.width) : 260;
    var h = hasLayout ? Math.round(rect.height) : 325;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);

    canvas.dataset.foilW = hasLayout ? String(w) : '0';
    canvas.dataset.foilH = hasLayout ? String(h) : '0';
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    var c = canvas.getContext('2d');
    if (!c) return null;

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'source-over';

    var grad = c.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#4f1847');
    grad.addColorStop(0.28, '#ba669b');
    grad.addColorStop(0.5, '#f6e29b');
    grad.addColorStop(0.74, '#da86b6');
    grad.addColorStop(1, '#471540');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);

    c.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    c.lineWidth = 1.4;
    for (var x = -h; x < w + h; x += 22) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + h * 0.65, h);
      c.stroke();
    }

    c.strokeStyle = 'rgba(255, 240, 210, 0.52)';
    c.lineWidth = 1.4;
    c.setLineDash([5, 5]);
    c.strokeRect(10, 10, w - 20, h - 20);
    c.setLineDash([]);

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '26px sans-serif';
    c.fillText('🎁 ✨ 💖', w / 2, h * 0.36);

    c.fillStyle = '#240922';
    c.font = '700 20px "Cormorant Garamond", Georgia, serif';
    var numLabel = cardNumber < 10 ? '0' + cardNumber : String(cardNumber);
    c.fillText('Secret Photo ' + numLabel, w / 2, h * 0.52);

    c.fillStyle = 'rgba(36, 9, 34, 0.86)';
    c.font = '600 12px "Plus Jakarta Sans", sans-serif';
    c.fillText('Scratch / Rub to Reveal', w / 2, h * 0.64);

    return c;
  }

  function spawnCardSpark(layerEl, x, y) {
    if (!layerEl) return;
    var el = document.createElement('span');
    el.className = 'scratch-spark';
    el.textContent = SCRATCH_EMOJIS[Math.floor(Math.random() * SCRATCH_EMOJIS.length)];
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    layerEl.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 720);
  }

  function bindScratchCard(cardEl, item, index, onReveal, onOpenLightbox) {
    var frameEl = cardEl.querySelector('.scratch-photo-frame');
    var imgEl = cardEl.querySelector('.scratch-photo-img');
    var canvas = cardEl.querySelector('.scratch-photo-canvas');
    var sparkLayer = cardEl.querySelector('.scratch-spark-layer');
    var hintEl = cardEl.querySelector('.scratch-photo-hint');
    var btnEl = cardEl.querySelector('.scratch-photo-reveal-btn');

    var state = {
      revealed: false,
      scratching: false,
      lastX: 0,
      lastY: 0,
      lastSparkAt: 0,
      checks: 0,
      ctx: paintPhotoFoil(canvas, frameEl, index + 1)
    };

    function measureCleared() {
      if (!state.ctx || !canvas || !canvas.width || !canvas.height) return 0;
      try {
        var data = state.ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        var total = 0;
        var cleared = 0;
        for (var i = 3; i < data.length; i += 64) {
          total++;
          if (data[i] < 128) cleared++;
        }
        return total ? cleared / total : 0;
      } catch (e) {
        return 0;
      }
    }

    function revealCard() {
      if (state.revealed) return;
      state.revealed = true;
      state.scratching = false;
      cardEl.classList.add('is-revealed');
      if (hintEl) hintEl.textContent = 'Revealed! Tap photo to zoom 💖';
      if (btnEl) btnEl.classList.add('is-hidden');
      if (typeof onReveal === 'function') onReveal(item);
    }

    function scratchStroke(x1, y1, x2, y2) {
      if (!state.ctx) return;
      state.ctx.globalCompositeOperation = 'destination-out';
      state.ctx.lineCap = 'round';
      state.ctx.lineJoin = 'round';
      state.ctx.lineWidth = 42;
      state.ctx.beginPath();
      state.ctx.moveTo(x1, y1);
      state.ctx.lineTo(x2, y2);
      state.ctx.stroke();

      var now = Date.now();
      if (now - state.lastSparkAt >= 65) {
        state.lastSparkAt = now;
        spawnCardSpark(sparkLayer, x2, y2);
      }

      state.checks++;
      if (state.checks % 6 === 0) {
        var ratio = measureCleared();
        var pct = Math.min(100, Math.round((ratio / 0.38) * 100));
        if (hintEl && !state.revealed) {
          hintEl.textContent = pct >= 70 ? 'Almost uncovered! ✨' : 'Uncovering: ' + pct + '%';
        }
        if (ratio >= 0.38) revealCard();
      }
    }

    function coords(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (state.revealed) return;
      if (e.cancelable) e.preventDefault();
      state.scratching = true;
      var pt = coords(e);
      state.lastX = pt.x;
      state.lastY = pt.y;
      scratchStroke(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1);
      if (canvas.setPointerCapture && e.pointerId !== undefined) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (err) {
          // ignore
        }
      }
    });

    canvas.addEventListener(
      'pointermove',
      function (e) {
        if (!state.scratching || state.revealed) return;
        if (e.cancelable) e.preventDefault();
        var pt = coords(e);
        scratchStroke(state.lastX, state.lastY, pt.x, pt.y);
        state.lastX = pt.x;
        state.lastY = pt.y;
      },
      { passive: false }
    );

    function endScratch() {
      if (!state.scratching) return;
      state.scratching = false;
      if (!state.revealed && measureCleared() >= 0.38) {
        revealCard();
      }
    }

    canvas.addEventListener('pointerup', endScratch);
    canvas.addEventListener('pointercancel', endScratch);
    canvas.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        revealCard();
      }
    });

    if (btnEl) {
      btnEl.addEventListener('click', revealCard);
    }

    if (imgEl && typeof onOpenLightbox === 'function') {
      imgEl.addEventListener('click', function () {
        if (state.revealed) onOpenLightbox(item);
      });
    }

    return {
      refreshFoil: function (force) {
        if (state.revealed || !frameEl) return;
        var rect = frameEl.getBoundingClientRect();
        if (rect.width <= 20 || rect.height <= 20) return;
        var prevW = Number(canvas.dataset.foilW || 0);
        var w = Math.round(rect.width);
        if (force || prevW === 0 || Math.abs(w - prevW) > 4) {
          state.ctx = paintPhotoFoil(canvas, frameEl, index + 1);
        }
      },
      reset: function () {
        state.revealed = false;
        state.scratching = false;
        state.checks = 0;
        cardEl.classList.remove('is-revealed');
        if (hintEl) hintEl.textContent = 'Rub foil to reveal ✨';
        if (btnEl) btnEl.classList.remove('is-hidden');
        state.ctx = paintPhotoFoil(canvas, frameEl, index + 1);
      }
    };
  }

  global.MituScratchPhotos = {
    render: function (items, onReveal, onOpenLightbox) {
      var grid = document.getElementById('scratch-photos-grid');
      var block = document.getElementById('scratch-photos-block');
      if (!grid) return;

      grid.innerHTML = '';
      scratchCardControllers = [];

      var list = Array.isArray(items) ? items : [];
      if (block) block.classList.toggle('is-hidden', list.length === 0);
      if (!list.length) return;

      list.forEach(function (item, idx) {
        var card = document.createElement('article');
        card.className = 'scratch-photo-card';
        card.innerHTML =
          '<div class="scratch-photo-frame">' +
          '<img class="scratch-photo-img" src="' +
          escapeCardText(item.src) +
          '" alt="' +
          escapeCardText(item.title || 'Secret Photo') +
          '" loading="lazy" referrerpolicy="no-referrer" />' +
          '<div class="scratch-photo-overlay">' +
          '<span class="scratch-photo-emoji" aria-hidden="true">🎂 ✨ 💖</span>' +
          '<h4>' +
          escapeCardText(item.title || 'Secret Surprise') +
          '</h4>' +
          '<p>' +
          escapeCardText(item.caption || '') +
          '</p>' +
          '</div>' +
          '<canvas class="scratch-canvas scratch-photo-canvas" tabindex="0" role="button" aria-label="Scratch to reveal ' +
          escapeCardText(item.title || 'secret photo') +
          '"></canvas>' +
          '<div class="scratch-spark-layer" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="scratch-photo-foot">' +
          '<span class="scratch-photo-hint">Rub foil to reveal ✨</span>' +
          '<button type="button" class="btn-outline-gold btn-sm scratch-photo-reveal-btn">Reveal</button>' +
          '</div>';

        grid.appendChild(card);
        scratchCardControllers.push(bindScratchCard(card, item, idx, onReveal, onOpenLightbox));
      });

      if (!global.__mituScratchPhotosResizeBound) {
        global.__mituScratchPhotosResizeBound = true;
        global.addEventListener('resize', function () {
          scratchCardControllers.forEach(function (ctrl) {
            ctrl.refreshFoil(false);
          });
        });
      }
    },

    refreshFoils: function () {
      scratchCardControllers.forEach(function (ctrl) {
        ctrl.refreshFoil(false);
      });
    },

    reset: function () {
      scratchCardControllers.forEach(function (ctrl) {
        ctrl.reset();
      });
    }
  };
})(window);
