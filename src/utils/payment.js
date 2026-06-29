export const BANK_TRANSFER_PAYMENT = {
  bankName: "Techcombank",
  bankCode: "TCB",
  accountName: "LE VAN LAM",
  accountNumber: "7373735678",
};

export function buildVietQrUrl(amount, description = "Thanh toan don hang") {
  const normalizedAmount = Math.max(0, Math.round(Number(amount) || 0));
  const params = new URLSearchParams();

  if (normalizedAmount > 0) {
    params.set("amount", String(normalizedAmount));
  }

  params.set("addInfo", description);
  params.set("accountName", BANK_TRANSFER_PAYMENT.accountName);

  return `https://img.vietqr.io/image/${BANK_TRANSFER_PAYMENT.bankCode}-${BANK_TRANSFER_PAYMENT.accountNumber}-compact.png?${params.toString()}`;
}
