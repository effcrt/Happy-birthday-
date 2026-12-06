/**
 * MITU — Interactive Photo Slideshow Controller
 * Supports unique transitions per slide, auto-play pause/resume, keyboard & swipe gestures.
 */
(function (global) {
  'use strict';

  var slides = [];
  var currentIndex = 0;
  var isPlaying = true;
  var timerId = null;
  var touchStartX = 0;

  var trackEl, indicatorsEl, counterEl, dateLabelEl, titleEl, messageEl, playBtn;

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function createFallbackNode(slide) {
    var box = document.createElement('div');
    box.className = 'slide-fallback';
    box.innerHTML =
      '<div>' +
      '<i class="fa-solid fa-image fa-2x" aria-hidden="true"></i>' +
      '<p style="margin:12px 0 4px;font-family:var(--font-display);font-size:1.5rem;">' +
      (slide.title || 'MITU Keepsake') +
      '</p>' +
      '<p style="margin:0;font-size:0.875rem;opacity:0.78;">Add your photo path in Personalize or js/config.js</p>' +
      '</div>';
    return box;
  }

  function renderSlides() {
    if (!trackEl || !indicatorsEl) return;
    trackEl.innerHTML = '';
    indicatorsEl.innerHTML = '';

    slides.forEach(function (slide, idx) {
      var item = document.createElement('div');
      item.className = 'slide-item' + (idx === currentIndex ? ' is-active' : '');
      item.setAttribute('data-transition', slide.transition || 'fade');

      var img = document.createElement('img');
      img.src = slide.src;
      img.alt = (slide.title || 'MITU friendship memory') + ' — ' + (slide.message || '');
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', function () {
        if (img.parentNode) {
          img.parentNode.replaceChild(createFallbackNode(slide), img);
        }
      });

      item.appendChild(img);
      trackEl.appendChild(item);

      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'slide-dot' + (idx === currentIndex ? ' is-active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-selected', idx === currentIndex ? 'true' : 'false');
      dot.setAttribute('aria-label', 'Show photo ' + (idx + 1));
      dot.addEventListener('click', function () {
        goTo(idx);
        restartTimer();
      });
      indicatorsEl.appendChild(dot);
    });

    updateMeta();
  }

  function updateMeta() {
    if (!slides.length) return;
    var active = slides[currentIndex];
    if (counterEl) counterEl.textContent = pad(currentIndex + 1) + ' / ' + pad(slides.length);
    if (dateLabelEl) dateLabelEl.textContent = active.dateLabel || 'Friendship Archive';
    if (titleEl) titleEl.textContent = active.title || '';
    if (messageEl) messageEl.textContent = active.message || '';
  }

  function goTo(index) {
    if (!slides.length) return;
    currentIndex = (index + slides.length) % slides.length;

    var items = trackEl.querySelectorAll('.slide-item');
    var dots = indicatorsEl.querySelectorAll('.slide-dot');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('is-active', i === currentIndex);
    }
    for (var j = 0; j < dots.length; j++) {
      dots[j].classList.toggle('is-active', j === currentIndex);
      dots[j].setAttribute('aria-selected', j === currentIndex ? 'true' : 'false');
    }
    updateMeta();
  }

  function next() {
    goTo(currentIndex + 1);
  }

  function prev() {
    goTo(currentIndex - 1);
  }

  function updatePlayButton() {
    if (!playBtn) return;
    playBtn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    playBtn.innerHTML = isPlaying
      ? '<i class="fa-solid fa-pause" aria-hidden="true"></i><span>Pause</span>'
      : '<i class="fa-solid fa-play" aria-hidden="true"></i><span>Play</span>';
  }

  function startTimer() {
    stopTimer();
    if (!isPlaying || slides.length <= 1) return;
    timerId = setInterval(next, 5200);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function restartTimer() {
    if (isPlaying) startTimer();
  }

  global.MituSlideshow = {
    init: function (photoList) {
      slides = Array.isArray(photoList) && photoList.length ? photoList : [];
      currentIndex = 0;

      trackEl = document.getElementById('slideshow-track');
      indicatorsEl = document.getElementById('slide-indicators');
      counterEl = document.getElementById('slide-counter');
      dateLabelEl = document.getElementById('slide-date-label');
      titleEl = document.getElementById('slide-title');
      messageEl = document.getElementById('slide-message');
      playBtn = document.getElementById('slide-play-btn');

      var prevBtn = document.getElementById('slide-prev-btn');
      var nextBtn = document.getElementById('slide-next-btn');
      var stageEl = document.getElementById('slideshow-stage');

      if (prevBtn && !prevBtn.dataset.bound) {
        prevBtn.dataset.bound = '1';
        prevBtn.addEventListener('click', function () {
          prev();
          restartTimer();
        });
      }

      if (nextBtn && !nextBtn.dataset.bound) {
        nextBtn.dataset.bound = '1';
        nextBtn.addEventListener('click', function () {
          next();
          restartTimer();
        });
      }

      if (playBtn && !playBtn.dataset.bound) {
        playBtn.dataset.bound = '1';
        playBtn.addEventListener('click', function () {
          isPlaying = !isPlaying;
          updatePlayButton();
          if (isPlaying) startTimer();
          else stopTimer();
        });
      }

      if (stageEl && !stageEl.dataset.bound) {
        stageEl.dataset.bound = '1';
        stageEl.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowRight') {
            next();
            restartTimer();
          } else if (e.key === 'ArrowLeft') {
            prev();
            restartTimer();
          }
        });
        stageEl.addEventListener(
          'touchstart',
          function (e) {
            if (e.changedTouches && e.changedTouches[0]) {
              touchStartX = e.changedTouches[0].clientX;
            }
          },
          { passive: true }
        );
        stageEl.addEventListener(
          'touchend',
          function (e) {
            if (e.changedTouches && e.changedTouches[0]) {
              var dx = e.changedTouches[0].clientX - touchStartX;
              if (Math.abs(dx) > 42) {
                if (dx < 0) next();
                else prev();
                restartTimer();
              }
            }
          },
          { passive: true }
        );
      }

      renderSlides();
      updatePlayButton();
      startTimer();
    },

    updatePhotos: function (photoList) {
      slides = Array.isArray(photoList) && photoList.length ? photoList : [];
      currentIndex = 0;
      renderSlides();
      restartTimer();
    }
  };
})(window);
