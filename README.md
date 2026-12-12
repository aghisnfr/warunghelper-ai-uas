# WarungHelper AI

**WarungHelper AI** adalah aplikasi web statis berbasis AI untuk membantu pencatatan dan rekapitulasi penjualan serta komisi warung jajanan. Aplikasi ini berjalan sebagai halaman statis (`index.html`) tanpa koneksi ke *database* eksternal, terhubung ke *workflow* n8n melalui *webhook*, dan menyimpan riwayat sesi secara lokal di browser menggunakan `localStorage`.

---

## Fitur dan Manfaat

* **Rekap Transaksi Otomatis Berbasis AI**
  * **Fitur:** Menerima catatan penjualan warung jajanan dalam bahasa sehari-hari (jumlah barang, satuan, dan harga) lalu memprosesnya melalui *workflow* n8n dengan model DeepSeek untuk menyusun rincian transaksi, total omzet, dan komisi.
  * **Manfaat:** Mempercepat rekap penjualan harian dan meminimalkan kesalahan hitung dibanding rekap manual.
* **Tampilan Tabel & Format Rapi**
  * **Fitur:** Mengonversi respons Markdown dari AI (tabel, teks tebal, dan kode) menjadi tabel serta *chat bubble* biru-pastel yang terstruktur di halaman web.
  * **Manfaat:** Membuat hasil rekap penjualan dan total omzet lebih mudah dibaca dan diperiksa.
* **Memori Konteks Percakapan per Sesi**
  * **Fitur:** Mengirimkan `sessionId` dari *frontend* ke node **Simple Memory** pada n8n agar AI tetap mengingat konteks percakapan pada sesi yang sedang berlangsung.
  * **Manfaat:** Memungkinkan klarifikasi atau penambahan detail transaksi lanjutan tanpa mengulang seluruh catatan dari awal.
* **Manajemen Sesi, Riwayat & Penghapusan Lokal (`localStorage`)**
  * **Fitur:** Menyimpan riwayat sesi dan transaksi secara lokal di browser tanpa *database* eksternal, dilengkapi tombol **Sesi Baru**, **Lihat** detail riwayat, **Lanjut** sesi lama untuk menambah transaksi berikutnya, serta **Hapus** satuan per sesi, mode **Pilih** (**Pilih Semua** & **Hapus (N)**) untuk menghapus beberapa sesi sekaligus, dan **Hapus Semua**.
  * **Manfaat:** Memudahkan pelacakan catatan lama sekaligus menjaga riwayat tetap rapi dan bersih dari data uji coba atau catatan yang tidak terpakai.
* **Arsitektur Statis Tanpa Database & Aman di Server Lokal**
  * **Fitur:** Berjalan murni sebagai aplikasi *frontend* statis (`index.html`) yang berkomunikasi dengan *webhook* n8n melalui `fetch()` dan dapat dijalankan di server lokal.
  * **Manfaat:** Memenuhi ketentuan tugas tanpa *database* eksternal serta praktis diuji dan didemonstrasikan.

---

## Foto & Video Demo

* **Foto Workflow n8n**: <img width="1439" height="899" alt="UAS-1" src="https://github.com/user-attachments/assets/8efc5f4d-ae9a-4c71-9adb-b9433051f961" />

* **Foto Tampilan Chat & Rekap Tabel**: <img width="1439" height="899" alt="UAS-2" src="https://github.com/user-attachments/assets/99348e46-5645-4b30-88c4-e76bd46edbc2" />
  <img width="1439" height="899" alt="UAS-3" src="https://github.com/user-attachments/assets/bc2ccc26-8d6f-49b2-ac22-47f6124b525a" />

* **Foto Riwayat Transaksi & Fitur Hapus**:
   <img width="314" height="699" alt="UAS-4" src="https://github.com/user-attachments/assets/852b1f4b-fadd-4015-9ff1-54f32640b54b" />

* **Video Demo Aplikasi**:

https://github.com/user-attachments/assets/b0622d55-a7cd-4c62-ad4a-80a09fd1f1f7


