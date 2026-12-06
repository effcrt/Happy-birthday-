/**
 * MITU — Birthday Music Player & Celebration Sound Effects
 * Uses a built-in Web Audio API polyphonic "Happy Birthday to You" music box
 * AND supports any custom legally-usable MP3/WAV/OGG file configured by the user.
 */
(function (global) {
  'use strict';

  var SESSION_PREF_KEY = 'mitu_music_pref_v1';

  // Happy Birthday melody (in Hz, 3/4 feel, key of G major warm register)
  // Notes: D4=293.66, E4=329.63, F#4=369.99, G4=392.00, A4=440.00, B4=493.88, C5=523.25, D5=587.33
  var MELODY = [
    { f: 293.66, d: 0.35, b: 196.0 },
    { f: 293.66, d: 0.2, b: 0 },
    { f: 329.63, d: 0.55, b: 196.0 },
    { f: 293.66, d: 0.55, b: 246.94 },
    { f: 392.0, d: 0.55, b: 196.0 },
    { f: 369.99, d: 1.05, b: 146.83 },

    { f: 293.66, d: 0.35, b: 146.83 },
    { f: 293.66, d: 0.2, b: 0 },
    { f: 329.63, d: 0.55, b: 146.83 },
    { f: 293.66, d: 0.55, b: 220.0 },
    { f: 440.0, d: 0.55, b: 146.83 },
    { f: 392.0, d: 1.05, b: 196.0 },

    { f: 293.66, d: 0.35, b: 196.0 },
    { f: 293.66, d: 0.2, b: 0 },
    { f: 587.33, d: 0.55, b: 196.0 },
    { f: 493.88, d: 0.55, b: 246.94 },
    { f: 392.0, d: 0.55, b: 196.0 },
    { f: 369.99, d: 0.55, b: 164.81 },
    { f: 329.63, d: 0.95, b: 130.81 },

    { f: 523.25, d: 0.35, b: 130.81 },
    { f: 523.25, d: 0.2, b: 0 },
    { f: 493.88, d: 0.55, b: 196.0 },
    { f: 392.0, d: 0.55, b: 146.83 },
    { f: 440.0, d: 0.55, b: 146.83 },
    { f: 392.0, d: 1.25, b: 196.0 }
  ];

  var audioCtx = null;
  var masterGain = null;
  var customAudioEl = null;
  var customUrl = '';
  var trackTitle = 'Happy Birthday (Music Box)';

  var isPlaying = false;
  var isMuted = false;
  var volume = 0.7;
  var noteIndex = 0;
  var schedulerTimer = null;

  var toggleBtn, muteBtn, volumeSlider, titleEl, statusEl;

  function loadSessionPrefs() {
    try {
      var raw = global.sessionStorage.getItem(SESSION_PREF_KEY);
      if (!raw) return;
      var prefs = JSON.parse(raw);
      if (typeof prefs.volume === 'number') volume = Math.max(0, Math.min(1, prefs.volume));
      if (typeof prefs.isMuted === 'boolean') isMuted = prefs.isMuted;
    } catch (e) {
      // ignore storage errors
    }
  }

  function saveSessionPrefs() {
    try {
      global.sessionStorage.setItem(
        SESSION_PREF_KEY,
        JSON.stringify({ volume: volume, isMuted: isMuted, wantsPlay: isPlaying })
      );
    } catch (e) {
      // ignore storage errors
    }
  }

  function ensureContext() {
    if (!audioCtx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = isMuted ? 0 : volume;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playMusicBoxNote(freq, duration, bassFreq) {
    var ctx = ensureContext();
    if (!ctx || !masterGain) return;
    var now = ctx.currentTime;

    // Warm celesta/music-box bell tone
    var osc = ctx.createOscillator();
    var overtone = ctx.createOscillator();
    var gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    var overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.08, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration * 1.15);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration * 1.2);
    overtone.stop(now + duration * 1.2);

    if (bassFreq > 0) {
      var bassOsc = ctx.createOscillator();
      var bassGain = ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(bassFreq, now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.exponentialRampToValueAtTime(0.11, now + 0.04);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 1.25);
      bassOsc.connect(bassGain);
      bassGain.connect(masterGain);
      bassOsc.start(now);
      bassOsc.stop(now + duration * 1.3);
    }
  }

  function scheduleNextNote() {
    if (!isPlaying || customUrl) return;
    var item = MELODY[noteIndex];
    playMusicBoxNote(item.f, item.d, item.b);
    noteIndex = (noteIndex + 1) % MELODY.length;
    var pauseMs = Math.round(item.d * 1000) + (noteIndex === 0 ? 700 : 40);
    schedulerTimer = setTimeout(scheduleNextNote, pauseMs);
  }

  function updateUI() {
    if (toggleBtn) {
      toggleBtn.innerHTML = isPlaying
        ? '<i class="fa-solid fa-pause" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-play" aria-hidden="true"></i>';
      toggleBtn.setAttribute('aria-label', isPlaying ? 'Pause birthday music' : 'Play birthday music');
    }
    if (muteBtn) {
      muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
      muteBtn.innerHTML =
        isMuted || volume === 0
          ? '<i class="fa-solid fa-volume-xmark" aria-hidden="true"></i>'
          : '<i class="fa-solid fa-volume-high" aria-hidden="true"></i>';
    }
    if (volumeSlider) {
      volumeSlider.value = String(Math.round(volume * 100));
    }
    if (titleEl) {
      titleEl.textContent = customUrl ? trackTitle || 'Custom Birthday Track' : 'Happy Birthday (Music Box)';
    }
    if (statusEl) {
      if (isMuted) statusEl.textContent = 'Muted';
      else statusEl.textContent = isPlaying ? 'Playing softly' : 'Paused · Tap play';
    }
  }

  function applyGain() {
    var effective = isMuted ? 0 : volume;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(effective, audioCtx.currentTime, 0.03);
    }
    if (customAudioEl) {
      customAudioEl.volume = effective;
      customAudioEl.muted = isMuted;
    }
  }

  function play() {
    if (isPlaying) return;
    isPlaying = true;
    saveSessionPrefs();

    if (customUrl) {
      if (!customAudioEl) {
        customAudioEl = new Audio(customUrl);
        customAudioEl.loop = true;
      }
      applyGain();
      customAudioEl.play().catch(function () {
        // Fallback to music box if custom file is missing or blocked
        customUrl = '';
        ensureContext();
        scheduleNextNote();
        updateUI();
      });
    } else {
      ensureContext();
      applyGain();
      scheduleNextNote();
    }
    updateUI();
  }

  function pause() {
    isPlaying = false;
    saveSessionPrefs();
    if (schedulerTimer) {
      clearTimeout(schedulerTimer);
      schedulerTimer = null;
    }
    if (customAudioEl) {
      customAudioEl.pause();
    }
    updateUI();
  }

  function playSparkleArpeggio(notes, intervalMs) {
    if (isMuted) return;
    var ctx = ensureContext();
    if (!ctx || !masterGain) return;
    notes.forEach(function (freq, idx) {
      setTimeout(function () {
        playMusicBoxNote(freq, 0.55, 0);
      }, idx * (intervalMs || 95));
    });
  }

  global.MituAudio = {
    init: function (musicConfig) {
      loadSessionPrefs();
      toggleBtn = document.getElementById('music-toggle-btn');
      muteBtn = document.getElementById('music-mute-btn');
      volumeSlider = document.getElementById('music-volume-slider');
      titleEl = document.getElementById('music-track-title');
      statusEl = document.getElementById('music-status-label');

      this.setSource(musicConfig);

      if (toggleBtn && !toggleBtn.dataset.bound) {
        toggleBtn.dataset.bound = '1';
        toggleBtn.addEventListener('click', function () {
          if (isPlaying) pause();
          else play();
        });
      }

      if (muteBtn && !muteBtn.dataset.bound) {
        muteBtn.dataset.bound = '1';
        muteBtn.addEventListener('click', function () {
          isMuted = !isMuted;
          applyGain();
          saveSessionPrefs();
          updateUI();
        });
      }

      if (volumeSlider && !volumeSlider.dataset.bound) {
        volumeSlider.dataset.bound = '1';
        volumeSlider.addEventListener('input', function (e) {
          volume = Number(e.target.value) / 100;
          if (volume > 0 && isMuted) isMuted = false;
          applyGain();
          saveSessionPrefs();
          updateUI();
        });
      }

      updateUI();
    },

    setSource: function (musicConfig) {
      var nextUrl = musicConfig && musicConfig.customAudioUrl ? String(musicConfig.customAudioUrl).trim() : '';
      trackTitle =
        (musicConfig && musicConfig.trackTitle) ||
        (nextUrl ? 'Custom Birthday Track' : 'Happy Birthday (Music Box)');

      if (nextUrl !== customUrl) {
        var wasPlaying = isPlaying;
        pause();
        customUrl = nextUrl;
        if (customAudioEl) {
          customAudioEl.pause();
          customAudioEl = null;
        }
        if (wasPlaying) play();
      }
      updateUI();
    },

    play: play,
    pause: pause,

    playRevealChime: function () {
      playSparkleArpeggio([523.25, 659.25, 783.99, 1046.5], 90);
    },

    playEnvelopeChime: function () {
      playSparkleArpeggio([440, 554.37, 659.25], 80);
    },

    playWishChime: function () {
      playSparkleArpeggio([392.0, 493.88, 587.33, 783.99, 987.77], 110);
    }
  };
})(window);
