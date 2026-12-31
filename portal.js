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
.pt select,.pt input{border:1.5px solid #a8987a;border-radius:8px;min-height:50px;padding:8px 14px;font-size:1.1rem;width:100%}
.pt .br .u{background:#00c8be;border-color:#00c8be;color:#06282b}
.pt .sl{color:var(--m);font-weight:700}.pt .br{display:flex;gap:10px;margin:4px 0 0}.pt .br button{flex:1}.pt .tt{background:var(--bg)}
.pn{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:1rem}.pn button{background:#fff;border:1.5px solid var(--g);border-radius:8px;min-height:44px;padding:6px 16px;font-weight:700}
.pt{max-height:calc(100dvh - 24px);overflow-y:auto}.pt select:disabled{color:var(--sub);background:#f7f2e4}.kl{display:grid;gap:14px}.pl{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pl button{border:1.5px solid var(--g);background:#fff;border-radius:8px;min-height:46px;font-weight:700}.pl [aria-pressed=true]{background:var(--k);border-color:var(--k)}.tk{border:0;background:none;padding:6px 0;font-weight:800;text-decoration:underline;color:var(--t2)}
.sb .pn{padding:0 20px 14px;font-size:.95rem}`;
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
          tulis(KM, r.id); sesi = { token: r.token, nama: r.nama, kelas: r.kelas }; tulis(KS, sesi);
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
