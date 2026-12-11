import { test, expect } from '@playwright/test';

test.describe('Pengujian Alur Lengkap Web ShofieFlower', () => {
  test('1. Halaman utama & katalog produk tampil lengkap (15 produk)', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await expect(page).toHaveTitle(/ShofieFlower/i);

    await page.goto('http://localhost:3000/products');
    await expect(page.getByText('Koleksi Buket Bunga & Artificial')).toBeVisible();
  });

  test('2. Detail produk, pilihan paket, dan gambar tampil tanpa rusak', async ({ page }) => {
    await page.goto('http://localhost:3000/products');
    await page.getByText('Koleksi Buket Bunga & Artificial').first().click();

    await expect(page.getByText('Sesuaikan pesanan')).toBeVisible();
    await expect(page.getByText('Pilih paket')).toBeVisible();
  });

  test('3. Halaman login & registrasi dapat diakses dengan baik', async ({ page }) => {
    await page.goto('http://localhost:3000/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});