/**
 * Round-Up Micro-DCA – Investec Card IDE example
 */
const afterTransaction = async (transaction) => {
  if (transaction.merchant?.category?.code === '6011') return;
  const amountCents = transaction.centsAmount;
  if (amountCents <= 0) return;
  const percent = Number(env.DCA_PERCENT || 5);
  let saveCents = Math.round((amountCents * percent) / 100);
  const remainder = amountCents % 100;
  if (remainder > 0) saveCents = Math.max(saveCents, 100 - remainder);
  if (saveCents < 50) return;
  console.log(`DCA → R${(saveCents / 100).toFixed(2)} into ${env.DCA_ASSET || 'ETH'}`);
  try {
    await fetch(env.DCA_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'micro-dca', saveCents, asset: env.DCA_ASSET || 'ETH', originalCents: amountCents }),
    });
  } catch (e) { console.log('webhook failed'); }
};
const beforeTransaction = async () => true;
const afterDecline = async () => {};
module.exports = { beforeTransaction, afterTransaction, afterDecline };
