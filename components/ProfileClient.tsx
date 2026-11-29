'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MapPin, Star, Trash2 } from 'lucide-react';

interface Address {
  address_id: number;
  label: string;
  recipient_name: string;
  phone: string;
  address: string;
  is_default: boolean;
}

type Notice = { type: 'ok' | 'error'; text: string } | null;

const inputCls =
  'w-full rounded-xl border border-[#E6E2DC] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]';
const btnPrimary =
  'inline-flex items-center gap-2 rounded-xl bg-[#1E463A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#15332A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A]';

function NoticeBox({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm ${
        notice.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-[#E8F0EC] border-[#1E463A]/15'
      }`}
    >
      {notice.text}
    </p>
  );
}

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export default function ProfileClient() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileNotice, setProfileNotice] = useState<Notice>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwNotice, setPwNotice] = useState<Notice>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrNotice, setAddrNotice] = useState<Notice>(null);

  const loadAddresses = useCallback(async () => {
    const res = await fetch('/api/addresses');
    if (res.ok) setAddresses((await res.json()).addresses);
  }, []);

  useEffect(() => {
    (async () => {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const { user } = await res.json();
        setEmail(user.email);
        setName(user.name);
        setPhone(user.phone);
      }
      await loadAddresses();
      setLoaded(true);
    })();
  }, [loadAddresses]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    const { ok, data } = await send('/api/profile', 'PATCH', { name, phone });
    setProfileNotice({ type: ok ? 'ok' : 'error', text: ok ? 'Profil disimpan.' : data.error || 'Gagal menyimpan.' });
    setSavingProfile(false);
    if (ok) router.refresh();
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    setPwNotice(null);
    const { ok, data } = await send('/api/profile', 'PATCH', { current_password: currentPw, new_password: newPw });
    setPwNotice({ type: ok ? 'ok' : 'error', text: ok ? 'Kata sandi diganti.' : data.error || 'Gagal mengganti kata sandi.' });
    if (ok) {
      setCurrentPw('');
      setNewPw('');
    }
    setSavingPw(false);
  };

  const makeDefault = async (id: number) => {
    const { ok, data } = await send(`/api/addresses/${id}`, 'PATCH');
    if (!ok) setAddrNotice({ type: 'error', text: data.error || 'Gagal mengubah alamat utama.' });
    else setAddrNotice(null);
    await loadAddresses();
  };

  const removeAddress = async (a: Address) => {
    if (!confirm(`Hapus alamat "${a.label}"?`)) return;
    const { ok, data } = await send(`/api/addresses/${a.address_id}`, 'DELETE');
    setAddrNotice(ok ? { type: 'ok', text: `Alamat "${a.label}" dihapus.` } : { type: 'error', text: data.error || 'Gagal menghapus.' });
    await loadAddresses();
  };

  if (!loaded) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" aria-label="Memuat" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold">Profil saya</h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">{email}</p>
      </header>

      <section aria-labelledby="sec-akun" className="bg-white border border-[#E6E2DC] rounded-2xl p-6 space-y-4">
        <h2 id="sec-akun" className="font-serif text-xl font-bold">
          Data akun
        </h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="text-sm font-medium">
              <span className="block mb-1.5">Nama lengkap</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={inputCls} />
            </label>
            <label className="text-sm font-medium">
              <span className="block mb-1.5">Nomor WhatsApp</span>
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </label>
          </div>
          <NoticeBox notice={profileNotice} />
          <button type="submit" disabled={savingProfile} className={btnPrimary}>
            {savingProfile && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Simpan profil
          </button>
        </form>
      </section>

      <section aria-labelledby="sec-alamat" className="bg-white border border-[#E6E2DC] rounded-2xl p-6 space-y-4">
        <div>
          <h2 id="sec-alamat" className="font-serif text-xl font-bold">
            Alamat tersimpan
          </h2>
          <p className="text-sm text-[#1E463A]/70 mt-1">
            Alamat baru disimpan lewat checkout. Alamat utama mengisi formulir pengiriman otomatis.
          </p>
        </div>
        <NoticeBox notice={addrNotice} />
        {addresses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E6E2DC] p-8 text-center">
            <MapPin className="w-8 h-8 text-[#D96B8A] mx-auto mb-2" aria-hidden />
            <p className="font-semibold">Belum ada alamat tersimpan</p>
            <p className="text-sm text-[#1E463A]/70 mt-1">
              Centang &ldquo;Simpan alamat ini ke profil&rdquo; saat checkout berikutnya.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E6E2DC]">
            {addresses.map((a) => (
              <li key={a.address_id} className="py-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {a.label}
                    {a.is_default && (
                      <span className="ml-2 text-xs font-semibold rounded-full bg-[#FCEEF2] text-[#B04161] px-2.5 py-0.5">
                        Utama
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-[#1E463A]/80">
                    {a.recipient_name} · {a.phone}
                  </p>
                  <p className="text-sm text-[#1E463A]/70 break-words">{a.address}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {!a.is_default && (
                    <button
                      type="button"
                      onClick={() => makeDefault(a.address_id)}
                      className="p-2 rounded-lg hover:bg-[#FAF8F5] focus-visible:outline-2 focus-visible:outline-[#D96B8A]"
                      aria-label={`Jadikan ${a.label} alamat utama`}
                      title="Jadikan alamat utama"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAddress(a)}
                    className="p-2 rounded-lg hover:bg-[#FAF8F5] focus-visible:outline-2 focus-visible:outline-[#D96B8A]"
                    aria-label={`Hapus ${a.label}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="sec-sandi" className="bg-white border border-[#E6E2DC] rounded-2xl p-6 space-y-4">
        <h2 id="sec-sandi" className="font-serif text-xl font-bold">
          Ganti kata sandi
        </h2>
        <form onSubmit={savePassword} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="text-sm font-medium">
              <span className="block mb-1.5">Kata sandi saat ini</span>
              <input required type="password" autoComplete="current-password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className={inputCls} />
            </label>
            <label className="text-sm font-medium">
              <span className="block mb-1.5">Kata sandi baru (min. 8 karakter)</span>
              <input required type="password" autoComplete="new-password" minLength={8} value={newPw} onChange={(e) => setNewPw(e.target.value)} className={inputCls} />
            </label>
          </div>
          <NoticeBox notice={pwNotice} />
          <button type="submit" disabled={savingPw} className={btnPrimary}>
            {savingPw && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Ganti kata sandi
          </button>
        </form>
      </section>
    </div>
  );
}
