// Demo strips under the three lead projects on the poster home page. Each strip is hidden in the HTML and shown here,
// so without JS (or without what a demo needs) the page simply doesn't have it. Nothing here talks to a server.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function say(el, title, text) {
    var b = document.createElement('b');
    b.textContent = title;
    el.textContent = '';
    el.appendChild(b);
    el.appendChild(document.createTextNode(text));
  }
  function button(parent, onclick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', onclick);
    parent.appendChild(b);
    return b;
  }

  // ---------- SecureDB: real AES-256-GCM in the browser; change a byte and decryption fails ----------
  (function vault() {
    var box = $('vault');
    if (!box || !window.crypto || !crypto.subtle || !window.TextEncoder) return;
    var hex = $('hex'), out = $('vault-v'), input = $('pan'), key, iv, data, original, run = 0;
    function paint() {
      [].forEach.call(hex.children, function (b, i) {
        var h = ('0' + data[i].toString(16)).slice(-2), bad = data[i] !== original[i];
        b.textContent = h;
        b.className = bad ? 'bad' : '';
        b.setAttribute('aria-label', 'Tile ' + (i + 1) + ', ' + h + (bad ? ', changed' : ''));
      });
    }
    function flip(i) {
      data[i] ^= 1;
      paint();
      var n = run;
      crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, data).then(function () {
        if (n === run) say(out, 'Safe again', 'Everything is back the way it was, so it opens for its owner.');
      }, function () {
        if (n === run) say(out, 'Caught you', 'One tiny change, and the safe knows. It won’t open. Pick that tile again to put it back.');
      });
    }
    function encrypt() {
      var n = ++run, v = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: v }, key, new TextEncoder().encode(input.value)).then(function (buf) {
        if (n !== run) return; // a newer keystroke won
        iv = v;
        data = new Uint8Array(buf);
        original = data.slice();
        hex.textContent = '';
        for (var i = 0; i < data.length; i++) (function (i) {
          button(hex, function () { focusByte(i); flip(i); }).tabIndex = i ? -1 : 0;
        })(i);
        paint();
        say(out, 'Locked', 'Your number is scrambled. Only the owner’s key can turn it back.');
      });
    }
    // One tab stop for the whole grid; arrow keys move inside it.
    function focusByte(i) {
      [].forEach.call(hex.children, function (b, k) { b.tabIndex = k === i ? 0 : -1; });
      hex.children[i].focus();
    }
    hex.addEventListener('keydown', function (e) {
      var i = [].indexOf.call(hex.children, document.activeElement), step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (i < 0 || !step) return;
      e.preventDefault();
      focusByte((i + step + hex.children.length) % hex.children.length);
    });
    crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (k) {
      key = k;
      return encrypt();
    }).then(function () {
      input.addEventListener('input', encrypt);
      box.hidden = false;
    }, function () { });
  })();

  // ---------- Scan Queue: a claimed file has a lease; a dead worker's lease runs out and the file is queued again ----------
  (function scan() {
    var box = $('sq');
    if (!box) return;
    var FILES = 40, WORKERS = 4, LEASE = 2500, DOWN = 3500;
    var go = $('sq-go'), off = $('sq-off'), out = $('sq-v'), wBox = $('sq-w'), fBox = $('sq-f');
    var files, workers, now, last, kills, timer = null;
    function reset() {
      files = []; workers = []; now = 0; kills = 0;
      for (var i = 0; i < FILES; i++) files.push({ state: '' });
      for (i = 0; i < WORKERS; i++) workers.push({ file: -1, end: 0, up: 0 });
    }
    function count(state) { return files.filter(function (f) { return f.state === state; }).length; }
    function paint() {
      files.forEach(function (f, i) { fBox.children[i].className = f.state; });
      workers.forEach(function (w, i) {
        var b = wBox.children[i], dead = !!timer && w.up > now, busy = !!timer && !dead && w.file >= 0;
        var text = !timer ? (count('done') ? 'finished' : 'ready') : dead ? 'off, restarting' : busy ? 'checking file ' + (w.file + 1) : 'idle';
        var html = '<b>Computer ' + (i + 1) + '</b>' + text + (busy ? '<br>Switch it off' : '');
        if (b.innerHTML !== html) b.innerHTML = html;
        b.className = dead ? 'dead' : '';
        b.setAttribute('aria-disabled', String(!busy));
      });
    }
    function kill(i) {
      var w = workers[i];
      if (!timer || w.file < 0 || w.up > now) return;
      var f = files[w.file], n = w.file + 1;
      kills++;
      f.state = off.checked ? 'lost' : 'stuck';
      f.lease = now + LEASE;
      w.file = -1;
      w.up = now + DOWN;
      say(out, 'Computer ' + (i + 1) + ' is off', off.checked
        ? 'It was checking file ' + n + '. With no safety net, that file is forgotten.'
        : 'It dropped file ' + n + '. Give it a moment and another computer will pick it up.');
      paint();
    }
    function step() {
      var t = performance.now();
      now += Math.min(250, t - last);
      last = t;
      files.forEach(function (f) { if (f.state === 'stuck' && f.lease <= now) f.state = ''; });
      workers.forEach(function (w) {
        if (w.up > now) return;
        if (w.file >= 0 && w.end <= now) { files[w.file].state = 'done'; w.file = -1; }
        if (w.file >= 0) return;
        for (var i = 0; i < FILES; i++) if (!files[i].state) {
          files[i].state = 'run'; w.file = i; w.end = now + 1100 + Math.random() * 900;
          break;
        }
      });
      if (count('done') + count('lost') === FILES) finish();
      paint();
    }
    function finish() {
      clearInterval(timer);
      timer = null;
      off.disabled = false;
      go.textContent = 'Run it again';
      var lost = count('lost');
      say(out, lost + (lost === 1 ? ' file lost' : ' files lost'),
        lost ? 'Nobody would know they were never checked. Put the safety net back and try again.'
          : kills ? 'You switched off a computer ' + (kills === 1 ? 'once' : kills + ' times') + ', and every file still got checked.'
            : 'You didn’t switch anything off. Go on, run it again.');
    }
    go.addEventListener('click', function () {
      clearInterval(timer);
      reset();
      last = performance.now();
      timer = setInterval(step, 100);
      off.disabled = true;
      go.textContent = 'Start over';
      say(out, 'Checking', 'Now switch a computer off while it’s busy.');
      step();
    });
    reset();
    for (var i = 0; i < WORKERS; i++) (function (i) { button(wBox, function () { kill(i); }); })(i);
    for (i = 0; i < FILES; i++) fBox.appendChild(document.createElement('i'));
    say(out, 'Ready', FILES + ' files are waiting.');
    paint();
    box.hidden = false;
  })();

  // ---------- ATT&CK Copilot: saved results from the held-out test (attack-rag-eval/results), not live answers ----------
  var CLUES = [
    { label: "Files that won’t open",
      clue: "Everyone’s files suddenly have strange names and won’t open. Every folder has a note asking for money.",
      name: "Ransomware", why: "Criminals locked the files and want money to unlock them.",
      q: "Users find their files renamed with an unfamiliar extension and unopenable, with a note in every folder demanding payment for the key.",
      right: ["T1486", "Data Encrypted for Impact"],
      plain: [["T1036.007", "Double File Extension"], ["T1036.002", "Right-to-Left Override"], ["T1546.001", "Change Default File Association"], ["T1204.002", "Malicious File"], ["T1036.008", "Masquerade File Type"]],
      copilot: [["T1486", "Data Encrypted for Impact"], ["T1036.007", "Double File Extension"], ["T1036.008", "Masquerade File Type"], ["T1036.006", "Space after Filename"], ["T1036.002", "Right-to-Left Override"]] },
    { label: "A huge upload at night",
      clue: "Overnight, a huge pile of company files was copied to someone’s personal cloud storage.",
      name: "Stolen files", why: "Someone sneaked the company’s data out to a cloud account.",
      q: "Forty gigabytes leave the network overnight to a personal account on a consumer file-syncing service, uploaded with a command-line sync tool.",
      right: ["T1567.002", "Exfiltration to Cloud Storage"],
      plain: [["T1039", "Data from Network Shared Drive"], ["T1030", "Data Transfer Size Limits"], ["T1091", "Replication Through Removable Media"], ["T1071.002", "File Transfer Protocols"], ["T1105", "Ingress Tool Transfer"]],
      copilot: [["T1567.002", "Exfiltration to Cloud Storage"], ["T1537", "Transfer Data to Cloud Account"], ["T1105", "Ingress Tool Transfer"], ["T1030", "Data Transfer Size Limits"], ["T1074.002", "Remote Data Staging"]] },
    { label: "A break-in with no password",
      clue: "Someone sent an odd request to the company’s login page and got inside, using a bug nobody had fixed.",
      name: "A break-in through a bug", why: "The attacker got in through a flaw in a page anyone on the internet can reach.",
      q: "Attackers send a crafted request to the company's internet-facing VPN portal, triggering an unpatched flaw that gives them a shell on the appliance.",
      right: ["T1190", "Exploit Public-Facing Application"],
      plain: [["T1056.003", "Web Portal Capture"], ["T1584.008", "Network Devices"], ["T1195.003", "Compromise Hardware Supply Chain"], ["T1189", "Drive-by Compromise"], ["T1584", "Compromise Infrastructure"]],
      copilot: [["T1190", "Exploit Public-Facing Application"], ["T1133", "External Remote Services"], ["T1505.003", "Web Shell"], ["T1078", "Valid Accounts"], ["T1584", "Compromise Infrastructure"]] },
    { label: "The antivirus went quiet",
      clue: "Just before the attack, someone switched off the computer’s antivirus.",
      name: "Alarms switched off", why: "The attacker disabled the protection first, so nothing would warn anyone.",
      q: "Before deploying the payload, the attacker stops the endpoint protection agent's service and switches off real-time monitoring through a registry change.",
      right: ["T1685", "Disable or Modify Tools"],
      plain: [["T1569.002", "Service Execution"], ["T1027.009", "Embedded Payloads"], ["T1211", "Exploitation for Stealth"], ["T1622", "Debugger Evasion"], ["T1489", "Service Stop"]],
      copilot: [["T1687", "Exploitation for Defense Impairment"], ["T1489", "Service Stop"], ["T1112", "Modify Registry"], ["T1569.002", "Service Execution"], ["T1574.011", "Services Registry Permissions Weakness"]] }
  ];
  (function copilot() {
    var box = $('cp');
    if (!box) return;
    function list(ol, items, right) {
      ol.textContent = '';
      items.forEach(function (x) {
        var li = document.createElement('li');
        li.textContent = x[1];
        if (x[0] === right[0]) li.className = 'ok';
        ol.appendChild(li);
      });
    }
    function verdict(items, right) {
      var at = items.map(function (x) { return x[0]; }).indexOf(right[0]);
      return at === 0 ? 'Got it on the first guess.' : at > 0 ? 'Got it on guess ' + (at + 1) + '.' : 'Missed it. Five guesses, none right.';
    }
    function pick(c, btn) {
      [].forEach.call($('cp-c').children, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      $('cp-q').textContent = c.clue;
      $('cp-o').textContent = 'The exact test question: “' + c.q + '” The right answer in MITRE’s list: ' + c.right[1] + ' (' + c.right[0] + ').';
      list($('cp-a'), c.plain, c.right);
      list($('cp-b'), c.copilot, c.right);
      say($('cp-v'), c.name, c.why);
      $('cp-as').textContent = verdict(c.plain, c.right);
      $('cp-bs').textContent = verdict(c.copilot, c.right);
    }
    CLUES.forEach(function (c) {
      var b = button($('cp-c'), function () { pick(c, b); });
      b.textContent = c.label;
    });
    pick(CLUES[0], $('cp-c').firstChild);
    box.hidden = false;
  })();
})();
