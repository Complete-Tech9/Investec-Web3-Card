/**
 * Programmable Card Code – Crypto-Collateralized Fiat Spending
 * -----------------------------------------------------------
 * Paste into the Investec Online Card IDE (main.js)
 *
 * beforeTransaction:
 *   - Query your settlement server / on-chain RPC for health factor
 *     and liquid stablecoin balance
 *   - Approve only if collateral covers the ZAR amount
 *
 * afterTransaction:
 *   - Notify settlement server so it can optionally unwind collateral
 *     or record the spend against the on-chain position
 *
 * IMPORTANT:
 *   beforeTransaction has a tight time budget. Keep network calls
 *   short or use a fast cache / edge function.
 */

const beforeTransaction = async (authorization) => {
  const amountZar = authorization.centsAmount / 100;

  // Call your own lightweight endpoint that already has the
  // latest health factor + stablecoin balance cached
  try {
    const res = await fetch('https://your-settlement-server.com/api/can-spend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amountZar,
        merchant: authorization.merchant?.name,
        mcc: authorization.merchant?.category?.code,
      }),
    });

    if (!res.ok) {
      console.log('Collateral service unavailable – declining for safety');
      return false;
    }

    const data = await res.json();
    console.log(`Collateral check → allowed=${data.allowed} HF=${data.healthFactor}`);

    return data.allowed === true;
  } catch (err) {
    console.log('Network error in beforeTransaction – declining', err.message);
    return false; // fail closed
  }
};

const afterTransaction = async (transaction) => {
  // Fire-and-forget settlement notification
  try {
    await fetch('https://your-settlement-server.com/api/settlement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        centsAmount: transaction.centsAmount,
        merchant: transaction.merchant?.name,
        mcc: transaction.merchant?.category?.code,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch (err) {
    console.log('Settlement notify failed (will retry later)', err.message);
  }
};

const afterDecline = async (authorization) => {
  console.log('Declined – no settlement needed');
};

// Export for Investec runtime
module.exports = { beforeTransaction, afterTransaction, afterDecline };
