let LPP = {}, lf = {q: '', pkc: '', th: ''};
const ROMAWI = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];

async function muatLpp() {
  const n = ++seq;
  if (LPP.u === me.user_id) gLpp(); else $('#isi').innerHTML = '<div class="card">Memuat…</div>';
  try {
    const d = await api('lpp.data');
    const beda = LPP.u !== me.user_id || JSON.stringify(LPP.d) !== JSON.stringify(d);
    LPP = {d, u: me.user_id};
    if (n === seq && beda) gLpp();
  } catch (e) { err(e.message); }
}
const iku = a => { const s = a.filter(r => r.Skor !== ''); return s.length ? (s.reduce((t, r) => t + Number(r.Skor), 0) / s.length).toFixed(2) : '-'; };

function gLpp() {
  const {baris, tambah} = LPP.d;
  const tahun = [...new Set(baris.map(r => r['Tgl LPP'].slice(6)).filter(Boolean))].sort().reverse();
  const opsi = (a, v) => a.map(x => `<option value="${E(x)}" ${x === v ? 'selected' : ''}>${E(x || 'Semua')}</option>`).join('');
  $('#isi').innerHTML = `<h2>Efektifitas LPP & SPTNP</h2>
    <p>Tahun <select id="th">${opsi(['', ...tahun], lf.th)}</select> PKC <select id="pk">${opsi(['', ...ROMAWI], lf.pkc)}</select>
    <input id="q" placeholder="No PIB / No SPTNP" value="${E(lf.q)}"> ${tambah ? '<button id="tambah">+ Tambah</button>' : ''}</p>
    <div id="form"></div><div id="hasil"></div>`;

  const hasil = () => {
    const a = baris.filter(r => (!lf.th || r['Tgl LPP'].endsWith(lf.th)) && (!lf.pkc || r.PKC === lf.pkc) && (r['No PIB'] + ' ' + r['No SPTNP']).toLowerCase().includes(lf.q.toLowerCase()));
    const jml = f => a.filter(f).length;
    const keb = jml(r => r['Status LPP'] === 'Keberatan'), tdk = jml(r => r['Status LPP'] === 'Tidak Keberatan');
    const p1 = a.length ? tdk / a.length * 100 : 0, p2 = a.length ? (tdk + keb) / a.length * 100 : 0;
    const bulan = m => a.filter(r => Number(r['Tgl LPP'].slice(3, 5)) === m);
    const kol = ['PKC','No PIB','Tgl PIB','No LPP','Tgl LPP','Jml Hari','No SPTNP','Status LPP','Hasil Skep','Status SPTNP','Skor'];
    $('#hasil').innerHTML = `<div class="card"><b>LPP: ${a.length} · Keberatan: ${keb} · SPTNP terbit: ${jml(r => r['No SPTNP'])} · SPTNP batal: ${jml(r => r['Status SPTNP'] === 'Dibatalkan')} · Lebih 60 hari: ${jml(r => Number(r['Jml Hari']) > 60)}</b>
      <div style="display:flex;gap:16px;align-items:center;margin-top:10px"><div style="width:100px;height:100px;border-radius:50%;background:conic-gradient(#1E7B4F 0 ${p1}%,#B7791F ${p1}% ${p2}%,#c5ccd6 ${p2}%);mask:radial-gradient(circle,#0000 45%,#000 46%)"></div>
      <div>🟢 Tidak Keberatan: ${tdk}<br>🟠 Keberatan: ${keb}<br>⚪ Belum ada status: ${a.length - tdk - keb}</div></div></div>
      <div class="card"><b>IKU (rata-rata skor): ${iku(a)}</b><p>${[1,2,3,4].map(t => `TW ${t}: ${iku([1,2,3].flatMap(i => bulan((t - 1) * 3 + i)))}`).join(' · ')}</p>
      <p>${['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'].map((b, i) => `${b}: ${iku(bulan(i + 1))}`).join(' · ')}</p></div>
      <div style="overflow-x:auto"><table><thead><tr>${kol.map(k => `<th>${k}`).join('')}<th></tr></thead><tbody>${a.map(r => `<tr>${kol.map(k => `<td data-l="${k}">${E(r[k])}</td>`).join('')}<td><button data-id="${E(r.ID)}">${r.boleh ? 'Ubah' : 'Detail'}</button></td></tr>`).join('')}</tbody></table></div>`;
    document.querySelectorAll('[data-id]').forEach(b => b.onclick = () => form(baris.find(r => r.ID === b.dataset.id)));
  };

  const form = r => {
    const boleh = r ? r.boleh : tambah, v = k => r ? r[k] : k === 'PKC' ? LPP.d.pkc : '';
    const isian = k => `<label>${k}<input name="${k}" value="${E(v(k))}" ${k.startsWith('Tgl') ? 'placeholder="dd-mm-yyyy"' : ''}></label>`;
    const pilih = (k, a) => `<label>${k}<select name="${k}">${[...new Set(['', ...a, v(k)])].map(x => `<option ${x === v(k) ? 'selected' : ''}>${E(x)}</option>`).join('')}</select></label>`;
    $('#form').innerHTML = `<form class="card" id="f"><fieldset style="border:0;padding:0" ${boleh ? '' : 'disabled'}>${pilih('PKC', LPP.d.pkc ? [LPP.d.pkc] : ROMAWI)}${isian('No PIB')}${isian('Tgl PIB')}${pilih('Jenis LPP', ['LPPT','LPPNP'])}${isian('No LPP')}${isian('Tgl LPP')}${isian('No SPTNP')}${isian('Tgl SPTNP')}${pilih('Status LPP', ['Tidak Keberatan','Keberatan'])}${isian('No Skep')}${isian('Tgl Skep')}${pilih('Hasil Skep', ['Menang','Menetapkan Lain','Kalah'])}${pilih('Status SPTNP', ['Tidak Batal','Dibatalkan'])}
      ${boleh ? '<button>Simpan</button>' : ''} ${boleh && r ? '<button type="button" id="hapus">Hapus</button>' : ''}</fieldset><button type="button" id="tutup">Tutup</button></form>`;
    const kirim = async (btn, action, data) => {
      btn.disabled = true; const n = seq;
      try { const d = await api(action, data); LPP = {d, u: me.user_id}; if (n === seq) gLpp(); }
      catch (e) { err(e.message); btn.disabled = false; }
    };
    $('#f').onsubmit = e => { e.preventDefault(); kirim(e.submitter, 'lpp.simpan', {id: r && r.ID, isi: Object.fromEntries(new FormData(e.target))}); };
    $('#tutup').onclick = () => $('#form').innerHTML = '';
    if ($('#hapus')) $('#hapus').onclick = e => confirm('Hapus data ini?') && kirim(e.target, 'lpp.hapus', {id: r.ID});
    $('#form').scrollIntoView();
  };

  $('#th').onchange = e => { lf.th = e.target.value; hasil(); };
  $('#pk').onchange = e => { lf.pkc = e.target.value; hasil(); };
  $('#q').oninput = e => { lf.q = e.target.value; hasil(); };
  if ($('#tambah')) $('#tambah').onclick = () => form(null);
  hasil();
}

HAL.lpp = ['Efektifitas LPP & SPTNP', () => true, muatLpp];
if (me) route();
