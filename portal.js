// Materi bebas dibuka. Latihan dan tes meminta login, lalu kegiatannya dicatat.
// Pasang di HTML web murid, tepat sebelum </body>:
//   <script src="pengaturan.js"></script><script src="portal.js"></script>
(() => {
  const C = window.PORTAL || {}, KS = 'portal-sesi', KA = 'portal-antre', KM = 'portal-milik', AW = 'm15-p';
  const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
  const tulis = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {} };
  const hapus = () => Object.keys(localStorage).filter(k => k.startsWith(AW) || [KS, KA, KM].includes(k)).forEach(k => localStorage.removeItem(k));
  let sesi = baca(KS, null), tutup = [], jeda;
  const terkunci = k => k === 'tes' || /^[1-3]\.\d+$/.test(k);

  async function rpc(nama, isi) {
    const r = await fetch(`${C.url}/rest/v1/rpc/${nama}`, { method: 'POST', headers: { apikey: C.kunci, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
    if (!r.ok) throw Error(r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }

  // ---- pencatatan: antre dulu di HP, kirim saat ada sinyal ----
  let sibuk = false;
  function antre(no, tes) {
    if (!sesi) return;
    const q = baca(KA, []);
    if (tes === undefined) { if (!q.some(x => x.no === no && x.tes === undefined)) q.push({ no }) } else q.push({ no, tes });
    tulis(KA, q); clearTimeout(jeda); jeda = setTimeout(kirim, 1200);
  }
  async function kirim() {
    if (sibuk || !sesi) return; sibuk = true;
    try {
      let q;
      while (sesi && (q = baca(KA, [])).length) {
        const x = q[0], s = baca(AW + x.no, {});
        const r = await rpc('catat', { p_token: sesi.token, p_no: x.no, p_slide: s.l || {}, p_latihan: s.b || {}, p_tes: x.tes ?? null });
        if (r.status === 'masuk_lagi') { sesi = null; tulis(KS, null); status(); break }
        tulis(KA, baca(KA, []).slice(1));
      }
    } catch {} finally { sibuk = false }
  }
  addEventListener('online', kirim);
  document.addEventListener('visibilitychange', kirim);

  const setAsli = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    setAsli.call(this, k, v);
    if (this === localStorage && k.startsWith(AW) && !menyatukan) antre(+k.slice(AW.length));
  };
  let menyatukan = false;

  async function muat() {
    const r = await rpc('progresku', { p_token: sesi.token });
    if (r.status !== 'ok') { sesi = null; tulis(KS, null); status(); return false }
    tutup = r.tutup; menyatukan = true;
    for (const [no, d] of Object.entries(r.progres)) {
      const s = baca(AW + no, {});
      s.l = { ...d.l, ...s.l }; s.b = { ...d.b, ...s.b };
      if (d.n !== null) s.n = Math.max(s.n || 0, d.n);
      tulis(AW + no, s);
    }
    menyatukan = false;
    if (P) { const s = ambil(P.no); st.l = s.l || {}; st.b = s.b || {}; if (s.n !== undefined) st.n = s.n; daftar() }
    else rumah();
    return true;
  }

  // ---- tampilan ----
  const gaya = document.createElement('style');
  gaya.textContent = `.pt{border:0;border-radius:14px;padding:0;width:min(400px,calc(100vw - 32px));background:#fff;color:var(--ink)}
.pt::backdrop{background:rgba(47,40,23,.55)}.pt form{padding:24px;display:grid;gap:14px}.pt p{margin:0}.pt label{display:grid;gap:6px;font-weight:700}
.pt input{border:1.5px solid #a8987a;border-radius:8px;min-height:50px;padding:8px 14px;font-size:1.1rem;width:100%}
.pt .br .u{background:#00c8be;border-color:#00c8be;color:#06282b}
.pt .sl{color:var(--m);font-weight:700}.pt .br{display:flex;gap:10px;margin:4px 0 0}.pt .br button{flex:1}.pt .tt{background:var(--bg)}
.pn{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:1rem}.pn button{background:#fff;border:1.5px solid var(--g);border-radius:8px;min-height:44px;padding:6px 16px;font-weight:700}
.sb .pn{padding:0 20px 14px;font-size:.95rem}`;
  document.head.append(gaya);
  const dg = document.createElement('dialog'); dg.className = 'pt'; dg.setAttribute('aria-labelledby', 'ptj'); document.body.append(dg);
  const aman = t => { const d = document.createElement('i'); d.textContent = t; return d.innerHTML };

  const PESAN = {
    tidak_ada: 'NISN ini belum terdaftar. Periksa angkanya, atau hubungi gurumu.',
    salah: 'PIN belum cocok. Setelah 5 kali salah, login dikunci 10 menit. Lupa PIN? Minta gurumu mengatur ulang.',
    terkunci: 'Terlalu banyak PIN yang salah. Coba lagi 10 menit lagi.',
    pin_6_angka: 'PIN harus 6 angka.'
  };
  function info(judul, isi) {
    dg.innerHTML = `<form method="dialog"><h2 id="ptj">${judul}</h2><p>${isi}</p><p class="br"><button class="v u">Tutup</button></p></form>`;
    if (!dg.open) dg.showModal();
  }
  function login(lalu) {
    if (!C.url || !C.kunci) return info('Latihan belum siap', 'Login belum disambungkan ke server. Materi tetap bisa dibaca.');
    let baru = false;
    dg.innerHTML = `<form><h2 id="ptj">Masuk untuk latihan</h2><p id="ptk">Materi bebas dibaca siapa saja. Untuk latihan dan tes, masuk dengan NISN supaya kegiatanmu tercatat.</p>
<label>NISN<input id="ptn" inputmode="numeric" autocomplete="username" maxlength="10" required></label>
<label id="ptl"><span>PIN 6 angka</span><input id="ptp" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6"></label>
<label id="ptu" hidden>Ulangi PIN<input id="ptq" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"></label>
<p>Baru pertama kali masuk? Isi NISN saja, lalu tekan Masuk.</p>
<p class="sl" role="alert" hidden></p><p class="br"><button type="button" class="v tt">Kembali</button><button class="v u">Masuk</button></p></form>`;
    const q = s => dg.querySelector(s), sl = q('.sl'), salah = t => { sl.textContent = t; sl.hidden = !t };
    q('.tt').onclick = () => dg.close();
    q('form').onsubmit = async e => {
      e.preventDefault(); salah('');
      const pin = q('#ptp').value.trim();
      if (baru && !/^\d{6}$/.test(pin)) return salah(PESAN.pin_6_angka);
      if (baru && pin !== q('#ptq').value.trim()) return salah('Kedua PIN belum sama.');
      const t = q('.u'); t.disabled = true; t.textContent = 'Memeriksa…';
      try {
        const r = await rpc('masuk', { p_nisn: q('#ptn').value, p_pin: pin, p_baru: baru });
        if (r.status === 'ok') {
          // HP dipakai bergantian: sisa kegiatan murid lain jangan ikut terbawa
          const milik = q('#ptn').value.replace(/\D/g, '').padStart(10, '0'), lama = baca(KM, null);
          if (lama && lama !== milik) hapus();
          tulis(KM, milik); sesi = { token: r.token, nama: r.nama, kelas: r.kelas }; tulis(KS, sesi);
          await muat(); status(); dg.close(); lalu?.(); kirim(); return;
        }
        if (r.status === 'buat_pin') {
          baru = true; q('#ptj').textContent = 'Buat PIN'; q('#ptk').textContent = 'Ini pertama kalinya kamu masuk. Buat PIN 6 angka, lalu ingat baik-baik.';
          q('#ptn').readOnly = true; q('#ptu').hidden = false; q('#ptp').value = ''; q('#ptp').autocomplete = 'new-password'; q('#ptu').nextElementSibling.hidden = true; q('#ptp').focus();
        } else salah(PESAN[r.status] || 'Belum berhasil. Coba lagi.');
      } catch { salah('Tidak tersambung ke server. Periksa internetmu, lalu coba lagi.') }
      t.disabled = false; t.textContent = baru ? 'Simpan PIN' : 'Masuk';
    };
    if (!dg.open) dg.showModal(); q('#ptn').focus();
  }
  async function keluar() {
    await kirim();
    if (baca(KA, []).length && !confirm('Sebagian kegiatanmu belum terkirim karena tidak ada internet. Tetap keluar?')) return;
    const t = sesi?.token; sesi = null; tutup = [];
    hapus();
    if (t) rpc('keluar', { p_token: t }).catch(() => {});
    rumahAsli(); status();
  }
  function status() {
    document.querySelectorAll('.pn').forEach(x => x.remove());
    const buat = () => {
      const d = document.createElement('div'); d.className = 'pn';
      d.innerHTML = sesi ? `<span><b>${aman(sesi.nama)}</b>, ${aman(sesi.kelas)}</span><button type="button">Keluar</button>` : '<button type="button">Masuk untuk latihan</button>';
      d.querySelector('button').onclick = () => sesi ? keluar() : login(); return d;
    };
    document.querySelector('#sb .mk')?.after(buat());
    document.querySelector('#isi .hd')?.append(buat());
  }

  // ---- sambungkan ke halaman ----
  const keAsli = ke, rumahAsli = rumah, gtesAsli = gtes;
  ke = (k, awal) => {
    k = String(k);
    if (!terkunci(k)) return keAsli(k, awal);
    const no = P.no, buka = () => {
      if (tutup.includes(no)) return info('Latihan sedang ditutup', 'Gurumu belum membuka latihan ini. Materinya tetap bisa dibaca.');
      if (P?.no === no) keAsli(k);
    };
    document.body.classList.remove('bk');
    sesi ? buka() : login(buka);
  };
  rumah = () => { rumahAsli(); status() };
  gtes = hs => { if (hs && P) { const T = P.tes; antre(P.no, T.filter((t, i) => jw[i] === t.k).length * 100 / T.length) } gtesAsli(hs) };

  status();
  if (sesi && C.url) muat().then(ok => { if (ok) { status(); kirim() } }).catch(() => {});
})();
