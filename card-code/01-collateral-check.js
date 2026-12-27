/**
 * Crypto-Collateralized Spending – Investec Card IDE example
 * beforeTransaction calls your oracle; declines if collateral is insufficient.
 */
const beforeTransaction = async (authorization) => {
  const amountZar = authorization.centsAmount / 100;
  if (authorization.centsAmount < 100) return true;
  try {
    const url = `${env.ORACLE_URL}/can-spend?amount=${amountZar}`;
    const res = await fetch(url, { headers: { 'x-api-key': env.ORACLE_API_KEY || '' } });
    if (!res.ok) { console.log('Oracle unavailable – fail closed'); return false; }
    const data = await res.json();
    console.log(`Oracle → allowed=${data.allowed}`);
    return Boolean(data.allowed);
  } catch (err) {
    console.log('Oracle error – fail closed:', err.message);
    return false;
  }
};
const afterTransaction = async (transaction) => {
  try {
    await fetch(`${env.ORACLE_URL}/spent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ centsAmount: transaction.centsAmount, merchant: transaction.merchant?.name }),
    });
  } catch (e) { console.log('notify failed'); }
};
const afterDecline = async () => {};
module.exports = { beforeTransaction, afterTransaction, afterDecline };
