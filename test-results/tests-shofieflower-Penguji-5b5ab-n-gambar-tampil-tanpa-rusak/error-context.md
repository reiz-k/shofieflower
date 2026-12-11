# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests\shofieflower.spec.ts >> Pengujian Alur Lengkap Web ShofieFlower >> 2. Detail produk, pilihan paket, dan gambar tampil tanpa rusak
- Location: tests\shofieflower.spec.ts:12:3

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/products
Call log:
  - navigating to "http://localhost:3000/products", waiting until "load"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Pengujian Alur Lengkap Web ShofieFlower', () => {
  4  |   test('1. Halaman utama & katalog produk tampil lengkap (15 produk)', async ({ page }) => {
  5  |     await page.goto('http://localhost:3000');
  6  |     await expect(page).toHaveTitle(/ShofieFlower/i);
  7  | 
  8  |     await page.goto('http://localhost:3000/products');
  9  |     await expect(page.getByText('Koleksi Buket Bunga & Artificial')).toBeVisible();
  10 |   });
  11 | 
  12 |   test('2. Detail produk, pilihan paket, dan gambar tampil tanpa rusak', async ({ page }) => {
> 13 |     await page.goto('http://localhost:3000/products');
     |                ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/products
  14 |     await page.getByText('Koleksi Buket Bunga & Artificial').first().click();
  15 | 
  16 |     await expect(page.getByText('Sesuaikan pesanan')).toBeVisible();
  17 |     await expect(page.getByText('Pilih paket')).toBeVisible();
  18 |   });
  19 | 
  20 |   test('3. Halaman login & registrasi dapat diakses dengan baik', async ({ page }) => {
  21 |     await page.goto('http://localhost:3000/login');
  22 |     await expect(page.locator('input[type="email"]')).toBeVisible();
  23 |     await expect(page.locator('input[type="password"]')).toBeVisible();
  24 |   });
  25 | });
```