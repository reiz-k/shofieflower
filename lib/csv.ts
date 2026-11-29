/** Escape sel CSV dan netralkan formula injection (=, +, -, @) saat dibuka di Excel/Sheets. */
export function csvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  // BOM agar Excel membaca UTF-8 dengan benar
  return '﻿' + lines.join('\r\n');
}
