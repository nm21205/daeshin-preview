/* =========================================================================
   대신탁송 사이트 동작 스크립트 — js/app.js
   - 설정 반영(config.js) / 헤더·모바일 메뉴 / 온라인 접수 / 모션 효과 / 취급 차종 쇼룸
   - 라이브러리 없이 순수 자바스크립트만으로 동작합니다(실사 슬라이드 쇼룸 포함).
   ========================================================================= */
(function () {
  "use strict";

  var CFG = window.DAESHIN_CONFIG || {};

  /* ------------------------------ 도우미 ------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function getPath(obj, path) {
    return path.split(".").reduce(function (o, k) {
      return (o === null || o === undefined) ? undefined : o[k];
    }, obj);
  }

  function hasValue(v) {
    return v !== undefined && v !== null && String(v).trim() !== "";
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* --------------------------- 1. 설정 반영 --------------------------- */
  function applyConfig() {
    $all("[data-cfg]").forEach(function (node) {
      var v = getPath(CFG, node.getAttribute("data-cfg"));
      if (hasValue(v)) node.textContent = String(v);
    });

    $all("[data-cfg-href]").forEach(function (node) {
      var kind = node.getAttribute("data-cfg-href");
      var c = CFG.contact || {};
      if (kind === "tel" && c.phoneDial) node.setAttribute("href", "tel:" + c.phoneDial);
      else if (kind === "sms" && c.smsNumber) node.setAttribute("href", "sms:" + c.smsNumber);
      else if (kind === "mailto" && c.email) node.setAttribute("href", "mailto:" + c.email);
    });

    // 설립연도(선택 항목)
    var since = $("#footerSince");
    var founded = getPath(CFG, "company.foundedYear");
    if (since && hasValue(founded)) {
      since.textContent = "SINCE " + founded;
      since.hidden = false;
    }

    // 보험 · 과태료 표 (config 값으로 다시 그림)
    renderPolicyTable($("#insuranceRows"), (CFG.insurance && CFG.insurance.rows) || [], "coverage", "limit",
      (CFG.insurance && CFG.insurance.emptyText) || "상담 시 증권 안내");
    renderPolicyTable($("#fineRows"), (CFG.fines && CFG.fines.rows) || [], "item", "detail",
      (CFG.fines && CFG.fines.emptyText) || "상담 시 안내");

    var insNotice = $("#insuranceNotice");
    if (insNotice && hasValue(getPath(CFG, "insurance.notice"))) insNotice.textContent = CFG.insurance.notice;
    var fineNotice = $("#fineNotice");
    if (fineNotice && hasValue(getPath(CFG, "fines.notice"))) fineNotice.textContent = CFG.fines.notice;

    // 구글폼 링크 (설정된 경우에만 표시)
    var gfUrl = getPath(CFG, "form.googleFormUrl");
    var gfWrap = $("#googleFormWrap");
    var gfLink = $("#googleFormLink");
    if (gfWrap && gfLink && hasValue(gfUrl)) {
      gfLink.href = gfUrl;
      gfWrap.hidden = false;
    }
  }

  function renderPolicyTable(tbody, rows, keyCol, valCol, emptyText) {
    if (!tbody) return;
    tbody.textContent = "";
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      var th = el("th", null, row[keyCol] !== undefined ? String(row[keyCol]) : "");
      th.setAttribute("scope", "row");
      var td = document.createElement("td");
      var val = row[valCol];
      if (hasValue(val)) {
        td.textContent = String(val);
      } else {
        td.appendChild(el("span", "tbd", emptyText));
      }
      tr.appendChild(th);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
  }

  /* --------------------------- 2. 헤더 · 메뉴 --------------------------- */
  function initHeader() {
    var header = $("#siteHeader");
    var toggle = $("#menuToggle");
    var menu = $("#mobileMenu");
    if (!header) return;

    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function setMenu(open) {
      if (!toggle || !menu) return;
      menu.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
      header.classList.toggle("menu-open", open);
    }

    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        setMenu(!menu.classList.contains("is-open"));
      });
      $all("a", menu).forEach(function (a) {
        a.addEventListener("click", function () { setMenu(false); });
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setMenu(false);
      });
      document.addEventListener("click", function (e) {
        if (!menu.classList.contains("is-open")) return;
        if (!header.contains(e.target)) setMenu(false);
      });
      window.addEventListener("resize", function () {
        if (window.innerWidth > 1080) setMenu(false);
      });
    }

    // 현재 보고 있는 섹션 메뉴 강조
    var links = $all(".nav-link");
    if (!("IntersectionObserver" in window) || !links.length) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      if (id) map[id] = a;
    });
    var sections = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!sections.length) return;

    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        visible[en.target.id] = en.isIntersecting;
      });
      var activeId = "";
      sections.forEach(function (s) { if (visible[s.id] && !activeId) activeId = s.id; });
      links.forEach(function (a) {
        a.classList.toggle("is-active", a.getAttribute("href") === "#" + activeId);
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* --------------------------- 4. 온라인 접수 --------------------------- */
  function initRequestForm() {
    var form = $("#requestForm");
    if (!form) return;

    var nameEl = $("#fName");
    var phoneEl = $("#fPhone");
    var vehicleEl = $("#fVehicle");
    var startEl = $("#fStart");
    var endEl = $("#fEnd");
    var timeEl = $("#fTime");
    var memoEl = $("#fMemo");
    var errorEl = $("#formError");
    var resultEl = $("#formResult");
    var previewEl = $("#formPreview");
    var smsLink = $("#smsLink");
    var telLink = $("#telLink");
    var copyBtn = $("#copyBtn");
    var copyStatus = $("#copyStatus");
    var submitBtn = $("#submitBtn");

    var contact = CFG.contact || {};
    var smsNumber = contact.smsNumber || "01077590652";

    // 희망 일시 최소값: 지금
    if (timeEl) {
      try {
        var now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
        timeEl.min = now.toISOString().slice(0, 16);
      } catch (e) { /* 무시 */ }
    }

    function formatWhen(value) {
      if (!value) return "";
      // "2026-12-26T10:00" -> "2026-12-26 10:00"
      return value.replace("T", " ");
    }

    function collect() {
      return {
        name: nameEl ? nameEl.value.trim() : "",
        phone: phoneEl ? phoneEl.value.trim() : "",
        vehicle: vehicleEl ? vehicleEl.value : "",
        start: startEl ? startEl.value.trim() : "",
        end: endEl ? endEl.value.trim() : "",
        when: timeEl ? timeEl.value : "",
        memo: memoEl ? memoEl.value.trim() : ""
      };
    }

    function validate(d) {
      var errors = [];
      if (!d.name) errors.push({ field: nameEl, msg: "이름을 입력해 주세요." });
      if (!d.phone) errors.push({ field: phoneEl, msg: "연락처를 입력해 주세요." });
      else if (!/^[0-9+\-() ]{8,20}$/.test(d.phone)) errors.push({ field: phoneEl, msg: "연락처 형식을 확인해 주세요. (예: 010-1234-5678)" });
      if (!d.start) errors.push({ field: startEl, msg: "출발지를 입력해 주세요." });
      if (!d.end) errors.push({ field: endEl, msg: "도착지를 입력해 주세요." });
      return errors;
    }

    function buildMessage(d) {
      var lines = ["[대신탁송 온라인 접수]"];
      lines.push("이름: " + d.name);
      lines.push("연락처: " + d.phone);
      lines.push("차종: " + (d.vehicle || "미선택"));
      lines.push("출발지: " + d.start);
      lines.push("도착지: " + d.end);
      lines.push("희망 일시: " + (d.when ? formatWhen(d.when) : "미정"));
      if (d.memo) lines.push("요청사항: " + d.memo);
      return lines.join("\n");
    }

    function setStatus(text, isError) {
      if (!copyStatus) return;
      copyStatus.textContent = text || "";
      copyStatus.classList.toggle("is-error", !!isError);
    }

    function sendToGas(payload) {
      var endpoint = getPath(CFG, "form.gasEndpoint");
      if (!hasValue(endpoint)) return;
      try {
        fetch(endpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        }).then(function () {
          setStatus("접수 내용이 자동 전송되었습니다. 문자·전화로도 확인해 주세요.", false);
        }).catch(function () {
          setStatus("자동 전송에 실패했습니다. 문자 접수나 전화 연결을 이용해 주세요.", true);
        });
      } catch (e) {
        setStatus("자동 전송에 실패했습니다. 문자 접수나 전화 연결을 이용해 주세요.", true);
      }
    }

    var lastText = "";

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = collect();
      var errors = validate(d);

      // 이전 오류 표시 정리
      [nameEl, phoneEl, startEl, endEl].forEach(function (inp) {
        if (inp) inp.removeAttribute("aria-invalid");
      });

      if (errors.length) {
        errorEl.textContent = errors[0].msg;
        errorEl.hidden = false;
        errors.forEach(function (er) { if (er.field) er.field.setAttribute("aria-invalid", "true"); });
        if (errors[0].field) errors[0].field.focus();
        resultEl.hidden = true;
        return;
      }

      errorEl.hidden = true;
      lastText = buildMessage(d);
      previewEl.textContent = lastText;
      resultEl.hidden = false;

      // 문자 접수 링크 (Android: sms:번호?body=내용)
      smsLink.setAttribute("href", "sms:" + smsNumber + "?body=" + encodeURIComponent(lastText));
      // 전화 연결 링크
      telLink.setAttribute("href", "tel:" + (contact.phoneDial || "+821077590652"));

      copyBtn.textContent = "내용 복사";
      copyBtn.disabled = false;
      setStatus("문자 접수 · 전화 연결 · 내용 복사 중 편한 방법을 선택해 주세요.", false);

      // 버튼 시인성을 위해 결과 박스를 화면에 노출
      try { resultEl.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (err) {}

      sendToGas({
        source: "daeshin-renewal",
        submittedAt: new Date().toISOString(),
        name: d.name,
        phone: d.phone,
        vehicle: d.vehicle,
        start: d.start,
        end: d.end,
        when: d.when,
        memo: d.memo,
        text: lastText
      });
    });

    // 오류 표시는 사용자가 고치기 시작하면 지움
    [nameEl, phoneEl, startEl, endEl].forEach(function (inp) {
      if (!inp) return;
      inp.addEventListener("input", function () {
        inp.removeAttribute("aria-invalid");
        if (errorEl) errorEl.hidden = true;
      });
    });

    function fallbackCopy(text) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        ta.style.left = "-1000px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
      } catch (e) {
        return false;
      }
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
          return fallbackCopy(text);
        });
      }
      return Promise.resolve(fallbackCopy(text));
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (!lastText) return;
        copyText(lastText).then(function (ok) {
          if (ok) {
            setStatus("접수 내용이 복사되었습니다. 문자·카카오톡에 붙여넣어 보내 주세요.", false);
            copyBtn.textContent = "복사됨 ✓";
            setTimeout(function () { copyBtn.textContent = "내용 복사"; }, 2000);
          } else {
            setStatus("복사에 실패했습니다. 접수 내용을 길게 눌러 직접 복사해 주세요.", true);
          }
        });
      });
    }
  }

  /* --------------------------- 3. 모션 · 인터랙션 --------------------------- */
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function initMotion() {
    var reduced = prefersReducedMotion();

    /* 3-1. 상단 스크롤 진행 바 */
    var bar = $("#scrollProgressBar");
    if (bar) {
      var progTick = false;
      var updateProgress = function () {
        progTick = false;
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
        bar.style.width = pct.toFixed(2) + "%";
      };
      var onProg = function () {
        if (!progTick) { progTick = true; requestAnimationFrame(updateProgress); }
      };
      window.addEventListener("scroll", onProg, { passive: true });
      window.addEventListener("resize", onProg);
      window.addEventListener("load", updateProgress);
      updateProgress();
    }

    /* 3-2. 스크롤 등장 애니메이션 (IntersectionObserver) */
    var revealEls = $all("[data-reveal]");
    if (!("IntersectionObserver" in window) || reduced) {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var revealIO = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add("is-visible");
          obs.unobserve(en.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      revealEls.forEach(function (el) { revealIO.observe(el); });
    }

    /* 3-3. 숫자 카운트업 (0 → 목표값) */
    var countEls = $all("[data-countup]");
    if (countEls.length && "IntersectionObserver" in window && !reduced) {
      var countTargets = countEls.map(function (node) {
        var key = node.getAttribute("data-countup");
        var raw = key && key.indexOf(".") > -1 ? getPath(CFG, key) : null;
        if (!hasValue(raw)) raw = node.textContent;
        var n = Number(String(raw).replace(/,/g, ""));
        return isFinite(n) ? n : 0;
      });
      countEls.forEach(function (node) { node.textContent = "0"; });
      var countIO = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          obs.unobserve(en.target);
          var node = en.target;
          var idx = countEls.indexOf(node);
          var to = countTargets[idx] || 0;
          var dur = to >= 100 ? 1400 : 850;
          var start = null;
          var fmt = function (v) { return Math.round(v).toLocaleString("ko-KR"); };
          var step = function (ts) {
            if (start === null) start = ts;
            var t = Math.min(1, (ts - start) / dur);
            var e = 1 - Math.pow(1 - t, 3);
            node.textContent = fmt(to * e);
            if (t < 1) requestAnimationFrame(step);
            else node.textContent = fmt(to);
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.4 });
      countEls.forEach(function (node) { countIO.observe(node); });
    }

    /* 3-4. 5단계 절차 타임라인 드로잉 · 배지 순차 활성화 */
    var processList = $(".process-list");
    if (processList) {
      var steps = $all(".process-step", processList);
      if (reduced || !("IntersectionObserver" in window)) {
        processList.classList.add("is-line-active");
        steps.forEach(function (s) { s.classList.add("is-active"); });
      } else {
        var pStarted = false;
        var processIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting || pStarted) return;
            pStarted = true;
            processIO.disconnect();
            processList.classList.add("is-line-active");
            var per = 1150 / Math.max(1, steps.length);
            steps.forEach(function (step, i) {
              setTimeout(function () { step.classList.add("is-active"); }, 200 + Math.round(per * i));
            });
          });
        }, { threshold: 0.28 });
        processIO.observe(processList);
      }
    }

    /* 3-5. 이미지 미세 줌 + 패럴랙스 */
    var parEls = $all("[data-parallax]");
    if (parEls.length && !reduced) {
      var parTick = false;
      var updateParallax = function () {
        parTick = false;
        var vh = window.innerHeight || 800;
        parEls.forEach(function (img) {
          var host = img.parentElement;
          if (!host) return;
          var r = host.getBoundingClientRect();
          if (r.bottom < -120 || r.top > vh + 120 || !r.height) return;
          var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
          p = Math.max(-1, Math.min(1, p));
          var maxY = Math.min(18, r.height * 0.03);
          img.style.setProperty("--parallax-y", (-p * maxY).toFixed(1) + "px");
        });
      };
      var onPar = function () {
        if (!parTick) { parTick = true; requestAnimationFrame(updateParallax); }
      };
      window.addEventListener("scroll", onPar, { passive: true });
      window.addEventListener("resize", onPar);
      window.addEventListener("load", updateParallax);
      updateParallax();
    }

    /* 3-6. 히어로 실시간 상태 문구 순환 (일반 상태 표현만 사용) */
    var liveText = $("#liveStatusText");
    if (liveText && !reduced) {
      var msgs = ["전국 실시간 배차 가능", "전화 · 문자 상담 접수 중", "온라인 접수 24시간 가능"];
      var mi = 0;
      setInterval(function () {
        if (document.hidden) return;
        mi = (mi + 1) % msgs.length;
        liveText.classList.add("is-switching");
        setTimeout(function () {
          liveText.textContent = msgs[mi];
          liveText.classList.remove("is-switching");
        }, 380);
      }, 3800);
    }
  }

  /* --------------------------- 4. 취급 차종 쇼룸 (실사 슬라이드) --------------------------- */
  function initShowroom() {
    var section = $("#showroom");
    if (!section) return;

    var stage = $("#showroomStage");
    var viewport = $("#showroomViewport");
    var slides = $all(".showroom-slide", section);
    var tabs = $all(".showroom-tab", section);
    var numEl = $("#showroomVehicleNum");
    var nameEl = $("#showroomVehicleName");
    var descEl = $("#showroomVehicleDesc");
    var specsEl = $("#showroomSpecs");
    var counterEl = $("#showroomCounter");
    var quoteEl = $("#showroomQuote");
    var autoBtn = $("#showroomAutoBtn");
    var prevBtn = $("#showroomPrev");
    var nextBtn = $("#showroomNext");
    var barEl = $("#showroomProgressBar");
    var captionEl = $("#showroomCaption");
    if (!stage || !viewport || !slides.length) return;

    var VEHICLES = {
      sedan: {
        num: "01", name: "승용차 · 수입차", desc: "세단 · SUV · 수입차 로드탁송",
        specs: ["세단 · SUV", "수입차", "자택·목적지 이동"], formValue: "승용차"
      },
      truck: {
        num: "02", name: "화물 · 특수 트럭", desc: "1톤부터 화물 트럭 · 특수차량까지",
        specs: ["1톤 ~ 화물 트럭", "특수차량", "정비센터 입·출고"], formValue: "2.5톤 이상 트럭"
      },
      military: {
        num: "03", name: "군용 · 전술차량", desc: "각종 군용·전술차량 전문 탁송",
        specs: ["군용 차량탁송 경력", "각종 전술차량", "보안규정 준수"], formValue: "군용·전술차량"
      }
    };
    var ORDER = ["sedan", "truck", "military"];
    var AUTO_MS = 5000;
    var reduced = prefersReducedMotion();
    var current = 0;
    var auto = !reduced;
    var hoverPaused = false;
    var touchPaused = false;
    var visible = false;
    var progress = 0;
    var lastTs = 0;
    var resumeTimer = null;
    var barLast = -1;

    function render(id, animateCaption) {
      var v = VEHICLES[id];
      if (!v) return;
      current = ORDER.indexOf(id);

      slides.forEach(function (s) {
        var on = s.getAttribute("data-vehicle") === id;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
      });
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-vehicle") === id;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.setAttribute("tabindex", on ? "0" : "-1");
        if (on) stage.setAttribute("aria-labelledby", t.id);
      });

      if (numEl) numEl.textContent = v.num;
      if (nameEl) nameEl.textContent = v.name;
      if (descEl) descEl.textContent = v.desc;
      if (specsEl) {
        specsEl.textContent = "";
        v.specs.forEach(function (text) { specsEl.appendChild(el("li", null, text)); });
      }
      if (counterEl) counterEl.textContent = v.num + " / 0" + ORDER.length;
      if (quoteEl) {
        quoteEl.setAttribute("data-vehicle", id);
        quoteEl.setAttribute("data-form-value", v.formValue);
      }

      if (animateCaption && captionEl) {
        captionEl.classList.remove("is-switching");
        void captionEl.offsetWidth;
        captionEl.classList.add("is-switching");
      }

      progress = 0;
      barLast = -1;
    }

    function go(delta) {
      var next = (current + delta + ORDER.length) % ORDER.length;
      render(ORDER[next], true);
    }

    function selectTab(id, focus) {
      if (ORDER.indexOf(id) === -1) return;
      render(id, true);
      if (focus) {
        tabs.forEach(function (t) { if (t.getAttribute("data-vehicle") === id) t.focus(); });
      }
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { selectTab(t.getAttribute("data-vehicle"), false); });
      t.addEventListener("keydown", function (e) {
        var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var next = tabs[(i + dir + tabs.length) % tabs.length];
        selectTab(next.getAttribute("data-vehicle"), true);
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", function () { go(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { go(1); });

    viewport.addEventListener("keydown", function (e) {
      if (e.target !== viewport) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    });

    // 견적 문의: 온라인 접수 폼의 차종을 해당 차종으로 자동 선택
    if (quoteEl) {
      quoteEl.addEventListener("click", function () {
        var val = quoteEl.getAttribute("data-form-value") || "";
        var select = $("#fVehicle");
        if (select && val) {
          for (var i = 0; i < select.options.length; i++) {
            var op = select.options[i];
            if (op.value === val || op.text === val) {
              select.selectedIndex = i;
              select.dispatchEvent(new Event("change", { bubbles: true }));
              break;
            }
          }
        }
      });
    }

    // 자동 넘김 토글 (기본 ON · 5초 간격)
    function setAuto(on) {
      auto = !!on;
      progress = 0;
      barLast = -1;
      if (autoBtn) {
        autoBtn.classList.toggle("is-on", auto);
        autoBtn.setAttribute("aria-pressed", auto ? "true" : "false");
        autoBtn.setAttribute("aria-label", auto ? "자동 넘김 끄기" : "자동 넘김 켜기");
      }
      viewport.classList.toggle("is-auto", auto);
    }
    setAuto(auto);
    if (autoBtn) autoBtn.addEventListener("click", function () { setAuto(!auto); });

    // 데스크톱: 마우스 위치에 따른 3D 원근 틸트 + 광택(spotlight) 추적
    var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

    // 일시정지: 마우스 호버 · 터치
    if (finePointer) {
      stage.addEventListener("mouseenter", function () { hoverPaused = true; });
      stage.addEventListener("mouseleave", function () { hoverPaused = false; });
    }

    function scheduleResume() {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(function () { touchPaused = false; resumeTimer = null; }, 450);
    }

    var touch = null;
    viewport.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
      touchPaused = true;
      if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
    });
    viewport.addEventListener("pointerup", function (e) {
      if (!touch || e.pointerId !== touch.id) return;
      var dx = e.clientX - touch.x;
      var dy = e.clientY - touch.y;
      touch = null;
      scheduleResume();
      // 좌우로 밀면 이전/다음 차종
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
    });
    viewport.addEventListener("pointercancel", function (e) {
      if (touch && e.pointerId === touch.id) { touch = null; scheduleResume(); }
    });

    // 화면 밖이거나 탭이 숨겨졌을 때는 자동 넘김 정지
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { visible = en.isIntersecting; });
      }, { threshold: 0.25 }).observe(viewport);
    } else {
      visible = true;
    }

    if (finePointer && !reduced) {
      var tiltRaf = 0;
      var lastEvt = null;
      stage.addEventListener("mousemove", function (e) {
        lastEvt = e;
        if (tiltRaf) return;
        tiltRaf = requestAnimationFrame(function () {
          tiltRaf = 0;
          if (!lastEvt) return;
          var r = viewport.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var nx = Math.max(-0.5, Math.min(0.5, (lastEvt.clientX - r.left) / r.width - 0.5));
          var ny = Math.max(-0.5, Math.min(0.5, (lastEvt.clientY - r.top) / r.height - 0.5));
          viewport.style.setProperty("--tilt-y", (nx * 5).toFixed(2) + "deg");
          viewport.style.setProperty("--tilt-x", (-ny * 3.4).toFixed(2) + "deg");
          viewport.style.setProperty("--sheen-x", ((nx + 0.5) * 100).toFixed(1) + "%");
          viewport.style.setProperty("--sheen-y", ((ny + 0.5) * 100).toFixed(1) + "%");
        });
      });
      stage.addEventListener("mouseleave", function () {
        viewport.style.setProperty("--tilt-y", "0deg");
        viewport.style.setProperty("--tilt-x", "0deg");
        viewport.style.setProperty("--sheen-x", "50%");
        viewport.style.setProperty("--sheen-y", "32%");
      });
    }

    // 자동 넘김 진행 루프 + 진행 바 인디케이터
    function frame(ts) {
      requestAnimationFrame(frame);
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (auto && !hoverPaused && !touchPaused && visible && !document.hidden) {
        progress += (dt * 1000) / AUTO_MS;
        if (progress >= 1) {
          progress = 0;
          go(1);
        }
      }
      if (barEl) {
        var rounded = Math.round((auto ? Math.min(1, progress) : 0) * 200) / 200;
        if (rounded !== barLast) {
          barLast = rounded;
          barEl.style.transform = "scaleX(" + rounded.toFixed(4) + ")";
        }
      }
    }
    requestAnimationFrame(frame);

    render("sedan", false);
    window.__daeshinShowroom = {
      getState: function () {
        return { vehicle: ORDER[current], auto: auto, hoverPaused: hoverPaused, touchPaused: touchPaused, visible: visible, progress: progress };
      },
      go: go,
      select: function (id) { selectTab(id, false); },
      setAuto: setAuto
    };
  }

  /* --------------------------- 시작 --------------------------- */
  function init() {
    applyConfig();
    initHeader();
    initRequestForm();
    initMotion();
    initShowroom();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
