// Poster home page behaviour: contact link (plus, in later parts, visit line, cookie note, intro, motion).
(function () {
  'use strict';

  // ---------- contact: same pre-filled email as the terminal; the address is assembled here, not in the HTML ----------
  var ADDR = ['skishorekaarthik', 'gmail.com'].join('@');
  var MAIL = {
    subject: 'Let’s connect — from your portfolio',
    body: 'Hi Kishore,\n\nI came across your portfolio and would love to connect. Are you free for a quick chat this week?\n\nThanks!'
  };
  var say = document.querySelector('[data-mailto]');
  if (say) say.href = 'mailto:' + ADDR + '?subject=' + encodeURIComponent(MAIL.subject) + '&body=' + encodeURIComponent(MAIL.body);

  // ---------- links into a section (#projects, old #work, #scars...): land there again once the font has loaded ----------
  function toHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (el) el.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  if (location.hash && document.fonts && document.fonts.ready) document.fonts.ready.then(toHash);
})();
