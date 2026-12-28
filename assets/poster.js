// Poster home page behaviour: visit line, cookie note, contact link, hash landing (intro and motion follow).
(function () {
  'use strict';
  window.kkPoster = true;

  // ---------- storage that never throws (privacy modes can block it) ----------
  function safe(kind) {
    return {
      get: function (k) { try { return window[kind].getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { window[kind].setItem(k, v); } catch (e) { } }
    };
  }
  var store = safe('localStorage'), session = safe('sessionStorage');

  // ---------- visit line: same count and keys as the terminal and desk ----------
  var LINES = {
    1: 'oh hey, a new face. scroll down, it doesn’t bite.',
    2: 'welcome back. are you a recruiter or just a fan of canteen coffee?',
    3: 'okay, this is becoming a habit. same time tomorrow?',
    4: 'you now know this site better than my mom does.',
    5: 'high five. that’s officially a streak.',
    6: 'you’re either hiring me or auditing me. either way, hi.',
    7: 'lucky number seven. feeling lucky enough to say hello?',
    8: 'I should start charging rent for this browser tab.',
    9: 'my threat model now lists you as “suspiciously interested”.',
    10: 'double digits. that’s a filter coffee on me.',
    11: 'you’re a regular now. your usual table is ready.'
  };
  function visitLine() {
    var box = document.getElementById('visit');
    if (!box) return;
    var v = parseInt(store.get('kk-visits'), 10) || 0;
    if (!session.get('kk-visits')) {
      v += 1;
      store.set('kk-visits', String(v));
      session.set('kk-visits', '1');
      store.set('kk-term-last', new Date().toString().slice(0, 21));
    }
    if (v < 1) v = 1;
    var b = document.createElement('b'), t = document.createElement('span');
    b.textContent = '#' + v;
    t.textContent = LINES[v] || 'at this point you’re basically part of the furniture.';
    if (v >= 3) {
      var a = document.createElement('a');
      a.href = '#contact'; a.textContent = 'Say hi';
      t.appendChild(document.createTextNode(' ')); t.appendChild(a);
    }
    box.appendChild(b); box.appendChild(t);
  }
  visitLine();

  // ---------- Earned swipe row (phones): dots that follow the swipe; CSS hides them on wide screens ----------
  function lobbyDots() {
    var row = document.getElementById('lobby');
    if (!row) return;
    var items = row.children, dots = document.createElement('div'), queued = false;
    dots.className = 'dots';
    dots.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < items.length; i++) dots.appendChild(document.createElement('i'));
    row.parentNode.insertBefore(dots, row.nextSibling);
    function mark() {
      queued = false;
      var best = 0, left = row.getBoundingClientRect().left, min = Infinity;
      for (var j = 0; j < items.length; j++) {
        var d = Math.abs(items[j].getBoundingClientRect().left - left);
        if (d < min) { min = d; best = j; }
      }
      // At the very end the last poster can't reach the left edge (posters are capped at 340px), so light it there.
      if (row.scrollLeft >= row.scrollWidth - row.clientWidth - 2) best = items.length - 1;
      for (var k = 0; k < dots.children.length; k++) dots.children[k].className = k === best ? 'on' : '';
    }
    row.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(mark); }
    }, { passive: true });
    mark();
  }
  lobbyDots();

  // ---------- cookie note: once per visitor, shared with the terminal and desk ----------
  var ck = document.getElementById('cookie');
  function closeCookie() { ck.hidden = true; store.set('kk-cookie-note', '1'); coffeeSay(); }
  if (ck) {
    if (!store.get('kk-cookie-note')) ck.hidden = false;
    document.getElementById('cok').addEventListener('click', closeCookie);
    document.getElementById('ccof').addEventListener('click', function () {
      store.set('kk-cookie-note', '1');
      document.getElementById('cmsg').textContent = 'Excellent taste. Filter coffee it is. Still no cookies though.';
      var acts = document.getElementById('cacts');
      acts.innerHTML = '<button type="button">Close</button>';
      acts.firstChild.addEventListener('click', closeCookie);
      acts.firstChild.focus();
    });
  }

  // ---------- coffee message: once per visit, next to the Buy Me a Coffee button ----------
  // Waits for the button to exist, the intro to finish and the cookie note to be closed.
  function coffeeSay() {
    var msg = document.getElementById('coffee'), btn = document.getElementById('bmc-wbtn');
    if (!msg || !btn || (ck && !ck.hidden) || document.documentElement.classList.contains('intro-on') || session.get('kk-coffee')) return;
    session.set('kk-coffee', '1');
    msg.hidden = false;
    function hide() { msg.hidden = true; }
    btn.addEventListener('click', hide);
    setTimeout(hide, 7000);
  }
  window.addEventListener('load', coffeeSay);

  // ---------- contact: same pre-filled email as the terminal; the address is assembled here, not in the HTML ----------
  var ADDR = ['skishorekaarthik', 'gmail.com'].join('@');
  var MAIL = {
    subject: 'Let’s connect — from your portfolio',
    body: 'Hi Kishore,\n\nI came across your portfolio and would love to connect. Are you free for a quick chat this week?\n\nThanks!'
  };
  var say = document.querySelector('[data-mailto]');
  if (say) say.href = 'mailto:' + ADDR + '?subject=' + encodeURIComponent(MAIL.subject) + '&body=' + encodeURIComponent(MAIL.body);

  // ---------- hello intro: greetings fill the screen, colours flip, "hello, world" types, the curtain lifts ----------
  // poster-boot.js adds .intro-on only on the first load of a visit, with motion allowed, no #hash and not framed.
  var root = document.documentElement;
  var COLORS = [['#5b2be0', '#b8f5d6'], ['#b8f5d6', '#2a1170'], ['#ffffff', '#5b2be0'], ['#2a1170', '#b8f5d6'], ['#5b2be0', '#ffffff'], ['#b8f5d6', '#2a1170']];
  function playIntro() {
    if (!root.classList.contains('intro-on')) return;
    session.set('kk-intro', '1');
    var box = document.getElementById('intro');
    var words = [].slice.call(box.querySelectorAll('.w'));
    var hw = document.getElementById('hw');
    var timers = [], finished = false, STEP = 340, GREET = words.length - 1;
    function T(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function show(i) {
      words.forEach(function (w, k) { w.classList.toggle('on', k === i); });
      box.style.background = COLORS[i][0];
      box.style.color = COLORS[i][1];
    }
    function finish() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', finish, true);
      document.removeEventListener('pointerdown', finish, true);
      box.classList.add('gone');
      setTimeout(function () { root.classList.remove('intro-on'); coffeeSay(); }, 620);
    }
    // Any key or click skips it.
    document.addEventListener('keydown', finish, true);
    document.addEventListener('pointerdown', finish, true);
    for (var i = 0; i < GREET; i++) (function (i) { T(function () { show(i); }, 150 + i * STEP); })(i);
    T(function () {
      show(GREET);
      var text = 'hello, world', n = 0;
      (function type() {
        hw.textContent = text.slice(0, ++n);
        if (n < text.length) T(type, 65); else T(finish, 700);
      })();
    }, 150 + GREET * STEP);
  }
  playIntro();

  // ---------- motion: name split, title letters, count-up (none of it with reduced motion) ----------
  var calm = root.classList.contains('calm') || !root.classList.contains('js');

  // Wrap each line of a title in .ln and each letter in .ch; the h2 keeps its aria-label.
  function split(el) {
    var i = 0;
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map(function (line) {
      return '<span class="ln" aria-hidden="true">' + line.trim().replace(/&amp;/g, '&').split('').map(function (c) {
        return '<span class="ch" style="--i:' + (i++) + '">' + (c === ' ' ? '&nbsp;' : c === '&' ? '&amp;' : c) + '</span>';
      }).join('') + '</span>';
    }).join('<br>');
  }

  function countUp(big) {
    var node = big.firstChild, raw = node.nodeValue, target = parseInt(raw, 10), suffix = raw.replace(/^\d+/, '');
    var t0 = performance.now();
    (function f(now) {
      var t = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - t, 3);
      node.nodeValue = Math.round(target * e) + suffix;
      if (t < 1) requestAnimationFrame(f);
    })(t0);
  }

  if (!calm && 'IntersectionObserver' in window) {
    var projs = [].slice.call(document.querySelectorAll('section.proj'));
    projs.forEach(function (s) { split(s.querySelector('h2')); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        var big = e.target.querySelector('.big');
        if (big) countUp(big);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -25% 0px' }); // not a share of the section: some are taller than a phone held sideways
    projs.forEach(function (s) { io.observe(s); });

    // Hero: scroll-linked, eased (smoothstep); KISHORE goes left, KAARTHIK right, the tagline fades in.
    var hero = document.getElementById('hero'), n1 = document.getElementById('n1'), n2 = document.getElementById('n2'), tag = document.getElementById('tag'), role = document.getElementById('role');
    var queued = false;
    function heroFrame() {
      queued = false;
      var span = hero.offsetHeight - innerHeight;
      var t = span > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / span)) : 1;
      var e = t * t * (3 - 2 * t);
      n1.style.transform = 'translateX(' + (-e * 110) + 'vw)';
      n2.style.transform = 'translateX(' + (e * 110) + 'vw)';
      role.style.opacity = Math.max(0, 1 - t / .3);
      tag.style.opacity = Math.min(1, Math.max(0, (t - .35) / .4));
      tag.style.pointerEvents = t > .6 ? 'auto' : 'none';
    }
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(heroFrame); } }, { passive: true });
    addEventListener('resize', heroFrame);
    heroFrame();
  }

  // ---------- links into a section (#projects, old #work, #scars...): land there again once the font has loaded ----------
  function toHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if ((id === 'about' || id === 'education') && !calm) {
      // The tagline lives inside the sticky hero: go to where it is fully revealed.
      var h = document.getElementById('hero');
      scrollTo({ top: h.offsetTop + h.offsetHeight - innerHeight, behavior: 'instant' });
      return;
    }
    var el = id && document.getElementById(id);
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  // Run after the browser's own jump to the anchor (on load) and again once the font has settled the layout.
  if (location.hash) {
    var later = function () { requestAnimationFrame(toHash); };
    if (document.readyState === 'complete') later(); else addEventListener('load', later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  }
})();
