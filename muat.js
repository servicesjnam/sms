/* Cangkang SMS: tidak berisi kode tampilan, data, maupun password. Tampilan diminta ke server, disimpan di browser, lalu dibuka. */
(function () {
  var API = window.SMS_API, KUNCI = "halaman:" + API, w = window; // simpanan per alamat server
  if (w.top !== w.self) { document.getElementById("s").textContent = "Buka halaman ini langsung, bukan di dalam situs lain."; return; }
  function kirim(fn, args) { // text/plain: tanpa pemeriksaan awal (OPTIONS) yang tidak dilayani Apps Script
    return fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: fn, args: args || [] }) })
      .then(function (r) { if (!r.ok) throw new Error("Server tidak menjawab (" + r.status + ")."); return r.json(); })
      .then(function (j) { if (j.err !== undefined) throw new Error(j.err); return j.ok; });
  }
  function buat(ok, gagal) { // pengganti google.script.run, supaya kode SMS dipakai tanpa diubah
    return new Proxy({}, { get: function (_, fn) {
      if (fn === "withSuccessHandler") return function (f) { return buat(f, gagal); };
      if (fn === "withFailureHandler") return function (f) { return buat(ok, f); };
      if (fn === "withUserObject") return function () { return buat(ok, gagal); };
      return function () { kirim(fn, [].slice.call(arguments)).then(function (r) { if (ok) ok(r); }, function (e) { if (gagal) gagal(e instanceof TypeError ? new Error("Koneksi terputus. Periksa internet lalu coba lagi.") : e); }); };
    } });
  }
  function db() { return new Promise(function (y, n) { var r = indexedDB.open("sms", 1); r.onupgradeneeded = function () { r.result.createObjectStore("s"); }; r.onsuccess = function () { y(r.result); }; r.onerror = n; }); }
  function baca() { return db().then(function (d) { return new Promise(function (y, n) { var q = d.transaction("s").objectStore("s").get(KUNCI); q.onsuccess = function () { y(q.result); }; q.onerror = n; }); }).catch(function () { return null; }); }
  function simpan(v) { return db().then(function (d) { return new Promise(function (y) { var t = d.transaction("s", "readwrite"); t.objectStore("s").put(v, KUNCI); t.oncomplete = t.onerror = y; }); }).catch(function () { }); }
  function buka(h) { document.open(); w.google = { script: { run: buat() } }; document.write(h.html); document.close(); }
  function ambil() { return kirim("_halaman").then(function (h) { return simpan(h).then(function () { return h; }); }); }
  baca().then(function (h) {
    if (!h) return ambil().then(buka);
    buka(h);
    return kirim("_versi").then(function (b) { // versi baru: diambil di latar; langsung dipakai bila user belum masuk
      if (b === h.b) return;
      return ambil().then(function () { var t = document.getElementById("loginUsername"); if (t && t.offsetParent && !t.value) location.reload(); });
    }).catch(function () { });
  }).catch(function (e) {
    var s = document.getElementById("s"); if (!s) return;
    s.innerHTML = '<p></p><button>Coba lagi</button>'; s.firstChild.textContent = "Belum bisa terhubung ke server. " + e.message; s.lastChild.onclick = function () { location.reload(); };
  });
})();
