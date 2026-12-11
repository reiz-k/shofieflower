-- AlterTable
ALTER TABLE `cart_items` ADD COLUMN `reference_image` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `order_items` ADD COLUMN `reference_image` VARCHAR(255) NULL;
