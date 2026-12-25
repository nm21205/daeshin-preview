/* =========================================================================
   대신탁송 · 카드탁송대리운전 — js/app.js
   스크롤 진행 바 · 등장 모션 · 차종 갤러리 틸트/라이트박스 · 절차선 채움 ·
   패럴랙스 · 모바일 메뉴 · 설정(config.js) 반영
   ========================================================================= */
(function () {
  "use strict";

  var CFG = window.DAESHIN_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };

  /* ---------------------------------------------------------------------
     1. config.js 값 반영 ([data-cfg], 보험·과태료 표)
     --------------------------------------------------------------------- */
  function cfgGet(path) {
    return path.split(".").reduce(function (o, k) { return (o && typeof o === "object" && k in o) ? o[k] : undefined; }, CFG);
  }
  $$("[data-cfg]").forEach(function (el) {
    var v = cfgGet(el.getAttribute("data-cfg"));
    if (typeof v === "string" && v) el.textContent = v;
  });

  function renderPolicyTable(sel, cfgKey, rowsKey, labelKey, valueKey) {
    var tbody = $(sel);
    if (!tbody) return;
    var cfg = CFG[cfgKey];
    if (!cfg || !Array.isArray(cfg[rowsKey])) return;
    var empty = cfg.emptyText || "";
    var html = "";
    cfg[rowsKey].forEach(function (row) {
      var label = row[labelKey] || "";
      var value = row[valueKey] || empty;
      var isTbd = !row[valueKey];
      html += "<tr><th scope=\"row\">" + escapeHtml(label) + "</th><td>" +
        (isTbd ? "<span class=\"tbd\">" + escapeHtml(value) + "</span>" : escapeHtml(value)) + "</td></tr>";
    });
    if (html) tbody.innerHTML = html;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c];
    });
  }
  renderPolicyTable("#insuranceRows", "insurance", "rows", "coverage", "limit");
  renderPolicyTable("#fineRows", "fines", "rows", "item", "detail");
  if (CFG.insurance && CFG.insurance.notice) { var n1 = $("#insuranceNotice"); if (n1) n1.textContent = CFG.insurance.notice; }
  if (CFG.fines && CFG.fines.notice) { var n2 = $("#fineNotice"); if (n2) n2.textContent = CFG.fines.notice; }

  /* ---------------------------------------------------------------------
     2. 스크롤 등장 모션 (stagger)
     --------------------------------------------------------------------- */
  $$("[data-stagger]").forEach(function (group) {
    Array.prototype.slice.call(group.children).forEach(function (child, i) {
      if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
      child.style.setProperty("--reveal-delay", Math.min(i, 9) * 75 + "ms");
    });
  });

  var revealEls = $$("[data-reveal]");
  function revealAll() { revealEls.forEach(function (el) { el.classList.add("is-visible"); }); }
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealAll();
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------------------------------------------------------------------
     3. 헤더 상태 · 스크롤 진행 바 · 패럴랙스 · 절차선
     --------------------------------------------------------------------- */
  var header = $("#siteHeader");
  var progressBar = $("#scrollProgressBar");
  var heroBg = $("#heroBg");
  var heroSection = $("#hero");
  var processWrap = $("#processWrap");
  var processSteps = $$(".process-step", processWrap || document);
  var processLineFill = $("#processLineFill");
  var parallaxEls = $$("[data-parallax]");
  var vh = window.innerHeight;

  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }

  function updateProgressBar() {
    if (!progressBar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? clamp01(window.scrollY / max) : 0;
    progressBar.style.width = (p * 100).toFixed(2) + "%";
  }

  function updateHeroParallax() {
    if (!heroBg || !heroSection || reduceMotion) return;
    var y = window.scrollY;
    if (y > heroSection.offsetHeight + 200) return;
    heroBg.style.transform = "translate3d(0," + (-y * 0.16).toFixed(1) + "px,0)";
  }

  function updateParallax() {
    if (reduceMotion) return;
    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) continue;
      var center = rect.top + rect.height / 2;
      var offset = (center - vh / 2) * -0.065;
      el.style.setProperty("--py", offset.toFixed(1) + "px");
    }
  }

  function updateProcess() {
    if (!processWrap || !processSteps.length) return;
    var rect = processWrap.getBoundingClientRect();
    var p, startY, spanY;
    if (window.matchMedia("(max-width: 820px)").matches) {
      // 세로 타임라인: 섹션이 화면에 들어와 머무는 동안 채워짐
      startY = vh * 0.86;
      spanY = Math.max(1, rect.height * 0.92);
      p = clamp01((startY - rect.top) / spanY);
    } else {
      // 가로 타임라인: 선이 화면 아래에서 위로 지나가는 동안 1 → 5 채움
      startY = vh * 0.9;
      spanY = Math.max(1, vh * 0.48);
      p = clamp01((startY - rect.top) / spanY);
    }
    processWrap.style.setProperty("--p", p.toFixed(4));
    processWrap.style.setProperty("--dot-op", p > 0.01 && p < 0.999 ? "1" : "0");
    if (processLineFill) processLineFill.parentNode.style.setProperty("--p", p.toFixed(4));
    for (var i = 0; i < processSteps.length; i++) {
      processSteps[i].classList.toggle("is-active", p >= (i + 0.35) / processSteps.length);
    }
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      updateHeader();
      updateProgressBar();
      updateHeroParallax();
      updateParallax();
      updateProcess();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    vh = window.innerHeight;
    onScroll();
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------------------------
     4. 현재 섹션 내비 하이라이트
     --------------------------------------------------------------------- */
  var navLinks = $$(".nav-link");
  if ("IntersectionObserver" in window && navLinks.length) {
    var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (a) {
            a.classList.toggle("is-current", a.getAttribute("href") === "#" + entry.target.id);
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach(function (s) { navIO.observe(s); });
  }

  /* ---------------------------------------------------------------------
     5. 모바일 메뉴
     --------------------------------------------------------------------- */
  var menuToggle = $("#menuToggle");
  var mobileMenu = $("#mobileMenu");
  function closeMenu() {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "메뉴 열기");
    mobileMenu.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", function () {
      var open = !mobileMenu.classList.contains("is-open");
      mobileMenu.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
      menuToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
      document.body.classList.toggle("menu-open", open);
    });
    $$("a", mobileMenu).forEach(function (a) { a.addEventListener("click", closeMenu); });
  }

  /* ---------------------------------------------------------------------
     6. 차종 갤러리 — 3D 틸트 + 골드 광택 따라다니기
     --------------------------------------------------------------------- */
  var cards = $$(".v-card");
  if (canHover && !reduceMotion) {
    cards.forEach(function (card) {
      var inner = $(".v-card-inner", card);
      if (!inner) return;
      var raf = null, next = null;
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        next = {
          rx: (0.5 - py) * 7.5,
          ry: (px - 0.5) * 9.5,
          mx: px * 100,
          my: py * 100
        };
        if (raf) return;
        raf = window.requestAnimationFrame(function () {
          if (next) {
            inner.style.setProperty("--rx", next.rx.toFixed(2) + "deg");
            inner.style.setProperty("--ry", next.ry.toFixed(2) + "deg");
            inner.style.setProperty("--mx", next.mx.toFixed(1) + "%");
            inner.style.setProperty("--my", next.my.toFixed(1) + "%");
          }
          raf = null;
        });
      });
      card.addEventListener("pointerleave", function () {
        next = null;
        inner.style.setProperty("--rx", "0deg");
        inner.style.setProperty("--ry", "0deg");
        inner.style.setProperty("--mx", "50%");
        inner.style.setProperty("--my", "50%");
      });
    });
  }

  /* ---------------------------------------------------------------------
     7. 라이트박스 (차종 사진 크게 보기)
     --------------------------------------------------------------------- */
  var lb = $("#lightbox");
  if (lb && cards.length) {
    var lbImg = $("#lbImg"), lbNum = $("#lbNum"), lbTitle = $("#lbTitle"), lbDesc = $("#lbDesc"),
        lbTags = $("#lbTags"), lbCredit = $("#lbCredit"), lbClose = $("#lbClose"),
        lbPrev = $("#lbPrev"), lbNext = $("#lbNext"), lbPrevInline = $("#lbPrevInline"), lbNextInline = $("#lbNextInline");
    var lbIndex = 0, lastFocus = null;

    var showSlide = function (i) {
      lbIndex = ((i % cards.length) + cards.length) % cards.length;
      var card = cards[lbIndex];
      var img = $("img", card);
      lbImg.src = img.getAttribute("src");
      lbImg.alt = img.getAttribute("alt") || "";
      lbNum.textContent = (card.getAttribute("data-num") || pad2(lbIndex + 1)) + " / " + pad2(cards.length);
      lbTitle.textContent = card.getAttribute("data-title") || "";
      lbDesc.textContent = card.getAttribute("data-desc") || "";
      lbTags.innerHTML = "";
      (card.getAttribute("data-tags") || "").split("|").forEach(function (t) {
        if (!t) return;
        var li = document.createElement("li");
        li.textContent = t;
        lbTags.appendChild(li);
      });
      lbCredit.textContent = card.getAttribute("data-credit") || "";
    };
    var openLb = function (i) {
      lastFocus = document.activeElement;
      showSlide(i);
      lb.hidden = false;
      document.body.classList.add("lb-open");
      lbClose.focus();
    };
    var closeLb = function () {
      if (lb.hidden) return;
      lb.hidden = true;
      document.body.classList.remove("lb-open");
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    };

    cards.forEach(function (card, i) {
      card.addEventListener("click", function () { openLb(i); });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(i); }
      });
    });
    lbClose.addEventListener("click", closeLb);
    $$("[data-lb-close]", lb).forEach(function (el) { el.addEventListener("click", closeLb); });
    [lbPrev, lbPrevInline].forEach(function (b) { if (b) b.addEventListener("click", function () { showSlide(lbIndex - 1); }); });
    [lbNext, lbNextInline].forEach(function (b) { if (b) b.addEventListener("click", function () { showSlide(lbIndex + 1); }); });

    document.addEventListener("keydown", function (e) {
      if (mobileMenu && mobileMenu.classList.contains("is-open") && e.key === "Escape") { closeMenu(); return; }
      if (lb.hidden) return;
      if (e.key === "Escape") { closeLb(); }
      else if (e.key === "ArrowLeft") { showSlide(lbIndex - 1); }
      else if (e.key === "ArrowRight") { showSlide(lbIndex + 1); }
      else if (e.key === "Tab") {
        // 간단 포커스 트랩
        var focusables = $$("button, a[href]", lb).filter(function (el) { return el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // 터치 스와이프
    var touchX = null, touchY = null;
    var media = $(".lb-media", lb);
    if (media) {
      media.addEventListener("touchstart", function (e) {
        if (!e.touches || !e.touches.length) return;
        touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
      }, { passive: true });
      media.addEventListener("touchend", function (e) {
        if (touchX === null || !e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - touchX;
        var dy = e.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) showSlide(lbIndex + (dx < 0 ? 1 : -1));
        touchX = null; touchY = null;
      }, { passive: true });
    }
  }
})();
