/* Live numbers from GitHub Releases. Nothing here is typed in by hand:
   the download count is the sum of GitHub's own download_count for MediaRPC.exe. */
(function () {
  var REPO = 'Imvisal/discord-media-player-rpc';
  var API = 'https://api.github.com/repos/' + REPO + '/releases?per_page=100';
  var ASSET = 'MediaRPC.exe';
  var CACHE_KEY = 'mrpc_release_stats_v1';
  var CACHE_MS = 10 * 60 * 1000;

  var elDownloads = document.getElementById('statDownloads');
  var elVersion = document.getElementById('statVersion');
  var elNote = document.getElementById('statsNote');
  var elFine = document.getElementById('fineVersion');
  var elLabel = document.getElementById('downloadLabel');
  var buttons = [document.getElementById('downloadBtn'), document.getElementById('downloadBtn2')];

  function readCache() {
    try {
      var raw = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (raw && Date.now() - raw.t < CACHE_MS) return raw.d;
    } catch (e) {}
    return null;
  }
  function writeCache(d) {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
  }

  function summarize(releases) {
    var total = 0;
    var latest = null;
    releases.forEach(function (r) {
      if (r.draft) return;
      (r.assets || []).forEach(function (a) {
        if (a.name === ASSET) total += a.download_count || 0;
      });
      if (!latest && !r.prerelease) {
        var exe = (r.assets || []).filter(function (a) { return a.name === ASSET; })[0];
        if (exe) latest = { tag: r.tag_name, url: exe.browser_download_url };
      }
    });
    return { total: total, latest: latest };
  }

  function countUp(el, to) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || to < 2) { el.textContent = to.toLocaleString(); return; }
    var start = null, dur = 900;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function render(s) {
    countUp(elDownloads, s.total);
    elNote.textContent = 'Live numbers from GitHub Releases.';
    if (s.latest) {
      elVersion.textContent = s.latest.tag;
      elFine.textContent = 'Latest: ' + s.latest.tag + ' · Windows 10/11';
      elLabel.textContent = 'Download ' + s.latest.tag;
      // The buttons keep the short /download link (vercel.json redirects it to the latest exe)
    }
  }

  function fail() {
    // Keep the dashes and the plain "latest release" links; never show a made-up number.
    elNote.textContent = 'Live numbers are unavailable right now.';
  }

  var cached = readCache();
  if (cached) { render(cached); return; }

  fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
    .then(function (data) {
      var s = summarize(data);
      writeCache(s);
      render(s);
    })
    .catch(fail);
})();


/* Scroll reveal: elements fade in as they come into view */
(function () {
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(function (el) { io.observe(el); });
})();


/* Ko-fi buttons: every time the mouse comes over one it switches to the next colour (blue, orange, dark) */
(function () {
  var buttons = document.querySelectorAll('.btn-kofi');
  var index = 0;
  function apply() {
    buttons.forEach(function (b) { b.setAttribute('data-c', String(index)); });
  }
  buttons.forEach(function (b) {
    b.addEventListener('mouseenter', function () { index = (index + 1) % 3; apply(); });
  });
  apply();
})();


/* Live "using now": installs that pinged in the last 45 minutes (from /api/live). Refreshes every minute. */
(function () {
  var box = document.getElementById('liveNow');
  var count = document.getElementById('liveCount');
  var label = document.getElementById('liveLabel');
  if (!box || !window.fetch) return;
  var shown = null;

  function update() {
    if (document.hidden) return;
    fetch('/api/live', { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(function (d) {
        var n = Number(d && d.now) || 0;
        if (n < 1) { box.hidden = true; shown = null; return; }   // never show a "0"
        label.textContent = n === 1 ? 'person using it now' : 'people using it now';
        count.textContent = n.toLocaleString();
        if (shown !== null && shown !== n) {
          box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump');
        }
        shown = n;
        box.hidden = false;
      })
      .catch(function () { /* keep whatever is shown; hide only if nothing loaded yet */ });
  }

  update();
  setInterval(update, 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) update(); });
})();


/* hero video: respect "reduce motion" */
(function () {
  var v = document.querySelector('.hero-media video');
  if (!v || !window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); }
})();
