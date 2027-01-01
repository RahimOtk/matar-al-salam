/* مطر السلام — interactions: filters, ratings (Supabase), music player, rain, font size */
(function () {
  "use strict";

  /* ---------- character filters ---------- */
  var filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var f = btn.getAttribute("data-filter");
      document.querySelectorAll(".char-card").forEach(function (card) {
        card.style.display = (f === "all" || card.getAttribute("data-allegiance") === f) ? "" : "none";
      });
    });
  });

  /* ---------- theme (dark default, saved) ---------- */
  var themeBtn = document.getElementById("theme-btn");
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    if (themeBtn) themeBtn.textContent = t === "light" ? "🌙" : "☀️";
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem("ms-theme"); } catch (e) {}
  applyTheme(savedTheme === "light" ? "light" : "dark");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    try { localStorage.setItem("ms-theme", next); } catch (e) {}
    applyTheme(next);
  });

  /* ---------- search (chapters + characters) ---------- */
  var searchInput = document.getElementById("site-search");
  var searchEmpty = document.getElementById("search-empty");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var q = searchInput.value.trim();
      var hits = 0;
      document.querySelectorAll("[data-search]").forEach(function (el) {
        var ok = !q || el.getAttribute("data-search").indexOf(q) !== -1;
        el.style.display = ok ? "" : "none";
        if (ok) hits++;
      });
      if (searchEmpty) searchEmpty.style.display = q && !hits ? "" : "none";
    });
  }

  /* ---------- resume reading ---------- */
  var resumeBtn = document.getElementById("resume-btn");
  var savedProg = null;
  try { savedProg = JSON.parse(localStorage.getItem("ms-progress") || "null"); } catch (e) {}
  if (resumeBtn && savedProg && savedProg.chapter) {
    resumeBtn.style.display = "";
    resumeBtn.href = "chapter-" + savedProg.chapter + ".html";
    resumeBtn.textContent = "📖 أكمل القراءة — الفصل " + savedProg.chapter;
  }

  var SB_URL = "https://pxtxbymaynhjgjzebblu.supabase.co";
  var SB_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4dHhieW1heW5oamdqemViYmx1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3Mzc1MzksImV4cCI6MjExNDMxMzUzOX0.O4hUmMlliHZxqY1MRjKWF8zob9ZpNf8nAaMZ4KaqTiI";
  var sb = null;
  if (window.supabase && window.supabase.createClient) {
    sb = window.supabase.createClient(SB_URL, SB_ANON_KEY);
  }
  var listEl = document.getElementById("reviews-list");
  var emptyEl = document.getElementById("reviews-empty");
  var loadingEl = document.getElementById("reviews-loading");
  var loadErrEl = document.getElementById("reviews-error");
  function starStr(n) { return "★".repeat(n) + "☆".repeat(5 - n); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      return d.getDate() + " " + AR_MONTHS[d.getMonth()] + " " + d.getFullYear();
    } catch (e) { return ""; }
  }
  function renderReview(r) {
    var div = document.createElement("div");
    div.className = "review";
    div.innerHTML =
      '<div class="r-head"><span class="r-name"></span>' +
      '<span class="r-stars">' + starStr(Math.max(1, Math.min(5, r.stars || 5))) + '</span>' +
      '<span class="muted" style="font-size:13px"></span></div><p></p>';
    div.querySelector(".r-name").textContent = r.name || "قارئ";
    div.querySelector(".muted").textContent = r.created_at ? " · " + fmtDate(r.created_at) : "";
    div.querySelector("p").textContent = r.text || "";
    return div;
  }
  function loadReviews() {
    if (!listEl) return;
    if (!sb) {
      if (loadingEl) loadingEl.style.display = "none";
      if (loadErrEl) loadErrEl.style.display = "";
      return;
    }
    sb.from("reviews").select("name,stars,text,created_at").order("created_at", { ascending: false })
      .then(function (res) {
        if (loadingEl) loadingEl.style.display = "none";
        if (res.error) {
          if (loadErrEl) loadErrEl.style.display = "";
          return;
        }
        var list = res.data || [];
        listEl.innerHTML = "";
        if (emptyEl) emptyEl.style.display = list.length ? "none" : "";
        list.forEach(function (r) { listEl.appendChild(renderReview(r)); });
      });
  }
  loadReviews();

  var picked = 0;
  var starBtns = document.querySelectorAll("#star-picker button");
  function paintStars(n) {
    starBtns.forEach(function (b, i) { b.classList.toggle("lit", i < n); });
  }
  starBtns.forEach(function (b, i) {
    b.addEventListener("click", function () { picked = i + 1; paintStars(picked); });
    b.addEventListener("mouseenter", function () { paintStars(i + 1); });
    b.addEventListener("mouseleave", function () { paintStars(picked); });
  });
  var form = document.getElementById("rate-form");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = document.getElementById("rate-name").value.trim();
      var comment = document.getElementById("rate-comment").value.trim();
      var doneEl = document.getElementById("rate-done");
      var errEl = document.getElementById("rate-error");
      var formErrEl = document.getElementById("rate-form-error");
      var submitBtn = document.getElementById("rate-submit");
      if (doneEl) doneEl.style.display = "none";
      if (errEl) errEl.style.display = "none";
      function showFormError(msg) {
        if (formErrEl) { formErrEl.textContent = msg; formErrEl.style.display = ""; }
      }
      if (formErrEl) formErrEl.style.display = "none";
      if (!picked) { showFormError("اختر عدد النجوم أولاً ⭐"); return; }
      if (!comment) { showFormError("اكتب رأيك من فضلك"); return; }
      if (!sb) {
        if (errEl) errEl.style.display = "";
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      sb.from("reviews").insert({ name: name || "قارئ", stars: picked, text: comment })
        .then(function (res) {
          if (submitBtn) submitBtn.disabled = false;
          if (res.error) {
            if (errEl) errEl.style.display = "";
            return;
          }
          form.reset();
          picked = 0;
          paintStars(0);
          if (doneEl) doneEl.style.display = "";
          loadReviews();
          document.getElementById("reviews-list").scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });
  }

  /* ---------- font size on chapter pages ---------- */
  var body = document.querySelector(".chapter-body");
  var fs = 18.5;
  var minus = document.getElementById("font-minus");
  var plus = document.getElementById("font-plus");
  if (body && minus && plus) {
    minus.addEventListener("click", function () { fs = Math.max(15, fs - 1.5); body.style.fontSize = fs + "px"; });
    plus.addEventListener("click", function () { fs = Math.min(24, fs + 1.5); body.style.fontSize = fs + "px"; });
  }

  /* ---------- reading progress (bar + save position) ---------- */
  var prog = document.getElementById("progress");
  var chapterBody = document.querySelector(".chapter-body");
  var chapterNum = chapterBody ? parseInt(chapterBody.getAttribute("data-chapter"), 10) : 0;
  var lastSave = 0;
  function saveProgress() {
    if (!chapterNum) return;
    var now = Date.now();
    if (now - lastSave < 1000) return;
    lastSave = now;
    try {
      localStorage.setItem("ms-progress", JSON.stringify({
        chapter: chapterNum, scroll: window.scrollY, at: now
      }));
    } catch (e) {}
  }
  if (prog || chapterNum) {
    window.addEventListener("scroll", function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (prog) prog.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
      saveProgress();
    }, { passive: true });
  }
  /* restore saved scroll position on the chapter page */
  if (chapterNum) {
    try {
      var p = JSON.parse(localStorage.getItem("ms-progress") || "null");
      if (p && p.chapter === chapterNum && p.scroll > 200) {
        window.addEventListener("load", function () {
          setTimeout(function () { window.scrollTo(0, p.scroll); }, 150);
        });
      }
    } catch (e) {}
  }

  /* ---------- share buttons (chapter pages) ---------- */
  var shareCopy = document.getElementById("share-copy");
  var shareDone = document.getElementById("share-done");
  if (shareCopy) {
    shareCopy.addEventListener("click", function () {
      var url = window.location.href;
      function done() { if (shareDone) shareDone.style.display = ""; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { fallbackCopy(url); done(); });
      } else { fallbackCopy(url); done(); }
      function fallbackCopy(text) {
        var ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* ---------- Chapter 7 notify form (local only for now) ---------- */
  var notifyForm = document.getElementById("notify-form");
  if (notifyForm) {
    var savedEmail = null;
    try { savedEmail = localStorage.getItem("ch7-notify"); } catch (e) {}
    if (savedEmail) {
      var doneEl = document.getElementById("notify-done");
      if (doneEl) { doneEl.textContent = "✓ بريدك محفوظ (" + savedEmail + ") — سنعلمك عند صدور الفصل السابع."; doneEl.style.display = ""; }
    }
    notifyForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var emailEl = document.getElementById("notify-email");
      var done = document.getElementById("notify-done");
      var err = document.getElementById("notify-error");
      var email = emailEl ? emailEl.value.trim() : "";
      if (done) done.style.display = "none";
      if (err) err.style.display = "none";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (err) err.style.display = "";
        return;
      }
      try { localStorage.setItem("ch7-notify", email); } catch (e) {}
      if (done) done.style.display = "";
    });
  }

  /* ---------- music player (circular FAB, collapsed by default) ---------- */
  var audio = document.getElementById("chapter-audio");
  var playBtn = document.getElementById("play-btn");
  var fab = document.getElementById("music-fab");
  var fabClose = document.getElementById("fab-close");
  var vol = document.getElementById("vol");
  var muteBtn = document.getElementById("mute-btn");
  var rainBtn = document.getElementById("rain-btn");
  var trackState = document.getElementById("track-state");
  if (audio && playBtn) {
    audio.volume = vol ? parseFloat(vol.value) : 0.8;
    playBtn.addEventListener("click", function () {
      /* first tap expands the panel, then toggles play/pause */
      if (fab && !fab.classList.contains("open")) fab.classList.add("open");
      if (audio.paused) {
        audio.play().catch(function () { /* autoplay blocked until gesture */ });
      } else {
        audio.pause();
      }
    });
    if (fabClose) fabClose.addEventListener("click", function () {
      if (fab) fab.classList.remove("open");
    });
    audio.addEventListener("play", function () {
      playBtn.textContent = "⏸";
      if (trackState) trackState.textContent = "تُعزف الآن…";
    });
    audio.addEventListener("pause", function () {
      playBtn.textContent = "▶";
      if (trackState) trackState.textContent = "متوقفة — اضغط تشغيل";
    });
    if (vol) vol.addEventListener("input", function () {
      audio.volume = parseFloat(vol.value);
      audio.muted = false;
      if (muteBtn) muteBtn.textContent = "🔊 كتم";
    });
    if (muteBtn) muteBtn.addEventListener("click", function () {
      audio.muted = !audio.muted;
      muteBtn.textContent = audio.muted ? "🔇 مكتوم" : "🔊 كتم";
    });
  }

  /* ---------- faint rain (WebAudio noise, generated locally) ---------- */
  var rainCtx = null, rainSrc = null, rainGain = null, rainOn = false;
  function startRain() {
    if (!rainCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      rainCtx = new AC();
      var seconds = 3;
      var buffer = rainCtx.createBuffer(1, rainCtx.sampleRate * seconds, rainCtx.sampleRate);
      var data = buffer.getChannelData(0);
      var last = 0;
      for (var i = 0; i < data.length; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      rainSrc = rainCtx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;
      var filter = rainCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1400;
      rainGain = rainCtx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(filter); filter.connect(rainGain); rainGain.connect(rainCtx.destination);
      rainSrc.start();
    }
    rainCtx.resume();
    rainGain.gain.setTargetAtTime(0.05, rainCtx.currentTime, 0.8);
    rainOn = true;
    if (rainBtn) { rainBtn.textContent = "🌧️ المطر يعمل"; rainBtn.classList.add("on"); }
  }
  function stopRain() {
    if (rainCtx && rainGain) rainGain.gain.setTargetAtTime(0, rainCtx.currentTime, 0.4);
    rainOn = false;
    if (rainBtn) { rainBtn.textContent = "🌧️ مطر خفيف"; rainBtn.classList.remove("on"); }
  }
  if (rainBtn) rainBtn.addEventListener("click", function () { rainOn ? stopRain() : startRain(); });
})();
