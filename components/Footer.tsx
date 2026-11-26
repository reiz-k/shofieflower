import { Flower2, MapPin, Phone, Clock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#1E463A] text-[#FAF8F5] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid md:grid-cols-3 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FCEEF2] flex items-center justify-center">
              <Flower2 className="w-5 h-5 text-[#D96B8A]" />
            </div>
            <span className="font-serif text-2xl font-bold">ShofieFlower</span>
          </div>
          <p className="text-sm text-[#C7D9D2] leading-relaxed">
            Studio rangkaian bunga, buket uang custom, papan bunga ucapan, serta
            penyewaan toga dan jas wisuda terpercaya di kawasan UIN Suska Riau.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="font-serif text-lg font-semibold text-[#FCEEF2]">
            Lokasi Studio & Pengambilan
          </h3>
          <div className="flex items-start gap-2.5 text-sm text-[#C7D9D2]">
            <MapPin className="w-5 h-5 text-[#D96B8A] shrink-0 mt-0.5" />
            <span>
              Jalan Buluh Cina Ujung Dekat Portal UIN SUSKA, 50 Meter ke Kiri Jalan
              Tanah No. 50, Kel. Tuah Madani, Kec. Tampan, Kota Pekanbaru, Riau 28291
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-serif text-lg font-semibold text-[#FCEEF2]">
            Jam Operasional & Kontak
          </h3>
          <div className="flex items-center gap-2.5 text-sm text-[#C7D9D2]">
            <Clock className="w-4 h-4 text-[#D96B8A]" />
            <span>Senin – Minggu: 07.30 – 21.00 WIB</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-[#C7D9D2]">
            <Phone className="w-4 h-4 text-[#D96B8A]" />
            <span>WhatsApp Layanan: 0812-7000-2222</span>
          </div>
        </div>
      </div>

      <div className="border-t border-[#2D5E4F] py-5 text-center text-xs text-[#9AB5AC]">
        © {new Date().getFullYear()} ShofieFlower Pekanbaru. Seluruh Hak Cipta Dilindungi.
      </div>
    </footer>
  );
}