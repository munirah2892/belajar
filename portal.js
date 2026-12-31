// Materi bebas dibuka. Latihan dan tes meminta login, lalu kegiatannya dicatat.
// Pasang di HTML web murid, tepat sebelum </body>:
//   <script src="pengaturan.js"></script><script src="portal.js"></script>
// Berkas ini juga dipakai index.html untuk login dan avatar.
(() => {
  const C = window.PORTAL || {}, PG = C.program || 'mtl', WEB = typeof ke === 'function' && typeof MTR !== 'undefined', KS = 'portal-sesi', KA = 'portal-antre', KM = 'portal-milik', AW = 'm15-p';
  const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
  const tulis = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {} };
  const hapus = () => Object.keys(localStorage).filter(k => k.startsWith(AW) || k.startsWith('portal-')).forEach(k => localStorage.removeItem(k));
  let sesi = baca(KS, null), tutup = [], video = {}, jeda;
  const lupa = () => { sesi = null; tulis(KS, null); status() };
  const ingat = p => { const { foto_baru, versi, status: _, ...x } = p; sesi = { ...sesi, ...x, menunggu: !!foto_baru }; tulis(KS, sesi) };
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
        const r = await rpc('catat', { p_token: sesi.token, p_program: PG, p_no: x.no, p_slide: s.l || {}, p_latihan: s.b || {}, p_tes: x.tes ?? null });
        if (r.status === 'masuk_lagi') { lupa(); break }
        tulis(KA, baca(KA, []).slice(1));
      }
    } catch {} finally { sibuk = false }
  }
  addEventListener('online', kirim);
  document.addEventListener('visibilitychange', kirim);

  const setAsli = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    setAsli.call(this, k, v);
    if (this === localStorage && k.startsWith(AW) && !menyatukan && WEB) antre(+k.slice(AW.length));
  };
  let menyatukan = false;

  async function muat() {
    const r = await rpc('progresku', { p_token: sesi.token, p_program: PG });
    if (r.status !== 'ok') { lupa(); return false }
    // guru menghapus catatan murid ini: salinan di HP ikut dibuang
    const v = r.profil.versi, kv = baca('portal-versi', null);
    if (kv !== null && kv !== v) { Object.keys(localStorage).filter(k => k.startsWith(AW) || k === KA).forEach(k => localStorage.removeItem(k)); if (WEB && P) { st = { l: {}, b: {} } } }
    tulis('portal-versi', v); ingat(r.profil); menyatukan = true;
    for (const [no, d] of Object.entries(r.progres)) {
      const s = baca(AW + no, {});
      s.l = { ...d.l, ...s.l }; s.b = { ...d.b, ...s.b };
      if (d.n !== null) s.n = Math.max(s.n || 0, d.n);
      tulis(AW + no, s);
    }
    menyatukan = false;
    if (WEB) { if (P) { const s = ambil(P.no); st.l = s.l || {}; st.b = s.b || {}; if (s.n !== undefined) st.n = s.n; daftar() } else rumah() }
    return true;
  }

  // ---- avatar rakitan: bentuk-warna-wajah-hiasan, misalnya "3-1-0-2" ----
  const BENTUK = [['<circle cx="50" cy="54" r="34"/>', 54, 20], ['<path d="M50 22L84 82H16Z"/>', 64, 24], ['<path d="M20 26H80V84H20Z"/>', 54, 22], ['<path d="M50 20L81 37V71L50 88L19 71V37Z"/>', 54, 20],
    ['<path d="M50 18L60 42L86 44L66 61L72 87L50 73L28 87L34 61L14 44L40 42Z"/>', 56, 20], ['<path d="M50 16C58 32 80 46 80 62A30 26 0 0 1 20 62C20 46 42 32 50 16Z"/>', 62, 20],
    ['<path d="M50 20a16 16 0 0 1 20 9a16 16 0 0 1 12 20a16 16 0 0 1-5 22a16 16 0 0 1-19 13a16 16 0 0 1-19-1a16 16 0 0 1-18-13a16 16 0 0 1-3-22a16 16 0 0 1 12-19a16 16 0 0 1 20-9Z"/>', 54, 20], ['<path d="M18 84V54A32 32 0 0 1 82 54V84Z"/>', 56, 22]];
  const WARNA = [['#fbb602', '#fff0c2'], ['#00c8be', '#d2f6f3'], ['#4a90e2', '#dbe9fb'], ['#f0653a', '#ffe0d5'], ['#9268dc', '#e9dffa'], ['#f178a8', '#fddfeb']], T2 = '#2f2817';
  const mata = (y, x = '') => `<circle cx="39" cy="${y}" r="4.6" fill="${T2}"/><circle cx="61" cy="${y}" r="4.6" fill="${T2}"/>${x}`, grs = d => `<path d="${d}" fill="none" stroke="${T2}" stroke-width="4" stroke-linecap="round"/>`;
  const WAJAH = [y => mata(y) + grs(`M41 ${y + 11}Q50 ${y + 19} 59 ${y + 11}`), y => mata(y) + `<path d="M39 ${y + 9}H61Q59 ${y + 23} 50 ${y + 23}Q41 ${y + 23} 39 ${y + 9}Z" fill="${T2}"/>`,
    y => grs(`M34 ${y}Q39 ${y + 5} 44 ${y}M56 ${y}Q61 ${y + 5} 66 ${y}M44 ${y + 13}H56`), y => `<circle cx="39" cy="${y}" r="4.6" fill="${T2}"/>` + grs(`M56 ${y}H66M42 ${y + 12}Q52 ${y + 19} 60 ${y + 9}`)];
  const HIAS = [() => '', (y) => `<g fill="rgba(255,255,255,.55)" stroke="${T2}" stroke-width="3.6"><circle cx="38" cy="${y}" r="10"/><circle cx="62" cy="${y}" r="10"/></g>` + grs(`M48 ${y}H52`),
    (y, a) => `<path d="M50 ${a - 14}L82 ${a - 2}L50 ${a + 10}L18 ${a - 2}Z" fill="${T2}"/><path d="M76 ${a}V${a + 16}" stroke="${T2}" stroke-width="3.4" stroke-linecap="round"/><circle cx="76" cy="${a + 18}" r="4" fill="#f0653a"/>`,
    (y, a) => `<path d="M19 ${y}V${y - 8}A31 ${y - 8 - a + 6} 0 0 1 81 ${y - 8}V${y}" fill="none" stroke="${T2}" stroke-width="5"/><rect x="10" y="${y - 8}" width="13" height="21" rx="6" fill="#f0653a" stroke="${T2}" stroke-width="3"/><rect x="77" y="${y - 8}" width="13" height="21" rx="6" fill="#f0653a" stroke="${T2}" stroke-width="3"/>`,
    (y, a) => `<path d="M32 ${a + 8}L29 ${a - 13}L41 ${a - 3}L50 ${a - 17}L59 ${a - 3}L71 ${a - 13}L68 ${a + 8}Z" fill="#ffd84d" stroke="${T2}" stroke-width="3.4" stroke-linejoin="round"/>`];
  const awalan = i => (id => `${id % 8}-${(id * 5 + 1) % 6}-${id % 4}-0`)(+i || 0);
  function avatar(kode, id = 0) {
    const [b, w, m, h] = (/^[0-7]-[0-5]-[0-3]-[0-4]$/.test(kode || '') ? kode : awalan(id)).split('-').map(Number), [g, y, a] = BENTUK[b], c = WARNA[w];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${c[1]}"/><g fill="${c[0]}" stroke="${c[0]}" stroke-width="8" stroke-linejoin="round">${g}</g>${WAJAH[m](y)}${HIAS[h](y, a)}</svg>`;
  }
  const jpg = f => typeof f === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(f);
  const gambar = m => `<span class="av">${jpg(m.foto) ? `<img src="${m.foto}" alt="">` : avatar(m.avatar, m.id)}</span>`;

  // ---- tampilan ----
  const gaya = document.createElement('style');
  gaya.textContent = `.av{display:inline-block;width:var(--av,40px);height:var(--av,40px);border-radius:50%;overflow:hidden;flex:none;line-height:0;vertical-align:middle}.av svg,.av img{width:100%;height:100%;object-fit:cover;display:block}
.pt{border:0;border-radius:14px;padding:0;width:min(400px,calc(100vw - 32px));max-height:calc(100dvh - 24px);overflow-y:auto;background:#fff;color:#2f2817;font:500 17px/1.55 "Nunito Variable",Nunito,system-ui,sans-serif}
.pt::backdrop{background:rgba(47,40,23,.55)}.pt form{padding:24px;display:grid;gap:14px}.pt h2{margin:0;font-size:1.45rem;line-height:1.2;font-weight:800}.pt p{margin:0}.pt label{display:grid;gap:6px;font-weight:700}
.pt select,.pt input{font:inherit;color:inherit;border:1.5px solid #a8987a;border-radius:8px;min-height:50px;padding:8px 14px;width:100%;background:#fff}.pt select:disabled{color:#6e6451;background:#f7f2e4}
.pt button{font:inherit;color:inherit;cursor:pointer}.pt .sl{color:#b3261e;font-weight:700}.pt .br{display:flex;gap:10px;margin:4px 0 0}.pt .br button{flex:1;min-height:50px;border-radius:8px;border:1.5px solid #e0a000;background:#fff;font-weight:800;padding:8px 14px;text-align:center;width:auto;display:block}
.pt .br .u{background:#00c8be;border-color:#00c8be;color:#06282b}.kl{display:grid;gap:14px}.pl{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pl button{border:1.5px solid #eddfb6;background:#fff;border-radius:8px;min-height:46px;font-weight:700}.pl [aria-pressed=true]{background:#fbb602;border-color:#fbb602}
.tk{border:0;background:none;padding:6px 0;font-weight:800!important;text-decoration:underline;color:#845500!important}
.pn{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:1rem}.pn button{background:#fff;border:1.5px solid var(--g);border-radius:8px;min-height:44px;padding:6px 16px;font-weight:700;width:auto;display:inline-block}.pn a{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:inherit;font-weight:700}
.sb .pn{padding:0 20px 14px;font-size:.95rem}.vd{margin-top:18px;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:16/9;width:100%}.vd.tg{aspect-ratio:9/16;max-width:340px;margin-inline:auto}.vd iframe{width:100%;height:100%;border:0;display:block}`;
  document.head.append(gaya);
  const dg = document.createElement('dialog'); dg.className = 'pt'; dg.setAttribute('aria-labelledby', 'ptj'); document.body.append(dg);
  const aman = t => { const d = document.createElement('i'); d.textContent = t; return d.innerHTML };

  const PESAN = {
    tidak_ada: 'Nama pengguna ini belum terdaftar. Periksa lagi, atau tekan Daftar akun baru.',
    salah: 'Password belum cocok. Setelah 5 kali salah, login dikunci 10 menit. Lupa password? Hubungi gurumu.',
    terkunci: 'Terlalu banyak password yang salah. Coba lagi 10 menit lagi.',
    sandi_pendek: 'Password minimal 6 karakter.',
    data_kurang: 'Isi nama dan asal sekolah dulu.',
    akun_salah: 'Nama pengguna harus 4 sampai 20 karakter: huruf, angka, titik, atau garis bawah, tanpa spasi.',
    akun_dipakai: 'Nama pengguna itu sudah dipakai. Coba yang lain.',
    umum_tutup: 'Pendaftaran akun umum sedang ditutup.',
    penuh: 'Pendaftaran hari ini sudah penuh. Coba lagi besok.'
  };
  const PUTUS = 'Tidak tersambung ke server. Periksa internetmu, lalu coba lagi.';
  function info(judul, isi) {
    dg.innerHTML = `<form method="dialog"><h2 id="ptj">${judul}</h2><p>${isi}</p><p class="br"><button class="v u">Tutup</button></p></form>`;
    if (!dg.open) dg.showModal();
  }
  const isian = (id, nama, lain = '') => `<label>${nama}<input id="${id}" ${lain}></label>`;
  const sandi = (id, nama, baru) => isian(id, nama, `type="password" autocomplete="${baru ? 'new' : 'current'}-password" maxlength="60" required`);

  // mode: 'murid', 'umum', atau 'daftar'
  function login(lalu, mode = 'murid') {
    if (!C.url || !C.kunci) return info('Latihan belum siap', 'Login belum disambungkan ke server. Materi tetap bisa dibaca.');
    const isi = {
      murid: `<label>Kelas<select id="ptk" required><option value="">Memuat…</option></select></label><label>Nama<select id="ptn" required disabled><option value="">Pilih kelas dulu</option></select></label>
<div id="ptb" class="kl">${sandi('ptp', 'Password')}<p>Pakai password yang sama dengan portal Cek Kelengkapan Nilai. Belum punya? Kosongkan saja, lalu tekan Masuk.</p></div>`,
      umum: `${isian('pta', 'Nama pengguna', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required')}${sandi('ptp', 'Password')}<p>Belum punya akun? <button type="button" class="tk" id="ptd">Daftar akun baru</button></p>`,
      daftar: `${isian('ptm', 'Nama lengkap', 'autocomplete="name" maxlength="80" required')}${isian('pts', 'Asal sekolah', 'maxlength="80" required')}${isian('pta', 'Nama pengguna', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required')}${sandi('ptp', 'Password, minimal 6 karakter', 1)}${sandi('ptq', 'Ulangi password', 1)}`
    }[mode];
    dg.innerHTML = `<form novalidate><h2 id="ptj">${mode === 'daftar' ? 'Daftar akun umum' : 'Masuk untuk latihan'}</h2>
${mode === 'daftar' ? '<p>Untuk yang bukan murid MtL SMAN 15 Bandung.</p>' : `<p>Materi bebas dibaca siapa saja. Latihan dan tes memerlukan akun.</p><div class="pl"><button type="button" data-m="murid" aria-pressed="${mode === 'murid'}">Murid SMAN 15</button><button type="button" data-m="umum" aria-pressed="${mode === 'umum'}">Umum</button></div>`}
${isi}<p class="sl" role="alert" hidden></p><p class="br"><button type="button" class="v tt">Kembali</button><button class="v u">${mode === 'daftar' ? 'Daftar' : 'Masuk'}</button></p></form>`;
    if (!dg.open) dg.showModal();
    const q = s => dg.querySelector(s), form = q('form'), sl = q('.sl'), salah = t => { sl.textContent = t; sl.hidden = !t };
    const masih = () => form.isConnected;
    let baru = false;
    q('.tt').onclick = () => mode === 'daftar' ? login(lalu, 'umum') : dg.close();
    dg.querySelectorAll('[data-m]').forEach(b => b.onclick = () => login(lalu, b.dataset.m));
    if (q('#ptd')) q('#ptd').onclick = () => login(lalu, 'daftar');
    if (mode === 'murid') {
      const K = q('#ptk'), N = q('#ptn'), opsi = (v, t) => `<option value="${v}">${aman(t)}</option>`, awal = q('#ptb').innerHTML;
      const biasa = () => { if (baru) { baru = false; q('#ptb').innerHTML = awal; q('.u').textContent = 'Masuk' } salah('') };
      rpc('daftar_kelas', {}).then(d => {
        if (!masih()) return;
        K.innerHTML = opsi('', d.length ? 'Pilih kelas' : 'Belum ada kelas') + d.map(k => `<option>${aman(k)}</option>`).join('');
      }).catch(() => { if (masih()) { K.innerHTML = opsi('', 'Belum termuat'); salah(PUTUS) } });
      K.onchange = async () => {
        biasa(); const k = K.value; N.disabled = true; N.innerHTML = opsi('', k ? 'Memuat…' : 'Pilih kelas dulu'); if (!k) return;
        try { const d = await rpc('daftar_nama', { p_kelas: k }); if (K.value !== k) return; N.innerHTML = opsi('', 'Pilih nama') + d.map(x => opsi(x.id, x.nama)).join(''); N.disabled = false }
        catch { N.innerHTML = opsi('', 'Belum termuat'); K.value = ''; salah(PUTUS) }
      };
      N.onchange = biasa;
    }
    form.onsubmit = async e => {
      e.preventDefault(); salah('');
      const v = i => q(i)?.value.trim() ?? '', p = v('#ptp');
      if (mode === 'murid' && !v('#ptn')) return salah('Pilih kelas dan namamu dulu.');
      if (mode === 'umum' && (!v('#pta') || !p)) return salah('Isi nama pengguna dan password dulu.');
      if (baru || mode === 'daftar') {
        if (p.length < 6) return salah(PESAN.sandi_pendek);
        if (p !== v('#ptq')) return salah('Kedua password belum sama.');
      }
      const t = q('.u'), tulisan = t.textContent; t.disabled = true; t.textContent = 'Memeriksa…';
      let akhir = tulisan;
      try {
        const r = mode === 'daftar'
          ? await rpc('daftar_umum', { p_nama: v('#ptm'), p_sekolah: v('#pts'), p_akun: v('#pta'), p_sandi: p })
          : await rpc('masuk', { p_id: mode === 'murid' ? +v('#ptn') : null, p_akun: mode === 'umum' ? v('#pta') : null, p_sandi: p, p_baru: baru });
        if (r.status === 'ok') {
          // HP dipakai bergantian: sisa kegiatan orang lain jangan ikut terbawa
          const lama = baca(KM, null); if (lama && lama !== r.id) hapus();
          tulis(KM, r.id); sesi = { token: r.token }; ingat(r);
          try { await muat() } catch {}
          status(); dg.close(); lalu?.(); kirim(); return;
        }
        if (r.status === 'buat_sandi') {
          baru = true; akhir = 'Simpan password';
          const b = mode === 'murid' ? q('#ptb') : q('#ptp').closest('label');
          const isiBaru = `<p><b>Kamu belum punya password.</b> Buat sekarang, minimal 6 karakter, lalu ingat baik-baik.</p>${sandi('ptp', 'Password baru', 1)}${sandi('ptq', 'Ulangi password', 1)}`;
          if (mode === 'murid') b.innerHTML = isiBaru; else { const d = document.createElement('div'); d.className = 'kl'; d.innerHTML = isiBaru; b.replaceWith(d) }
          q('#ptp').focus();
        } else salah(PESAN[r.status] || 'Belum berhasil. Coba lagi.');
      } catch { salah(PUTUS) }
      t.disabled = false; t.textContent = akhir;
    };
  }
  async function keluar() {
    await kirim();
    if (baca(KA, []).length && !confirm('Sebagian kegiatanmu belum terkirim karena tidak ada internet. Tetap keluar?')) return;
    const t = sesi?.token; sesi = null; tutup = [];
    hapus();
    if (t) rpc('keluar', { p_token: t }).catch(() => {});
    if (WEB) rumahAsli(); status();
  }
  function status() {
    document.querySelectorAll('.pn').forEach(x => x.remove());
    if (WEB) {
      const buat = sisi => {
        const d = document.createElement('div'); d.className = 'pn';
        d.innerHTML = (sesi ? `<a href="./">${gambar(sesi)}<span>${aman(sesi.nama)}</span></a><button type="button">Keluar</button>` : '<button type="button">Masuk untuk latihan</button>') + (sisi ? '<a href="./">Ke beranda</a>' : '');
        d.querySelector('button').onclick = () => sesi ? keluar() : login(); return d;
      };
      document.querySelector('#sb .mk')?.after(buat(1));
      document.querySelector('#isi .hd')?.append(buat());
    }
    dispatchEvent(new Event('portal'));
  }
  window.Portal = { rpc, login, keluar, avatar, gambar, awalan, jpg, aman, ingat, lupa, program: PG, siap: () => !!(C.url && C.kunci), sesi: () => sesi, jumlah: [BENTUK.length, WARNA.length, WAJAH.length, HIAS.length], warna: WARNA };

  // ---- sambungkan ke halaman materi ----
  let keAsli, rumahAsli, gtesAsli;
  function pasangVideo() {
    const u = P && video[P.no], isi = document.querySelector('#isi .pd'); if (!u || !isi) return;
    const m = u.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/); if (!m) return;
    const d = document.createElement('div'); d.className = 'vd' + (u.includes('/shorts/') ? ' tg' : '');
    d.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="Video materi" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`; isi.append(d);
  }
  if (WEB) {
    keAsli = ke; rumahAsli = rumah; gtesAsli = gtes;
    ke = (k, awal) => {
      k = String(k);
      if (!terkunci(k)) { keAsli(k, awal); if (k === '0') pasangVideo(); return }
      const no = P.no, buka = () => {
        if (tutup.includes(no)) return info('Latihan sedang ditutup', 'Gurumu belum membuka latihan ini. Materinya tetap bisa dibaca.');
        if (P?.no === no) keAsli(k);
      };
      document.body.classList.remove('bk');
      sesi ? buka() : login(buka);
    };
    rumah = () => { rumahAsli(); status() };
    gtes = hs => { if (hs && P) { const T = P.tes; antre(P.no, T.filter((t, i) => jw[i] === t.k).length * 100 / T.length) } gtesAsli(hs) };
    if (C.url) rpc('info_program', { p_program: PG }).then(d => { tutup = d.filter(x => !x.buka).map(x => x.no); d.forEach(x => { if (x.video) video[x.no] = x.video }); if (P && kini === '0' && !document.querySelector('.vd')) pasangVideo() }).catch(() => {});
  }
  status();
  if (sesi && C.url) muat().then(ok => { if (ok) { status(); if (WEB) kirim() } }).catch(() => {});
})();
