// app.js - SmartLib Kampus 3D (Luxury Obsidian Edition + Vertical Scroll Reveal + Hybrid Mode)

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
let halamanSaatIni = 1;
const jumlahPerHalaman = 36;
let dataBukuLokal = [];
let dataPeminjamanLokal = [];
let dataAnggotaLokal = [];
let kodeBukuDihapus = null;
let idTransaksiDikembalikan = null;
let debounceTimer;

let scene3D, camera3D, renderer3D, raycaster3D, mouse3D;
let aisleGroup, booksMeshes = [];
let targetCamZ = 6.5;
let currentCamZ = 6.5;
let minCamZ = -18;
let maxCamZ = 6.5;
let targetLookX = 0;
let hoveredBookMesh = null;
let is3DInitialized = false;

let isDragging = false;
let startMouseX, startMouseY;
let currentRotX = -15;
let currentRotY = -25;
let observerBuku = null;

// ==========================================
// 0. HELPER PENYIMPANAN LOKAL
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
// 1. SHOWCASE VERTIKAL & ANIMASI SCROLL
// ==========================================
function renderShowcaseBuku(data) {
  const track = document.getElementById('bookShowcaseTrack');
  const counter = document.getElementById('counterShowcase');
  if (!track) return;

  if (counter) {
    counter.textContent = `${data.length} Buku`;
  }

  if (!data || data.length === 0) {
    track.innerHTML = `<p style="color:#a1a1aa; padding:1rem;">Belum ada buku di koleksi.</p>`;
    return;
  }

  track.innerHTML = data.map((buku) => {
    const isTersedia = buku.status === 'Tersedia';
    return `
      <article class="showcase-card">
        <div>
          <div class="showcase-card-top">
            <span class="shelf-book-cat">${buku.kategori}</span>
            <span class="shelf-badge ${isTersedia ? 'badge-tersedia' : 'badge-dipinjam'}">${buku.status}</span>
          </div>
          <h3 style="margin-top:0.85rem;">${buku.judul}</h3>
          <p class="showcase-card-meta">Oleh: ${buku.penulis}<br>Kode: <strong>${buku.kode}</strong></p>
        </div>
        <div class="showcase-card-actions">
          <button type="button" class="btn-action btn-show" onclick="tampilkanDetail('${buku.kode}')">Show 3D</button>
          <button type="button" class="btn-action btn-status" onclick="UbahStatusBuku('${buku.kode}')">${isTersedia ? 'Pinjam' : 'Info'}</button>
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
    threshold: 0.15
  });

  cards.forEach((card) => observerBuku.observe(card));
}

function geserShowcase(arah) {
  const track = document.getElementById('bookShowcaseTrack');
  if (!track) return;
  const langkah = Math.max(260, track.clientWidth * 0.78);
  track.scrollBy({ left: arah * langkah, behavior: 'smooth' });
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
// 2. KATALOG BUKU & ENGINE LORONG 3D
// ==========================================
async function ambilDataAPI(page = 1) {
  halamanSaatIni = page;
  const kategoriEl = document.getElementById('filterKategori');
  const searchEl = document.getElementById('inputCari');
  const kategori = kategoriEl ? kategoriEl.value : 'semua';
  const search = searchEl ? searchEl.value.trim().toLowerCase() : '';

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 900);
    const url = `${API_URL}?page=${page}&limit=${jumlahPerHalaman}&kategori=${encodeURIComponent(kategori)}&search=${encodeURIComponent(search)}`;
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      modeOfflineLokal = false;
      const result = await response.json();
      dataBukuLokal = result.data;
      renderKatalog(result.data);
      renderPagination(result.totalPages, result.currentPage);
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

  const totalPages = Math.max(1, Math.ceil(hasilFilter.length / jumlahPerHalaman));
  const start = (page - 1) * jumlahPerHalaman;
  const pagedData = hasilFilter.slice(start, start + jumlahPerHalaman);

  renderKatalog(pagedData);
  renderPagination(totalPages, page);
}

function inisialisasiLorongThreeJS() {
  const container = document.getElementById('aisle3DContainer');
  const canvas = document.getElementById('library3DCanvas');
  if (!container || !canvas || typeof THREE === 'undefined') return;

  scene3D = new THREE.Scene();
  scene3D.background = new THREE.Color(0x09090b);
  scene3D.fog = new THREE.FogExp2(0x09090b, 0.032);

  const width = container.clientWidth || 960;
  const height = container.clientHeight || 520;

  camera3D = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
  camera3D.position.set(0, 1.9, currentCamZ);

  renderer3D = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer3D.setSize(width, height);
  renderer3D.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ambientLight = new THREE.AmbientLight(0xd4d4d8, 0.85);
  scene3D.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xfef3c7, 0x18181b, 0.7);
  scene3D.add(hemiLight);

  aisleGroup = new THREE.Group();
  scene3D.add(aisleGroup);

  raycaster3D = new THREE.Raycaster();
  mouse3D = new THREE.Vector2(-99, -99);

  container.addEventListener('wheel', (e) => {
    const overlay = document.getElementById('aisleFocusOverlay');
    if (overlay && overlay.classList.contains('active')) return;
    e.preventDefault();
    targetCamZ -= e.deltaY * 0.015;
    targetCamZ = Math.max(minCamZ, Math.min(maxCamZ, targetCamZ));
    perbaruiSliderDariKamera();
  }, { passive: false });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse3D.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse3D.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    targetLookX = mouse3D.x * 0.7;

    const hud = document.getElementById('hoverBookHUD');
    if (hud && hoveredBookMesh) {
      hud.style.left = `${Math.min(rect.width - 250, Math.max(12, e.clientX - rect.left + 16))}px`;
      hud.style.top = `${Math.min(rect.height - 90, Math.max(12, e.clientY - rect.top + 16))}px`;
    }
  });

  canvas.addEventListener('mouseleave', () => {
    hoveredBookMesh = null;
    const hud = document.getElementById('hoverBookHUD');
    if (hud) hud.style.display = 'none';
  });

  canvas.addEventListener('click', () => {
    if (hoveredBookMesh && hoveredBookMesh.userData && hoveredBookMesh.userData.buku) {
      bukaFokusBukuLorong(hoveredBookMesh.userData.buku, hoveredBookMesh.userData.lokasiRak);
    }
  });

  window.addEventListener('resize', () => {
    if (!container || !renderer3D || !camera3D) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera3D.aspect = w / h;
    camera3D.updateProjectionMatrix();
    renderer3D.setSize(w, h);
  });

  is3DInitialized = true;
  animasiLoopLorong3D();
}

function buatTeksturLantaiUbin() {
  const cvs = document.createElement('canvas');
  cvs.width = 256;
  cvs.height = 256;
  const ctx = cvs.getContext('2d');

  ctx.fillStyle = '#111114';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#1c1c21';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 28);
  return tex;
}

function buatTeksturSampulBuku3D(buku, indexWarna = 0) {
  const cvs = document.createElement('canvas');
  cvs.width = 256;
  cvs.height = 384;
  const ctx = cvs.getContext('2d');

  const palet = [
    ['#18181b', '#27272a', '#d4af37'],
    ['#141e26', '#1f2e3a', '#e2c15b'],
    ['#1b1918', '#2c2623', '#f59e0b'],
    ['#171717', '#262626', '#f4f4f5'],
    ['#141b18', '#1f2b26', '#d4af37']
  ];
  const tema = palet[indexWarna % palet.length];

  const grad = ctx.createLinearGradient(0, 0, 256, 384);
  grad.addColorStop(0, tema[0]);
  grad.addColorStop(1, tema[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = tema[2];
  ctx.fillRect(0, 0, 256, 10);

  ctx.fillStyle = 'rgba(212, 175, 55, 0.16)';
  ctx.fillRect(18, 28, 160, 26);
  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(buku.kategori.toUpperCase(), 26, 45);

  ctx.fillStyle = buku.status === 'Tersedia' ? '#34d399' : '#f87171';
  ctx.beginPath();
  ctx.arc(228, 41, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f4f4f5';
  ctx.font = 'bold 23px sans-serif';
  const words = buku.judul.split(' ');
  let line = '';
  let y = 98;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > 215 && n > 0) {
      ctx.fillText(line, 18, y);
      line = words[n] + ' ';
      y += 30;
      if (y > 250) break;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, 18, y);

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 305, 256, 79);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Oleh: ${buku.penulis.substring(0, 22)}`, 18, 334);

  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`${buku.kode} • SMARTLIB`, 18, 360);

  return new THREE.CanvasTexture(cvs);
}

function renderKatalog(data) {
  renderShowcaseBuku(data);
  renderTabelKelolaBuku(data);

  const counterEl = document.getElementById('counterBuku3D');
  if (!is3DInitialized) inisialisasiLorongThreeJS();
  if (!aisleGroup) return;

  while (aisleGroup.children.length > 0) {
    aisleGroup.remove(aisleGroup.children[0]);
  }
  booksMeshes = [];
  hoveredBookMesh = null;

  if (!data || data.length === 0) {
    if (counterEl) counterEl.textContent = '0 Buku di Lorong';
    return;
  }

  if (counterEl) {
    counterEl.textContent = `${data.length} Buku Tersusun ${modeOfflineLokal ? '(Mode Lokal)' : '(Live MySQL)'}`;
  }

  const jumlahSegmen = Math.max(4, Math.ceil(data.length / 8) + 2);
  const panjangLorong = jumlahSegmen * 4.2;
  minCamZ = -(panjangLorong - 10);
  maxCamZ = 6.5;
  targetCamZ = 6.5;
  currentCamZ = 6.5;
  perbaruiSliderDariKamera();

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, panjangLorong + 16),
    new THREE.MeshStandardMaterial({ map: buatTeksturLantaiUbin(), roughness: 0.35, metalness: 0.25 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -panjangLorong / 2 + 4);
  aisleGroup.add(floorMesh);

  const ceilMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, panjangLorong + 16),
    new THREE.MeshBasicMaterial({ color: 0x0f0f12 })
  );
  ceilMesh.rotation.x = Math.PI / 2;
  ceilMesh.position.set(0, 4.3, -panjangLorong / 2 + 4);
  aisleGroup.add(ceilMesh);

  const lampGeo = new THREE.BoxGeometry(1.1, 0.06, 2.0);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

  for (let i = 0; i < jumlahSegmen; i++) {
    const zPos = 3 - i * 4.2;
    const lampMesh = new THREE.Mesh(lampGeo, lampMat);
    lampMesh.position.set(0, 4.25, zPos);
    aisleGroup.add(lampMesh);

    const pointLight = new THREE.PointLight(0xfde68a, 0.6, 9);
    pointLight.position.set(0, 3.7, zPos);
    aisleGroup.add(pointLight);
  }

  const rackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.35 });
  const headerGoldMat = new THREE.MeshBasicMaterial({ color: 0xd4af37 });
  const shelfYLevels = [0.65, 1.55, 2.45, 3.30];

  for (let s = 0; s < jumlahSegmen; s++) {
    const zCenter = 2.0 - s * 4.2;
    [-1, 1].forEach((side) => {
      const xWall = side * 2.85;
      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 4.0, 4.1), rackMat);
      backPanel.position.set(xWall, 2.0, zCenter);
      aisleGroup.add(backPanel);

      const topBanner = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 4.1), headerGoldMat);
      topBanner.position.set(xWall - side * 0.1, 3.9, zCenter);
      aisleGroup.add(topBanner);

      shelfYLevels.forEach((yShelf) => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 4.1), rackMat);
        board.position.set(xWall - side * 0.28, yShelf, zCenter);
        aisleGroup.add(board);
      });
    });
  }

  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.7 });
  const spineMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4 });

  const tampilanRakList = [];
  const targetSlotMinimal = Math.max(data.length, 32);
  for (let i = 0; i < targetSlotMinimal; i++) {
    tampilanRakList.push(data[i % data.length]);
  }

  tampilanRakList.forEach((buku, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const slotInSide = Math.floor(idx / 2);
    const shelfRow = slotInSide % 4;
    const colAlongZ = Math.floor(slotInSide / 4);

    const xPos = side * 2.52;
    const yPos = shelfYLevels[shelfRow] + 0.40;
    const zPos = 3.5 - colAlongZ * 0.92;

    const frontMat = new THREE.MeshStandardMaterial({ map: buatTeksturSampulBuku3D(buku, idx), roughness: 0.35 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x111114 });

    const materials = [
      side === -1 ? frontMat : pageMat,
      side === 1 ? frontMat : pageMat,
      pageMat,
      pageMat,
      spineMat,
      backMat
    ];

    const bookMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.72, 0.52), materials);
    bookMesh.position.set(xPos, yPos, zPos);
    bookMesh.rotation.y = side === -1 ? 0.48 : -0.48;

    bookMesh.userData = {
      buku,
      baseX: xPos,
      baseY: yPos,
      baseRotY: bookMesh.rotation.y,
      side,
      lokasiRak: `${side === -1 ? 'Rak Kiri' : 'Rak Kanan'} • Tingkat ${shelfRow + 1} (Baris ${colAlongZ + 1})`
    };

    aisleGroup.add(bookMesh);
    booksMeshes.push(bookMesh);
  });
}

function animasiLoopLorong3D() {
  requestAnimationFrame(animasiLoopLorong3D);
  if (!renderer3D || !scene3D || !camera3D) return;

  currentCamZ += (targetCamZ - currentCamZ) * 0.08;
  camera3D.position.z = currentCamZ;
  camera3D.lookAt(targetLookX, 1.85, currentCamZ - 8);

  const overlay = document.getElementById('aisleFocusOverlay');
  const isOverlayClosed = !overlay || !overlay.classList.contains('active');

  if (isOverlayClosed && booksMeshes.length > 0) {
    raycaster3D.setFromCamera(mouse3D, camera3D);
    const intersects = raycaster3D.intersectObjects(booksMeshes);
    const hud = document.getElementById('hoverBookHUD');
    const canvas = document.getElementById('library3DCanvas');

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      hoveredBookMesh = hit;
      if (canvas) canvas.style.cursor = 'pointer';
      if (hud) {
        const b = hit.userData.buku;
        hud.style.display = 'block';
        hud.innerHTML = `<strong>${b.judul}</strong><span>${b.kode} &bull; ${b.status}</span><br><small style="color:#a1a1aa;">Klik untuk menarik buku</small>`;
      }
    } else {
      hoveredBookMesh = null;
      if (canvas) canvas.style.cursor = 'grab';
      if (hud) hud.style.display = 'none';
    }
  }

  booksMeshes.forEach((mesh) => {
    const isHovered = mesh === hoveredBookMesh;
    const targetX = mesh.userData.baseX - (isHovered ? mesh.userData.side * 0.38 : 0);
    const targetScale = isHovered ? 1.2 : 1.0;
    const targetRotY = isHovered ? (mesh.userData.side === -1 ? 1.2 : -1.2) : mesh.userData.baseRotY;

    mesh.position.x += (targetX - mesh.position.x) * 0.14;
    mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
    mesh.rotation.y += (targetRotY - mesh.rotation.y) * 0.14;
  });

  renderer3D.render(scene3D, camera3D);
}

function gerakKameraLorong(deltaZ) {
  targetCamZ = Math.max(minCamZ, Math.min(maxCamZ, targetCamZ - deltaZ));
  perbaruiSliderDariKamera();
}

function aturPosisiDariSlider(val) {
  targetCamZ = maxCamZ - (Number(val) / 100) * (maxCamZ - minCamZ);
}

function perbaruiSliderDariKamera() {
  const slider = document.getElementById('aisleDepthSlider');
  if (!slider || maxCamZ === minCamZ) return;
  slider.value = Math.round(((maxCamZ - targetCamZ) / (maxCamZ - minCamZ)) * 100);
}

function bukaFokusBukuLorong(buku, lokasiRak) {
  const overlay = document.getElementById('aisleFocusOverlay');
  if (!overlay) return;

  document.getElementById('focusCatBadge').textContent = buku.kategori;
  document.getElementById('focusTitleCover').textContent = buku.judul;
  document.getElementById('focusAuthorCover').textContent = `Oleh: ${buku.penulis}`;

  const statusBadge = document.getElementById('focusStatusBadge');
  statusBadge.textContent = buku.status;
  statusBadge.className = `shelf-badge ${buku.status === 'Tersedia' ? 'badge-tersedia' : 'badge-dipinjam'}`;

  document.getElementById('focusBookTitle').textContent = buku.judul;
  document.getElementById('focusBookCode').textContent = buku.kode;
  document.getElementById('focusBookAuthor').textContent = buku.penulis;
  document.getElementById('focusBookCategory').textContent = buku.kategori;
  document.getElementById('focusBookLocation').textContent = lokasiRak || 'Lorong Utama';

  document.getElementById('btnFocusShow3D').onclick = () => tampilkanDetail(buku.kode);
  document.getElementById('btnFocusStatus').onclick = () => { tutupFokusLorong(); UbahStatusBuku(buku.kode); };
  document.getElementById('btnFocusHapus').onclick = () => { tutupFokusLorong(); hapusBuku(buku.kode); };

  overlay.classList.add('active');
}

function tutupFokusLorong() {
  const overlay = document.getElementById('aisleFocusOverlay');
  if (overlay) overlay.classList.remove('active');
}

function renderPagination(totalPages, currentPage) {
  const container = document.getElementById('paginationContainer');
  if (!container) return;
  container.innerHTML = '';
  if (totalPages <= 1) return;

  const btnPrev = document.createElement('button');
  btnPrev.className = 'btn-page';
  btnPrev.innerHTML = '&laquo; Sebelumnya';
  btnPrev.disabled = currentPage === 1;
  btnPrev.onclick = () => { tutupFokusLorong(); ambilDataAPI(currentPage - 1); };
  container.appendChild(btnPrev);

  for (let i = 1; i <= totalPages; i++) {
    const btnNum = document.createElement('button');
    btnNum.className = `btn-page ${i === currentPage ? 'active' : ''}`;
    btnNum.textContent = `Lorong ${i}`;
    btnNum.onclick = () => { tutupFokusLorong(); ambilDataAPI(i); };
    container.appendChild(btnNum);
  }

  const btnNext = document.createElement('button');
  btnNext.className = 'btn-page';
  btnNext.innerHTML = 'Berikutnya &raquo;';
  btnNext.disabled = currentPage === totalPages;
  btnNext.onclick = () => { tutupFokusLorong(); ambilDataAPI(currentPage + 1); };
  container.appendChild(btnNext);
}

// ==========================================
// 3. MODAL 3D SHOW BUKU & DAFTAR ISI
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
  const glow = document.getElementById('modalGlow');
  if (!scene || !book3D || !glow) return;

  currentRotX = -15;
  currentRotY = -25;
  book3D.style.transform = `rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;

  scene.onmousedown = (e) => {
    if (e.target.closest('.btn-close-modal')) return;
    isDragging = true;
    startMouseX = e.clientX;
    startMouseY = e.clientY;
    book3D.style.transition = 'none';
  };

  window.onmousemove = (e) => {
    if (!isDragging) return;
    currentRotY += (e.clientX - startMouseX) * 0.6;
    currentRotX -= (e.clientY - startMouseY) * 0.6;
    book3D.style.transform = `rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;
    startMouseX = e.clientX;
    startMouseY = e.clientY;
  };

  window.onmouseup = () => {
    isDragging = false;
    book3D.style.transition = 'transform 0.1s linear';
  };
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
        tutupFokusLorong();
        await ambilDataAPI(halamanSaatIni);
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
  tutupFokusLorong();
  await ambilDataAPI(1);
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
        ambilDataAPI(halamanSaatIni); ambilDataPeminjaman(); ambilDataAnggota();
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
  ambilDataAPI(halamanSaatIni); ambilDataPeminjaman(); ambilDataAnggota();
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
      if (res.ok) { tutupModalPengembalian(); ambilDataPeminjaman(); ambilDataAPI(halamanSaatIni); ambilDataAnggota(); return; }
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
  simpanStorageLokal(); tutupModalPengembalian(); ambilDataPeminjaman(); ambilDataAPI(halamanSaatIni); ambilDataAnggota();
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
      if (res.ok) { tutupModalHapus(); ambilDataAPI(halamanSaatIni); return; }
    } catch (err) { modeOfflineLokal = true; }
  }
  muatStorageLokal();
  dataBukuLokal = dataBukuLokal.filter(b => b.kode.toUpperCase() !== kodeBukuDihapus.toUpperCase());
  simpanStorageLokal(); tutupModalHapus(); ambilDataAPI(halamanSaatIni);
}

// ==========================================
// 6. SEARCH, FILTER, TAB & ANGGOTA
// ==========================================
function tanganiAutoSuggest() {
  clearTimeout(debounceTimer);
  const keyword = document.getElementById('inputCari').value.trim().toLowerCase();
  const suggestBox = document.getElementById('suggestBox');

  debounceTimer = setTimeout(async () => {
    tutupFokusLorong();
    await ambilDataAPI(1);
    suggestBox.innerHTML = '';
    if (!keyword) { suggestBox.style.display = 'none'; return; }
    const hasilSaran = dataBukuLokal.filter(b => b.judul.toLowerCase().includes(keyword) || b.penulis.toLowerCase().includes(keyword));
    if (hasilSaran.length > 0) {
      suggestBox.style.display = 'block';
      hasilSaran.forEach(buku => {
        const li = document.createElement('li');
        li.textContent = `${buku.judul} (${buku.penulis})`;
        li.onclick = () => { document.getElementById('inputCari').value = buku.judul; suggestBox.style.display = 'none'; ambilDataAPI(1); };
        suggestBox.appendChild(li);
      });
    } else { suggestBox.style.display = 'none'; }
  }, 250);
}

function filterBuku() { tutupFokusLorong(); ambilDataAPI(1); }

function bukaTab(event, idSection) {
  event.preventDefault();
  document.querySelectorAll('.tab-content').forEach(tab => tab.style.display = 'none');
  document.querySelectorAll('.navbar nav a').forEach(nav => nav.classList.remove('active'));
  document.getElementById(idSection).style.display = 'block';
  event.currentTarget.classList.add('active');
  if (idSection === 'sectionPeminjaman') ambilDataPeminjaman();
  else if (idSection === 'sectionAnggota') ambilDataAnggota();
  else if (idSection === 'sectionKelola') renderTabelKelolaBuku(dataBukuLokal);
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

// ==========================================
// 7. WEBSOCKET & MICRO-INTERACTIONS
// ==========================================
function inisialisasiWebSocket() {
  try {
    const socket = new WebSocket('ws://localhost:8080');
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.tipe === 'INFO') return;
      ambilDataAPI(halamanSaatIni); ambilDataPeminjaman(); ambilDataAnggota();
    };
  } catch (e) {}
}

function inisialisasiMicroInteractions() {
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 30);
  });

  document.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
  });

  document.querySelectorAll('.magnetic').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.18}px, ${y * 0.18}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0px, 0px)';
    });
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    tutupFokusLorong();
    const book3D = document.getElementById('modalBook3D');
    if (book3D) book3D.classList.remove('is-open');
    isDragging = false;
  } else if (e.key === 'ArrowUp' && !document.querySelector('.modal-overlay.active')) {
    gerakKameraLorong(2.5);
  } else if (e.key === 'ArrowDown' && !document.querySelector('.modal-overlay.active')) {
    gerakKameraLorong(-2.5);
  }
});

document.addEventListener('DOMContentLoaded', () => {
  inisialisasiMicroInteractions();
  inisialisasiLorongThreeJS();
  ambilDataAPI(1);
  ambilDataAnggota();
  inisialisasiWebSocket();

  const inputNimPinjam = document.getElementById('nimPeminjam');
  if (inputNimPinjam) {
    inputNimPinjam.addEventListener('input', () => {
      const cocok = dataAnggotaLokal.find(a => a.nim === inputNimPinjam.value.trim());
      if (cocok) document.getElementById('namaPeminjam').value = cocok.nama;
    });
  }
});