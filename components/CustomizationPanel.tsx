'use client';

import { Banknote } from 'lucide-react';
import FallbackImage from '@/components/FallbackImage';
import { colorInfo, FLOWER_TYPES, optionInfo } from '@/lib/option-info';
import {
  MAX_MONEY_SHEETS,
  optionImageSrc,
  type CustomResult,
  type CustomRules,
  type CustomSelection,
} from '@/lib/custom-rules';

const rupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

function Chips({
  options,
  value,
  onPick,
  describe,
}: {
  options: Array<string | { value: string; label: string }>;
  value?: string;
  onPick: (v: string) => void;
  describe?: (v: string) => string | undefined;
}) {
  const note = value && describe ? describe(value) : undefined;
  return (
    <>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const opt = typeof o === 'string' ? o : o.value;
        const text = typeof o === 'string' ? o : o.label;
        return (
        <button
          key={opt}
          type="button"
          aria-pressed={value === opt}
          onClick={() => onPick(opt)}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A] ${
            value === opt
              ? 'bg-[#1E463A] text-white border-[#1E463A]'
              : 'bg-[#FAF8F5] text-[#1E463A] border-[#E6E2DC] hover:border-[#1E463A]/40'
          }`}
        >
          {text}
        </button>
        );
      })}
    </div>
    {note && <p className="text-xs text-[#1E463A]/75 mt-2">{note}</p>}
    </>
  );
}

const labelCls = 'block text-sm font-medium text-[#1E463A] mb-2';
const inputCls =
  'w-full rounded-xl border border-[#E6E2DC] bg-white px-3.5 py-2.5 text-sm text-[#1E463A] focus:outline-none focus:border-[#1E463A]';

export default function CustomizationPanel({
  rules,
  selection,
  onChange,
  result,
  showErrors,
  basePrice,
}: {
  basePrice: number;
  rules: CustomRules;
  selection: CustomSelection;
  onChange: (next: CustomSelection) => void;
  result: CustomResult;
  showErrors: boolean;
}) {
  const set = (patch: Partial<CustomSelection>) => onChange({ ...selection, ...patch });
  const denominations = rules.denominations ?? [];

  return (
    <section
      aria-label="Kustomisasi pesanan"
      className="space-y-5 bg-white p-6 rounded-2xl border border-[#E6E2DC] shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Banknote className="w-5 h-5 text-[#D96B8A]" aria-hidden />
          <h2 className="font-semibold text-[#1E463A]">Sesuaikan pesanan</h2>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-[#FCEEF2] text-[#B04161] font-medium">
          Harga dihitung otomatis
        </span>
      </div>

      {rules.flower_types && rules.flower_types.length > 0 && (
        <div>
          <span className={labelCls}>Pilih jenis bunga</span>
          <div role="radiogroup" aria-label="Jenis bunga" className="grid gap-2 sm:grid-cols-2">
            {rules.flower_types.map((label) => {
              const active = selection.flower_type === label;
              const info = FLOWER_TYPES.find((f) => f.label === label)?.description;
              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set({ flower_type: label })}
                  className={`rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A] ${
                    active
                      ? 'bg-[#1E463A] text-white border-[#1E463A]'
                      : 'bg-[#FAF8F5] text-[#1E463A] border-[#E6E2DC] hover:border-[#1E463A]/40'
                  }`}
                >
                  <span className="block text-sm font-semibold">{label}</span>
                  {info && (
                    <span className={`block text-[11px] leading-snug mt-0.5 ${active ? 'text-white/80' : 'text-[#1E463A]/65'}`}>
                      {info}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {rules.package_options && rules.package_options.length > 0 && (
        <div>
          <span className={labelCls}>Pilih paket</span>
          <div
            role="radiogroup"
            aria-label="Pilihan paket"
            className={`grid gap-2 sm:grid-cols-2 ${
              rules.package_options.length > 8 ? 'max-h-96 overflow-y-auto pr-1 -mr-1' : ''
            }`}
          >
            {rules.package_options.map((o) => {
              const active = selection.package_option === o.label;
              return (
                <button
                  key={o.label}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set({ package_option: o.label })}
                  className={`flex items-center gap-3 rounded-xl border p-2 pr-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A] ${
                    active
                      ? 'bg-[#1E463A] text-white border-[#1E463A]'
                      : 'bg-[#FAF8F5] text-[#1E463A] border-[#E6E2DC] hover:border-[#1E463A]/40'
                  }`}
                >
                  <FallbackImage
                    src={optionImageSrc(o)}
                    alt=""
                    loading="lazy"
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium leading-snug">{o.label}</span>
                    {optionInfo(o) && (
                      <span className={`block text-[11px] leading-snug mt-0.5 ${active ? 'text-white/80' : 'text-[#1E463A]/65'}`}>
                        {optionInfo(o)}
                      </span>
                    )}
                    <span className={`block text-xs font-semibold ${active ? 'text-[#F7B2C4]' : 'text-[#B04161]'}`}>
                      {rupiah(basePrice + o.extra_price)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#7D8C87] mt-2">Harga total di bawah berubah otomatis sesuai paket yang dipilih.</p>
        </div>
      )}

      {rules.board_upgrades && rules.board_upgrades.length > 0 && (
        <div>
          <span className={labelCls}>Ukuran papan</span>
          <Chips
            options={rules.board_upgrades.map((o) => o.label)}
            value={selection.board_upgrade}
            onPick={(v) => set({ board_upgrade: v })}
          />
          <p className="text-xs text-[#7D8C87] mt-2">
            {rules.board_upgrades
              .filter((o) => o.extra_price > 0)
              .map((o) => `${o.label}: +${rupiah(o.extra_price)}`)
              .join(' · ')}
          </p>
        </div>
      )}

      {rules.wrapping_colors && rules.wrapping_colors.length > 0 && (
        <div>
          <span className={labelCls}>Warna wrapping</span>
          <Chips
            options={rules.wrapping_colors}
            value={selection.wrapping_color}
            onPick={(v) => set({ wrapping_color: v })}
            describe={colorInfo}
          />
        </div>
      )}

      {rules.fabric_colors && rules.fabric_colors.length > 0 && (
        <div>
          <span className={labelCls}>Warna kain</span>
          <Chips
            options={rules.fabric_colors}
            value={selection.fabric_color}
            onPick={(v) => set({ fabric_color: v })}
            describe={colorInfo}
          />
        </div>
      )}

      {rules.font_colors && rules.font_colors.length > 0 && (
        <div>
          <span className={labelCls}>Warna tulisan bordir</span>
          <Chips
            options={rules.font_colors}
            value={selection.font_color}
            onPick={(v) => set({ font_color: v })}
            describe={colorInfo}
          />
        </div>
      )}

      {rules.extra_options && rules.extra_options.length > 0 && (
        <fieldset>
          <legend className={labelCls}>Layanan tambahan</legend>
          <div className="space-y-2">
            {rules.extra_options.map((opt) => {
              const checked = selection.extra_options?.includes(opt.label) ?? false;
              return (
                <label
                  key={opt.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        set({
                          extra_options: e.target.checked
                            ? [...(selection.extra_options ?? []), opt.label]
                            : (selection.extra_options ?? []).filter((l) => l !== opt.label),
                        })
                      }
                      className="w-4 h-4 accent-[#1E463A]"
                    />
                    {opt.label}
                  </span>
                  <span className="text-[#B04161] font-semibold">+{rupiah(opt.extra_price)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {rules.required_fields && rules.required_fields.length > 0 && (
        <div className="space-y-4">
          {rules.required_fields.map((field) => {
            const empty = !selection.fields?.[field]?.trim();
            return (
              <div key={field}>
                <label className={labelCls} htmlFor={`cf-${field}`}>
                  {field}
                </label>
                <input
                  id={`cf-${field}`}
                  type="text"
                  maxLength={300}
                  value={selection.fields?.[field] ?? ''}
                  onChange={(e) => set({ fields: { ...selection.fields, [field]: e.target.value } })}
                  aria-invalid={showErrors && empty}
                  className={`${inputCls} ${showErrors && empty ? 'border-red-400' : ''}`}
                />
                {showErrors && empty && <p className="text-xs text-red-600 mt-1">{field} wajib diisi.</p>}
              </div>
            );
          })}
        </div>
      )}

      {rules.allow_money_bouquet && denominations.length > 0 && (
        <div className="pt-4 border-t border-[#E6E2DC]">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(selection.money)}
              onChange={(e) =>
                set({ money: e.target.checked ? { denomination: denominations[0], sheets: 10 } : null })
              }
              className="mt-1 w-4 h-4 accent-[#1E463A]"
            />
            <span>
              <span className="font-semibold text-sm text-[#1E463A]">Tambah hiasan uang asli</span>
              <span className="block text-xs text-[#7D8C87] mt-0.5">
                Uang dirangkai dengan plastik pelindung. Nominal uang dan jasa rangkai masuk ke total.
              </span>
            </span>
          </label>

          {selection.money && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E463A] mb-1.5" htmlFor="cf-denom">
                  Pecahan
                </label>
                <select
                  id="cf-denom"
                  value={selection.money.denomination}
                  onChange={(e) =>
                    set({ money: { ...selection.money!, denomination: Number(e.target.value) } })
                  }
                  className={inputCls}
                >
                  {denominations.map((d) => (
                    <option key={d} value={d}>
                      {rupiah(d)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E463A] mb-1.5" htmlFor="cf-sheets">
                  Jumlah lembar (1 sampai {MAX_MONEY_SHEETS})
                </label>
                <input
                  id="cf-sheets"
                  type="number"
                  min={1}
                  max={MAX_MONEY_SHEETS}
                  value={selection.money.sheets}
                  onChange={(e) =>
                    set({
                      money: {
                        ...selection.money!,
                        sheets: Math.max(1, Math.min(MAX_MONEY_SHEETS, Math.floor(Number(e.target.value)) || 1)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {result.lines.length > 0 && (
        <dl className="rounded-xl bg-[#FAF8F5] border border-[#E6E2DC] p-4 text-xs text-[#1E463A]/85 space-y-1.5">
          {result.lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-4">
              <dt>{l.label}</dt>
              <dd className="font-semibold">{rupiah(l.amount)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 pt-1.5 border-t border-[#E6E2DC] text-[#B04161] font-bold">
            <dt>Biaya tambahan</dt>
            <dd>+{rupiah(result.extraCost)}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
