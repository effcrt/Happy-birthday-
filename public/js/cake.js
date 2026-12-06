/**
 * MITU — Interactive 3D Birthday Cake Controller
 * Handles candle blowing animations, smoke wisps, relighting, and celebration triggers.
 */
(function (global) {
  'use strict';

  var blowBtn, relightBtn, wishBanner, statusTitle, statusText;
  var candlesBlown = false;
  var onWishComplete = null;

  function setCandlesState(blown) {
    candlesBlown = blown;
    var candles = document.querySelectorAll('#candles-row .candle');

    if (blown) {
      candles.forEach(function (candle, idx) {
        setTimeout(function () {
          candle.classList.add('is-blown');
        }, idx * 130);
      });

      setTimeout(function () {
        if (wishBanner) wishBanner.classList.remove('is-hidden');
        if (statusTitle) statusTitle.textContent = 'Wish Made & Candles Blown!';
        if (statusText) {
          statusText.textContent =
            'Every glowing spark carries a birthday wish for your health, joy, and brightest dreams.';
        }
        if (blowBtn) blowBtn.classList.add('is-hidden');
        if (relightBtn) relightBtn.classList.remove('is-hidden');
        if (typeof onWishComplete === 'function') onWishComplete();
      }, candles.length * 130 + 250);
    } else {
      candles.forEach(function (candle) {
        candle.classList.remove('is-blown');
      });
      if (wishBanner) wishBanner.classList.add('is-hidden');
      if (statusTitle) statusTitle.textContent = 'Make a Birthday Wish';
      if (statusText) {
        statusText.textContent =
          'Close your eyes, think of everything you dream for in the year ahead, and blow out your candles.';
      }
      if (blowBtn) blowBtn.classList.remove('is-hidden');
      if (relightBtn) relightBtn.classList.add('is-hidden');
    }
  }

  global.MituCake = {
    init: function (wishCallback) {
      onWishComplete = wishCallback;
      blowBtn = document.getElementById('blow-candles-btn');
      relightBtn = document.getElementById('relight-candles-btn');
      wishBanner = document.getElementById('wish-celebration-banner');
      statusTitle = document.getElementById('cake-status-title');
      statusText = document.getElementById('cake-status-text');

      if (blowBtn && !blowBtn.dataset.bound) {
        blowBtn.dataset.bound = '1';
        blowBtn.addEventListener('click', function () {
          if (!candlesBlown) setCandlesState(true);
        });
      }

      if (relightBtn && !relightBtn.dataset.bound) {
        relightBtn.dataset.bound = '1';
        relightBtn.addEventListener('click', function () {
          setCandlesState(false);
        });
      }

      var cakeStage = document.getElementById('cake-3d');
      if (cakeStage && !cakeStage.dataset.bound) {
        cakeStage.dataset.bound = '1';
        cakeStage.addEventListener('click', function () {
          if (!candlesBlown) setCandlesState(true);
        });
      }
    },

    reset: function () {
      setCandlesState(false);
    }
  };
})(window);
