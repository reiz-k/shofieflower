import { slugify } from '@/lib/slugify';

/**
 * Aturan custom request (UC-04) per produk, dibaca dari kolom products.custom_rules.
 * Modul ini dipakai di browser (untuk kalkulator real-time) DAN di server (untuk
 * menghitung ulang biaya tambahan). Server tidak pernah memercayai extra_cost dari klien.
 */

export interface PricedOption {
  label: string;
  extra_price: number;
  /** Path foto opsi, misalnya "/images/options/round-bucket-b.jpg". Bila kosong dipakai path otomatis dari label. */
  image?: string;
  /** Deskripsi singkat opsi. Bila kosong dipakai deskripsi bawaan dari lib/option-info.ts. */
  description?: string;
}

/** Folder foto opsi paket. Taruh file di public/images/options/<slug-label>.jpg. */
export const OPTION_IMAGE_DIR = '/images/options';

export function optionImageSrc(opt: PricedOption): string {
  return opt.image || `${OPTION_IMAGE_DIR}/${slugify(opt.label)}.jpg`;
}

export interface CustomRules {
  allow_money_bouquet?: boolean;
  denominations?: number[];
  base_crafting_fee?: number;
  crafting_fee_per_10_sheets?: number;
  wrapping_colors?: string[];
  allow_greeting_card?: boolean;
  board_upgrades?: PricedOption[];
  /** Pilihan paket/varian harga (pilih satu). extra_price = selisih dari harga dasar produk. */
  package_options?: PricedOption[];
  /** Jenis bunga yang bisa dipilih (pilih satu). Deskripsinya dari lib/option-info.ts. */
  flower_types?: string[];
  required_fields?: string[];
  fabric_colors?: string[];
  font_colors?: string[];
  extra_options?: PricedOption[];
}

export interface CustomSelection {
  wrapping_color?: string;
  money?: { denomination: number; sheets: number } | null;
  board_upgrade?: string;
  package_option?: string;
  flower_type?: string;
  fabric_color?: string;
  font_color?: string;
  extra_options?: string[];
  fields?: Record<string, string>;
}

export interface CustomLine {
  label: string;
  amount: number;
}

export interface CustomResult {
  extraCost: number;
  lines: CustomLine[];
  note: string | null;
  errors: string[];
}

export const MAX_MONEY_SHEETS = 100;

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

const isNumberArray = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'number' && Number.isFinite(x));

function parseOptions(v: unknown): PricedOption[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: PricedOption[] = [];
  for (const o of v) {
    if (
      o &&
      typeof o === 'object' &&
      typeof (o as PricedOption).label === 'string' &&
      typeof (o as PricedOption).extra_price === 'number'
    ) {
      const image = (o as PricedOption).image;
      const description = (o as PricedOption).description;
      out.push({
        label: (o as PricedOption).label,
        extra_price: Math.max(0, (o as PricedOption).extra_price),
        ...(typeof image === 'string' && image.startsWith('/') ? { image } : {}),
        ...(typeof description === 'string' && description.trim() ? { description: description.trim().slice(0, 160) } : {}),
      });
    }
  }
  return out;
}

export function parseRules(raw: unknown): CustomRules {
  if (!raw || typeof raw !== 'object') return {};
  const r = raw as Record<string, unknown>;
  return {
    allow_money_bouquet: r.allow_money_bouquet === true,
    denominations: isNumberArray(r.denominations) ? r.denominations : undefined,
    base_crafting_fee: typeof r.base_crafting_fee === 'number' ? r.base_crafting_fee : undefined,
    crafting_fee_per_10_sheets:
      typeof r.crafting_fee_per_10_sheets === 'number' ? r.crafting_fee_per_10_sheets : undefined,
    wrapping_colors: isStringArray(r.wrapping_colors) ? r.wrapping_colors : undefined,
    allow_greeting_card: r.allow_greeting_card === true,
    board_upgrades: parseOptions(r.board_upgrades),
    package_options: parseOptions(r.package_options),
    flower_types: isStringArray(r.flower_types) ? r.flower_types : undefined,
    required_fields: isStringArray(r.required_fields) ? r.required_fields : undefined,
    fabric_colors: isStringArray(r.fabric_colors) ? r.fabric_colors : undefined,
    font_colors: isStringArray(r.font_colors) ? r.font_colors : undefined,
    extra_options: parseOptions(r.extra_options),
  };
}

/** Jasa rangkai: biaya dasar + biaya per kelipatan 10 lembar (dibulatkan ke atas). */
export function craftingFee(rules: CustomRules, sheets: number): number {
  const base = rules.base_crafting_fee ?? 50000;
  const per10 = rules.crafting_fee_per_10_sheets ?? 0;
  return base + Math.ceil(Math.max(1, sheets) / 10) * per10;
}

export function hasAnyCustomOption(rules: CustomRules): boolean {
  return Boolean(
    rules.allow_money_bouquet ||
      rules.wrapping_colors?.length ||
      rules.board_upgrades?.length ||
      rules.package_options?.length ||
      rules.flower_types?.length ||
      rules.required_fields?.length ||
      rules.fabric_colors?.length ||
      rules.font_colors?.length ||
      rules.extra_options?.length
  );
}

export function defaultSelection(rules: CustomRules): CustomSelection {
  return {
    wrapping_color: rules.wrapping_colors?.[0],
    money: null,
    board_upgrade: rules.board_upgrades?.[0]?.label,
    package_option: rules.package_options?.[0]?.label,
    flower_type: rules.flower_types?.[0],
    fabric_color: rules.fabric_colors?.[0],
    font_color: rules.font_colors?.[0],
    extra_options: [],
    fields: {},
  };
}

const idr = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

/**
 * Hitung biaya tambahan + susun catatan untuk admin dari pilihan pelanggan.
 * Pilihan yang tidak ada di aturan produk ditolak (errors), bukan diabaikan diam-diam.
 */
export function computeCustom(rules: CustomRules, sel: CustomSelection): CustomResult {
  const lines: CustomLine[] = [];
  const parts: string[] = [];
  const errors: string[] = [];

  if (sel.wrapping_color && rules.wrapping_colors?.length) {
    if (!rules.wrapping_colors.includes(sel.wrapping_color)) errors.push('Warna wrapping tidak valid.');
    else parts.push(`Wrapping: ${sel.wrapping_color}`);
  }

  if (sel.fabric_color && rules.fabric_colors?.length) {
    if (!rules.fabric_colors.includes(sel.fabric_color)) errors.push('Warna kain tidak valid.');
    else parts.push(`Warna kain: ${sel.fabric_color}`);
  }

  if (sel.font_color && rules.font_colors?.length) {
    if (!rules.font_colors.includes(sel.font_color)) errors.push('Warna tulisan tidak valid.');
    else parts.push(`Warna tulisan: ${sel.font_color}`);
  }

  if (rules.flower_types?.length) {
    if (!sel.flower_type || !rules.flower_types.includes(sel.flower_type)) {
      errors.push('Pilih jenis bunga terlebih dahulu.');
    } else {
      parts.push(`Jenis bunga: ${sel.flower_type}`);
    }
  }

  if (rules.package_options?.length) {
    const opt = rules.package_options.find((o) => o.label === sel.package_option);
    if (!opt) errors.push('Pilih salah satu paket terlebih dahulu.');
    else {
      parts.push(`Paket: ${opt.label}`);
      if (opt.extra_price > 0) lines.push({ label: opt.label, amount: opt.extra_price });
    }
  }

  if (sel.board_upgrade && rules.board_upgrades?.length) {
    const opt = rules.board_upgrades.find((o) => o.label === sel.board_upgrade);
    if (!opt) errors.push('Ukuran papan tidak valid.');
    else {
      parts.push(`Ukuran papan: ${opt.label}`);
      if (opt.extra_price > 0) lines.push({ label: opt.label, amount: opt.extra_price });
    }
  }

  for (const label of sel.extra_options ?? []) {
    const opt = rules.extra_options?.find((o) => o.label === label);
    if (!opt) {
      errors.push(`Opsi tambahan "${label}" tidak tersedia.`);
      continue;
    }
    parts.push(`Tambahan: ${opt.label}`);
    if (opt.extra_price > 0) lines.push({ label: opt.label, amount: opt.extra_price });
  }

  if (sel.money) {
    if (!rules.allow_money_bouquet) {
      errors.push('Produk ini tidak mendukung hiasan uang.');
    } else {
      const { denomination, sheets } = sel.money;
      const allowed = rules.denominations ?? [];
      if (!allowed.includes(denomination)) errors.push('Pecahan uang tidak tersedia.');
      else if (!Number.isInteger(sheets) || sheets < 1 || sheets > MAX_MONEY_SHEETS) {
        errors.push(`Jumlah lembar uang harus 1 sampai ${MAX_MONEY_SHEETS}.`);
      } else {
        const nominal = denomination * sheets;
        const fee = craftingFee(rules, sheets);
        lines.push({ label: `Uang ${sheets} lembar × ${idr(denomination)}`, amount: nominal });
        if (fee > 0) lines.push({ label: 'Jasa rangkai hiasan uang', amount: fee });
        parts.push(
          fee > 0
            ? `Hiasan uang: ${sheets} lembar × ${idr(denomination)} (${idr(nominal)}) + jasa rangkai ${idr(fee)}`
            : `Hiasan uang: ${sheets} lembar × ${idr(denomination)} (${idr(nominal)})`
        );
      }
    }
  }

  for (const field of rules.required_fields ?? []) {
    const value = sel.fields?.[field]?.trim();
    if (!value) errors.push(`${field} wajib diisi.`);
    else parts.push(`${field}: ${value.slice(0, 300)}`);
  }

  const extraCost = lines.reduce((sum, l) => sum + l.amount, 0);
  return { extraCost, lines, note: parts.length ? parts.join(' | ') : null, errors };
}
