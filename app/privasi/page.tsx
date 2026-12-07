import type { Metadata } from "next";
import { Contact, LegalPage, LegalSection } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: `Data apa yang dikumpulkan ${site.name}, untuk apa, dan bagaimana kamu mengendalikannya.`,
};

export default function Privasi() {
  return (
    <LegalPage title="Kebijakan Privasi">
      <p>
        {site.name} ({site.displayHost}) adalah aplikasi pembuat pertanyaan obrolan. Halaman ini menjelaskan data apa yang
        diproses, untuk apa, dan pilihan yang kamu punya. Kami berusaha mengumpulkan sesedikit mungkin.
      </p>

      <LegalSection title="Data yang kami proses">
        <ul>
          <li>
            <strong>Pemakaian tanpa akun.</strong> Kamu bisa membuat pertanyaan tanpa masuk. Pilihan hubungan, kategori, dan
            intensitas dikirim ke server untuk membuat pertanyaan. Favorit disimpan di perangkatmu (penyimpanan lokal browser).
          </li>
          <li>
            <strong>Teks konteks/mood (opsional).</strong> Kalau kamu mengisinya, teks itu dikirim ke penyedia AI (lihat di
            bawah) untuk membuat pertanyaan. Jangan menulis data pribadi atau sensitif di sana.
          </li>
          <li>
            <strong>Akun.</strong> Kalau kamu masuk dengan email, kami menyimpan alamat email. Kalau masuk dengan Google, kami
            menerima email dan identitas dasar akun Google yang kamu izinkan. Setelah masuk, favorit dan riwayat pertanyaanmu
            disimpan di akun agar tersedia di semua perangkat.
          </li>
          <li>
            <strong>Room bersama.</strong> Nama panggilan yang kamu isi, anggota room, pertanyaan yang tampil, dan (di mode
            jodoh) jawabanmu disimpan sementara di room dan terlihat oleh anggota room lain. Room kedaluwarsa dalam 12 jam
            dan dibersihkan secara berkala.
          </li>
          <li>
            <strong>Alamat IP.</strong> Dipakai untuk membatasi penyalahgunaan (rate limit) dan tersimpan sementara di database
            sebagai bagian dari kunci pembatas. Alamat IP juga tercatat di log akses server kami dan di log autentikasi
            Supabase saat kamu masuk.
          </li>
          <li>
            <strong>Cookie dan penyimpanan lokal.</strong> Cookie sesi masuk (Supabase) hanya dipakai agar kamu tetap masuk.
            Penyimpanan lokal browser dipakai untuk favorit dan untuk mengingat keanggotaanmu di room (kode room dan token
            anggota). Fitur offline (PWA) memakai cache browser. Kami tidak memakai cookie iklan atau pelacak.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Untuk apa data dipakai">
        <ul>
          <li>Membuat dan menampilkan pertanyaan, menjalankan room, dan menyimpan favorit serta riwayat akunmu.</li>
          <li>Menjaga layanan tetap aman dan adil (membatasi spam dan penyalahgunaan).</li>
        </ul>
        <p>Kami tidak menjual data pribadi dan tidak memakainya untuk iklan.</p>
      </LegalSection>

      <LegalSection title="Pihak ketiga yang terlibat">
        <ul>
          <li>
            <strong>Supabase</strong>: basis data, autentikasi, dan realtime.
          </li>
          <li>
            <strong>Google</strong>: masuk dengan Google (OAuth) dan Gemini API untuk membuat pertanyaan serta embedding.
          </li>
          <li>
            <strong>Groq</strong>: penyedia AI cadangan untuk membuat pertanyaan.
          </li>
        </ul>
        <p>
          Teks yang dikirim ke penyedia AI hanya berupa pilihan hubungan, kategori, intensitas, dan konteks opsional, tanpa
          email atau identitas akunmu. Pertanyaan yang dibuat tanpa konteks bisa masuk ke bank pertanyaan bersama. Pemrosesan oleh pihak ketiga tunduk
          pada kebijakan mereka masing-masing, termasuk kemungkinan penyimpanan data oleh penyedia AI.
        </p>
      </LegalSection>

      <LegalSection title="Berapa lama disimpan">
        <ul>
          <li>Favorit dan riwayat akun: sampai kamu menghapusnya atau akunmu dihapus.</li>
          <li>Room: kedaluwarsa dalam 12 jam, lalu dibersihkan berkala.</li>
          <li>
            Data rate limit (termasuk IP): dibersihkan berkala, jadi bisa tersimpan beberapa hari sebelum terhapus.
            Dipakai hanya untuk membatasi penyalahgunaan.
          </li>
          <li>Log akses server dan log penyedia (mis. Supabase): mengikuti masa simpan masing-masing.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Pilihan dan hak kamu">
        <ul>
          <li>Hapus riwayat kapan saja dari halaman Riwayat setelah masuk, dan hapus favorit satu per satu.</li>
          <li>
            Keluar dari akun untuk membersihkan favorit lokal dari perangkat. Data room di browser (kode dan token) bisa
            dihapus lewat pengaturan data situs browser.
          </li>
          <li>
            {site.contactEmail
              ? "Minta penghapusan akun dan seluruh datanya, atau salinan datamu, lewat kontak di bagian akhir halaman ini."
              : "Untuk penghapusan akun atau salinan datamu, hubungi pengelola lewat kontak resmi situs ini."}{" "}
            Tanpa akun, hapus data situs dari pengaturan browser.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Keamanan">
        <p>
          Koneksi memakai HTTPS. Kunci rahasia server tidak pernah dikirim ke browser. Meski begitu, tidak ada sistem yang
          sepenuhnya bebas risiko, jadi hindari membagikan informasi sensitif lewat aplikasi ini.
        </p>
      </LegalSection>

      <LegalSection title="Anak-anak">
        <p>Layanan ini tidak ditujukan untuk anak di bawah 13 tahun, dan kami tidak sengaja mengumpulkan datanya.</p>
      </LegalSection>

      <LegalSection title="Perubahan">
        <p>Kalau kebijakan ini berubah, versi terbaru ditampilkan di halaman ini beserta tanggal pembaruannya.</p>
      </LegalSection>

      <Contact />
    </LegalPage>
  );
}
