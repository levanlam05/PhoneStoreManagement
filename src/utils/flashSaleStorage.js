const FLASH_SALE_BACKUP_KEY = "web2_flash_sale_backup";

export function readFlashSaleBackup() {
  try {
    const raw = localStorage.getItem(FLASH_SALE_BACKUP_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function writeFlashSaleBackup(map) {
  localStorage.setItem(FLASH_SALE_BACKUP_KEY, JSON.stringify(map || {}));
}

export function upsertFlashSaleBackup(productId, payload) {
  const current = readFlashSaleBackup();
  current[productId] = payload;
  writeFlashSaleBackup(current);
}

export function removeFlashSaleBackup(productId) {
  const current = readFlashSaleBackup();
  delete current[productId];
  writeFlashSaleBackup(current);
}
