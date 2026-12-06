/**
 * MITU — Main Application Orchestrator
 * Coordinates opening sequence, dynamic content rendering, interactive envelope,
 * quote carousel, gallery lightbox, personalization drawer, and replay flow.
 */
(function (global) {
  'use strict';

  var config = global.MituConfigStore.load();
  var quoteIndex = 0;
  var quoteTimer = null;
  var envelopeOpen = false;
  var finaleCelebrated = false;
  var cloudSyncBound = false;

  function setDrawerStatus(msg, isError) {
    var el = document.getElementById('drawer-save-status');
    if (!el) return;
    if (!msg) {
      el.classList.add('is-hidden');
      el.classList.remove('is-error');
      el.textContent = '';
      return;
    }
    el.textContent = msg;
    el.classList.remove('is-hidden');
    el.classList.toggle('is-error', !!isError);
  }

  function compressImageFile(file, maxDim, quality, callback) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var rawUrl = ev.target && ev.target.result ? String(ev.target.result) : '';
      if (!rawUrl) {
        callback('');
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (!w || !h) {
            callback(rawUrl);
            return;
          }
          var scale = Math.min(1, maxDim / Math.max(w, h));
          var tw = Math.max(1, Math.round(w * scale));
          var th = Math.max(1, Math.round(h * scale));
          var canvas = document.createElement('canvas');
          canvas.width = tw;
          canvas.height = th;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            callback(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, tw, th);
          callback(canvas.toDataURL('image/jpeg', quality));
        } catch (err) {
          callback(rawUrl);
        }
      };
      img.onerror = function () {
        callback(rawUrl);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyTheme(theme) {
    var mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    var label = document.getElementById('theme-toggle-label');
    if (label) {
      label.textContent = mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Luxury Dark';
    }
  }

  function applyTextBindings() {
    var map = {
      name: config.name,
      brandMark: config.name,
      mainGreeting: config.mainGreeting,
      secondaryGreeting: config.secondaryGreeting,
      calendarNote: config.calendarNote,
      storyIntro: config.storyIntro,
      finaleTitle: config.finale.title,
      finaleSubtitle: config.finale.subtitle,
      finaleMessage: config.finale.message
    };

    Object.keys(map).forEach(function (key) {
      var nodes = document.querySelectorAll('[data-bind="' + key + '"]');
      nodes.forEach(function (el) {
        el.textContent = map[key] || '';
      });
    });

    var kicker = document.getElementById('opening-kicker');
    if (kicker) {
      kicker.textContent = 'A Special Birthday Wish · ' + config.birthdayDate;
    }

    var letterDate = document.getElementById('letter-date-stamp');
    if (letterDate) letterDate.textContent = config.birthdayDate;

    var letterBody = document.getElementById('letter-body');
    if (letterBody) letterBody.textContent = config.letter;

    var monogram = document.querySelector('.tier-monogram');
    if (monogram) monogram.textContent = (config.name || 'MITU').toUpperCase();

    var finalePhoto = document.getElementById('finale-photo');
    if (finalePhoto && config.finale.backdropPhoto) {
      finalePhoto.src = config.finale.backdropPhoto;
    }

    var finaleKeepsake = document.getElementById('finale-keepsake-img');
    if (finaleKeepsake && config.finale.photo) {
      finaleKeepsake.src = config.finale.photo;
    }

    var finaleCaption = document.getElementById('finale-frame-caption');
    if (finaleCaption && config.finale.frameCaption) {
      finaleCaption.textContent = config.finale.frameCaption;
    }
  }

  function renderReasons() {
    var grid = document.getElementById('reasons-grid');
    if (!grid) return;
    grid.innerHTML = '';

    (config.reasons || []).forEach(function (item) {
      var card = document.createElement('article');
      card.className = 'reason-card';
      card.innerHTML =
        '<div class="reason-icon"><i class="' +
        escapeHtml(item.icon || 'fa-solid fa-star') +
        '" aria-hidden="true"></i></div>' +
        '<h3 class="reason-title">' +
        escapeHtml(item.title) +
        '</h3>' +
        '<p class="reason-desc">' +
        escapeHtml(item.description) +
        '</p>';
      grid.appendChild(card);
    });
  }

  function renderStoryPillars() {
    var container = document.getElementById('story-pillars');
    if (!container) return;
    container.innerHTML = '';

    (config.storyPillars || []).forEach(function (pillar) {
      var card = document.createElement('article');
      card.className = 'story-card';
      card.innerHTML =
        '<p class="story-card-kicker">' +
        escapeHtml(pillar.kicker) +
        '</p>' +
        '<h3>' +
        escapeHtml(pillar.title) +
        '</h3>' +
        '<p>' +
        escapeHtml(pillar.description) +
        '</p>';
      container.appendChild(card);
    });
  }

  function renderTimeline() {
    var list = document.getElementById('timeline-list');
    if (!list) return;
    list.innerHTML = '';

    (config.timeline || []).forEach(function (entry) {
      var item = document.createElement('article');
      item.className = 'timeline-item';
      item.innerHTML =
        '<p class="timeline-year">' +
        escapeHtml(entry.year) +
        '</p>' +
        '<h4 class="timeline-title">' +
        escapeHtml(entry.title) +
        '</h4>' +
        '<p class="timeline-desc">' +
        escapeHtml(entry.description) +
        '</p>';
      list.appendChild(item);
    });
  }

  function renderQuote() {
    var quotes = config.quotes || [];
    if (!quotes.length) return;
    var active = quotes[quoteIndex % quotes.length];
    var textEl = document.getElementById('quote-text');
    var authorEl = document.getElementById('quote-author');
    if (textEl) textEl.textContent = '“' + active.text + '”';
    if (authorEl) authorEl.textContent = '— ' + active.author;
  }

  function initQuotes() {
    renderQuote();
    var prevBtn = document.getElementById('quote-prev-btn');
    var nextBtn = document.getElementById('quote-next-btn');

    function stepQuote(delta) {
      var len = (config.quotes || []).length;
      if (!len) return;
      quoteIndex = (quoteIndex + delta + len) % len;
      renderQuote();
    }

    if (prevBtn && !prevBtn.dataset.bound) {
      prevBtn.dataset.bound = '1';
      prevBtn.addEventListener('click', function () {
        stepQuote(-1);
      });
    }

    if (nextBtn && !nextBtn.dataset.bound) {
      nextBtn.dataset.bound = '1';
      nextBtn.addEventListener('click', function () {
        stepQuote(1);
      });
    }

    if (quoteTimer) clearInterval(quoteTimer);
    quoteTimer = setInterval(function () {
      stepQuote(1);
    }, 6500);
  }

  function openLightbox(photo) {
    var modal = document.getElementById('lightbox-modal');
    var media = document.getElementById('lightbox-media');
    var title = document.getElementById('lightbox-title');
    var caption = document.getElementById('lightbox-caption');
    if (!modal || !media) return;

    media.innerHTML = '';
    var img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.title || 'MITU friendship memory';
    img.referrerPolicy = 'no-referrer';
    media.appendChild(img);

    if (title) title.textContent = photo.title || 'Keepsake Memory';
    if (caption) caption.textContent = photo.message || '';

    modal.classList.remove('is-hidden');
  }

  function closeLightbox() {
    var modal = document.getElementById('lightbox-modal');
    if (modal) modal.classList.add('is-hidden');
  }

  function renderGallery() {
    var grid = document.getElementById('gallery-grid');
    if (!grid) return;
    grid.innerHTML = '';

    var photos = config.photos || [];
    if (!photos.length) return;

    // Render two passes so the horizontal side-by-side track loops seamlessly
    var loopPhotos = photos.concat(photos);

    loopPhotos.forEach(function (photo, idx) {
      var isClone = idx >= photos.length;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-card';
      if (isClone) {
        btn.setAttribute('aria-hidden', 'true');
        btn.setAttribute('tabindex', '-1');
      } else {
        btn.setAttribute('aria-label', 'View photo: ' + (photo.title || 'Memory ' + (idx + 1)));
      }

      btn.innerHTML =
        '<div class="gallery-thumb">' +
        '<img src="' +
        escapeHtml(photo.src) +
        '" alt="' +
        escapeHtml(photo.title || 'MITU memory') +
        '" referrerpolicy="no-referrer" loading="lazy" />' +
        '</div>' +
        '<div class="gallery-card-body">' +
        '<p class="gallery-card-meta">' +
        escapeHtml(photo.dateLabel || 'Friendship Memory') +
        '</p>' +
        '<h4 class="gallery-card-title">' +
        escapeHtml(photo.title || 'Precious Moment') +
        '</h4>' +
        '</div>';

      var img = btn.querySelector('img');
      if (img) {
        img.addEventListener('error', function () {
          img.parentNode.innerHTML =
            '<div class="slide-fallback"><i class="fa-solid fa-image fa-lg" aria-hidden="true"></i></div>';
        });
      }

      btn.addEventListener('click', function () {
        openLightbox(photo);
      });

      grid.appendChild(btn);
    });
  }

  function setEnvelopeState(open) {
    envelopeOpen = open;
    var env = document.getElementById('envelope');
    var wrapper = document.getElementById('envelope-wrapper');
    var btn = document.getElementById('toggle-envelope-btn');

    if (env) {
      env.classList.toggle('is-open', open);
      env.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (wrapper) {
      wrapper.style.paddingTop = open ? '210px' : '150px';
    }
    if (btn) {
      btn.innerHTML = open
        ? '<i class="fa-solid fa-envelope" aria-hidden="true"></i><span>Close Letter</span>'
        : '<i class="fa-solid fa-envelope-open" aria-hidden="true"></i><span>Open Birthday Letter</span>';
    }
    if (open) {
      global.MituAudio.playEnvelopeChime();
      global.MituFX.spawnFriendshipHearts(6);
    }
  }

  function initEnvelope() {
    var env = document.getElementById('envelope');
    var btn = document.getElementById('toggle-envelope-btn');

    if (env && !env.dataset.bound) {
      env.dataset.bound = '1';
      env.addEventListener('click', function () {
        setEnvelopeState(!envelopeOpen);
      });
      env.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setEnvelopeState(!envelopeOpen);
        }
      });
    }

    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        setEnvelopeState(!envelopeOpen);
      });
    }
  }

  /* ========================================================================
     PERSONALIZATION DRAWER LOGIC
     ======================================================================== */

  var draftPhotos = [];
  var draftScratchPhotos = [];
  var draftCustomAudioUrl = '';

  function renderPhotoEditorRows() {
    var list = document.getElementById('cfg-photos-list');
    if (!list) return;
    list.innerHTML = '';

    draftPhotos.forEach(function (photo, idx) {
      var row = document.createElement('div');
      row.className = 'cfg-photo-row';
      row.innerHTML =
        '<div class="cfg-row-head">' +
        '<span>Photo ' +
        (idx + 1) +
        '</span>' +
        (draftPhotos.length > 1
          ? '<button type="button" class="btn-remove-mini" data-remove="' + idx + '">Remove</button>'
          : '') +
        '</div>' +
        '<input type="text" class="field-input" data-field="src" data-idx="' +
        idx +
        '" value="' +
        escapeHtml(photo.src) +
        '" placeholder="Image path or URL (e.g. ./photos/mitu-1.jpg)" />' +
        '<input type="file" class="field-input-file" accept="image/*" data-upload="' +
        idx +
        '" />' +
        '<input type="text" class="field-input" data-field="title" data-idx="' +
        idx +
        '" value="' +
        escapeHtml(photo.title) +
        '" placeholder="Slide title" />' +
        '<input type="text" class="field-input" data-field="message" data-idx="' +
        idx +
        '" value="' +
        escapeHtml(photo.message) +
        '" placeholder="Short friendship message" />';

      list.appendChild(row);
    });

    list.querySelectorAll('[data-field]').forEach(function (input) {
      input.addEventListener('input', function (e) {
        var i = Number(e.target.getAttribute('data-idx'));
        var field = e.target.getAttribute('data-field');
        if (draftPhotos[i]) draftPhotos[i][field] = e.target.value;
      });
    });

    list.querySelectorAll('[data-remove]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        var i = Number(e.target.getAttribute('data-remove'));
        draftPhotos.splice(i, 1);
        renderPhotoEditorRows();
      });
    });

    list.querySelectorAll('[data-upload]').forEach(function (fileInput) {
      fileInput.addEventListener('change', function (e) {
        var i = Number(e.target.getAttribute('data-upload'));
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        setDrawerStatus('Optimizing photo...', false);
        compressImageFile(file, 920, 0.78, function (compressedUrl) {
          if (draftPhotos[i] && compressedUrl) {
            draftPhotos[i].src = compressedUrl;
            renderPhotoEditorRows();
            setDrawerStatus('Photo ready! Click "Save Changes" to publish permanently.', false);
          }
        });
      });
    });
  }

  function renderScratchEditorRows() {
    var list = document.getElementById('cfg-scratch-list');
    if (!list) return;
    list.innerHTML = '';

    draftScratchPhotos.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'cfg-photo-row';
      row.innerHTML =
        '<div class="cfg-row-head">' +
        '<span>Scratch Card ' +
        (idx + 1) +
        '</span>' +
        (draftScratchPhotos.length > 1
          ? '<button type="button" class="btn-remove-mini" data-scratch-remove="' + idx + '">Remove</button>'
          : '') +
        '</div>' +
        '<input type="text" class="field-input" data-scratch-field="src" data-scratch-idx="' +
        idx +
        '" value="' +
        escapeHtml(item.src) +
        '" placeholder="Image path or URL" />' +
        '<input type="file" class="field-input-file" accept="image/*" data-scratch-upload="' +
        idx +
        '" />' +
        '<input type="text" class="field-input" data-scratch-field="title" data-scratch-idx="' +
        idx +
        '" value="' +
        escapeHtml(item.title) +
        '" placeholder="Card title (e.g. Secret Memory)" />' +
        '<input type="text" class="field-input" data-scratch-field="caption" data-scratch-idx="' +
        idx +
        '" value="' +
        escapeHtml(item.caption) +
        '" placeholder="Short message under photo" />';

      list.appendChild(row);
    });

    list.querySelectorAll('[data-scratch-field]').forEach(function (input) {
      input.addEventListener('input', function (e) {
        var i = Number(e.target.getAttribute('data-scratch-idx'));
        var field = e.target.getAttribute('data-scratch-field');
        if (draftScratchPhotos[i]) draftScratchPhotos[i][field] = e.target.value;
      });
    });

    list.querySelectorAll('[data-scratch-remove]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        var i = Number(e.target.getAttribute('data-scratch-remove'));
        draftScratchPhotos.splice(i, 1);
        renderScratchEditorRows();
      });
    });

    list.querySelectorAll('[data-scratch-upload]').forEach(function (fileInput) {
      fileInput.addEventListener('change', function (e) {
        var i = Number(e.target.getAttribute('data-scratch-upload'));
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        setDrawerStatus('Optimizing scratch card photo...', false);
        compressImageFile(file, 920, 0.78, function (compressedUrl) {
          if (draftScratchPhotos[i] && compressedUrl) {
            draftScratchPhotos[i].src = compressedUrl;
            renderScratchEditorRows();
            setDrawerStatus('Scratch photo ready! Click "Save Changes" to publish permanently.', false);
          }
        });
      });
    });
  }

  function renderReasonsEditor() {
    var list = document.getElementById('cfg-reasons-list');
    if (!list) return;
    list.innerHTML = '';

    (config.reasons || []).forEach(function (reason, idx) {
      var row = document.createElement('div');
      row.className = 'cfg-reason-row';
      row.innerHTML =
        '<div class="cfg-row-head"><span>Special Reason ' +
        (idx + 1) +
        '</span></div>' +
        '<input type="text" class="field-input" data-reason-title="' +
        idx +
        '" value="' +
        escapeHtml(reason.title) +
        '" />' +
        '<textarea class="field-textarea" rows="2" data-reason-desc="' +
        idx +
        '">' +
        escapeHtml(reason.description) +
        '</textarea>';
      list.appendChild(row);
    });
  }

  function openPersonalizeDrawer() {
    var drawer = document.getElementById('personalize-drawer');
    if (!drawer) return;

    draftPhotos = JSON.parse(JSON.stringify(config.photos || []));
    draftScratchPhotos = JSON.parse(JSON.stringify(config.scratchPhotos || []));
    draftCustomAudioUrl = (config.music && config.music.customAudioUrl) || '';

    document.getElementById('cfg-name').value = config.name || 'MITU';
    document.getElementById('cfg-date').value = config.birthdayDate || '8 December 2026';
    document.getElementById('cfg-main-greeting').value = config.mainGreeting || '';
    document.getElementById('cfg-secondary-greeting').value = config.secondaryGreeting || '';
    document.getElementById('cfg-theme').value = config.theme || 'dark';
    document.getElementById('cfg-letter').value = config.letter || '';
    document.getElementById('cfg-story-intro').value = config.storyIntro || '';
    document.getElementById('cfg-music-url').value = draftCustomAudioUrl;
    document.getElementById('cfg-finale-title').value = config.finale.title || '';
    document.getElementById('cfg-finale-subtitle').value = config.finale.subtitle || '';
    document.getElementById('cfg-finale-message').value = config.finale.message || '';
    document.getElementById('cfg-finale-photo').value = config.finale.photo || '';

    renderPhotoEditorRows();
    renderScratchEditorRows();
    renderReasonsEditor();
    setDrawerStatus('', false);
    drawer.classList.remove('is-hidden');
  }

  function closePersonalizeDrawer() {
    var drawer = document.getElementById('personalize-drawer');
    if (drawer) drawer.classList.add('is-hidden');
  }

  function collectFormIntoConfig() {
    config.name = document.getElementById('cfg-name').value.trim() || 'MITU';
    config.birthdayDate = document.getElementById('cfg-date').value.trim() || '8 December 2026';
    config.mainGreeting =
      document.getElementById('cfg-main-greeting').value.trim() || 'HAPPY BIRTHDAY MITU!';
    config.secondaryGreeting =
      document.getElementById('cfg-secondary-greeting').value.trim() ||
      'Today is all about celebrating an amazing friend like you.';
    config.theme = document.getElementById('cfg-theme').value === 'light' ? 'light' : 'dark';
    config.letter = document.getElementById('cfg-letter').value;
    config.storyIntro = document.getElementById('cfg-story-intro').value;

    var musicUrlInput = document.getElementById('cfg-music-url').value.trim();
    config.music.customAudioUrl = musicUrlInput || draftCustomAudioUrl;
    config.music.trackTitle = config.music.customAudioUrl
      ? 'Personal Birthday Song'
      : 'Happy Birthday (Music Box)';

    config.finale.title =
      document.getElementById('cfg-finale-title').value.trim() || 'HAPPY BIRTHDAY MITU';
    config.finale.subtitle =
      document.getElementById('cfg-finale-subtitle').value.trim() ||
      'Thank you for being my amazing best friend.';
    config.finale.message =
      document.getElementById('cfg-finale-message').value.trim() ||
      'May your life always be filled with happiness, success and beautiful memories.';
    config.finale.photo =
      document.getElementById('cfg-finale-photo').value.trim() || config.finale.photo;

    if (draftPhotos.length) {
      config.photos = draftPhotos;
    }

    if (draftScratchPhotos.length) {
      config.scratchPhotos = draftScratchPhotos;
    }

    document.querySelectorAll('[data-reason-title]').forEach(function (inp) {
      var idx = Number(inp.getAttribute('data-reason-title'));
      if (config.reasons[idx]) config.reasons[idx].title = inp.value;
    });
    document.querySelectorAll('[data-reason-desc]').forEach(function (inp) {
      var idx = Number(inp.getAttribute('data-reason-desc'));
      if (config.reasons[idx]) config.reasons[idx].description = inp.value;
    });
  }

  var scrollEffectsBound = false;

  function initScrollAnimations() {
    var targets = document.querySelectorAll(
      '.section-header, .slideshow-shell, .calendar-stage, .scratch-photos-block, .cake-showcase, .reason-card, .story-card, .timeline-item, .quote-showcase, .gallery-block, .envelope-stage, .finale-content'
    );

    if (!targets.length) return;

    if (!('IntersectionObserver' in global)) {
      targets.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach(function (el, idx) {
      el.classList.add('reveal-on-scroll');

      if (el.classList.contains('slideshow-shell') || el.classList.contains('quote-showcase') || el.classList.contains('cake-showcase') || el.classList.contains('gallery-block')) {
        el.classList.add('reveal-zoom');
      } else if (el.classList.contains('timeline-item') || el.classList.contains('story-card') || el.classList.contains('reason-card')) {
        el.classList.add(idx % 2 === 0 ? 'reveal-left' : 'reveal-right');
      }

      el.style.transitionDelay = ((idx % 4) * 90) + 'ms';
      revealObserver.observe(el);
    });

    if (scrollEffectsBound) return;
    scrollEffectsBound = true;

    // Chapter nav highlight + subtle sparkle burst when entering new sections
    var sections = document.querySelectorAll('main > section[id]');
    var navLinks = document.querySelectorAll('.header-nav .nav-link');
    var seenSections = {};

    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.getAttribute('id');
            navLinks.forEach(function (link) {
              link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
            });
            if (!seenSections[id]) {
              seenSections[id] = true;
              if (global.MituFX && global.MituFX.emitScrollSparkle) {
                global.MituFX.emitScrollSparkle(8);
              }
              if (global.MituFX && global.MituFX.spawnFriendshipHearts) {
                global.MituFX.spawnFriendshipHearts(3);
              }
            }
          }
        });
      },
      { threshold: 0.28 }
    );
    sections.forEach(function (sec) {
      sectionObserver.observe(sec);
    });

    // Smooth GPU scroll progress bar + subtle section parallax + scroll starlight trail
    var progressBar = document.getElementById('scroll-progress-bar');
    var parallaxTargets = document.querySelectorAll('.slideshow-stage, .calendar-stage, .cake-stage, .envelope-stage, .finale-backdrop');
    parallaxTargets.forEach(function (node) {
      node.classList.add('scroll-parallax');
    });

    var lastSparkleTime = 0;
    var ticking = false;

    function updateOnScroll() {
      ticking = false;
      var docH = document.documentElement.scrollHeight - global.innerHeight;
      var scrollTop = global.scrollY || global.pageYOffset || 0;
      var ratio = docH > 0 ? Math.max(0, Math.min(1, scrollTop / docH)) : 0;

      if (progressBar) {
        progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      var vh = global.innerHeight || 800;
      parallaxTargets.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom > -80 && rect.top < vh + 80) {
          var centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
          var shift = Math.max(-18, Math.min(18, centerOffset * -22));
          el.style.setProperty('--px-y', shift.toFixed(1) + 'px');
        }
      });
    }

    global.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          ticking = true;
          global.requestAnimationFrame(updateOnScroll);
        }
        var now = Date.now();
        if (now - lastSparkleTime > 260 && global.MituFX && global.MituFX.emitScrollSparkle) {
          lastSparkleTime = now;
          global.MituFX.emitScrollSparkle(2);
        }
      },
      { passive: true }
    );
    updateOnScroll();
  }

  function renderScratchCards() {
    if (!global.MituScratchPhotos) return;
    global.MituScratchPhotos.render(
      config.scratchPhotos || [],
      function onScratchPhotoRevealed() {
        if (global.MituAudio && global.MituAudio.playRevealChime) {
          global.MituAudio.playRevealChime();
        }
        if (global.MituFX) {
          global.MituFX.emitScrollSparkle(10);
          global.MituFX.spawnFriendshipHearts(4);
        }
      },
      function onOpenScratchLightbox(item) {
        openLightbox({
          src: item.src,
          title: item.title,
          message: item.caption
        });
      }
    );
  }

  function refreshAllUI() {
    applyTheme(config.theme);
    applyTextBindings();
    renderReasons();
    renderStoryPillars();
    renderTimeline();
    initQuotes();
    renderGallery();
    renderScratchCards();
    initScrollAnimations();
    global.MituSlideshow.updatePhotos(config.photos);
    global.MituCalendar.setDate(config.birthdayDate);
    global.MituAudio.setSource(config.music);
  }

  function updateCloudAuthBar(info) {
    var bar = document.getElementById('cloud-sync-bar');
    var title = document.getElementById('cloud-sync-title');
    var desc = document.getElementById('cloud-sync-desc');
    var label = document.getElementById('cloud-auth-btn-label');
    if (!bar || !title || !desc || !label) return;

    if (info && info.isOwner) {
      bar.classList.add('is-connected');
      title.textContent = 'Permanent Live Save Active';
      desc.textContent = 'Signed in as ' + (info.email || 'Owner') + ' · Changes save for everyone on the link.';
      label.textContent = 'Sign Out';
    } else if (info && info.signedIn) {
      bar.classList.remove('is-connected');
      title.textContent = 'Viewer Account (' + (info.email || '') + ')';
      desc.textContent = 'Switch to the owner Google account to publish permanent live edits.';
      label.textContent = 'Switch Account';
    } else {
      bar.classList.remove('is-connected');
      title.textContent = 'Permanent Live Save';
      desc.textContent = 'Sign in with Google so every visitor on your live link sees your photos & edits permanently.';
      label.textContent = 'Sign In';
    }
  }

  function mergeCloudPayloadIntoConfig(cloudCfg) {
    if (!cloudCfg || typeof cloudCfg !== 'object') return;
    var base = JSON.parse(JSON.stringify(global.MITU_DEFAULT_CONFIG || config));
    Object.keys(cloudCfg).forEach(function (k) {
      if (k === 'music' && cloudCfg.music) {
        base.music = Object.assign({}, base.music || {}, cloudCfg.music);
      } else if (k === 'finale' && cloudCfg.finale) {
        base.finale = Object.assign({}, base.finale || {}, cloudCfg.finale);
      } else if (cloudCfg[k] !== undefined) {
        base[k] = cloudCfg[k];
      }
    });
    config = base;
    global.MituConfigStore.save(config);
    refreshAllUI();
  }

  function connectCloudStore(cloudStore) {
    if (!cloudStore || cloudSyncBound) return;
    cloudSyncBound = true;

    cloudStore.onAuthChange(updateCloudAuthBar);
    cloudStore
      .loadPublicConfig()
      .then(function (cloudCfg) {
        if (cloudCfg) {
          mergeCloudPayloadIntoConfig(cloudCfg);
        }
      })
      .catch(function (err) {
        console.warn('Could not load cloud config, using local fallback.', err);
      });
  }

  global.MituOnCloudReady = connectCloudStore;

  function initPersonalizeDrawer() {
    var openBtn = document.getElementById('open-personalize-btn');
    var footerBtn = document.getElementById('footer-personalize-btn');
    var closeBtn = document.getElementById('close-personalize-btn');
    var backdrop = document.getElementById('drawer-backdrop');
    var addPhotoBtn = document.getElementById('cfg-add-photo-btn');
    var addScratchBtn = document.getElementById('cfg-add-scratch-btn');
    var saveBtn = document.getElementById('cfg-save-btn');
    var resetBtn = document.getElementById('cfg-reset-btn');
    var exportBtn = document.getElementById('cfg-export-btn');
    var musicFile = document.getElementById('cfg-music-file');
    var finalePhotoFile = document.getElementById('cfg-finale-photo-file');
    var cloudAuthBtn = document.getElementById('cloud-auth-btn');

    if (openBtn) openBtn.addEventListener('click', openPersonalizeDrawer);
    if (footerBtn) footerBtn.addEventListener('click', openPersonalizeDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closePersonalizeDrawer);
    if (backdrop) backdrop.addEventListener('click', closePersonalizeDrawer);

    if (cloudAuthBtn) {
      cloudAuthBtn.addEventListener('click', function () {
        var cs = global.MituCloudStore;
        if (!cs) {
          setDrawerStatus('Cloud sync is still loading. Please try again in a second.', true);
          return;
        }
        var state = cs.getAuthState();
        if (state && state.isOwner) {
          cs.signOutOwner();
          setDrawerStatus('Signed out from live publishing.', false);
        } else {
          cs.signInOwner()
            .then(function (res) {
              if (res && res.isOwner) {
                setDrawerStatus('Signed in! Click "Save Changes" to publish permanently for everyone.', false);
              } else {
                setDrawerStatus('Signed in, but only the site owner email can publish live edits.', true);
              }
            })
            .catch(function () {
              setDrawerStatus('Google sign-in was cancelled or blocked.', true);
            });
        }
      });
    }

    if (addPhotoBtn) {
      addPhotoBtn.addEventListener('click', function () {
        var transitions = ['fade', 'zoom', 'slide-right', 'slide-left', 'blur'];
        draftPhotos.push({
          src: './src/assets/images/keepsake_gift_box_1796537338647.jpg',
          title: 'New Memory ' + (draftPhotos.length + 1),
          dateLabel: 'Added Memory',
          message: 'A favorite moment together with MITU.',
          transition: transitions[draftPhotos.length % transitions.length]
        });
        renderPhotoEditorRows();
      });
    }

    if (addScratchBtn) {
      addScratchBtn.addEventListener('click', function () {
        if (draftScratchPhotos.length >= 12) {
          setDrawerStatus('Maximum 12 scratch photo cards supported.', true);
          return;
        }
        draftScratchPhotos.push({
          src: './src/assets/images/keepsake_velvet_bouquet_1796537338391.jpg',
          title: 'Secret Memory 0' + (draftScratchPhotos.length + 1),
          caption: 'A hidden photo surprise for MITU ✨'
        });
        renderScratchEditorRows();
      });
    }

    if (finalePhotoFile) {
      finalePhotoFile.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        setDrawerStatus('Optimizing final portrait photo...', false);
        compressImageFile(file, 880, 0.78, function (compressedUrl) {
          if (compressedUrl) {
            document.getElementById('cfg-finale-photo').value = compressedUrl;
            setDrawerStatus('Final portrait ready! Click "Save Changes" to publish permanently.', false);
          }
        });
      });
    }

    if (musicFile) {
      musicFile.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          if (ev.target && ev.target.result) {
            draftCustomAudioUrl = String(ev.target.result);
            document.getElementById('cfg-music-url').value = '(Uploaded local audio file)';
          }
        };
        reader.readAsDataURL(file);
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        collectFormIntoConfig();
        // Avoid writing literal "(Uploaded local audio file)" as URL
        if (config.music.customAudioUrl === '(Uploaded local audio file)') {
          config.music.customAudioUrl = draftCustomAudioUrl;
        }
        global.MituConfigStore.save(config);
        refreshAllUI();

        var cs = global.MituCloudStore;
        if (!cs) {
          closePersonalizeDrawer();
          return;
        }

        saveBtn.disabled = true;
        setDrawerStatus('Saving permanently online so everyone on your link can see it...', false);
        cs.savePublicConfig(config)
          .then(function () {
            saveBtn.disabled = false;
            setDrawerStatus('Saved permanently! Everyone opening your live link will see your photos and edits.', false);
            setTimeout(closePersonalizeDrawer, 900);
          })
          .catch(function (err) {
            saveBtn.disabled = false;
            var msg = err && err.message ? err.message : '';
            if (msg === 'OWNER_ONLY') {
              setDrawerStatus('Only the site owner Google account can publish live. Saved locally in this browser.', true);
            } else if (msg === 'AUDIO_TOO_LARGE') {
              setDrawerStatus('Audio clip exceeds 500KB limit for cloud save. Use a shorter clip or MP3 link.', true);
            } else {
              setDrawerStatus('Saved in this browser. Sign in with your owner Google account above to save permanently for everyone.', true);
            }
          });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        config = global.MituConfigStore.reset();
        refreshAllUI();
        openPersonalizeDrawer();
        var cs = global.MituCloudStore;
        if (cs) {
          cs.resetPublicConfig().catch(function () {});
        }
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        collectFormIntoConfig();
        global.MituConfigStore.save(config);
        refreshAllUI();
        global.MituConfigStore.exportAsJsFile(config);
      });
    }
  }

  /* ========================================================================
     OPENING SEQUENCE, GRAND CELEBRATION & REPLAY SURPRISE
     ======================================================================== */

  function enterSurprise() {
    var opening = document.getElementById('opening-scene');
    var mainExp = document.getElementById('main-experience');
    var player = document.getElementById('music-player');

    if (opening) opening.classList.add('is-exiting');
    if (mainExp) mainExp.classList.remove('is-hidden');
    if (player) player.classList.remove('is-hidden');
    if (global.MituCalendar && global.MituCalendar.refreshFoil) {
      global.MituCalendar.refreshFoil();
    }
    if (global.MituScratchPhotos && global.MituScratchPhotos.refreshFoils) {
      global.MituScratchPhotos.refreshFoils();
    }

    global.MituFX.setOpeningActive(false);
    global.MituAudio.play();
    global.MituFX.burstConfetti(60);
    global.MituFX.spawnFriendshipHearts(10);
    global.MituFX.releaseBalloons(6);

    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  function replaySurprise() {
    var opening = document.getElementById('opening-scene');
    var mainExp = document.getElementById('main-experience');
    var player = document.getElementById('music-player');

    finaleCelebrated = false;
    setEnvelopeState(false);
    global.MituCalendar.reset();
    if (global.MituScratchPhotos && global.MituScratchPhotos.reset) {
      global.MituScratchPhotos.reset();
    }
    global.MituCake.reset();

    if (mainExp) mainExp.classList.add('is-hidden');
    if (player) player.classList.add('is-hidden');
    if (opening) {
      opening.classList.remove('is-exiting');
    }
    global.MituFX.setOpeningActive(true);
    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  function initCelebrationTriggers() {
    var fwBtn = document.getElementById('launch-fireworks-btn');
    var blBtn = document.getElementById('release-balloons-btn');
    var finFwBtn = document.getElementById('finale-fireworks-btn');
    var finEditBtn = document.getElementById('finale-personalize-btn');
    var replayBtn = document.getElementById('replay-surprise-btn');

    if (fwBtn) {
      fwBtn.addEventListener('click', function () {
        global.MituFX.launchFireworks(6);
        global.MituFX.burstConfetti(70);
      });
    }

    if (blBtn) {
      blBtn.addEventListener('click', function () {
        global.MituFX.releaseBalloons(14);
        global.MituFX.spawnFriendshipHearts(8);
      });
    }

    if (finFwBtn) {
      finFwBtn.addEventListener('click', function () {
        global.MituFX.launchFireworks(7);
        global.MituFX.burstConfetti(90);
        global.MituFX.releaseBalloons(12);
      });
    }

    if (finEditBtn) {
      finEditBtn.addEventListener('click', openPersonalizeDrawer);
    }

    var secretTrigger = document.getElementById('secret-admin-trigger');
    if (secretTrigger) {
      secretTrigger.addEventListener('click', openPersonalizeDrawer);
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', replaySurprise);
    }

    // Grand finale automatic burst when scrolled into view
    var finaleEl = document.getElementById('finale-section');
    if (finaleEl && 'IntersectionObserver' in global) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !finaleCelebrated) {
              finaleCelebrated = true;
              global.MituFX.launchFireworks(6);
              global.MituFX.burstConfetti(80);
              global.MituFX.releaseBalloons(10);
            }
          });
        },
        { threshold: 0.35 }
      );
      observer.observe(finaleEl);
    }
  }

  function bootstrap() {
    applyTheme(config.theme);
    applyTextBindings();
    renderReasons();
    renderStoryPillars();
    renderTimeline();
    initQuotes();
    renderGallery();
    renderScratchCards();
    initScrollAnimations();

    global.MituFX.init();
    global.MituAudio.init(config.music);
    global.MituSlideshow.init(config.photos);

    global.MituCalendar.init(config.birthdayDate, function onCalendarRevealed() {
      global.MituAudio.playRevealChime();
      global.MituFX.launchFireworks(6);
      global.MituFX.burstConfetti(100);
      global.MituFX.releaseBalloons(12);
      global.MituFX.spawnFriendshipHearts(8);
    });

    global.MituCake.init(function onCandlesBlown() {
      global.MituAudio.playWishChime();
      global.MituFX.launchFireworks(5);
      global.MituFX.burstConfetti(95);
      global.MituFX.spawnFriendshipHearts(10);
    });

    initEnvelope();
    initPersonalizeDrawer();
    initCelebrationTriggers();

    if (global.MituCloudStore) {
      connectCloudStore(global.MituCloudStore);
    }

    var openSurpriseBtn = document.getElementById('open-surprise-btn');
    if (openSurpriseBtn) {
      openSurpriseBtn.addEventListener('click', enterSurprise);
    }

    var themeFooterBtn = document.getElementById('footer-theme-btn');
    if (themeFooterBtn) {
      themeFooterBtn.addEventListener('click', function () {
        config.theme = config.theme === 'dark' ? 'light' : 'dark';
        applyTheme(config.theme);
        global.MituConfigStore.save(config);
      });
    }

    var lightboxClose = document.getElementById('lightbox-close-btn');
    var lightboxBackdrop = document.getElementById('lightbox-backdrop');
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeLightbox();
        closePersonalizeDrawer();
      }
    });

    // Smoothly dismiss preloader
    var preloader = document.getElementById('preloader');
    if (preloader) {
      setTimeout(function () {
        preloader.classList.add('is-done');
      }, 380);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
