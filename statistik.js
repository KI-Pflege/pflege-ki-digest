/* Pflege-KI-Digest: Besuchsstatistik mit GoatCounter
 * - keine Cookies, keine Kennung im Browser, kein fremdes Skript (diese Datei liegt im eigenen Repo)
 * - pro Seitenaufruf oder Aktion geht eine kurze Meldung an GoatCounter (EU-Server)
 * - zählt nicht bei "Do Not Track"/"Global Privacy Control", nicht lokal und nicht nach Widerspruch
 * Testmodus: Seite mit ?statistik=test öffnen; dann wird nichts gesendet, sondern in der
 * Browser-Konsole (F12) angezeigt, was gezählt würde. ?statistik=normal schaltet ihn wieder ab.
 */
(function () {
  'use strict';

  // >>> HIER den eigenen GoatCounter-Code eintragen (der Teil vor .goatcounter.com) <<<
  var CODE = 'nursing-ai';

  var ZIEL = 'https://' + CODE + '.goatcounter.com/count';
  var K_AUS = 'pkd-keine-statistik', K_TEST = 'pkd-statistik-test';
  var skript = document.currentScript;
  var selbst = !!(skript && skript.hasAttribute('data-selbst')); // index.html zählt Seiten selbst

  function lies(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setze(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  // ?statistik=test / ?statistik=normal
  var par = (location.search.match(/[?&]statistik=([a-z]+)/) || [])[1];
  if (par === 'test') setze(K_TEST, '1'); else if (par === 'normal') setze(K_TEST, null);
  var TEST = lies(K_TEST) === '1';

  function ausgeschaltet() { return lies(K_AUS) === '1'; }
  function grund() {
    if (ausgeschaltet()) return 'Widerspruch in diesem Browser';
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true) return 'Do Not Track / Global Privacy Control';
    if (TEST) return '';
    if (/DEIN-CODE/.test(CODE)) return 'GoatCounter-Code fehlt';
    if (location.protocol === 'file:' || /^(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0)/.test(location.hostname)) return 'lokale Vorschau';
    if (navigator.webdriver) return 'automatisierter Browser';
    if (document.visibilityState === 'prerender') return 'Vorladen';
    return '';
  }
  function kurz(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function senden(d) {
    var g = grund();
    if (g) { if (TEST) console.info('[Statistik] nicht gezählt (' + g + '):', d); return; }
    d.rnd = Math.random().toString(36).slice(2, 7);
    var q = [];
    for (var k in d) if (d[k] !== '' && d[k] != null && d[k] !== false) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(d[k]));
    var url = ZIEL + '?' + q.join('&');
    if (TEST) { console.info('[Statistik] ' + (d.e ? 'Ereignis' : 'Seitenaufruf') + ': ' + d.p + (d.t ? '  |  ' + d.t : '') + (d.r ? '  |  von ' + d.r : '')); return; }
    try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch (e) {}
    var img = new Image(); img.src = url;
  }

  var ersteSeite = true, letzteSeite = '';
  function seite(pfad, titel) {
    if (pfad === letzteSeite) return;
    letzteSeite = pfad;
    var d = { p: kurz(pfad, 200), t: kurz(titel || document.title, 150) };
    if (ersteSeite && document.referrer) {
      // nur Adresse ohne Parameter, keine internen Verweise
      try { var r = new URL(document.referrer); if (r.hostname !== location.hostname) d.r = r.origin + r.pathname; } catch (e) {}
    }
    ersteSeite = false;
    senden(d);
  }
  function ereignis(name, titel) { senden({ p: kurz(name, 200), t: kurz(titel || '', 150), e: 'true' }); }

  // Knopf "Zählung abschalten" im Abschnitt Datenschutz
  function englisch() { return (document.documentElement.lang || '').indexOf('en') === 0; }
  function knopfText() {
    var aus = ausgeschaltet();
    [].forEach.call(document.querySelectorAll('[data-statistik-schalter]'), function (b) {
      b.textContent = englisch()
        ? (aus ? 'Counting is turned off in this browser. Turn it back on' : 'Turn off counting in this browser')
        : (aus ? 'Zählung ist in diesem Browser abgeschaltet. Wieder einschalten' : 'Zählung in diesem Browser abschalten');
      b.setAttribute('aria-pressed', String(aus));
    });
  }

  window.pkdStatistik = { seite: seite, ereignis: ereignis, kurz: kurz };

  function start() {
    knopfText();
    if (!selbst) seite(location.pathname, document.title);
    // Film: Start, Hälfte, Ende (je einmal pro Seitenaufruf)
    [].forEach.call(document.querySelectorAll('video'), function (v) {
      var src = (v.currentSrc || (v.querySelector('source') || {}).src || 'video').split('/').pop();
      var schon = {};
      function einmal(was) { if (!schon[was]) { schon[was] = 1; ereignis('film/' + was, src); } }
      v.addEventListener('play', function () { einmal('gestartet'); });
      v.addEventListener('timeupdate', function () { if (v.duration && v.currentTime / v.duration >= 0.5) einmal('haelfte'); });
      v.addEventListener('ended', function () { einmal('bis-zum-ende'); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  function klick(ev) {
    if (ev.type === 'auxclick' && ev.button !== 1) return;
    var t = ev.target; if (!t || !t.closest) return;
    var s = t.closest('[data-statistik-schalter]');
    if (s && ev.type === 'click') { setze(K_AUS, ausgeschaltet() ? null : '1'); knopfText(); return; }
    var a = t.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href');
    if (/^mailto:/i.test(href)) { ereignis('kontakt/e-mail'); return; }
    if (a.hasAttribute('data-sprache')) { ereignis('sprache/' + a.getAttribute('data-sprache')); return; }
    // Seiten ohne eigene Zählung (Digest-Seiten, Änderungen): Klicks auf externe Links
    if (!selbst && a.hostname && a.hostname !== location.hostname) ereignis('zum-original/' + kurz(a.textContent, 90), a.hostname.replace(/^www\./, ''));
  }
  document.addEventListener('click', klick, true);
  document.addEventListener('auxclick', klick, true);
})();
