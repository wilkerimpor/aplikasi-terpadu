let JET = {}, jf = {bln: '', jenis: '', q: '', hal: 0};
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const urut = r => r.TGL_LAPORAN.split('-').reverse().join('-');
// JSON rincian menjadi baris "a; b; c"
const teksJet = v => { try { return JSON.parse(v).map(o => ('paspor' in o ? [o.nama, o.paspor, o.hp] : [o.nama_barang || o.nama, o.bm, o.pdri]).join('; ')).join('\n'); } catch (e) { return v || ''; } };

async function muatJet() {
  const n = ++seq;
  if (JET.u === me.user_id) gJet(); else $('#isi').innerHTML = '<div class="card">Memuat…</div>';
  try {
    const d = await api('jet.data');
    const beda = JET.u !== me.user_id || JSON.stringify(JET.d) !== JSON.stringify(d);
    JET = {d, u: me.user_id};
    if (n === seq && beda) gJet();
  } catch (e) { err(e.message); }
}

async function kirimJet(btn, action, data) {
  btn.disabled = true; const n = seq;
  try { const d = await api(action, data); JET = {d, u: me.user_id}; if (n === seq) gJet(); }
  catch (e) { err(e.message); btn.disabled = false; }
}

function gJet() {
  const {baris, tambah} = JET.d;
  $('#isi').innerHTML = `<h2>Laporan Private Jet</h2><p><input type="month" id="bln" value="${jf.bln}">
    <select id="jn">${['', 'Barang', 'IMEI'].map(x => `<option value="${x}" ${x === jf.jenis ? 'selected' : ''}>${x || 'Semua jenis'}</option>`).join('')}</select>
    <input id="q" placeholder="Cari" value="${E(jf.q)}"> ${tambah ? '<button data-baru="Barang">+ Barang</button> <button data-baru="IMEI">+ IMEI</button>' : ''}</p><div id="form"></div><div id="hasil"></div>`;
  const hasil = () => {
    const a = baris.filter(r => (!jf.bln || urut(r).startsWith(jf.bln)) && (!jf.jenis || r.jenis === jf.jenis) && Object.values(r).join(' ').toLowerCase().includes(jf.q.toLowerCase()))
      .sort((x, y) => (urut(y) + y.CREATED_AT).localeCompare(urut(x) + x.CREATED_AT));
    jf.hal = Math.min(jf.hal, Math.max(0, Math.ceil(a.length / 25) - 1));
    const td = (l, v) => `<td data-l="${l}">${E(v)}</td>`;
    $('#hasil').innerHTML = `<div class="card"><b>${a.length} laporan · Total ${rp(a.reduce((t, r) => t + r.TOTAL_PEMBAYARAN, 0))}</b></div>
      <div style="overflow-x:auto"><table><thead><tr><th>Tanggal<th>Jenis<th>Shift<th>Pegawai<th>Total<th></tr></thead><tbody>${a.slice(jf.hal * 25, jf.hal * 25 + 25).map(r =>
        `<tr>${td('Tanggal', r.TGL_LAPORAN)}${td('Jenis', r.jenis)}${td('Shift', r.SHIFT)}${td('Pegawai', r.NAMA_PEGAWAI)}${td('Total', rp(r.TOTAL_PEMBAYARAN))}<td><button data-id="${E(r.ID_LAPORAN)}">${r.boleh ? 'Ubah' : 'Detail'}</button></td></tr>`).join('')}</tbody></table></div>
      <p>Halaman ${jf.hal + 1} <button id="prev">‹</button> <button id="next">›</button></p>`;
    $('#prev').onclick = () => { if (jf.hal) { jf.hal--; hasil(); } };
    $('#next').onclick = () => { if ((jf.hal + 1) * 25 < a.length) { jf.hal++; hasil(); } };
    document.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const r = baris.find(x => x.ID_LAPORAN === b.dataset.id); form(r.jenis, r); });
  };
  const form = (jenis, r) => {
    const boleh = r ? r.boleh : tambah, v = k => r ? r[k] || '' : '';
    const isian = (k, label) => `<label>${label}<input type="number" min="0" name="${k}" value="${E(v(k))}"></label>`;
    const area = (k, label, isi) => `<label>${label}<textarea name="${k}" rows="4">${E(isi)}</textarea></label>`;
    const awal = teksJet(v(jenis === 'Barang' ? 'RINCIAN_PEMBAYARAN' : 'DATA_PENUMPANG'));
    const berkas = String(v('DOKUMEN_URL')).split('\n').filter(x => x.startsWith('drive:') || x.startsWith('https://'));
    $('#form').innerHTML = `<div class="card"><h3>Laporan ${jenis}</h3><form id="f"><fieldset style="border:0;padding:0" ${boleh ? '' : 'disabled'}>
      <label>Shift<select name="SHIFT" required><option value="">Pilih</option>${['I', 'II'].map(x => `<option ${x === v('SHIFT') ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      ${jenis === 'Barang' ? isian('JML_PESAWAT', 'Jumlah pesawat') + isian('JML_CREW', 'Jumlah crew') + isian('JML_PENUMPANG', 'Jumlah penumpang') + area('rincian', 'Rincian, satu per baris: barang; BM; PDRI (angka tanpa titik)', awal) + area('PENUMPANG_BAYAR', 'Penumpang yang membayar', v('PENUMPANG_BAYAR'))
        : area('penumpang', 'Penumpang, satu per baris: nama; paspor; nomor HP', awal) + isian('JML_PDRI', 'Jumlah PDRI (Rp)') + isian('JML_BM', 'Jumlah BM (Rp)')}
      ${area('CATATAN', 'Catatan', v('CATATAN'))}${boleh ? '<button>Simpan</button>' : ''} ${boleh && r ? '<button type="button" id="hapus">Hapus</button>' : ''}</fieldset></form>
      <p>${berkas.map((b, i) => b.startsWith('drive:') ? `<button data-file="${E(b.slice(6))}">Unduh berkas ${i + 1}</button> ` : `<a href="${E(b)}" target="_blank" rel="noopener">Berkas lama ${i + 1}</a> `).join('')}</p>
      ${boleh && r ? '<label>Unggah PDF/JPG (maks. 5 MB)<input type="file" id="unggah" accept=".pdf,.jpg,.jpeg"></label>' : ''}<button type="button" id="tutup">Tutup</button></div>`;
    const id = r && r.ID_LAPORAN;
    $('#f').onsubmit = e => {
      e.preventDefault();
      const isi = Object.fromEntries(new FormData(e.target));
      const k = jenis === 'Barang' ? 'rincian' : 'penumpang';
      if (r && isi[k].replace(/\r/g, '') === awal && (k === 'penumpang' || isi.PENUMPANG_BAYAR.replace(/\r/g, '') === v('PENUMPANG_BAYAR'))) delete isi[k];
      kirimJet(e.submitter, 'jet.simpan', {jenis, id, isi});
    };
    $('#tutup').onclick = () => $('#form').innerHTML = '';
    if ($('#hapus')) $('#hapus').onclick = e => confirm('Hapus laporan ini?') && kirimJet(e.target, 'jet.hapus', {jenis, id});
    if ($('#unggah')) $('#unggah').onchange = e => {
      const f = e.target.files[0];
      if (!f || f.size > 5242880) return err('Maksimal 5 MB.');
      const b = new FileReader();
      b.onload = () => kirimJet(e.target, 'jet.unggah', {jenis, id, nama: f.name, base64: b.result.split(',')[1]});
      b.readAsDataURL(f);
    };
    document.querySelectorAll('[data-file]').forEach(t => t.onclick = async () => {
      try {
        const x = await api('jet.berkas', {jenis, id, file: t.dataset.file});
        const l = document.createElement('a'); l.href = `data:${x.tipe};base64,${x.base64}`; l.download = x.nama; l.click();
      } catch (e) { err(e.message); }
    });
    $('#form').scrollIntoView();
  };
  $('#bln').onchange = e => { jf.bln = e.target.value; jf.hal = 0; hasil(); };
  $('#jn').onchange = e => { jf.jenis = e.target.value; jf.hal = 0; hasil(); };
  $('#q').oninput = e => { jf.q = e.target.value; jf.hal = 0; hasil(); };
  document.querySelectorAll('[data-baru]').forEach(b => b.onclick = () => form(b.dataset.baru, null));
  hasil();
}

HAL.jet = ['Laporan Private Jet', () => true, muatJet];
if (me) route();
