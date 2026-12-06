# Outing Class 2026 - SMA Negeri 1 Pagerbarang

Website statis untuk informasi peserta Outing Class 2026. Dibangun menggunakan HTML, CSS, dan JavaScript murni; tidak memerlukan backend, database, Node.js, atau dependensi eksternal.

## Fitur

- Beranda dan ringkasan jumlah peserta.
- Daftar penghuni 63 kelompok kamar (45 putri, 18 putra).
- Filter kamar menurut jenis kelamin, kelas, dan jumlah penghuni.
- Pencarian terpadu nama siswa, kelas, kelompok kamar, bus, dan nomor kursi.
- Denah visual lima bus dengan 52 nomor kursi per bus.
- Sorotan posisi kursi berdasarkan hasil pencarian.
- Statistik peserta per kelas dan jenis kelamin.
- Mode gelap/terang dan tombol layar penuh.
- Tampilan responsif untuk desktop, tablet, dan ponsel (denah bus dapat digeser mendatar pada layar kecil).
- Tombol cetak melalui fungsi cetak browser.

## Data yang digunakan

- `assets/js/data-kamar.js`: daftar kamar dari dokumen revisi manual terakhir.
- `assets/js/data-bus.js`: daftar kursi dari denah bus final yang disetujui.
- `assets/js/site-meta.js`: statistik peserta.

Validasi saat pembuatan paket:

- 248 siswa unik: 69 putra dan 179 putri.
- 63 kelompok kamar: 45 putri dan 18 putra.
- 5 bus, seluruh nomor kursi 1-52 tersedia.
- Semua 248 siswa pada daftar kamar ditemukan tepat satu kali di denah bus.
- Kelas dan jenis kelamin pada daftar kamar cocok dengan data penempatan bus.
- Alisha Hanifah tercantum; Muhammad Zacky tidak tercantum.
- Pembina pada denah: 7 putri dan 5 putra. Tiga pembina portabel (1 putri dan 2 putra) tidak ditampilkan pada denah.

## Menjalankan secara lokal

Cara paling mudah: buka `index.html` di browser. Semua aset menggunakan jalur relatif dan tidak memerlukan internet.

## Publikasi dengan GitHub Pages

1. Buat repositori GitHub bernama `outing-class-2026`.
2. Unggah seluruh isi folder ini ke root repositori (pastikan `index.html` berada di root, bukan di dalam subfolder tambahan).
3. Buka **Settings → Pages** pada repositori.
4. Pada bagian sumber publikasi, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu simpan.
6. Setelah proses publikasi selesai, buka alamat GitHub Pages yang ditampilkan di halaman Settings → Pages.

Setiap perubahan data dilakukan pada file JavaScript di `assets/js/`, lalu commit/push kembali ke repositori.

## Catatan privasi

Website ini dipilih untuk akses publik. Semua data nama siswa dan penempatan kamar/bus yang disimpan di file JavaScript dapat dilihat dan diunduh oleh siapa pun. Publikasikan hanya setelah memperoleh persetujuan sekolah dan pihak terkait. Jangan menambahkan nomor telepon, alamat, atau data pribadi sensitif.

## Struktur folder

```text
outing-class-2026/
├── index.html
├── README.md
├── .nojekyll
└── assets/
    ├── css/style.css
    ├── img/favicon.svg
    └── js/
        ├── app.js
        ├── data-kamar.js
        ├── data-bus.js
        └── site-meta.js
```
