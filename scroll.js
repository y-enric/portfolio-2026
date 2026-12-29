/* 스크롤 무빙 버전 */
(function () {
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ['gesturestart', 'gesturechange'].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });

  var io = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (e.isIntersecting) e.target.classList.add('in');
      else if (e.boundingClientRect.top > innerHeight * 0.9) e.target.classList.remove('in');
    });
  }, { threshold: 0.08 });
  all('.up, .watch').forEach(function (el) { io.observe(el); });

  var shots = all('.shot');
  function size() {
    shots.forEach(function (s) { s.style.setProperty('--k', s.clientWidth / 1440); });
  }
  /* 화면 가운데에 온 작업물만 덱의 '현재 페이지'로 알려 준다 (등급 애니메이션, 영상 정지 등) */
  var pageIO = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      var i = pages.indexOf(e.target);
      if (e.isIntersecting) window.deckEnter(i);
      else window.deckLeave(i);
    });
  }, { threshold: 0.55 });
  var pages = shots.filter(function (s) { return !s.classList.contains('mn-shot'); });
  pages.forEach(function (s) { pageIO.observe(s); });

  /* 만날래 영상은 화면에서 벗어나면 멈춘다 */
  all('.mn video').forEach(function (v) {
    new IntersectionObserver(function (l) { if (!l[0].isIntersecting) v.pause(); }, { threshold: 0.3 }).observe(v);
  });

  var words = document.querySelector('.words');
  words.innerHTML = words.textContent.trim().split(' ').map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
  var spans = Array.prototype.slice.call(words.children);
  var bar = document.getElementById('sbar'), shift = document.querySelector('.shift'), phs = all('.ph');

  function frame() {
    var vh = innerHeight, y = scrollY, max = document.documentElement.scrollHeight - vh;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    phs.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.88 && r.bottom > 0) el.classList.add('in');
      else if (r.top > vh) el.classList.remove('in');
    });
    var p = (vh * 0.9 - words.getBoundingClientRect().top) / (vh * 0.55);
    spans.forEach(function (s, i) { s.classList.toggle('on', p > i / spans.length); });
    if (!reduce && y < vh * 1.2) shift.style.marginLeft = (-y * 0.12) + 'px';
  }
  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; frame(); });
  }, { passive: true });
  addEventListener('resize', function () { size(); frame(); });
  addEventListener('load', function () { size(); frame(); });
  size();
  frame();
})();
