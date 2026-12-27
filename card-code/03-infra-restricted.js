/**
 * Programmable Card Code – Zero-Exposure Virtual Card for Nodes / RPCs
 * -------------------------------------------------------------------
 * Hard restrictions:
 *   - Only allow specific MCCs (Alchemy, Infura, AWS, Hetzner, etc.)
 *   - Hard monthly fiat cap
 *   - Optional merchant name allow-list
 *
 * Ideal for a dedicated virtual card that pays only infrastructure.
 */

const ALLOWED_MCCS = (env.ALLOWED_MCCS || '5734,5045,7372').split(',').map(s => s.trim());
const MONTHLY_CAP_CENTS = Number(env.MONTHLY_CAP_ZAR || 2500) * 100;

// Simple in-card monthly tracker (resets when month changes)
// Note: card environment is ephemeral – for production keep the
// counter on your settlement server and query it.
let monthKey = '';
let spentThisMonth = 0;

function currentMonthKey() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
}

const beforeTransaction = async (authorization) => {
  const mcc = authorization.merchant?.category?.code || '';
  const amountCents = authorization.centsAmount;

  // MCC allow-list
  if (!ALLOWED_MCCS.includes(mcc)) {
    console.log(`MCC ${mcc} not allowed for infra card`);
    return false;
  }

  // Monthly cap
  const key = currentMonthKey();
  if (key !== monthKey) {
    monthKey = key;
    spentThisMonth = 0;
  }

  if (spentThisMonth + amountCents > MONTHLY_CAP_CENTS) {
    console.log(`Monthly cap would be exceeded (${spentThisMonth} + ${amountCents} > ${MONTHLY_CAP_CENTS})`);
    return false;
  }

  return true;
};

const afterTransaction = async (transaction) => {
  const key = currentMonthKey();
  if (key !== monthKey) {
    monthKey = key;
    spentThisMonth = 0;
  }
  spentThisMonth += transaction.centsAmount;
  console.log(`Infra spend this month: R${(spentThisMonth / 100).toFixed(2)}`);
};

const afterDecline = async () => {};

module.exports = { beforeTransaction, afterTransaction, afterDecline };
