// app.js - SmartLib Kampus (Ringan tanpa Three.js + Smooth Scroll Reveal + Rotasi 3D Touch & Mouse)

const API_URL = 'http://localhost:8080/api/buku';
const API_PEMINJAMAN_URL = 'http://localhost:8080/api/peminjaman';
const API_ANGGOTA_URL = 'http://localhost:8080/api/anggota';

const STORAGE_BUKU_KEY = 'smartlib_percobaan_buku_v1';
const STORAGE_PINJAM_KEY = 'smartlib_percobaan_pinjam_v1';
const STORAGE_ANGGOTA_KEY = 'smartlib_percobaan_anggota_v1';

const DATA_BUKU_DEFAULT = [
  { kode: 'BK-001', judul: 'Clean Code: Agile Software Craftsmanship', penulis: 'Robert C. Martin', kategori: 'Pemrograman', status: 'Tersedia', daftar_isi: 'BAB 1: Clean Code | Hal 1\nBAB 2: Meaningful Names | Hal 17\nBAB 3: Functions | Hal 31\nBAB 4: Comments & Formatting | Hal 53\nBAB 5: Error Handling | Hal 103' },
  { kode: 'BK-002', judul: 'Analisis & Perancangan Sistem Informasi', penulis: 'Jogiyanto HM', kategori: 'Sistem Informasi', status: 'Tersedia', daftar_isi: 'BAB 1: Konsep Dasar Sistem | Hal 1\nBAB 2: Siklus Hidup SDLC | Hal 34\nBAB 3: Pemodelan UML & DFD | Hal 78\nBAB 4: Desain Basis Data | Hal 120\nBAB 5: Implementasi Sistem | Hal 168' },
  { kode: 'BK-003', judul: 'Jaringan Komputer & Keamanan Siber', penulis: 'Andrew S. Tanenbaum', kategori: 'Jaringan', status: 'Dipinjam', daftar_isi: 'BAB 1: Arsitektur OSI & TCP/IP | Hal 1\nBAB 2: Physical & Data Link | Hal 45\nBAB 3: Routing & Switching | Hal 92\nBAB 4: Enkripsi & Firewall | Hal 140\nBAB 5: Audit Keamanan Jaringan | Hal 190' },
  { kode: 'BK-004', judul: 'Algoritma & Struktur Data Modern', penulis: 'Rinaldi Munir', kategori: 'Pemrograman', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-005', judul: 'Enterprise Resource Planning (ERP)', penulis: 'Budi Sutedjo', kategori: 'Sistem Informasi', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-006', judul: 'Administrasi Server Linux & Cloud', penulis: 'Onno W. Purbo', kategori: 'Jaringan', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-007', judul: 'Pemrograman Web Fullstack Node.js', penulis: 'Eko Kurniawan', kategori: 'Pemrograman', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-008', judul: 'Manajemen Proyek Teknologi Informasi', penulis: 'Kathy Schwalbe', kategori: 'Sistem Informasi', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-009', judul: 'Arsitektur Microservices & Docker', penulis: 'Sam Newman', kategori: 'Pemrograman', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-010', judul: 'Sistem Basis Data Relasional & SQL', penulis: 'Abdul Kadir', kategori: 'Sistem Informasi', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-011', judul: 'Komunikasi Data & Fiber Optik', penulis: 'Behrouz Forouzan', kategori: 'Jaringan', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-012', judul: 'Kecerdasan Buatan & Machine Learning', penulis: 'Stuart Russell', kategori: 'Pemrograman', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-013', judul: 'Tata Kelola IT & COBIT Framework', penulis: 'ISACA Indonesia', kategori: 'Sistem Informasi', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-014', judul: 'Keamanan Jaringan Wireless & IoT', penulis: 'William Stallings', kategori: 'Jaringan', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-015', judul: 'Desain Interaksi & UI/UX Modern', penulis: 'Don Norman', kategori: 'Sistem Informasi', status: 'Tersedia', daftar_isi: '' },
  { kode: 'BK-016', judul: 'Pemrograman Mobile Flutter & Dart', penulis: 'Eric Windmill', kategori: 'Pemrograman', status: 'Tersedia', daftar_isi: '' }
];

let modeOfflineLokal = false;
let dataBukuLokal = [];
let dataPeminjamanLokal = [];
let dataAnggotaLokal = [];
let kodeBukuDihapus = null;
let idTransaksiDikembalikan = null;
let debounceTimer;
let observerBuku = null;

let isDragging = false;
let startMouseX, startMouseY;
let currentRotX = -15;
let currentRotY = -25;

// ==========================================
// 0. PENYIMPANAN LOKAL
// ==========================================
function muatStorageLokal() {
  const savedBuku = localStorage.getItem(STORAGE_BUKU_KEY);
  dataBukuLokal = savedBuku ? JSON.parse(savedBuku) : [...DATA_BUKU_DEFAULT];
  if (!savedBuku) localStorage.setItem(STORAGE_BUKU_KEY, JSON.stringify(dataBukuLokal));

  const savedPinjam = localStorage.getItem(STORAGE_PINJAM_KEY);
  dataPeminjamanLokal = savedPinjam ? JSON.parse(savedPinjam) : [
    { id: 'TRX-001', kodeBuku: 'BK-003', judulBuku: 'Jaringan Komputer & Keamanan Siber', nim: '240121160', nama: 'Amos Milan', tanggalPinjam: '2026-12-10', status: 'Aktif' }
  ];
  if (!savedPinjam) localStorage.setItem(STORAGE_PINJAM_KEY, JSON.stringify(dataPeminjamanLokal));

  const savedAnggota = localStorage.getItem(STORAGE_ANGGOTA_KEY);
  dataAnggotaLokal = savedAnggota ? JSON.parse(savedAnggota) : [
    { nim: '240121160', nama: 'Amos Milan', prodi: 'Teknik Informatika', angkatan: 2024, pinjamanAktif: 1, status: 'Aktif' },
    { nim: '240121043', nama: 'Eikhel Arianto Tarigan', prodi: 'Teknik Informatika', angkatan: 2024, pinjamanAktif: 0, status: 'Aktif' }
  ];
  if (!savedAnggota) localStorage.setItem(STORAGE_ANGGOTA_KEY, JSON.stringify(dataAnggotaLokal));
}

function simpanStorageLokal() {
  localStorage.setItem(STORAGE_BUKU_KEY, JSON.stringify(dataBukuLokal));
  localStorage.setItem(STORAGE_PINJAM_KEY, JSON.stringify(dataPeminjamanLokal));
  localStorage.setItem(STORAGE_ANGGOTA_KEY, JSON.stringify(dataAnggotaLokal));
}

// ==========================================
// 1. SHOWCASE BUKU + ANIMASI SCROLL HALUS
// ==========================================
function renderShowcaseBuku(data) {
  const track = document.getElementById('bookShowcaseTrack');
  const counter = document.getElementById('counterShowcase');
  if (!track) return;

  if (counter) counter.textContent = `${data.length} Buku`;

  if (!data || data.length === 0) {
    track.innerHTML = `<p style="color:#a1a1aa; padding:1rem;">Belum ada buku di koleksi.</p>`;
    return;
  }

  track.innerHTML = data.map((buku, idx) => {
    const isTersedia = buku.status === 'Tersedia';
    const temaIdx = idx % 4;
    return `
      <article class="showcase-card">
        <div class="book-cover-visual cover-theme-${temaIdx}" onclick="tampilkanDetail('${buku.kode}')">
          <span class="book-cover-cat">${buku.kategori}</span>
          <div class="book-cover-title">${buku.judul}</div>
          <div class="book-cover-footer">${buku.penulis}</div>
        </div>

        <div class="showcase-info">
          <div>
            <div class="showcase-card-top">
              <span class="shelf-book-cat">${buku.kategori}</span>
              <span class="shelf-badge ${isTersedia ? 'badge-tersedia' : 'badge-dipinjam'}">${buku.status}</span>
            </div>
            <h3 style="margin-top:0.55rem;">${buku.judul}</h3>
            <p class="showcase-card-meta">Oleh: ${buku.penulis}<br>Kode: <strong>${buku.kode}</strong></p>
          </div>
          <div class="showcase-card-actions">
            <button type="button" class="btn-action btn-show" onclick="tampilkanDetail('${buku.kode}')">Show 3D</button>
            <button type="button" class="btn-action btn-status" onclick="UbahStatusBuku('${buku.kode}')">${isTersedia ? 'Pinjam' : 'Info'}</button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  inisialisasiAnimasiScrollBuku();
}

function inisialisasiAnimasiScrollBuku() {
  const cards = document.querySelectorAll('.showcase-card');
  if (!cards.length) return;

  if (observerBuku) observerBuku.disconnect();

  observerBuku = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      } else {
        entry.target.classList.remove('is-visible');
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -20px 0px'
  });

  cards.forEach((card) => observerBuku.observe(card));
}

function renderTabelKelolaBuku(data) {
  const tbody = document.getElementById('tabelKelolaBukuBody');
  if (!tbody) return;
  tbody.innerHTML = data.length ? data.map((b) => `
    <tr>
      <td><code>${b.kode}</code></td>
      <td><strong>${b.judul}</strong></td>
      <td>${b.penulis}</td>
      <td>${b.kategori}</td>
      <td><span class="shelf-badge ${b.status === 'Tersedia' ? 'badge-tersedia' : 'badge-dipinjam'}">${b.status}</span></td>
      <td>
        <button type="button" class="btn-action btn-show" style="padding:0.35rem 0.65rem;" onclick="tampilkanDetail('${b.kode}')">3D</button>
        <button type="button" class="btn-action btn-hapus" style="padding:0.35rem 0.65rem;" onclick="hapusBuku('${b.kode}')">Hapus</button>
      </td>
    </tr>
  `).join('') : `<tr><td colspan="6" style="text-align:center; color:#71717a; padding:1.5rem;">Tidak ada buku ditemukan.</td></tr>`;
}

// ==========================================
// 2. AMBIL DATA BUKU (HYBRID)
// ==========================================
async function ambilDataAPI() {
  const kategoriEl = document.getElementById('filterKategori');
  const searchEl = document.getElementById('inputCari');
  const kategori = kategoriEl ? kategoriEl.value : 'semua';
  const search = searchEl ? searchEl.value.trim().toLowerCase() : '';

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 900);
    const url = `${API_URL}?page=1&limit=100&kategori=${encodeURIComponent(kategori)}&search=${encodeURIComponent(search)}`;
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      modeOfflineLokal = false;
      const result = await response.json();
      dataBukuLokal = result.data;
      renderShowcaseBuku(result.data);
      renderTabelKelolaBuku(result.data);
      return;
    }
  } catch (error) {
    modeOfflineLokal = true;
  }

  muatStorageLokal();
  const hasilFilter = dataBukuLokal.filter((b) => {
    const cocokKat = kategori === 'semua' || b.kategori === kategori;
    const cocokCari = !search || b.judul.toLowerCase().includes(search) || b.penulis.toLowerCase().includes(search) || b.kode.toLowerCase().includes(search);
    return cocokKat && cocokCari;
  });

  renderShowcaseBuku(hasilFilter);
  renderTabelKelolaBuku(hasilFilter);
}

// ==========================================
// 3. MODAL 3D SHOW BUKU & DAFTAR ISI (TOUCH + MOUSE)
// ==========================================
function tampilkanDetail(kode) {
  const buku = dataBukuLokal.find(b => b.kode.toUpperCase() === kode.toUpperCase());
  if (!buku) return;

  document.getElementById('bukuKategoriFront').textContent = buku.kategori;
  document.getElementById('bukuJudulFront').textContent = buku.judul;
  document.getElementById('bukuPenulisFront').textContent = `Oleh: ${buku.penulis}`;
  document.getElementById('bukuJudulBack').textContent = buku.judul;
  document.getElementById('bukuPenulisBack').innerHTML = `Oleh: <strong>${buku.penulis}</strong>`;
  document.getElementById('bukuKategoriBack').innerHTML = `Kategori: <em>${buku.kategori}</em>`;
  document.getElementById('bukuJudulInfo').textContent = buku.judul;
  document.getElementById('bukuKodeInfo').textContent = `[ ${buku.kode} ] - ${buku.status}`;

  const tocList = document.getElementById('bukuDaftarIsi');
  if (buku.daftar_isi && buku.daftar_isi.trim() !== '') {
    const barisBab = buku.daftar_isi.split('\n').filter(b => b.trim() !== '');
    tocList.innerHTML = barisBab.map(baris => {
      const [judulBab, hal] = baris.split('|').map(s => s.trim());
      return `<li><span>${judulBab}</span><span class="toc-page">${hal || ''}</span></li>`;
    }).join('');
  } else {
    tocList.innerHTML = `
      <li><span>BAB 1: Pendahuluan & Konsep ${buku.kategori}</span><span class="toc-page">Hal 1</span></li>
      <li><span>BAB 2: Arsitektur & Sintaks Utama</span><span class="toc-page">Hal 28</span></li>
      <li><span>BAB 3: Penerapan Praktis Sistem</span><span class="toc-page">Hal 65</span></li>
      <li><span>BAB 4: Pengujian & Integrasi API</span><span class="toc-page">Hal 120</span></li>
      <li><span>BAB 5: Studi Kasus Lapangan</span><span class="toc-page">Hal 175</span></li>
    `;
  }

  const book3D = document.getElementById('modalBook3D');
  if (book3D) book3D.classList.remove('is-open');
  document.getElementById('modalDetail').classList.add('active');
  attachFreeRotation3D();
}

function toggleBukaBuku(event) {
  if (event) event.stopPropagation();
  const book3D = document.getElementById('modalBook3D');
  if (book3D) book3D.classList.toggle('is-open');
}

function attachFreeRotation3D() {
  const scene = document.getElementById('scene3D');
  const book3D = document.getElementById('modalBook3D');
  if (!scene || !book3D) return;

  currentRotX = -15;
  currentRotY = -25;
  book3D.style.transform = `rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;

  let lastTap = 0;

  const mulaiPutar = (clientX, clientY) => {
    isDragging = true;
    startMouseX = clientX;
    startMouseY = clientY;
    book3D.style.transition = 'none';
  };

  const geserPutar = (clientX, clientY) => {
    if (!isDragging) return;
    currentRotY += (clientX - startMouseX) * 0.6;
    currentRotX -= (clientY - startMouseY) * 0.6;
    currentRotX = Math.max(-75, Math.min(75, currentRotX));
    book3D.style.transform = `rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;
    startMouseX = clientX;
    startMouseY = clientY;
  };

  const selesaiPutar = () => {
    isDragging = false;
    book3D.style.transition = 'transform 0.12s ease-out';
  };

  // Mouse (Laptop / Desktop)
  scene.onmousedown = (e) => {
    if (e.target.closest('.btn-close-modal')) return;
    mulaiPutar(e.clientX, e.clientY);
  };
  window.onmousemove = (e) => geserPutar(e.clientX, e.clientY);
  window.onmouseup = selesaiPutar;

  // Sentuh (Layar HP)
  scene.ontouchstart = (e) => {
    if (e.target.closest('.btn-close-modal')) return;
    const now = Date.now();
    if (now - lastTap < 300) {
      toggleBukaBuku(e);
    }
    lastTap = now;

    if (e.touches.length === 1) {
      mulaiPutar(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  scene.ontouchmove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    e.preventDefault();
    geserPutar(e.touches[0].clientX, e.touches[0].clientY);
  };

  scene.ontouchend = selesaiPutar;
}

function tutupModal() {
  document.getElementById('modalDetail').classList.remove('active');
  const book3D = document.getElementById('modalBook3D');
  if (book3D) book3D.classList.remove('is-open');
  isDragging = false;
}

// ==========================================
// 4. BUILDER DAFTAR ISI & TAMBAH BUKU
// ==========================================
function tambahBarisBab(judulDefault = '', halDefault = '') {
  const container = document.getElementById('containerBarisBab');
  const nomorBab = container.children.length + 1;
  const row = document.createElement('div');
  row.className = 'toc-input-row';
  row.innerHTML = `
    <input type="text" class="input-bab-judul" placeholder="Judul Bab (misal: BAB ${nomorBab}: Pendahuluan)" value="${judulDefault}" required>
    <input type="text" class="input-bab-hal" placeholder="Hal 1" value="${halDefault}" required>
    <button type="button" class="btn-remove-bab" onclick="this.parentElement.remove()">&times;</button>
  `;
  container.appendChild(row);
}

function isiTemplateDaftarIsi() {
  const judul = document.getElementById('judulBuku').value.trim();
  const kategori = document.getElementById('kategoriBuku').value || 'Materi';
  const topik = judul !== '' ? judul : kategori;
  const container = document.getElementById('containerBarisBab');
  container.innerHTML = '';
  [
    { bab: `BAB 1: Pengenalan & Konsep ${topik}`, hal: 'Hal 1' },
    { bab: `BAB 2: Struktur & Komponen Utama`, hal: 'Hal 25' },
    { bab: `BAB 3: Implementasi Praktis Sistem`, hal: 'Hal 62' },
    { bab: `BAB 4: Pengujian & Optimasi`, hal: 'Hal 108' },
    { bab: `BAB 5: Studi Kasus & Penutup`, hal: 'Hal 154' }
  ].forEach(item => tambahBarisBab(item.bab, item.hal));
}

async function tambahBuku(event) {
  event.preventDefault();
  const kode = document.getElementById('kodeBuku').value.trim().toUpperCase();
  const judul = document.getElementById('judulBuku').value.trim();
  const penulis = document.getElementById('penulisBuku').value.trim();
  const kategori = document.getElementById('kategoriBuku').value;

  const daftarBabArray = [];
  document.querySelectorAll('#containerBarisBab .toc-input-row').forEach(row => {
    const judulBab = row.querySelector('.input-bab-judul').value.trim();
    let halBab = row.querySelector('.input-bab-hal').value.trim();
    if (judulBab) {
      if (halBab && !halBab.toLowerCase().startsWith('hal')) halBab = `Hal ${halBab}`;
      daftarBabArray.push(`${judulBab} | ${halBab || 'Hal 1'}`);
    }
  });
  const daftar_isi = daftarBabArray.join('\n');

  if (!modeOfflineLokal) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kode, judul, penulis, kategori, daftar_isi })
      });
      if (res.ok) {
        document.getElementById('formTambahBuku').reset();
        document.getElementById('containerBarisBab').innerHTML = '';
        await ambilDataAPI();
        return;
      }
    } catch (err) { modeOfflineLokal = true; }
  }

  muatStorageLokal();
  if (dataBukuLokal.some(b => b.kode.toUpperCase() === kode)) {
    alert(`Kode buku "${kode}" sudah ada di katalog.`);
    return;
  }
  dataBukuLokal.unshift({ kode, judul, penulis, kategori, status: 'Tersedia', daftar_isi });
  simpanStorageLokal();
  document.getElementById('formTambahBuku').reset();
  document.getElementById('containerBarisBab').innerHTML = '';
  await ambilDataAPI();
}

// ==========================================
// 5. PEMINJAMAN, PENGEMBALIAN & HAPUS
// ==========================================
async function UbahStatusBuku(kode) {
  const buku = dataBukuLokal.find(b => b.kode.toUpperCase() === kode.toUpperCase());
  if (!buku) return;

  if (buku.status === 'Tersedia') {
    document.getElementById('kodeBukuPinjam').value = buku.kode;
    document.getElementById('infoBukuPinjam').innerHTML = `Meminjamkan buku: <strong>${buku.judul}</strong>`;
    document.getElementById('modalPinjam').classList.add('active');
  } else {
    document.getElementById('teksInfoDipinjam').innerHTML = `Buku <strong>"${buku.judul}"</strong> (${buku.kode}) sedang dipinjam.`;
    const detailBox = document.getElementById('boxPeminjamDetail');
    document.getElementById('modalInfoDipinjam').classList.add('active');

    if (modeOfflineLokal) {
      muatStorageLokal();
      const transaksi = dataPeminjamanLokal.find(t => t.kodeBuku.toUpperCase() === buku.kode.toUpperCase() && t.status === 'Aktif');
      detailBox.innerHTML = transaksi ? `
        <div class="detail-item"><span class="detail-label">Nama Peminjam</span><span class="detail-value">${transaksi.nama}</span></div>
        <div class="detail-item"><span class="detail-label">NIM</span><span class="detail-value">${transaksi.nim}</span></div>
        <div class="detail-item"><span class="detail-label">Tgl Pinjam</span><span class="detail-value">${transaksi.tanggalPinjam}</span></div>
        <div class="detail-item"><span class="detail-label">ID Transaksi</span><span class="detail-value"><code>${transaksi.id}</code></span></div>
      ` : `<p style="text-align:center; grid-column: span 2;">Kelola pengembalian di Tab Peminjaman.</p>`;
      return;
    }

    try {
      const res = await fetch(`${API_PEMINJAMAN_URL}?search=${encodeURIComponent(buku.kode)}`);
      if (res.ok) {
        const result = await res.json();
        const transaksi = result.data.find(t => t.kodeBuku.toUpperCase() === buku.kode.toUpperCase() && t.status === 'Aktif');
        if (transaksi) {
          detailBox.innerHTML = `
            <div class="detail-item"><span class="detail-label">Nama Peminjam</span><span class="detail-value">${transaksi.nama}</span></div>
            <div class="detail-item"><span class="detail-label">NIM</span><span class="detail-value">${transaksi.nim}</span></div>
            <div class="detail-item"><span class="detail-label">Tgl Pinjam</span><span class="detail-value">${transaksi.tanggalPinjam}</span></div>
            <div class="detail-item"><span class="detail-label">ID Transaksi</span><span class="detail-value"><code>${transaksi.id}</code></span></div>
          `;
        }
      }
    } catch (err) {
      detailBox.innerHTML = `<p style="text-align:center; grid-column: span 2;">Kelola pengembalian di Tab Peminjaman.</p>`;
    }
  }
}

function tutupModalPinjam() {
  document.getElementById('modalPinjam').classList.remove('active');
  document.getElementById('formPinjamBuku').reset();
}
function tutupModalPinjamLuar(e) { if (e.target.id === 'modalPinjam') tutupModalPinjam(); }

async function prosesPinjamBuku(event) {
  event.preventDefault();
  const kodeBuku = document.getElementById('kodeBukuPinjam').value;
  const nim = document.getElementById('nimPeminjam').value.trim();
  const nama = document.getElementById('namaPeminjam').value.trim();
  const buku = dataBukuLokal.find(b => b.kode.toUpperCase() === kodeBuku.toUpperCase());
  const judulBuku = buku ? buku.judul : kodeBuku;

  if (!modeOfflineLokal) {
    try {
      const res = await fetch(API_PEMINJAMAN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeBuku, nim, nama })
      });
      if (res.ok) {
        tutupModalPinjam();
        document.getElementById('teksSuksesPinjam').innerHTML = `Buku <strong>"${judulBuku}"</strong> dipinjam oleh <strong>${nama}</strong> (<code>${nim}</code>).`;
        document.getElementById('modalSuksesPinjam').classList.add('active');
        ambilDataAPI(); ambilDataPeminjaman(); ambilDataAnggota();
        return;
      }
    } catch (err) { modeOfflineLokal = true; }
  }

  muatStorageLokal();
  const targetBuku = dataBukuLokal.find(b => b.kode.toUpperCase() === kodeBuku.toUpperCase());
  if (targetBuku) targetBuku.status = 'Dipinjam';
  dataPeminjamanLokal.unshift({
    id: `TRX-${String(dataPeminjamanLokal.length + 1).padStart(3, '0')}`,
    kodeBuku, judulBuku, nim, nama,
    tanggalPinjam: new Date().toISOString().split('T')[0],
    status: 'Aktif'
  });
  const mhs = dataAnggotaLokal.find(a => a.nim === nim);
  if (mhs) mhs.pinjamanAktif += 1;
  simpanStorageLokal();
  tutupModalPinjam();
  document.getElementById('teksSuksesPinjam').innerHTML = `Buku <strong>"${judulBuku}"</strong> dipinjam oleh <strong>${nama}</strong> (<code>${nim}</code>).`;
  document.getElementById('modalSuksesPinjam').classList.add('active');
  ambilDataAPI(); ambilDataPeminjaman(); ambilDataAnggota();
}

function tutupModalSuksesPinjam() { document.getElementById('modalSuksesPinjam').classList.remove('active'); }
function tutupModalSuksesPinjamLuar(e) { if (e.target.id === 'modalSuksesPinjam') tutupModalSuksesPinjam(); }
function keTabPeminjamanSukses() { tutupModalSuksesPinjam(); bukaTab({ preventDefault: () => {}, currentTarget: document.getElementById('navPeminjaman') }, 'sectionPeminjaman'); }
function tutupModalInfoDipinjam() { document.getElementById('modalInfoDipinjam').classList.remove('active'); }
function tutupModalInfoDipinjamLuar(e) { if (e.target.id === 'modalInfoDipinjam') tutupModalInfoDipinjam(); }
function keTabPeminjaman() { tutupModalInfoDipinjam(); bukaTab({ preventDefault: () => {}, currentTarget: document.getElementById('navPeminjaman') }, 'sectionPeminjaman'); }

async function ambilDataPeminjaman() {
  const searchInput = document.getElementById('inputCariPinjam');
  const search = searchInput ? searchInput.value.trim().toLowerCase() : '';
  if (!modeOfflineLokal) {
    try {
      const res = await fetch(`${API_PEMINJAMAN_URL}?search=${encodeURIComponent(search)}`);
      if (res.ok) {
        const result = await res.json();
        renderTabelPeminjaman(result.data); updateStatistikPeminjaman(result.data);
        return;
      }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  const filtered = dataPeminjamanLokal.filter(p => !search || p.nim.toLowerCase().includes(search) || p.nama.toLowerCase().includes(search) || p.judulBuku.toLowerCase().includes(search));
  renderTabelPeminjaman(filtered); updateStatistikPeminjaman(dataPeminjamanLokal);
}

function renderTabelPeminjaman(data) {
  const tbody = document.getElementById('tabelPeminjamanBody');
  if (!tbody) return;
  tbody.innerHTML = data.length ? data.map(item => `
    <tr>
      <td><strong>${item.id}</strong></td>
      <td><code>${item.kodeBuku}</code></td>
      <td>${item.judulBuku}</td>
      <td><strong>${item.nama}</strong><br><small style="color:#71717a;">NIM: ${item.nim}</small></td>
      <td>${item.tanggalPinjam}</td>
      <td><span class="${item.status === 'Aktif' ? 'badge-status-aktif' : 'badge-status-selesai'}">${item.status}</span></td>
      <td>${item.status === 'Aktif' ? `<button class="btn-kembali" onclick="kembalikanBuku('${item.id}', '${item.judulBuku.replace(/'/g, "\\'")}')">Pengembalian</button>` : `<span style="color:#71717a; font-size:0.8rem;">Selesai</span>`}</td>
    </tr>
  `).join('') : '<tr><td colspan="7" style="text-align:center; color:#71717a; padding:1.5rem;">Belum ada riwayat transaksi.</td></tr>';
}

function updateStatistikPeminjaman(data) {
  const aktif = data.filter(d => d.status === 'Aktif');
  const el1 = document.getElementById('statTotalDipinjam');
  const el2 = document.getElementById('statTotalPeminjam');
  if (el1) el1.textContent = aktif.length;
  if (el2) el2.textContent = new Set(aktif.map(d => d.nim)).size;
}

function kembalikanBuku(idTransaksi, judulBuku) {
  idTransaksiDikembalikan = idTransaksi;
  document.getElementById('teksKonfirmasiPengembalian').innerHTML = `Proses pengembalian buku <strong>"${judulBuku}"</strong>? Status akan berubah menjadi Selesai dan buku kembali Tersedia.`;
  document.getElementById('modalPengembalian').classList.add('active');
}
function tutupModalPengembalian() { document.getElementById('modalPengembalian').classList.remove('active'); idTransaksiDikembalikan = null; }
function tutupModalPengembalianLuar(e) { if (e.target.id === 'modalPengembalian') tutupModalPengembalian(); }

async function eksekusiPengembalianAPI() {
  if (!idTransaksiDikembalikan) return;
  if (!modeOfflineLokal) {
    try {
      const res = await fetch(`${API_PEMINJAMAN_URL}/kembali/${idTransaksiDikembalikan}`, { method: 'PUT' });
      if (res.ok) { tutupModalPengembalian(); ambilDataPeminjaman(); ambilDataAPI(); ambilDataAnggota(); return; }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  const trx = dataPeminjamanLokal.find(t => t.id === idTransaksiDikembalikan);
  if (trx) {
    trx.status = 'Selesai';
    const bk = dataBukuLokal.find(b => b.kode === trx.kodeBuku);
    if (bk) bk.status = 'Tersedia';
    const mhs = dataAnggotaLokal.find(a => a.nim === trx.nim);
    if (mhs && mhs.pinjamanAktif > 0) mhs.pinjamanAktif -= 1;
  }
  simpanStorageLokal(); tutupModalPengembalian(); ambilDataPeminjaman(); ambilDataAPI(); ambilDataAnggota();
}

function hapusBuku(kode) {
  const buku = dataBukuLokal.find(b => b.kode.toUpperCase() === kode.toUpperCase());
  kodeBukuDihapus = kode;
  document.getElementById('teksKonfirmasiHapus').innerHTML = `Yakin ingin menghapus buku <strong>"${buku ? buku.judul : kode}"</strong> (${kode}) secara permanen?`;
  document.getElementById('modalHapus').classList.add('active');
}
function tutupModalHapus() { document.getElementById('modalHapus').classList.remove('active'); kodeBukuDihapus = null; }
function tutupModalHapusLuar(e) { if (e.target.id === 'modalHapus') tutupModalHapus(); }

async function eksekusiHapusAPI() {
  if (!kodeBukuDihapus) return;
  if (!modeOfflineLokal) {
    try {
      const res = await fetch(`${API_URL}/${kodeBukuDihapus}`, { method: 'DELETE' });
      if (res.ok) { tutupModalHapus(); ambilDataAPI(); return; }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  dataBukuLokal = dataBukuLokal.filter(b => b.kode.toUpperCase() !== kodeBukuDihapus.toUpperCase());
  simpanStorageLokal(); tutupModalHapus(); ambilDataAPI();
}

// ==========================================
// 6. SEARCH, FILTER, TAB & ANGGOTA
// ==========================================
function tanganiAutoSuggest() {
  clearTimeout(debounceTimer);
  const keyword = document.getElementById('inputCari').value.trim().toLowerCase();
  const suggestBox = document.getElementById('suggestBox');

  debounceTimer = setTimeout(async () => {
    await ambilDataAPI();
    suggestBox.innerHTML = '';
    if (!keyword) { suggestBox.style.display = 'none'; return; }
    const hasilSaran = dataBukuLokal.filter(b => b.judul.toLowerCase().includes(keyword) || b.penulis.toLowerCase().includes(keyword));
    if (hasilSaran.length > 0) {
      suggestBox.style.display = 'block';
      hasilSaran.forEach(buku => {
        const li = document.createElement('li');
        li.textContent = `${buku.judul} (${buku.penulis})`;
        li.onclick = () => { document.getElementById('inputCari').value = buku.judul; suggestBox.style.display = 'none'; ambilDataAPI(); };
        suggestBox.appendChild(li);
      });
    } else { suggestBox.style.display = 'none'; }
  }, 200);
}

function filterBuku() { ambilDataAPI(); }

function bukaTab(event, idSection) {
  event.preventDefault();
  document.querySelectorAll('.tab-content').forEach(tab => tab.style.display = 'none');
  document.querySelectorAll('.navbar nav a').forEach(nav => nav.classList.remove('active'));
  document.getElementById(idSection).style.display = 'block';
  event.currentTarget.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (idSection === 'sectionPeminjaman') ambilDataPeminjaman();
  else if (idSection === 'sectionAnggota') ambilDataAnggota();
  else if (idSection === 'sectionKelola') renderTabelKelolaBuku(dataBukuLokal);
  else if (idSection === 'sectionKatalog') inisialisasiAnimasiScrollBuku();
}

async function ambilDataAnggota() {
  const searchInput = document.getElementById('inputCariAnggota');
  const search = searchInput ? searchInput.value.trim().toLowerCase() : '';
  if (!modeOfflineLokal) {
    try {
      const res = await fetch(`${API_ANGGOTA_URL}?search=${encodeURIComponent(search)}`);
      if (res.ok) {
        const result = await res.json();
        dataAnggotaLokal = result.data; renderTabelAnggota(result.data); updateStatistikAnggota(result.data);
        return;
      }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  const filtered = dataAnggotaLokal.filter(m => !search || m.nim.toLowerCase().includes(search) || m.nama.toLowerCase().includes(search) || m.prodi.toLowerCase().includes(search));
  renderTabelAnggota(filtered); updateStatistikAnggota(dataAnggotaLokal);
}

function renderTabelAnggota(data) {
  const tbody = document.getElementById('tabelAnggotaBody');
  if (!tbody) return;
  tbody.innerHTML = data.length ? data.map(mhs => `
    <tr>
      <td><code>${mhs.nim}</code></td>
      <td><strong>${mhs.nama}</strong></td>
      <td>${mhs.prodi}</td>
      <td>${mhs.angkatan}</td>
      <td><strong>${mhs.pinjamanAktif}</strong> Buku</td>
      <td><span class="badge-status-selesai">${mhs.status}</span></td>
      <td><button class="btn-action btn-hapus" style="padding: 0.4rem 0.8rem;" onclick="hapusAnggota('${mhs.nim}', '${mhs.nama.replace(/'/g, "\\'")}')">Hapus</button></td>
    </tr>
  `).join('') : '<tr><td colspan="7" style="text-align:center; color:#71717a; padding:1.5rem;">Data anggota tidak ditemukan.</td></tr>';
}

function updateStatistikAnggota(data) {
  const totalEl = document.getElementById('statTotalAnggota');
  const meminjamEl = document.getElementById('statAnggotaMeminjam');
  if (totalEl) totalEl.textContent = data.length;
  if (meminjamEl) meminjamEl.textContent = data.filter(m => m.pinjamanAktif > 0).length;
}

async function tambahAnggota(event) {
  event.preventDefault();
  const nim = document.getElementById('nimAnggota').value.trim();
  const nama = document.getElementById('namaAnggota').value.trim();
  const prodi = document.getElementById('prodiAnggota').value;
  const angkatan = document.getElementById('angkatanAnggota').value.trim();

  if (!modeOfflineLokal) {
    try {
      const res = await fetch(API_ANGGOTA_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nim, nama, prodi, angkatan })
      });
      if (res.ok) { document.getElementById('formTambahAnggota').reset(); ambilDataAnggota(); return; }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  dataAnggotaLokal.push({ nim, nama, prodi, angkatan, pinjamanAktif: 0, status: 'Aktif' });
  simpanStorageLokal(); document.getElementById('formTambahAnggota').reset(); ambilDataAnggota();
}

async function hapusAnggota(nim, nama) {
  if (!confirm(`Hapus anggota "${nama}" (${nim}) dari sistem?`)) return;
  if (!modeOfflineLokal) {
    try {
      const res = await fetch(`${API_ANGGOTA_URL}/${encodeURIComponent(nim)}`, { method: 'DELETE' });
      if (res.ok) { ambilDataAnggota(); return; }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  dataAnggotaLokal = dataAnggotaLokal.filter(a => a.nim !== nim);
  simpanStorageLokal(); ambilDataAnggota();
}

function inisialisasiMicroInteractions() {
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 30);
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    const book3D = document.getElementById('modalBook3D');
    if (book3D) book3D.classList.remove('is-open');
    isDragging = false;
  }
});

document.addEventListener('DOMContentLoaded', () => {
  inisialisasiMicroInteractions();
  ambilDataAPI();
  ambilDataAnggota();

  const inputNimPinjam = document.getElementById('nimPeminjam');
  if (inputNimPinjam) {
    inputNimPinjam.addEventListener('input', () => {
      const cocok = dataAnggotaLokal.find(a => a.nim === inputNimPinjam.value.trim());
      if (cocok) document.getElementById('namaPeminjam').value = cocok.nama;
    });
  }
});