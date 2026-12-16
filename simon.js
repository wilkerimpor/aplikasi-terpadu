const SIM = {BDN: {}, BMMN: {}};
let sf = {q: '', s: '', hal: 0};

async function muatSimon(j) {
  const n = ++seq, c = SIM[j];
  if (c.d && c.u === me.user_id) gSimon(j); else $('#isi').innerHTML = '<div class="card">Memuat…</div>';
  if (c.u === me.user_id && Date.now() - c.t < 30000) return;
  try {
    const d = await api('simon.data', {jenis: j});
    const beda = c.u !== me.user_id || JSON.stringify(c.d) !== JSON.stringify(d);
    SIM[j] = {d, t: Date.now(), u: me.user_id};
    if (n === seq && beda) gSimon(j);
  } catch (e) { err(e.message); }
}

function gSimon(j) {
  const {kolom, baris, boleh} = SIM[j].d, K = h => kolom.indexOf(h), idID = kolom.length;
  const tampil = ['Nomor SKEP ' + j, 'Tanggal SKEP ' + j, 'Uraian Barang', 'Nama TPP'].concat(j === 'BDN' ? ['Penyelesaian', 'Masa Tunggu'] : ['Peruntukan', 'Nomor Dokumen Penyelesaian']);
  const status = r => j !== 'BDN' ? '' : r[K('Penyelesaian')] || (/hari$/.test(r[K('Masa Tunggu')]) ? 'MENUNGGU' : 'MULAI PENETAPAN BMMN');
  const warna = {SELESAI: '#1F5FA8', MENUNGGU: '#B7791F', 'MULAI PENETAPAN BMMN': '#1E7B4F'};
  $('#isi').innerHTML = `<h2>SIMON-B2 · ${j}</h2>
    <p>${j === 'BDN' ? Object.keys(warna).map(s => `<b style="color:${warna[s]}">${s}: ${baris.filter(r => status(r) === s).length}</b>`).join(' · ') : 'Jumlah: ' + baris.length}</p>
    <p><input id="q" placeholder="Cari" value="${E(sf.q)}"> ${j === 'BDN' ? `<select id="s"><option value="">Semua status</option>${Object.keys(warna).map(s => `<option ${sf.s === s ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''} ${boleh ? '<button id="tambah">+ Tambah</button>' : ''}</p>
    <div id="form"></div><div id="tabel"></div>`;

  const tabel = () => {
    const cocok = baris.filter(r => (!sf.s || status(r) === sf.s) && r.join(' ').toLowerCase().includes(sf.q.toLowerCase()));
    sf.hal = Math.min(sf.hal, Math.max(0, Math.ceil(cocok.length / 25) - 1));
    $('#tabel').innerHTML = `<div style="overflow-x:auto"><table><thead><tr>${tampil.map(h => `<th>${h}`).join('')}<th></tr></thead><tbody>${cocok.slice(sf.hal * 25, sf.hal * 25 + 25).map(r =>
      `<tr>${tampil.map(h => `<td data-l="${h}" style="color:${/Penyelesaian$|Masa/.test(h) && j === 'BDN' ? warna[status(r)] : 'inherit'}">${E(r[K(h)])}</td>`).join('')}<td><button data-id="${E(r[idID])}">${boleh ? 'Ubah' : 'Detail'}</button></td></tr>`).join('')}</tbody></table></div>
      <p>${cocok.length} data · halaman ${sf.hal + 1} <button id="prev">‹</button> <button id="next">›</button></p>`;
    $('#prev').onclick = () => { if (sf.hal) { sf.hal--; tabel(); } };
    $('#next').onclick = () => { if ((sf.hal + 1) * 25 < cocok.length) { sf.hal++; tabel(); } };
    document.querySelectorAll('[data-id]').forEach(b => b.onclick = () => form(baris.find(r => r[idID] === b.dataset.id)));
  };

  const form = r => {
    const id = r ? r[idID] : '';
    $('#form').innerHTML = `<form class="card" id="f">${kolom.filter(h => h !== 'Masa Tunggu' && h !== 'Penyelesaian').map(h =>
      `<label>${h}<input name="${h}" value="${E(r ? r[K(h)] : '')}" ${h.startsWith('Tanggal') ? 'placeholder="dd-mm-yyyy"' : ''} ${boleh ? '' : 'readonly'}></label>`).join('')}
      ${boleh ? '<button>Simpan</button> ' : ''}${boleh && id ? '<button type="button" id="hapus">Hapus</button> ' : ''}<button type="button" id="tutup">Tutup</button></form>`;
    const kirim = async (btn, action, data) => {
      btn.disabled = true; const n = seq;
      try {
        const d = await api(action, {jenis: j, ...data});
        SIM[j] = {d, t: Date.now(), u: me.user_id};
        if (n === seq) gSimon(j);
      } catch (e) { err(e.message); btn.disabled = false; }
    };
    $('#f').onsubmit = e => { e.preventDefault(); kirim(e.submitter, 'simon.save', {id, isi: Object.fromEntries(new FormData(e.target))}); };
    $('#tutup').onclick = () => $('#form').innerHTML = '';
    if ($('#hapus')) $('#hapus').onclick = e => confirm('Hapus data ini?') && kirim(e.target, 'simon.delete', {id});
    $('#form').scrollIntoView();
  };

  $('#q').oninput = e => { sf.q = e.target.value; sf.hal = 0; tabel(); };
  if ($('#s')) $('#s').onchange = e => { sf.s = e.target.value; sf.hal = 0; tabel(); };
  if ($('#tambah')) $('#tambah').onclick = () => form(null);
  tabel();
}

HAL.bdn = ['SIMON-B2 · BDN', () => true, () => { sf = {q: '', s: '', hal: 0}; muatSimon('BDN'); }];
HAL.bmmn = ['SIMON-B2 · BMMN', () => true, () => { sf = {q: '', s: '', hal: 0}; muatSimon('BMMN'); }];
if (me) route();
