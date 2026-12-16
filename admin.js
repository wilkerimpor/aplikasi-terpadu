const admin = () => me && me.role === 'ADMIN';
let filter = {hal: 1};

async function muatLog() {
  const n = ++seq;
  try {
    const d = await api('log.list', filter);
    if (n !== seq) return;
    const td = (l, v) => `<td data-l="${l}">${E(v)}</td>`;
    $('#isi').innerHTML = `<h2>Log Aktivitas</h2><form class="card" id="f">
      <label>Cari email, aksi, detail<input name="cari" value="${E(filter.cari)}"></label>
      <label>Dari<input type="date" name="dari" value="${E(filter.dari)}"></label>
      <label>Sampai<input type="date" name="sampai" value="${E(filter.sampai)}"></label><button>Cari</button></form>
      <table><thead><tr><th>Waktu<th>Email<th>Aksi<th>Modul<th>Detail</tr></thead><tbody>${d.baris.map(x =>
        `<tr>${td('Waktu', x.timestamp)}${td('Email', x.email)}${td('Aksi', x.aksi)}${td('Modul', x.modul)}${td('Detail', x.detail)}</tr>`).join('')}</tbody></table>
      <p>${d.total} catatan · halaman ${d.hal} <button id="p" ${d.hal > 1 ? '' : 'disabled'}>‹ Baru</button> <button id="s" ${d.hal * 50 < d.total ? '' : 'disabled'}>Lama ›</button></p>`;
    $('#f').onsubmit = e => { e.preventDefault(); filter = {...Object.fromEntries(new FormData(e.target)), hal: 1}; muatLog(); };
    $('#p').onclick = () => { filter.hal--; muatLog(); };
    $('#s').onclick = () => { filter.hal++; muatLog(); };
  } catch (e) { err(e.message); }
}

function gAtur(d) {
  $('#isi').innerHTML = '<h2>Pengaturan</h2>' + d.map(x => `<form class="card" data-k="${E(x.kunci)}"><label>${E(x.kunci)}<input name="nilai" value="${E(x.nilai)}" required></label><button>Simpan</button></form>`).join('');
  document.querySelectorAll('[data-k]').forEach(f => f.onsubmit = e => {
    e.preventDefault();
    tulis(e.submitter, 'pengaturan.set', {kunci: f.dataset.k, nilai: f.elements.nilai.value}, 'pengaturan.get', gAtur);
  });
}

HAL.log = ['Log', admin, muatLog];
HAL.pengaturan = ['Pengaturan', admin, () => swr('pengaturan.get', gAtur)];
if (me) route();
