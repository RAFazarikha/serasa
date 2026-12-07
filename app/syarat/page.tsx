import type { Metadata } from "next";
import { Contact, LegalPage, LegalSection } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Syarat Layanan",
  description: `Aturan memakai ${site.name}.`,
};

export default function Syarat() {
  return (
    <LegalPage title="Syarat Layanan">
      <p>
        Dengan memakai {site.name} ({site.displayHost}), kamu setuju dengan syarat berikut. Kalau tidak setuju, mohon jangan
        memakai layanan ini.
      </p>

      <LegalSection title="Tentang layanan">
        <p>
          {site.name} membuat pertanyaan obrolan untuk dipakai bersama pasangan, gebetan, teman, atau keluarga, dan menyediakan
          room bersama. Layanan diberikan apa adanya, gratis, dan bisa berubah atau berhenti sewaktu-waktu.
        </p>
      </LegalSection>

      <LegalSection title="Pertanyaan dari AI">
        <p>
          Pertanyaan dibuat otomatis oleh AI dan bank pertanyaan. Hasilnya bisa tidak tepat atau kurang pas untuk situasimu.
          Gunakan seperlunya, dan hormati kenyamanan lawan bicaramu. {site.name} bukan layanan konseling, terapi, atau nasihat
          profesional.
        </p>
      </LegalSection>

      <LegalSection title="Aturan pemakaian">
        <p>Kamu setuju untuk tidak:</p>
        <ul>
          <li>memasukkan konten yang melanggar hukum, mengandung kekerasan, pelecehan, kebencian, atau konten seksual eksplisit;</li>
          <li>mengisi data pribadi orang lain tanpa izin, atau data sensitif milikmu sendiri, di kolom konteks, nama, atau jawaban;</li>
          <li>mengganggu layanan: spam, otomatisasi berlebihan, menebak kode room, atau melewati pembatas dan filter keamanan;</li>
          <li>meniru orang lain atau memakai layanan untuk menipu.</li>
        </ul>
        <p>
          Kami berhak membatasi akses atau menghapus akun dan room yang melanggar aturan ini. Teks yang kamu kirim disaring
          secara otomatis dan bisa ditolak.
        </p>
      </LegalSection>

      <LegalSection title="Akun dan room">
        <p>
          Kamu bertanggung jawab atas akses ke emailmu dan atas apa yang kamu lakukan di room. Kode room adalah satu-satunya
          &quot;kunci&quot; room, jadi bagikan hanya kepada orang yang kamu percaya. Room bersifat sementara dan akan dihapus.
        </p>
      </LegalSection>

      <LegalSection title="Konten dan hak">
        <p>
          Teks yang kamu masukkan tetap milikmu. Kamu mengizinkan kami memprosesnya seperlunya untuk menjalankan layanan,
          termasuk mengirimnya ke penyedia AI seperti dijelaskan di Kebijakan Privasi. Nama, tampilan, dan kode {site.name}{" "}
          adalah milik pengelola.
        </p>
      </LegalSection>

      <LegalSection title="Batas tanggung jawab">
        <p>
          Sejauh diizinkan hukum, layanan diberikan tanpa jaminan, dan kami tidak bertanggung jawab atas kerugian tidak
          langsung akibat pemakaian atau ketidaktersediaan layanan, termasuk hasil pertanyaan AI.
        </p>
      </LegalSection>

      <LegalSection title="Perubahan syarat">
        <p>
          Syarat ini bisa diperbarui. Versi terbaru dan tanggalnya ada di halaman ini; memakai layanan setelah perubahan
          berarti kamu menerimanya. Syarat ini tunduk pada hukum Republik Indonesia.
        </p>
      </LegalSection>

      <Contact />
    </LegalPage>
  );
}
