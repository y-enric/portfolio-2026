/* =========================================================
   정예은 · 디노단(DINODAN) 아이패드 인터랙티브 포트폴리오 v3
   - 100% 상대경로 자체 완결 (file:// 오프라인에서도 동작)
   - fetch / ES 모듈 / 외부 요청 없음
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var fmt = function (sec) { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ':' + pad2(sec % 60); };

  var slides = $$('.slide');
  var N = slides.length;
  var cur = 0;
  var stage = $('#stage');
  var fit = $('#fit');

  /* =====================================================
     스케일 맞춤 (아이패드 가로 16:10 / 4:3 / 16:9 모두)
     ===================================================== */
  function fitStage() {
    var zen = document.body.classList.contains('zen');
    var pad = zen ? 0 : 16;
    var w = Math.max(240, fit.clientWidth - pad * 2);
    var h = Math.max(140, fit.clientHeight - pad * 2);
    var s = Math.min(w / 1440, h / 810);
    stage.style.transform = 'scale(' + s + ')';
  }
  window.addEventListener('resize', function () { fitStage(); if (lb.gal) resizeLightbox(); });
  window.addEventListener('orientationchange', function () { setTimeout(fitStage, 150); });

  /* =====================================================
     토스트
     ===================================================== */
  var toastTimer = null;
  function toast(msg, ms) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2300);
  }

  /* =====================================================
     슬라이드 이동
     ===================================================== */
  function updateChrome() {
    var s = slides[cur];
    $('#curNum').textContent = pad2(cur + 1);
    $('#curLabel').textContent = s.getAttribute('data-title') || '';
    $('#progressFill').style.width = ((cur + 1) / N * 100) + '%';
    $('#hintText').textContent = s.getAttribute('data-hint') || '좌우로 넘기거나 화면을 쓸어 넘기세요';
    var live = s.getAttribute('data-live');
    var lbBtn = $('#liveBtn');
    if (live) {
      lbBtn.href = live;
      $('#liveName').textContent = s.getAttribute('data-live-name') || '라이브 열기';
      lbBtn.hidden = false;
    } else {
      lbBtn.hidden = true;
      lbBtn.removeAttribute('href');
    }
    var first = cur === 0, last = cur === N - 1;
    $('#prevBtn').disabled = first; $('#edgePrev').disabled = first;
    $('#nextBtn').disabled = last; $('#edgeNext').disabled = last;
    $$('.toc-item').forEach(function (b, i) { b.classList.toggle('current', i === cur); });
  }

  function go(n, force) {
    n = Math.max(0, Math.min(N - 1, n));
    if (n === cur && !force) return;
    var prev = cur;
    if (prev !== n) leavePage(prev);
    cur = n;
    for (var i = 0; i < N; i++) {
      var s = slides[i];
      s.classList.remove('active', 'left', 'right');
      if (i < cur) s.classList.add('left');
      else if (i > cur) s.classList.add('right');
    }
    slides[cur].classList.add('active');
    updateChrome();
    enterPage(cur);
    if (lb.gal) closeLightbox();
  }

  function enterPage(i) {
    var id = slides[i].getAttribute('data-id');
    if (i === 1) {
      animatePhoneB();
      if (!enterPage.seenP3) {
        enterPage.seenP3 = true;
        setTimeout(function () { if (cur === 1) void ('👆 폰 화면을 직접 눌러 보세요 — 탭 · 카드 · 달력 · 원고', 2600); }, 520);
      }
    }
    if (i === 3) { sbReset(); }
  }
  function leavePage(i) {
    closeAllSheets();
    if (i === 3) { sbReset(); }
    if (i === 4) { rmPause(); }
    if (rm.playingTimer) { clearInterval(rm.playingTimer); rm.playingTimer = null; }
  }

  window.deckEnter = function (i) { cur = i; enterPage(i); };
  window.deckLeave = function (i) { leavePage(i); };

  /* =====================================================
     목차 드로어
     ===================================================== */
  function buildToc() {
    var grid = $('#tocGrid');
    slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'toc-item';
      b.innerHTML = '<img src="media/thumbs/t' + pad2(i + 1) + '.webp" alt="" draggable="false">' +
        '<span class="n">' + pad2(i + 1) + '</span><span class="t"></span>';
      b.querySelector('.t').textContent = pad2(i + 1) + ' · ' + (s.getAttribute('data-title') || '');
      b.addEventListener('click', function () { closeDrawer(); go(i); });
      grid.appendChild(b);
    });
  }
  function openDrawer() {
    $('#drawer').classList.add('open');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('show');
  }
  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('show');
  }

  /* =====================================================
     전체화면(몰입 모드)
     ===================================================== */
  var fsBtn = $('#fsBtn');
  function syncFs() { fsBtn.classList.toggle('is-full', document.body.classList.contains('zen')); }
  function setZen(on) {
    document.body.classList.toggle('zen', on);
    try {
      if (on) {
        var el = document.documentElement;
        var req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) { var p = req.call(el); if (p && p.catch) p.catch(function () {}); }
      } else if (document.fullscreenElement || document.webkitFullscreenElement) {
        var ex = document.exitFullscreen || document.webkitExitFullscreen;
        if (ex) ex.call(document);
      }
    } catch (e) {}
    syncFs(); fitStage();
    requestAnimationFrame(fitStage);
    setTimeout(fitStage, 320);
  }
  document.addEventListener('fullscreenchange', function () { requestAnimationFrame(fitStage); });
  document.addEventListener('webkitfullscreenchange', function () { requestAnimationFrame(fitStage); });

  /* =====================================================
     키보드 / 스와이프
     ===================================================== */
  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if ($('#lightbox').classList.contains('show')) {
      if (e.key === 'ArrowRight') { lbStep(1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { lbStep(-1); e.preventDefault(); }
      else if (e.key === 'Escape') closeLightbox();
      return;
    }
    if ($('#videoModal').classList.contains('show')) {
      if (e.key === 'Escape') closeVideoModal();
      return;
    }
    if ($('#drawer').classList.contains('open')) {
      if (e.key === 'Escape') closeDrawer();
      return;
    }
    switch (e.key === 'Escape' ? 'Escape' : '') {
      case 'ArrowRight': case 'PageDown': go(cur + 1); e.preventDefault(); break;
      case 'ArrowLeft': case 'PageUp': go(cur - 1); e.preventDefault(); break;
      case ' ': go(cur + 1); e.preventDefault(); break;
      case 'Home': go(0); break;
      case 'End': go(N - 1); break;
      case 'Escape': if (document.body.classList.contains('zen')) setZen(false); break;
      case 'f': case 'F': setZen(!document.body.classList.contains('zen')); break;
    }
  });

  var swX = 0, swY = 0, swOn = false;
  if (0) fit.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { swOn = false; return; }
    var t = e.target;
    if (t && t.closest && (t.closest('.rv-phone') || t.closest('.cut-hot') || t.closest('.cta-play') ||
        t.closest('.rm-wrap') || t.closest('.cta-track'))) { swOn = false; return; }
    swOn = true; swX = e.touches[0].clientX; swY = e.touches[0].clientY;
  }, { passive: true });
  fit.addEventListener('touchend', function (e) {
    if (!swOn) return; swOn = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - swX, dy = t.clientY - swY;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.25) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* =====================================================
     라이트박스 (p04 카드뉴스 4장 / p12 포스터·배너 5종)
     ===================================================== */
  var LB_DATA = {
    cardnews: {
      kind: 'cards',
      items: [
        { title: '커버 — 손님 왜 줄었지?', plan: '사장님이 가장 먼저 하는 고민을 첫 줄에 그대로 올려, 넘기던 손을 멈추게 합니다.', design: '어두운 네이비 바탕에 큰 흰 글씨를 두고, 초록 물음표 하나로 시선을 잡았습니다.' },
        { title: '01 · 키워드 진단', plan: '손님이 줄어든 이유를 숫자로 보여줍니다. 경쟁 매장 리뷰 23건, 내 매장은 4건.', design: '흰 바탕에 막대 두 개만 남겨, 두 매장의 차이가 한눈에 보이게 했습니다.' },
        { title: '02 · 체험단 오픈', plan: '해결이 어렵지 않다는 것을 내역·시간 정하기 → 선정 → 순위 추적의 흐름으로 알려줍니다.', design: '연두 바탕에 체크 세 줄을 쌓아, 위에서 아래로 순서대로 읽히게 했습니다.' },
        { title: '03 · 시작', plan: '혜택, 가격, 버튼을 마지막 장에 모아 바로 시작할 수 있게 합니다.', design: "디노단 초록을 꽉 채우고 '첫 30일 무료'를 가장 크게 배치했습니다." }
      ]
    },
    posters: {
      kind: 'imgs',
      items: [
        { src: 'media/zz_poster_cmyk.jpg', w: 849, h: 1200, title: '메인 포스터', sub: '인쇄용 CMYK · 키비주얼 원본' },
        { src: 'media/zz_insta_rgb.jpg', w: 900, h: 1125, title: '인스타그램 홍보용', sub: '4:5 비율 RGB · 피드용 재편집' },
        { src: 'media/zz_standing_banner.jpg', w: 1200, h: 821, title: '세로형 전시장 입구 배너', sub: '전시 현장 설치 기록 (천안 · 서울)' },
        { src: 'media/zz_banner1.jpg', w: 1200, h: 215, title: '가로형 현수막 ①', sub: '천안 전시 — 포스터 요소를 가로 비율에 맞춰 재배치' },
        { src: 'media/zz_banner2.jpg', w: 1200, h: 215, title: '가로형 현수막 ②', sub: '서울 전시 — 같은 키비주얼, 전시장별 정보 교체' }
      ]
    }
  };
  var lb = { gal: null, idx: 0 };

  function lbScaleForCards() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var maxW = Math.min(vw * 0.82, 720), maxH = vh * 0.56;
    return Math.max(1.15, Math.min(maxW / 262, maxH / 262));
  }
  function renderLightbox() {
    var g = LB_DATA[lb.gal]; if (!g) return;
    var it = g.items[lb.idx];
    var vp = $('#lbViewport'), cards = $('#lbCards'), img = $('#lbImg');
    if (g.kind === 'cards') {
      img.hidden = true; img.removeAttribute('src');
      cards.hidden = false;
      var sc = lbScaleForCards();
      vp.style.width = (262 * sc) + 'px'; vp.style.height = (262 * sc) + 'px';
      vp.style.borderRadius = '20px';
      cards.style.transform = 'scale(' + (sc * 1.006) + ')';   // 가장자리에 틈이 비치지 않게 살짝 넘친다
      $$('.lb-card', cards).forEach(function (c) { c.classList.toggle('on', +c.getAttribute('data-card') === lb.idx); });
    } else {
      cards.hidden = true; img.hidden = false;
      var vw = window.innerWidth, vh = window.innerHeight;
      var r = Math.min((vw * 0.86) / it.w, (vh * 0.64) / it.h);
      var W = Math.max(160, Math.round(it.w * r)), H = Math.max(60, Math.round(it.h * r));
      vp.style.width = W + 'px'; vp.style.height = H + 'px';
      vp.style.borderRadius = (it.w / it.h > 2.4) ? '14px' : '18px';
      if (img.getAttribute('src') !== it.src) { img.src = it.src; img.alt = it.title; }
    }
    var meta = $('#lbMeta');
    meta.innerHTML = '';
    var cnt = document.createElement('span'); cnt.className = 'cnt';
    cnt.textContent = (lb.idx + 1) + ' / ' + g.items.length;
    var ttl = document.createElement('span'); ttl.className = 'ttl';
    ttl.textContent = it.title || '';
    meta.appendChild(cnt); meta.appendChild(ttl);
    if (it.plan) {
      var desc = document.createElement('div'); desc.className = 'desc';
      desc.innerHTML = '<p><b>기획</b>' + it.plan + '</p><p><b>디자인</b>' + it.design + '</p>';
      meta.appendChild(desc);
    } else if (it.sub) { var sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = it.sub; meta.appendChild(sub); }
    var many = g.items.length > 1;
    $('#lbPrev').hidden = !many; $('#lbNext').hidden = !many;
  }
  function resizeLightbox() {
    if (!$('#lightbox').classList.contains('show')) return;
    renderLightbox();
  }
  function openLightbox(gal, idx) {
    if (!LB_DATA[gal]) return;
    lb.gal = gal; lb.idx = Math.max(0, Math.min(LB_DATA[gal].items.length - 1, idx || 0));
    var m = $('#lightbox');
    m.classList.add('show'); m.setAttribute('aria-hidden', 'false');
    renderLightbox();
  }
  function lbStep(d) {
    var g = LB_DATA[lb.gal]; if (!g) return;
    lb.idx = (lb.idx + d + g.items.length) % g.items.length;
    renderLightbox();
  }
  function closeLightbox() {
    var m = $('#lightbox');
    m.classList.remove('show'); m.setAttribute('aria-hidden', 'true');
    lb.gal = null;
  }
  $$('[data-lb]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openLightbox(this.getAttribute('data-lb'), parseInt(this.getAttribute('data-lb-index'), 10) || 0);
    });
  });
  $('#lbPrev').addEventListener('click', function (e) { e.stopPropagation(); lbStep(-1); });
  $('#lbNext').addEventListener('click', function (e) { e.stopPropagation(); lbStep(1); });
  $('#lightbox').addEventListener('click', function (e) { if (e.target === this) closeLightbox(); });
  (function () {
    var lx = 0, ly = 0, el = $('#lightbox');
    el.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { lx = e.touches[0].clientX; ly = e.touches[0].clientY; } }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0]; var dx = t.clientX - lx, dy = t.clientY - ly;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) lbStep(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();

  /* =====================================================
     p06 — 런마크 40초 영상 (폰 안 재생 + 확대 모달)
     ===================================================== */
  var rm = { playingTimer: null };
  var rmWrap = $('#rmWrap'), rmVideo = $('#rmVideo'), rmPlay = $('#rmPlay'),
      rmPlayTxt = $('#rmPlayTxt'), rmTime = $('#rmTime');
  function rmSync() {
    var playing = !rmVideo.paused && !rmVideo.ended;
    rmWrap.classList.toggle('playing', playing);
    rmWrap.classList.toggle('ended', rmVideo.ended);
    if (rmVideo.ended) rmPlayTxt.textContent = '다시 재생';
    else if (!playing && rmVideo.currentTime > 0.05) rmPlayTxt.textContent = '계속 재생';
    else rmPlayTxt.textContent = '40초 홍보 영상 재생';
  }
  function rmToggle() {
    if (rmVideo.ended) { try { rmVideo.currentTime = 0; } catch (e) {} }
    if (rmVideo.paused) {
      var p = rmVideo.play();
      if (p && p.catch) p.catch(function () { toast('영상을 다시 한 번 눌러 재생해 주세요'); });
    } else {
      rmVideo.pause();
    }
  }
  function rmPause() { try { rmVideo.pause(); } catch (e) {} }
  rmPlay.addEventListener('click', function (e) { e.stopPropagation(); rmToggle(); });
  rmVideo.addEventListener('click', function () { if (!rmVideo.paused) rmVideo.pause(); });
  rmVideo.addEventListener('play', rmSync);
  rmVideo.addEventListener('pause', rmSync);
  rmVideo.addEventListener('ended', rmSync);
  rmVideo.addEventListener('timeupdate', function () {
    var d = isFinite(rmVideo.duration) && rmVideo.duration > 0 ? rmVideo.duration : 40;
    rmTime.textContent = fmt(rmVideo.currentTime) + ' / ' + fmt(d);
  });
  $('#rmStop').addEventListener('click', function (e) { e.stopPropagation(); rmVideo.pause(); });
  $('#rmExpand').addEventListener('click', function (e) { e.stopPropagation(); rmVideo.pause(); openVideoModal(); });

  var rmBig = $('#rmBig');
  function openVideoModal() {
    var m = $('#videoModal');
    m.classList.add('show'); m.setAttribute('aria-hidden', 'false');
    try { rmBig.currentTime = 0; var p = rmBig.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function closeVideoModal() {
    var m = $('#videoModal');
    m.classList.remove('show'); m.setAttribute('aria-hidden', 'true');
    try { rmBig.pause(); } catch (e) {}
  }
  $('#videoModal').addEventListener('click', function (e) { if (e.target === this) closeVideoModal(); });
  $$('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () {
      var which = this.getAttribute('data-close');
      if (which === 'lightbox') closeLightbox();
      if (which === 'videoModal') closeVideoModal();
    });
  });

  /* =====================================================
     p05 — 30초 숏폼 스토리보드 자동 재생
     ===================================================== */
  var CUTS = [
    { x: 90, t0: 0, t1: 3 },
    { x: 306, t0: 3, t1: 8 },
    { x: 522, t0: 8, t1: 14 },
    { x: 738, t0: 14, t1: 20 },
    { x: 954, t0: 20, t1: 26 },
    { x: 1170, t0: 26, t1: 30 }
  ];
  var sb = { playing: false, t: 0, last: 0, raf: 0, done: false, sel: -1 };
  var sbPlay = $('#sbPlay'), sbPlayTx = $('#sbPlayTx'), sbTime = $('#sbTime'), sbFill = $('#sbFill'), sbRing = $('#sbRing');
  function sbCutAt(t) {
    for (var i = 0; i < CUTS.length; i++) { if (t < CUTS[i].t1) return i; }
    return CUTS.length - 1;
  }
  function sbRender() {
    var tt = Math.min(30, sb.t);
    sbFill.style.width = (tt / 30 * 100) + '%';
    sbTime.textContent = fmt(tt) + ' / 0:30';
    var showRing = sb.playing || sb.sel >= 0 || (tt > 0 && tt < 30);
    if (!showRing) { sbRing.classList.remove('on'); return; }
    var ci = sb.sel >= 0 ? sb.sel : sbCutAt(tt);
    var c = CUTS[ci];
    sbRing.style.left = (c.x - 8) + 'px';
    sbRing.classList.add('on');
  }
  function sbSetBtn() { if (!sbPlay) return;
    sbPlay.classList.toggle('on', sb.playing);
    sbPlayTx.textContent = sb.playing ? '일시 정지' : (sb.done ? '다시 재생' : (sb.t > 0.05 ? '이어서 재생' : '콘티 자동 재생'));
  }
  function sbFrame(now) {
    if (!sb.playing) return;
    if (!sb.last) sb.last = now;
    sb.t += (now - sb.last) / 1000; sb.last = now;
    if (sb.t >= 30) {
      sb.t = 30; sb.playing = false; sb.done = true; sb.sel = -1;
      sbFill.style.width = '100%'; sbTime.textContent = '0:30 / 0:30';
      sbRing.classList.remove('on'); sbSetBtn(); return;
    }
    sbRender();
    sb.raf = requestAnimationFrame(sbFrame);
  }
  function sbPause() {
    sb.playing = false;
    if (sb.raf) cancelAnimationFrame(sb.raf);
    sb.raf = 0; sb.last = 0;
    sbSetBtn();
  }
  function sbReset() { if (!sbPlay) return;
    if (sb.raf) cancelAnimationFrame(sb.raf);
    sb.raf = 0; sb.playing = false; sb.t = 0; sb.last = 0; sb.done = false; sb.sel = -1;
    sbFill.style.width = '0%'; sbTime.textContent = '0:00 / 0:30';
    sbRing.classList.remove('on'); sbSetBtn();
  }
  function sbToggle() {
    if (sb.playing) { sbPause(); return; }
    if (sb.done || sb.t >= 30) { sb.t = 0; sb.done = false; }
    if (sb.sel >= 0) { sb.t = CUTS[sb.sel].t0 + 0.02; sb.sel = -1; }
    sb.playing = true; sb.last = 0; sbSetBtn(); sbRender();
    sb.raf = requestAnimationFrame(sbFrame);
  }
  function sbSeek(i) {
    i = Math.max(0, Math.min(CUTS.length - 1, i));
    sb.t = CUTS[i].t0 + 0.02; sb.done = false; sb.last = 0;
    sb.sel = sb.playing ? -1 : i;
    sbRender(); sbSetBtn();
  }
  if (sbPlay) sbPlay.addEventListener('click', sbToggle);
  $$('.cut-hot').forEach(function (b) {
    b.addEventListener('click', function () { sbSeek(parseInt(this.getAttribute('data-cut'), 10) || 0); });
  });

  /* =====================================================
     p03 / p04 — 폰 프로토타입
     ===================================================== */
  var RV_TABS = {
    short: {
      label: '지금 뜨는 숏폼 체험단',
      list: [
        { id: 's1', kind: '숏폼', tag: '카페', c1: '#5B4FE9', c2: '#8A7CFF', t1: '송도 신상 브런치 카페', t2: '30초 릴스 체험단', desc: '제공 3만 원 · 마감 D-3', graph: 'DINO GRAPH A', dur: '0:30', how: '참여 방식: 30초 릴스 1편 업로드 · 방문 후 30일 순위 추적' },
        { id: 's2', kind: '숏폼', tag: '뷰티', c1: '#1E9E82', c2: '#3BC3A4', t1: '성수 팝업 오픈런', t2: '릴스 체험단', desc: '제공 굿즈 · 선착순 20명', graph: 'DINO GRAPH B', dur: '0:30', how: '참여 방식: 15초 릴스 1편 업로드 · 현장 스탬프 미션' }
      ]
    },
    visit: {
      label: '지금 뜨는 방문 체험단',
      list: [
        { id: 'v1', kind: '방문', tag: '맛집', c1: '#FF7A1A', c2: '#FFA24D', t1: '송도 파스타 맛집', t2: '방문형 체험단', desc: '제공 파스타 2인 · 마감 D-5', graph: 'DINO GRAPH A', dur: '2주', how: '참여 방식: 방문 후 사진 6장 + 블로그 1편 · 30일 순위 추적' },
        { id: 'v2', kind: '방문', tag: '뷰티', c1: '#E5484D', c2: '#F4787E', t1: '연수 뷰티 스튜디오', t2: '방문 후기 체험단', desc: '제공 시술 1회 · 마감 D-2', graph: 'DINO GRAPH A', dur: '2주', how: '참여 방식: 시술 후 사진 4장 + 릴스 1편 업로드' }
      ]
    },
    deliver: {
      label: '지금 뜨는 배송 체험단',
      list: [
        { id: 'd1', kind: '배송', tag: '카페', c1: '#2E7D1E', c2: '#53B041', t1: '동네 베이커리 박스', t2: '배송 체험단', desc: '제공 베이커리 세트 · 30명', graph: 'DINO GRAPH B', dur: '5일', how: '참여 방식: 배송 받은 날 인증샷 + 후기 1편' },
        { id: 'd2', kind: '배송', tag: '뷰티', c1: '#B05BC6', c2: '#D281E0', t1: '신상 클렌징 폼', t2: '배송 체험단', desc: '제공 정품 1개 · 50명', graph: 'DINO GRAPH B', dur: '5일', how: '참여 방식: 개봉 · 사용 릴스 1편 업로드' }
      ]
    },
    openrun: {
      label: '지금 뜨는 오픈런 체험단',
      list: [
        { id: 'o1', kind: '오픈런', tag: '뷰티', c1: '#1E9E82', c2: '#3BC3A4', t1: '성수 팝업 오픈런', t2: '릴스 체험단', desc: '제공 굿즈 · 선착순 20명', graph: 'DINO GRAPH B', dur: '0:30', how: '참여 방식: 팝업 현장 릴스 1편 · 대기 없이 입장' },
        { id: 'o2', kind: '오픈런', tag: '맛집', c1: '#5B4FE9', c2: '#8A7CFF', t1: '한남 팝업 브런치', t2: '오픈런 체험단', desc: '제공 브런치 2인 · 15명', graph: 'DINO GRAPH A', dur: '2주', how: '참여 방식: 오픈런 인증샷 + 블로그 1편' }
      ]
    },
    grapher: {
      label: '지금 뜨는 그래퍼 모집',
      list: [
        { id: 'g1', kind: '그래퍼', tag: '맛집', c1: '#1B2029', c2: '#344052', t1: '파스타집 그래퍼 모집', t2: '사진 · 영상 촬영', desc: '제공 식사 + 촬영비 · 2명', graph: 'DINO GRAPH A', dur: '2주', how: '참여 방식: 메뉴 사진 10컷 + 30초 영상' },
        { id: 'g2', kind: '그래퍼', tag: '뷰티', c1: '#C85A00', c2: '#FF8C3A', t1: '뷰티샵 그래퍼 모집', t2: '릴스 촬영', desc: '제공 시술 + 촬영비 · 1명', graph: 'DINO GRAPH AA', dur: '2주', how: '참여 방식: 시술 전후 릴스 1편' }
      ]
    }
  };
  var rv = { tab: 'short', chip: 'all', applied: {} };

  function findCampaign(cid) {
    for (var k in RV_TABS) {
      var l = RV_TABS[k].list;
      for (var i = 0; i < l.length; i++) { if (l[i].id === cid) return l[i]; }
    }
    return null;
  }
  function cardHTML(c) {
    var applied = !!rv.applied[c.id];
    return '<button class="rv-card' + (applied ? ' applied' : '') + '" data-cid="' + c.id + '" type="button">' +
      '<div class="rv-banner" style="--c1:' + c.c1 + ';--c2:' + c.c2 + '">' +
        '<span class="rv-tag">' + c.kind + '</span>' +
        '<span class="rv-play" style="color:' + c.c1 + '"><svg viewBox="0 0 10 12"><path d="M1 1l8 5-8 5z" fill="currentColor"/></svg></span>' +
        '<span class="rv-dur">' + c.dur + '</span>' +
      '</div>' +
      '<div class="rv-cbody">' +
        '<div class="rv-ctitle">' + c.t1 + '<br>' + c.t2 + '</div>' +
        '<div class="rv-cdesc">' + c.desc + '</div>' +
        (applied ? '<span class="rv-applied">✓ 신청 완료</span>' : '<span class="rv-graph">' + c.graph + '</span>') +
      '</div>' +
    '</button>';
  }
  function renderRVCards() {
    var tab = RV_TABS[rv.tab];
    var list = tab.list.filter(function (c) { return rv.chip === 'all' || c.tag === rv.chip; });
    $('#rvSecTitle').textContent = tab.label;
    var box = $('#rvCards');
    if (!list.length) {
      box.innerHTML = '<div class="rv-empty">조건에 맞는 캠페인이 없어요.<br><button type="button" data-chip-reset>전체 보기</button></div>';
    } else {
      box.innerHTML = list.map(cardHTML).join('');
    }
  }
  function openSheetA(cid) {
    var c = findCampaign(cid); if (!c) return;
    var applied = !!rv.applied[cid];
    var sheet = $('#phASheet');
    sheet.innerHTML = '<div class="grab"></div>' +
      '<div class="sh-head"><span class="sh-tag">' + c.kind + ' 체험단</span><button class="sh-x" type="button" data-close-sheet aria-label="닫기">✕</button></div>' +
      '<b class="sh-title">' + c.t1 + ' · ' + c.t2 + '</b>' +
      '<div class="sh-meta">' + c.desc + ' · ' + c.graph + '</div>' +
      '<ul class="sh-list"><li>' + c.how + '</li><li>발행 후 30일 동안 검색 순위를 추적해 드려요</li></ul>' +
      '<button class="sh-btn' + (applied ? ' done' : '') + '" type="button" data-apply="' + cid + '">' + (applied ? '✓ 신청 완료' : '체험단 신청하기  →') + '</button>' +
      '<div class="sh-after"' + (applied ? '' : ' hidden') + '>신청 완료! 확정되면 알림으로 알려드려요.</div>';
    $('#phA').classList.add('sheet');
  }
  function closeSheet(phone) { if (phone) phone.classList.remove('sheet'); }
  function closeAllSheets() {
    ['phA', 'phB', 'phC', 'phD'].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.remove('sheet'); });
  }
  function focusPhone(key) {
    var ph = { A: $('#phA'), B: $('#phB'), C: $('#phC') };
    Object.keys(ph).forEach(function (k) { ph[k].classList.remove('rv-focus'); });
    if (ph[key]) { void ph[key].offsetWidth; ph[key].classList.add('rv-focus'); }
    closeAllSheets();
  }
  var itoastTimers = {};
  function showItoast(sel, msg) {
    var el = $(sel); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(itoastTimers[sel]);
    itoastTimers[sel] = setTimeout(function () { el.classList.remove('show'); }, 1700);
  }

  var tempVal = 42.7, tempDelta = 2.3;
  function animatePhoneB() {
    var f = $('#rvRingFill'); if (!f) return;
    f.style.transition = 'none';
    f.style.strokeDashoffset = '169.65';
    void f.getBoundingClientRect();
    f.style.transition = '';
    var target = 169.65 * (1 - 0.84);
    requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.strokeDashoffset = String(target); }); });
    var fill = $('#rvTempFill'), knob = $('#rvTempKnob');
    fill.style.transition = 'none'; knob.style.transition = 'none';
    fill.style.width = '0%'; knob.style.left = '0%';
    void fill.offsetWidth;
    fill.style.transition = ''; knob.style.transition = '';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var pct = Math.min(100, Math.max(0, (tempVal - 36.5) / 9.1 * 100));
        fill.style.width = pct + '%'; knob.style.left = pct + '%';
      });
    });
  }
  function bumpTemp() {
    if (tempVal >= 45.5) { showItoast('#phBItoast', '이미 최고 온도예요!'); return; }
    tempVal = Math.min(45.5, +(tempVal + 0.5).toFixed(1));
    tempDelta = +(tempDelta + 0.5).toFixed(1);
    $('#rvTempVal').textContent = tempVal.toFixed(1) + '°';
    $('#rvTempUp').textContent = '+' + tempDelta.toFixed(1) + '°';
    var pct = Math.min(100, Math.max(0, (tempVal - 36.5) / 9.1 * 100));
    $('#rvTempFill').style.width = pct + '%';
    $('#rvTempKnob').style.left = pct + '%';
    showItoast('#phBItoast', '방문 후기 1건 등록 → +0.5°');
  }

  /* --- 폰 A 이벤트 --- */
  var phA = $('#phA');
  phA.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-close-sheet]')) { closeSheet(phA); return; }
    var apply = t.closest('[data-apply]');
    if (apply) {
      var cid = apply.getAttribute('data-apply');
      rv.applied[cid] = true;
      apply.classList.add('done'); apply.textContent = '✓ 신청 완료';
      var after = $('.sh-after', phA); if (after) after.hidden = false;
      renderRVCards();
      return;
    }
    var tab = t.closest('.rv-tab');
    if (tab) {
      rv.tab = tab.getAttribute('data-tab');
      $$('.rv-tab', phA).forEach(function (b) { b.classList.toggle('on', b === tab); });
      renderRVCards(); return;
    }
    var chip = t.closest('.rv-chip');
    if (chip) {
      rv.chip = chip.getAttribute('data-chip');
      $$('.rv-chip', phA).forEach(function (b) { b.classList.toggle('on', b === chip); });
      renderRVCards(); return;
    }
    if (t.closest('[data-chip-reset]')) {
      rv.chip = 'all';
      $$('.rv-chip', phA).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-chip') === 'all'); });
      renderRVCards(); return;
    }
    var card = t.closest('.rv-card');
    if (card) { openSheetA(card.getAttribute('data-cid')); return; }
    var nav = t.closest('.rv-nav button');
    if (nav) { focusPhone(nav.getAttribute('data-go')); return; }
  });

  /* --- 폰 B 이벤트 --- */
  var phB = $('#phB');
  var GR_DEF = {
    AAA: 'AAA · 상위 5% · 90점 이상 — 최고 등급이에요.',
    AA: 'AA · 상위 15% · 85점 이상 — 내 등급이에요.',
    A: 'A · 상위 40% · 75점 이상 — 꾸준히 하면 금방 올라가요.',
    B: 'B · 상위 70% · 60점 이상 — 숏폼 1편이면 +3.0점.',
    C: 'C · 그 외 — 첫 후기 1편이면 등급이 시작돼요.'
  };
  phB.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-close-sheet]')) { closeSheet(phB); return; }
    if (t.closest('#rvGradeBtn')) { phB.classList.add('sheet'); return; }
    var gr = t.closest('.gr-chip');
    if (gr) {
      $$('.gr-chip', phB).forEach(function (b) { b.classList.toggle('on', b === gr); });
      $('#grDef').textContent = GR_DEF[gr.getAttribute('data-gr')] || '';
      return;
    }
    if (t.closest('#rvTempBtn')) { bumpTemp(); return; }
    var nav = t.closest('.rv-nav button');
    if (nav) { focusPhone(nav.getAttribute('data-go')); return; }
  });

  /* --- 폰 C : 체험 달력 + 렉스 원고 --- */
  var CAL = [
    { d: 22, s: { when: '12.22 (화) 14:00', where: '연수 뷰티 스튜디오 · 방문형', st: '원고 완료', cls: 'done' } },
    { d: 26, s: { when: '12.26 (토) 11:00', where: '송도 신상 브런치 카페 · 숏폼', st: '촬영 완료', cls: 'done' } },
    { d: 29, s: { when: '12.29 (화) 19:00', where: '송도 브런치 카페 · 방문형', st: '방문 예정', cls: '' } },
    { d: 31, s: { when: '12.31 (목) 23:59', where: '숏폼 체험단 원고 마감', st: '마감 임박', cls: 'due' } }
  ];
  var calSel = 29;
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function buildCal() {
    var grid = $('#rvCal'); if (!grid) return;
    var html = '';
    for (var w = 0; w < 7; w++) {
      html += '<span class="wd' + (w === 0 ? ' sun' : w === 6 ? ' sat' : '') + '">' + DOW[w] + '</span>';
    }
    // 2026-12-01 = 화요일 → 앞 빈칸 2개(일, 월)
    html += '<span class="rv-day dim"></span><span class="rv-day dim"></span>';
    for (var d = 1; d <= 31; d++) {
      var dow = (d + 1) % 7;
      var cls = 'rv-day' + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '');
      if (d === 26) cls += ' today';
      if (d === calSel) cls += ' pick';
      var has = (d === 22 || d === 31);
      html += '<button type="button" class="' + cls + '" data-day="' + d + '" aria-label="12월 ' + d + '일">' + d + (has ? '<i class="dt"></i>' : '') + '</button>';
    }
    html += '<span class="rv-day dim"></span><span class="rv-day dim"></span>';
    grid.innerHTML = html;
  }
  function setSched(day) {
    var rec = null;
    for (var i = 0; i < CAL.length; i++) { if (CAL[i].d === day) rec = CAL[i].s; }
    var box = $('#rvSched'), when = $('#rvWhen'), where = $('#rvWhere'), st = $('#rvSt');
    box.classList.remove('none');
    if (rec) {
      when.textContent = rec.when; where.textContent = rec.where;
      st.textContent = rec.st; st.className = 'st' + (rec.cls ? ' ' + rec.cls : '');
    } else {
      when.textContent = '12.' + day + ' (' + DOW[(day + 1) % 7] + ')';
      where.textContent = '일정 없음 · 체험단 신청하기';
      st.textContent = '여유'; st.className = 'st free';
      box.classList.add('none');
    }
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');
  }
  var phC = $('#phC');
  phC.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-close-sheet]')) { closeSheet(phC); return; }
    var day = t.closest('.rv-day');
    if (day && !day.classList.contains('dim')) {
      calSel = parseInt(day.getAttribute('data-day'), 10);
      $$('.rv-day', phC).forEach(function (b) { b.classList.toggle('pick', parseInt(b.getAttribute('data-day'), 10) === calSel); });
      setSched(calSel);
      return;
    }
    var ck = t.closest('.rv-check');
    if (ck) {
      ck.classList.toggle('todo');
      if (ck.getAttribute('data-ck') === 'photo') {
        $('#rvPhotoTxt').textContent = ck.classList.contains('todo') ? '사진 6장 / 8장 남음' : '사진 8장 · 준비 완료';
      }
      return;
    }
    if (t.closest('#rvDraftBtn')) { phC.classList.add('sheet'); return; }
    var opt = t.closest('.sh-topt');
    if (opt) {
      $$('.sh-topt', phC).forEach(function (b) { b.classList.toggle('on', b === opt); });
      return;
    }
    if (t.closest('#rvDraftOk')) {
      var tc = $('.rv-check[data-ck="title"]', phC);
      if (tc) tc.classList.remove('todo');
      $('#rvSub').textContent = '제목 확정 · 본문 초안 준비됐어요';
      closeSheet(phC);
      showItoast('#phCItoast', '제목 확정! 초안이 저장됐어요');
      return;
    }
    var nav = t.closest('.rv-nav button');
    if (nav) { focusPhone(nav.getAttribute('data-go')); return; }
  });

  /* --- 폰 D (p04) : 데일리 리포트 --- */
  var phD = $('#phD');
  var rvdPicked = { '지수': true, '민서': false, '하린': true };
  var phDSheetInit = '';
  function rvdResetSheet() {
    var sheet = $('#phDSheet'); if (!sheet || !phDSheetInit) return;
    sheet.innerHTML = phDSheetInit;
    $$('.sh-pick', sheet).forEach(function (b) { b.classList.toggle('on', !!rvdPicked[b.getAttribute('data-pick')]); });
    rvdSyncSend();
  }
  function rvdSyncSend() {
    var n = 0; Object.keys(rvdPicked).forEach(function (k) { if (rvdPicked[k]) n++; });
    var btn = $('#rvdSend'); if (!btn) return;
    if (n === 0) { btn.disabled = true; btn.textContent = '리뷰어를 선택해 주세요'; }
    else { btn.disabled = false; btn.textContent = n + '명에게 초대 보내기  →'; }
  }
  phD.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-close-sheet]')) { closeSheet(phD); return; }
    var opener = t.closest('[data-open-sheet]');
    if (opener) {
      rvdResetSheet();
      phD.classList.add('sheet');
      return;
    }
    if (t.closest('#rvdMore')) {
      $('#rvdSummary').hidden = true; $('#rvdDetail').hidden = false; return;
    }
    if (t.closest('#rvdBack')) {
      $('#rvdDetail').hidden = true; $('#rvdSummary').hidden = false; return;
    }
    var pick = t.closest('.sh-pick');
    if (pick) {
      var nm = pick.getAttribute('data-pick');
      rvdPicked[nm] = !rvdPicked[nm];
      pick.classList.toggle('on', rvdPicked[nm]);
      rvdSyncSend(); return;
    }
    var send = t.closest('#rvdSend');
    if (send && !send.disabled) {
      var n = 0; Object.keys(rvdPicked).forEach(function (k) { if (rvdPicked[k]) n++; });
      var sheet = $('#phDSheet');
      sheet.innerHTML = '<div class="grab"></div>' +
        '<div class="sh-done" id="rvdDone"><span class="ok">✓</span>' +
        '<b>체험단 오픈 완료!</b>' +
        '<p>' + n + '명의 리뷰어에게 초대를 보냈어요.<br>수락하면 이번 주 리포트에 기록되고,<br>발행 후 30일 순위를 추적해 드려요.</p>' +
        '<button class="sh-btn" type="button" data-close-sheet>닫기</button></div>';
      return;
    }
    var nav = t.closest('.rv-nav button');
    if (nav) { focusPhone(nav.getAttribute('data-go')); return; }
  });

  /* =====================================================
     버튼 연결
     ===================================================== */
  $('#prevBtn').addEventListener('click', function () { go(cur - 1); });
  $('#nextBtn').addEventListener('click', function () { go(cur + 1); });
  $('#edgePrev').addEventListener('click', function () { go(cur - 1); });
  $('#edgeNext').addEventListener('click', function () { go(cur + 1); });
  $('#tocBtn').addEventListener('click', function () {
    if ($('#drawer').classList.contains('open')) closeDrawer(); else openDrawer();
  });
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#scrim').addEventListener('click', closeDrawer);
  fsBtn.addEventListener('click', function () { setZen(!document.body.classList.contains('zen')); });
  $('#zenExit').addEventListener('click', function () { setZen(false); });

  /* =====================================================
     시작
     ===================================================== */
  function boot() {
    slides.forEach(function (s, i) { s.classList.remove('active', 'left', 'right'); });
    slides[0].classList.add('active');
    for (var i = 1; i < N; i++) slides[i].classList.add('right');
  
    buildCal();
    renderRVCards();
    phDSheetInit = $('#phDSheet').innerHTML;
    rvdSyncSend();
    sbReset();
    rmSync();
    updateChrome();
    fitStage();
    setTimeout(fitStage, 120);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
