/**
 * MITU — Birthday Surprise Configuration & Local Storage Manager
 * --------------------------------------------------------------------------
 * Edit values here directly before uploading to InfinityFree, OR use the
 * in-app "Personalize" panel and click "Export config.js" to download an
 * updated copy of this file automatically.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'mitu_birthday_config_v1';

  var DEFAULT_CONFIG = {
    name: 'MITU',
    relationship: 'Female Best Friend',
    birthdayDate: '8 December 2026',
    mainGreeting: 'HAPPY BIRTHDAY MITU!',
    secondaryGreeting: 'Today is all about celebrating an amazing friend like you.',
    theme: 'dark',
    calendarNote: 'The day an extraordinary best friend was born.',
    storyIntro:
      'From the first day we clicked to every late-night laugh since — this is a celebration of a friendship that feels like home.',

    // Replace these default keepsake frames with MITU's real photos anytime
    // (e.g., "./photos/mitu-1.jpg") via this array or the Personalize drawer.
    photos: [
      {
        src: './src/assets/images/keepsake_velvet_bouquet_1796537338391.jpg',
        title: 'Grace & Golden Moments',
        dateLabel: 'Keepsake Frame 01 · Replaceable Photo Slot',
        message: 'Every celebration feels brighter simply because you are part of the story.',
        transition: 'fade'
      },
      {
        src: './src/assets/images/keepsake_golden_lanterns_1796537337234.jpg',
        title: 'Wishes Rising High',
        dateLabel: 'Keepsake Frame 02 · Replaceable Photo Slot',
        message: 'For all the dreams you quietly carry — may this new year light up every single one.',
        transition: 'zoom'
      },
      {
        src: './src/assets/images/keepsake_celebration_table_1796537337836.jpg',
        title: 'Laughter & Sparklers',
        dateLabel: 'Keepsake Frame 03 · Replaceable Photo Slot',
        message: 'Here is to endless inside jokes, long talks, and spontaneous celebrations.',
        transition: 'slide-right'
      },
      {
        src: './src/assets/images/keepsake_gift_box_1796537338647.jpg',
        title: 'Wrapped in Gratitude',
        dateLabel: 'Keepsake Frame 04 · Replaceable Photo Slot',
        message: 'Thank you for being the kind of best friend people wish for their whole lives.',
        transition: 'slide-left'
      },
      {
        src: './src/assets/images/keepsake_finale_fireworks_1796537339379.jpg',
        title: '8 December 2026',
        dateLabel: 'Keepsake Frame 05 · Replaceable Photo Slot',
        message: 'Tonight the sky shines in champagne gold for you, Mitu.',
        transition: 'blur'
      }
    ],

    // Secret Scratch-to-Reveal Photo Cards (upload MITU's real photos in Personalize)
    scratchPhotos: [
      {
        src: './src/assets/images/keepsake_velvet_bouquet_1796537338391.jpg',
        title: 'Secret Memory 01',
        caption: 'First golden moment hidden under the foil ✨'
      },
      {
        src: './src/assets/images/keepsake_golden_lanterns_1796537337234.jpg',
        title: 'Secret Memory 02',
        caption: 'Wishes & smiles glowing just for you 💖'
      },
      {
        src: './src/assets/images/keepsake_celebration_table_1796537337836.jpg',
        title: 'Secret Memory 03',
        caption: 'Unforgettable laughter we will always keep 🎉'
      },
      {
        src: './src/assets/images/keepsake_gift_box_1796537338647.jpg',
        title: 'Secret Memory 04',
        caption: 'One more surprise wrapped in gold for MITU 🎁'
      }
    ],

    reasons: [
      {
        icon: 'fa-solid fa-heart',
        title: 'Your Beautiful Friendship',
        description:
          'You show up with honesty, loyalty, and warmth that turns ordinary days into lifelong memories.'
      },
      {
        icon: 'fa-solid fa-hand-holding-heart',
        title: 'Your Kindness',
        description:
          'You notice the little things others miss and always know how to make people feel genuinely cared for.'
      },
      {
        icon: 'fa-solid fa-camera-retro',
        title: 'Your Unforgettable Memories',
        description:
          'Every hangout, late-night chat, and silly inside joke with you becomes a story worth retelling.'
      },
      {
        icon: 'fa-solid fa-face-smile-beam',
        title: 'Your Ability to Make People Smile',
        description:
          'One laugh from you can shift the entire mood of a room and turn a heavy day around.'
      },
      {
        icon: 'fa-solid fa-gem',
        title: 'Your Unique Personality',
        description:
          'Authentic, thoughtful, vibrant, and effortlessly yourself — there is truly no one else like you, Mitu.'
      }
    ],

    storyPillars: [
      {
        kicker: 'Our Friendship Story',
        title: 'How It All Started',
        description:
          'Add your personal memory here: how you and Mitu first became friends and the moment you knew she was someone truly special.'
      },
      {
        kicker: 'Special Memories',
        title: 'Unforgettable Chapters',
        description:
          'Add your favorite shared trip, rainy-day conversation, or spontaneous celebration that neither of you will ever forget.'
      },
      {
        kicker: 'Favorite Moments',
        title: 'Little Things That Matter',
        description:
          'The endless voice notes, shared snacks, honest advice, and laughing until it hurts over nothing at all.'
      }
    ],

    timeline: [
      {
        year: 'Chapter 01 · First Hello',
        title: 'Where Our Friendship Began',
        description:
          'Update this card with the year or place you met Mitu and your very first impression of her.'
      },
      {
        year: 'Chapter 02 · Growing Closer',
        title: 'Late-Night Talks & Inside Jokes',
        description:
          'The season where quick chats turned into hours of talking about everything and nothing.'
      },
      {
        year: 'Chapter 03 · Through Everything',
        title: 'Always In Each Other’s Corner',
        description:
          'Through busy days, wins, and challenges, you proved what a true best friend really means.'
      },
      {
        year: '8 December 2026 · Today',
        title: 'Celebrating You, Mitu',
        description:
          'A whole day dedicated to honoring your kindness, your laughter, and the brilliant year ahead.'
      }
    ],

    quotes: [
      {
        text: 'A true best friend is the one who walks in with sunshine even on the days you forgot how to smile.',
        author: 'For MITU · On Her Birthday'
      },
      {
        text: 'Good friends know all your stories; best friends helped you live the brightest ones.',
        author: 'Friendship Archive'
      },
      {
        text: 'Some people make the world feel louder; you make it feel kinder, warmer, and infinitely happier.',
        author: 'Always Grateful for You'
      },
      {
        text: 'Side by side or miles apart, real friendship keeps its own quiet, unbreakable rhythm.',
        author: '8 December 2026'
      }
    ],

    letter:
      'Dear Mitu,\n\nHappy Birthday! I hope your special day is filled with happiness, laughter and beautiful memories.\n\nThank you for being such an amazing best friend. I am lucky to have a friend like you.\n\nMay your new year bring you countless reasons to smile.\n\nStay happy, keep smiling and always be yourself.\n\nHappy Birthday, Mitu! ❤️',

    music: {
      customAudioUrl: '',
      trackTitle: 'Happy Birthday (Music Box)'
    },

    finale: {
      title: 'HAPPY BIRTHDAY MITU',
      subtitle: 'Thank you for being my amazing best friend.',
      message: 'May your life always be filled with happiness, success and beautiful memories.',
      photo: './src/assets/images/keepsake_velvet_bouquet_1796537338391.jpg',
      backdropPhoto: './src/assets/images/keepsake_finale_fireworks_1796537339379.jpg',
      frameCaption: 'Here is to another year of laughter, adventures, and unbreakable friendship.'
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeConfig(base, override) {
    var result = deepClone(base);
    if (!override || typeof override !== 'object') {
      return result;
    }
    Object.keys(override).forEach(function (key) {
      if (Array.isArray(override[key])) {
        result[key] = deepClone(override[key]);
      } else if (override[key] && typeof override[key] === 'object' && result[key] && typeof result[key] === 'object') {
        result[key] = mergeConfig(result[key], override[key]);
      } else if (override[key] !== undefined) {
        result[key] = override[key];
      }
    });
    return result;
  }

  global.MITU_DEFAULT_CONFIG = DEFAULT_CONFIG;

  global.MituConfigStore = {
    load: function () {
      try {
        var raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return deepClone(DEFAULT_CONFIG);
        var parsed = JSON.parse(raw);
        return mergeConfig(DEFAULT_CONFIG, parsed);
      } catch (e) {
        return deepClone(DEFAULT_CONFIG);
      }
    },

    save: function (cfg) {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        return true;
      } catch (e) {
        return false;
      }
    },

    reset: function () {
      try {
        global.localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        // ignore storage errors
      }
      return deepClone(DEFAULT_CONFIG);
    },

    exportAsJsFile: function (cfg) {
      var serialized = JSON.stringify(cfg, null, 2);
      var fileBody =
        '/* Personalized MITU Birthday Configuration — Replace js/config.js before uploading */\n' +
        '(function (global) {\n' +
        '  "use strict";\n' +
        '  var CUSTOM = ' +
        serialized +
        ';\n' +
        '  global.MITU_DEFAULT_CONFIG = CUSTOM;\n' +
        '  global.MituConfigStore = {\n' +
        '    load: function () { return JSON.parse(JSON.stringify(CUSTOM)); },\n' +
        '    save: function (c) { try { localStorage.setItem("' +
        STORAGE_KEY +
        '", JSON.stringify(c)); } catch (e) {} return true; },\n' +
        '    reset: function () { try { localStorage.removeItem("' +
        STORAGE_KEY +
        '"); } catch (e) {} return JSON.parse(JSON.stringify(CUSTOM)); },\n' +
        '    exportAsJsFile: function () {}\n' +
        '  };\n' +
        '})(window);\n';

      var blob = new Blob([fileBody], { type: 'application/javascript;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'config.js';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    }
  };
})(window);
