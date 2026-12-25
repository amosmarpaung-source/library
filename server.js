const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = 8080;

app.use(cors());
app.use(express.json());

// Konfigurasi View Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==========================================
// 1. KONEKSI DATABASE MYSQL (XAMPP)
// ==========================================
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'smartlib_kampus',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

pool.getConnection()
  .then(conn => {
    console.log('✅ Berhasil terhubung ke database MySQL (smartlib_kampus)');
    conn.release();
  })
  .catch(err => {
    console.error('❌ Gagal terhubung ke MySQL:', err.message);
  });

// ==========================================
// 2. WEBSOCKET REAL-TIME BROADCAST
// ==========================================
function broadcastRealtime(tipe, pesan) {
  const payload = JSON.stringify({
    tipe,
    pesan,
    waktu: new Date().toLocaleTimeString('id-ID')
  });
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

wss.on('connection', (ws) => {
  console.log('🔌 Klien WebSocket terhubung');
  ws.send(JSON.stringify({ tipe: 'INFO', pesan: 'Terhubung ke saluran real-time SmartLib Kampus' }));
});

// ==========================================
// 3. HALAMAN DINAMIS VIEW ENGINE (EJS)
// ==========================================
app.get('/ringkasan', async (req, res) => {
  try {
    const [[bukuStat]] = await pool.query(`
      SELECT 
        COUNT(*) AS totalBuku,
        SUM(CASE WHEN status = 'Tersedia' THEN 1 ELSE 0 END) AS bukuTersedia,
        SUM(CASE WHEN status = 'Dipinjam' THEN 1 ELSE 0 END) AS bukuDipinjam
      FROM buku
    `);
    const [[anggotaStat]] = await pool.query('SELECT COUNT(*) AS totalAnggota FROM anggota');
    const [transaksiTerbaru] = await pool.query(`
      SELECT p.id, b.judul AS judulBuku, p.nama, p.nim, DATE_FORMAT(p.tanggal_pinjam, '%Y-%m-%d') AS tanggalPinjam, p.status
      FROM peminjaman p
      JOIN buku b ON p.kode_buku = b.kode
      ORDER BY p.id DESC LIMIT 5
    `);

    res.render('ringkasan', {
      waktuServer: new Date().toLocaleString('id-ID'),
      statistik: {
        totalBuku: bukuStat.totalBuku || 0,
        bukuTersedia: bukuStat.bukuTersedia || 0,
        bukuDipinjam: bukuStat.bukuDipinjam || 0,
        totalAnggota: anggotaStat.totalAnggota || 0
      },
      transaksiTerbaru
    });
  } catch (error) {
    console.error('Error render EJS /ringkasan:', error);
    res.status(500).send('Gagal memuat halaman ringkasan server.');
  }
});

// ==========================================
// 4. ENDPOINT REST API BUKU (CRUD LENGKAP)
// ==========================================

// GET: Semua buku
app.get('/api/buku', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6;
    const kategori = req.query.kategori || 'semua';
    const search = req.query.search ? req.query.search.trim() : '';
    const offset = (page - 1) * limit;

    let conditions = [];
    let params = [];

    if (kategori !== 'semua') {
      conditions.push('kategori = ?');
      params.push(kategori);
    }

    if (search) {
      conditions.push('(judul LIKE ? OR penulis LIKE ? OR kode LIKE ?)');
      const keyword = `%${search}%`;
      params.push(keyword, keyword, keyword);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM buku ${whereClause}`, params);
    const totalItems = countRows[0].total;
    const totalPages = Math.ceil(totalItems / limit);

    const [rows] = await pool.query(
      `SELECT * FROM buku ${whereClause} ORDER BY kode ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({ totalItems, totalPages, currentPage: page, data: rows });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan pada server database' });
  }
});

// GET: Detail satu buku berdasarkan kode
app.get('/api/buku/:kode', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM buku WHERE kode = ?', [req.params.kode.toUpperCase()]);
    if (rows.length === 0) return res.status(404).json({ message: 'Buku tidak ditemukan' });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil detail buku' });
  }
});

// POST: Tambah buku baru
app.post('/api/buku', async (req, res) => {
  try {
    const { kode, judul, penulis, kategori, daftar_isi } = req.body;
    if (!kode || !judul || !penulis || !kategori) {
      return res.status(400).json({ message: 'Semua kolom wajib diisi!' });
    }

    const kodeUpper = kode.trim().toUpperCase();
    const [existing] = await pool.query('SELECT kode FROM buku WHERE kode = ?', [kodeUpper]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Kode buku sudah digunakan!' });
    }

    const defaultGambar = 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=400&q=80';
    const isiTersimpan = daftar_isi && daftar_isi.trim() !== '' ? daftar_isi.trim() : null;

    await pool.query(
      'INSERT INTO buku (kode, judul, penulis, kategori, status, gambar, daftar_isi) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [kodeUpper, judul.trim(), penulis.trim(), kategori, 'Tersedia', defaultGambar, isiTersimpan]
    );

    broadcastRealtime('BUKU_BARU', `Buku baru ditambahkan: "${judul.trim()}" (${kodeUpper})`);
    res.status(201).json({ message: 'Buku berhasil ditambahkan' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menyimpan buku ke database' });
  }
});

// PUT: Perbarui data buku
app.put('/api/buku/:kode', async (req, res) => {
  try {
    const kodeUpper = req.params.kode.toUpperCase();
    const { judul, penulis, kategori, daftar_isi } = req.body;
    const [result] = await pool.query(
      'UPDATE buku SET judul = COALESCE(?, judul), penulis = COALESCE(?, penulis), kategori = COALESCE(?, kategori), daftar_isi = COALESCE(?, daftar_isi) WHERE kode = ?',
      [judul, penulis, kategori, daftar_isi, kodeUpper]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Buku tidak ditemukan' });

    broadcastRealtime('BUKU_UPDATE', `Data buku ${kodeUpper} diperbarui.`);
    res.json({ success: true, message: 'Data buku berhasil diperbarui' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui data buku' });
  }
});

// DELETE: Hapus buku
app.delete('/api/buku/:kode', async (req, res) => {
  try {
    const kodeUpper = req.params.kode.toUpperCase();
    const [rows] = await pool.query('SELECT status, judul FROM buku WHERE kode = ?', [kodeUpper]);
    if (rows.length === 0) return res.status(404).json({ message: 'Buku tidak ditemukan' });
    if (rows[0].status === 'Dipinjam') {
      return res.status(400).json({ message: 'Buku tidak dapat dihapus karena sedang dipinjam!' });
    }

    await pool.query('DELETE FROM buku WHERE kode = ?', [kodeUpper]);
    broadcastRealtime('BUKU_HAPUS', `Buku "${rows[0].judul}" (${kodeUpper}) telah dihapus.`);
    res.json({ message: 'Buku berhasil dihapus' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ message: 'Buku memiliki riwayat transaksi sehingga tidak bisa dihapus.' });
    }
    res.status(500).json({ message: 'Gagal menghapus buku' });
  }
});

// ==========================================
// 5. ENDPOINT REST API PEMINJAMAN & ANGGOTA
// ==========================================
app.get('/api/peminjaman', async (req, res) => {
  try {
    const search = req.query.search ? req.query.search.trim() : '';
    let query = `
      SELECT p.id, p.kode_buku AS kodeBuku, b.judul AS judulBuku, p.nim, p.nama,
             DATE_FORMAT(p.tanggal_pinjam, '%Y-%m-%d') AS tanggalPinjam, p.status
      FROM peminjaman p JOIN buku b ON p.kode_buku = b.kode
    `;
    let params = [];
    if (search) {
      query += ' WHERE p.nim LIKE ? OR p.nama LIKE ? OR b.judul LIKE ? OR p.kode_buku LIKE ?';
      const keyword = `%${search}%`;
      params.push(keyword, keyword, keyword, keyword);
    }
    query += ' ORDER BY p.id DESC';
    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data peminjaman' });
  }
});

app.post('/api/peminjaman', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { kodeBuku, nim, nama } = req.body;
    if (!kodeBuku || !nim || !nama) return res.status(400).json({ message: 'Data peminjaman tidak lengkap!' });

    await connection.beginTransaction();
    const [bukuRows] = await connection.query('SELECT kode, judul, status FROM buku WHERE kode = ? FOR UPDATE', [kodeBuku.toUpperCase()]);
    if (bukuRows.length === 0) { await connection.rollback(); return res.status(404).json({ message: 'Buku tidak ditemukan' }); }
    if (bukuRows[0].status === 'Dipinjam') { await connection.rollback(); return res.status(400).json({ message: 'Buku sedang dipinjam!' }); }

    const [lastTrx] = await connection.query('SELECT id FROM peminjaman ORDER BY id DESC LIMIT 1');
    let nextNum = lastTrx.length > 0 ? (parseInt(lastTrx[0].id.replace('TRX-', ''), 10) || 0) + 1 : 1;
    const idBaru = `TRX-${String(nextNum).padStart(3, '0')}`;
    const tanggalPinjam = new Date().toISOString().split('T')[0];

    await connection.query(
      'INSERT INTO peminjaman (id, kode_buku, nim, nama, tanggal_pinjam, status) VALUES (?, ?, ?, ?, ?, ?)',
      [idBaru, bukuRows[0].kode, nim.trim(), nama.trim(), tanggalPinjam, 'Aktif']
    );
    await connection.query('UPDATE buku SET status = ? WHERE kode = ?', ['Dipinjam', bukuRows[0].kode]);
    await connection.commit();

    broadcastRealtime('PINJAM_BARU', `Buku "${bukuRows[0].judul}" dipinjam oleh ${nama.trim()}`);
    res.status(201).json({ success: true, message: 'Transaksi berhasil dicatat' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: 'Gagal mencatat transaksi peminjaman' });
  } finally {
    connection.release();
  }
});

app.put('/api/peminjaman/kembali/:id', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [trxRows] = await connection.query('SELECT id, kode_buku, status FROM peminjaman WHERE id = ? FOR UPDATE', [req.params.id]);
    if (trxRows.length === 0) { await connection.rollback(); return res.status(404).json({ message: 'Transaksi tidak ditemukan' }); }
    if (trxRows[0].status === 'Selesai') { await connection.rollback(); return res.status(400).json({ message: 'Sudah dikembalikan.' }); }

    const tanggalKembali = new Date().toISOString().split('T')[0];
    await connection.query('UPDATE peminjaman SET status = ?, tanggal_kembali = ? WHERE id = ?', ['Selesai', tanggalKembali, req.params.id]);
    await connection.query('UPDATE buku SET status = ? WHERE kode = ?', ['Tersedia', trxRows[0].kode_buku]);
    await connection.commit();

    broadcastRealtime('KEMBALI_BUKU', `Buku (${trxRows[0].kode_buku}) telah dikembalikan dan tersedia kembali.`);
    res.json({ success: true, message: 'Buku berhasil dikembalikan' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: 'Gagal memproses pengembalian buku' });
  } finally {
    connection.release();
  }
});

app.get('/api/anggota', async (req, res) => {
  try {
    const search = req.query.search ? req.query.search.trim() : '';
    let query = `
      SELECT a.nim, a.nama, a.prodi, a.angkatan, a.status, COUNT(p.id) AS pinjamanAktif
      FROM anggota a LEFT JOIN peminjaman p ON a.nim = p.nim AND p.status = 'Aktif'
    `;
    let params = [];
    if (search) {
      query += ' WHERE a.nim LIKE ? OR a.nama LIKE ? OR a.prodi LIKE ?';
      const keyword = `%${search}%`;
      params.push(keyword, keyword, keyword);
    }
    query += ' GROUP BY a.nim, a.nama, a.prodi, a.angkatan, a.status ORDER BY a.nim ASC';
    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data anggota' });
  }
});

app.post('/api/anggota', async (req, res) => {
  try {
    const { nim, nama, prodi, angkatan } = req.body;
    if (!nim || !nama || !prodi || !angkatan) return res.status(400).json({ message: 'Semua kolom wajib diisi!' });
    const [existing] = await pool.query('SELECT nim FROM anggota WHERE nim = ?', [nim.trim()]);
    if (existing.length > 0) return res.status(400).json({ message: 'NIM sudah terdaftar!' });

    await pool.query('INSERT INTO anggota (nim, nama, prodi, angkatan, status) VALUES (?, ?, ?, ?, ?)', [nim.trim(), nama.trim(), prodi, angkatan.trim(), 'Aktif']);
    broadcastRealtime('ANGGOTA_BARU', `Anggota baru terdaftar: ${nama.trim()} (${nim.trim()})`);
    res.status(201).json({ success: true, message: 'Anggota berhasil didaftarkan' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambahkan anggota' });
  }
});

app.delete('/api/anggota/:nim', async (req, res) => {
  try {
    const [aktif] = await pool.query('SELECT id FROM peminjaman WHERE nim = ? AND status = "Aktif"', [req.params.nim]);
    if (aktif.length > 0) return res.status(400).json({ message: 'Anggota masih memiliki pinjaman aktif!' });

    const [result] = await pool.query('DELETE FROM anggota WHERE nim = ?', [req.params.nim]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Data anggota tidak ditemukan' });
    res.json({ success: true, message: 'Data anggota berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus data anggota' });
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Server SmartLib (REST API + WebSocket + EJS) berjalan di http://localhost:${PORT}`);
});