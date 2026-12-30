/* ============================================================
   For H — interactions
   Starfield, 3D heart, tap bursts, and a small WebAudio chime.
   No libraries, no build step.
   ============================================================ */

(function () {
  "use strict";

  var heartBtn = document.getElementById("heartBtn");
  var card = document.getElementById("card");
  var mainMsg = document.getElementById("mainMsg");
  var subMsg = document.getElementById("subMsg");
  var cardFoot = document.getElementById("cardFoot");
  var hint = document.getElementById("hint");
  var counter = document.getElementById("counter");
  var tapCountEl = document.getElementById("tapCount");
  var soundBtn = document.getElementById("soundBtn");
  var soundIcon = document.getElementById("soundIcon");
  var canvas = document.getElementById("bg");

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STORAGE_KEY = "forh.sound";

  var taps = 0;
  var activeParticles = 0;
  var MAX_PARTICLES = 140;

  /* ---------------------------------------------------------
     Copy
     --------------------------------------------------------- */
  var notes = [
    "أجمل حاجة في حياتي ✨",
    "ضحكتك بتظبط يومي كله 🥰",
    "ربنا يخليكي ليا دايماً 💫",
    "وجودك بيفرق في كل حاجة 💖",
    "أحلى صدفة حصلتلي 🌸",
    "قلبي عندك على طول ❤️",
    "كل يوم بحبك أكتر 🌙"
  ];

  var milestoneNotes = {
    5: "خمس ضغطات وقلبي بيدق أسرع 💓",
    10: "عشر مرات.. ولسه نفسي أفضل أدوس طول اليوم 💞",
    15: "خلاص بقى، أنا واقع فيكي رسمي 😅❤️"
  };

  /* ---------------------------------------------------------
     Sound — a soft arpeggio built with WebAudio
     --------------------------------------------------------- */
  var audioCtx = null;
  var soundOn = true;

  try {
    var saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "off") soundOn = false;
  } catch (e) {
    /* storage can be blocked; default stays on */
  }

  function renderSoundButton() {
    soundIcon.textContent = soundOn ? "🔊" : "🔇";
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.setAttribute("aria-label", soundOn ? "كتم الصوت" : "تشغيل الصوت");
    soundBtn.classList.toggle("muted", !soundOn);
  }

  function getAudio() {
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function playChime(rich) {
    if (!soundOn) return;
    var ac = getAudio();
    if (!ac) return;

    var notesHz = rich
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [659.25, 783.99, 1046.5];
    var start = ac.currentTime + 0.01;
    var gap = rich ? 0.075 : 0.06;

    var master = ac.createGain();
    master.gain.value = 0.9;

    var tone = ac.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2600;
    tone.Q.value = 0.6;

    master.connect(tone);
    tone.connect(ac.destination);

    notesHz.forEach(function (freq, i) {
      var t = start + i * gap;
      var peak = rich ? 0.11 : 0.085;

      [0, 3].forEach(function (detune) {
        var osc = ac.createOscillator();
        var gain = ac.createGain();

        osc.type = detune ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, t);
        osc.detune.setValueAtTime(detune, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(peak / (detune ? 2 : 1), t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

        osc.connect(gain);
        gain.connect(master);

        osc.start(t);
        osc.stop(t + 0.6);
      });
    });
  }

  soundBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    soundOn = !soundOn;
    renderSoundButton();
    try {
      window.localStorage.setItem(STORAGE_KEY, soundOn ? "on" : "off");
    } catch (e) {
      /* ignore */
    }
    if (soundOn) playChime(false);
  });

  renderSoundButton();

  /* ---------------------------------------------------------
     Title: reveal word by word when the card appears
     --------------------------------------------------------- */
  (function splitTitle() {
    var words = (mainMsg.textContent || "").trim().split(/\s+/).filter(Boolean);
    mainMsg.textContent = "";
    words.forEach(function (word, i) {
      var span = document.createElement("span");
      span.className = "word";
      span.textContent = word;
      span.style.animationDelay = (0.15 + i * 0.085).toFixed(2) + "s";
      mainMsg.appendChild(span);
      if (i < words.length - 1) mainMsg.appendChild(document.createTextNode(" "));
    });
  })();

  /* ---------------------------------------------------------
     Tap handling
     --------------------------------------------------------- */
  function burst(x, y) {
    if (prefersReduced) return;

    var wave = document.createElement("div");
    wave.className = "shockwave";
    wave.style.left = x + "px";
    wave.style.top = y + "px";
    document.body.appendChild(wave);
    window.setTimeout(function () {
      wave.remove();
    }, 1000);

    if (activeParticles > MAX_PARTICLES) return;

    var emojis = ["❤️", "💖", "✨", "💕", "💫", "🌸"];
    var count = 20;

    for (var i = 0; i < count; i++) {
      var spark = document.createElement("span");
      spark.className = "spark";
      spark.textContent = emojis[Math.floor(Math.random() * emojis.length)];

      var angle = Math.random() * Math.PI * 2;
      var distance = 60 + Math.random() * 170;
      var tx = Math.cos(angle) * distance;
      var ty = Math.sin(angle) * distance - 70;

      spark.style.left = x + "px";
      spark.style.top = y + "px";
      spark.style.fontSize = 13 + Math.random() * 16 + "px";
      spark.style.setProperty("--tx", tx.toFixed(0) + "px");
      spark.style.setProperty("--ty", ty.toFixed(0) + "px");
      spark.style.setProperty("--rot", ((Math.random() - 0.5) * 160).toFixed(0) + "deg");
      spark.style.animationDelay = (Math.random() * 0.12).toFixed(2) + "s";

      document.body.appendChild(spark);
      activeParticles++;

      window.setTimeout(function (node) {
        return function () {
          node.remove();
          activeParticles--;
        };
      }(spark), 1700);
    }
  }

  function confetti() {
    if (prefersReduced) return;

    var emojis = ["❤️", "💖", "💘", "✨", "🌹", "💞"];
    var originX = window.innerWidth / 2;
    var originY = window.innerHeight * 0.22;

    for (var i = 0; i < 26; i++) {
      var bit = document.createElement("span");
      bit.className = "confetti";
      bit.textContent = emojis[Math.floor(Math.random() * emojis.length)];

      var tx = (Math.random() - 0.5) * window.innerWidth * 0.9;
      var ty = window.innerHeight * (0.35 + Math.random() * 0.55);

      bit.style.left = originX + (Math.random() - 0.5) * 80 + "px";
      bit.style.top = originY + "px";
      bit.style.fontSize = 14 + Math.random() * 14 + "px";
      bit.style.setProperty("--tx", tx.toFixed(0) + "px");
      bit.style.setProperty("--ty", ty.toFixed(0) + "px");
      bit.style.setProperty("--rot", ((Math.random() - 0.5) * 240).toFixed(0) + "deg");
      bit.style.animationDelay = (Math.random() * 0.25).toFixed(2) + "s";

      document.body.appendChild(bit);
      window.setTimeout(function (node) {
        return function () {
          node.remove();
        };
      }(bit), 2900);
    }
  }

  function swapSub(text) {
    subMsg.classList.add("swap");
    window.setTimeout(function () {
      subMsg.textContent = text;
      subMsg.classList.remove("swap");
    }, 200);
  }

  heartBtn.addEventListener("click", function (event) {
    taps++;
    tapCountEl.textContent = String(taps);
    counter.classList.add("show");
    counter.classList.remove("bump");
    void counter.offsetWidth;
    counter.classList.add("bump");
    hint.classList.add("hide");

    var first = taps === 1;
    if (first) {
      card.classList.add("show");
      window.setTimeout(function () {
        cardFoot.textContent = "من قلبي ❤️";
        cardFoot.classList.add("show");
      }, 900);
    }

    if (taps > 1) {
      var milestone = milestoneNotes[taps];
      swapSub(milestone || notes[(taps - 2) % notes.length]);
    }

    var rect = heartBtn.getBoundingClientRect();
    var x = event.clientX || rect.left + rect.width / 2;
    var y = event.clientY || rect.top + rect.height / 2;

    burst(x, y);
    playChime(Boolean(milestoneNotes[taps]));

    if (milestoneNotes[taps]) confetti();

    if (navigator.vibrate) {
      try {
        navigator.vibrate(milestoneNotes[taps] ? [12, 40, 18] : 10);
      } catch (e) {
        /* ignore */
      }
    }
  });

  /* ---------------------------------------------------------
     3D tilt with pointer / touch
     --------------------------------------------------------- */
  var targetX = 0;
  var targetY = 0;
  var currentX = 0;
  var currentY = 0;
  var tilting = false;

  function point(clientX, clientY) {
    targetX = (window.innerWidth / 2 - clientX) / 16;
    targetY = (window.innerHeight / 2 - clientY) / 16;
    if (!tilting) {
      tilting = true;
      requestAnimationFrame(animateTilt);
    }
  }

  function resetTilt() {
    targetX = 0;
    targetY = 0;
    if (!tilting) {
      tilting = true;
      requestAnimationFrame(animateTilt);
    }
  }

  function animateTilt() {
    currentX += (targetX - currentX) * 0.12;
    currentY += (targetY - currentY) * 0.12;
    heartBtn.style.setProperty("--rx", currentY.toFixed(2) + "deg");
    heartBtn.style.setProperty("--ry", currentX.toFixed(2) + "deg");

    if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
      requestAnimationFrame(animateTilt);
    } else {
      tilting = false;
    }
  }

  if (!prefersReduced && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("mousemove", function (event) {
      point(event.clientX, event.clientY);
    });
    window.addEventListener("mouseleave", resetTilt);
  }

  window.addEventListener(
    "touchmove",
    function (event) {
      if (!prefersReduced && event.touches.length) {
        point(event.touches[0].clientX, event.touches[0].clientY);
      }
    },
    { passive: true }
  );
  window.addEventListener("touchend", resetTilt, { passive: true });

  /* ---------------------------------------------------------
     Background: stars + floating hearts on a canvas
     --------------------------------------------------------- */
  var ctx = canvas.getContext("2d");
  var width = 0;
  var height = 0;
  var stars = [];
  var hearts = [];
  var running = false;

  function makeStars() {
    stars = [];
    var count = Math.min(130, Math.max(45, Math.round((width * height) / 20000)));

    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.5 + Math.random() * 1.5,
        speed: 0.06 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.5 + Math.random() * 1.6
      });
    }
  }

  function makeHearts() {
    hearts = [];
    if (prefersReduced) return;

    var count = Math.min(16, Math.max(6, Math.round(width / 90)));

    for (var i = 0; i < count; i++) {
      hearts.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 6 + Math.random() * 14,
        speed: 0.12 + Math.random() * 0.35,
        sway: 0.4 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.05 + Math.random() * 0.16
      });
    }
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeStars();
    makeHearts();
  }

  function drawHeart(x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 6.4);
    ctx.bezierCurveTo(-9, -1.6, -7.4, -10, -3.6, -10);
    ctx.bezierCurveTo(-1.4, -10, 0, -8.4, 0, -6.6);
    ctx.bezierCurveTo(0, -8.4, 1.4, -10, 3.6, -10);
    ctx.bezierCurveTo(7.4, -10, 9, -1.6, 0, 6.4);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 138, 175, " + alpha.toFixed(3) + ")";
    ctx.fill();
    ctx.restore();
  }

  var start = performance.now();

  function frame(now) {
    var t = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.y -= s.speed;
      if (s.y < -2) {
        s.y = height + 2;
        s.x = Math.random() * width;
      }
      var glow = 0.35 + 0.35 * Math.sin(t * s.twinkle + s.phase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 214, 230, " + glow.toFixed(3) + ")";
      ctx.fill();
    }

    for (var j = 0; j < hearts.length; j++) {
      var h = hearts[j];
      h.y -= h.speed;
      if (h.y < -30) {
        h.y = height + 30;
        h.x = Math.random() * width;
      }
      var drift = Math.sin(t * h.sway + h.phase) * 14;
      drawHeart(h.x + drift, h.y, h.size, h.alpha);
    }

    if (!document.hidden) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  function startLoop() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) startLoop();
  });

  resize();
  startLoop();
})();
