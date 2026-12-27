/**
 * Zero-Exposure Virtual Card for Infra / Nodes
 */
const ALLOWED_MCCS = (env.ALLOWED_MCCS || '5734,5045,7372').split(',').map(s => s.trim());
const MONTHLY_CAP_CENTS = Number(env.MONTHLY_CAP_ZAR || 2500) * 100;
let currentMonth = '', spentThisMonth = 0;
const beforeTransaction = async (authorization) => {
  const mcc = authorization.merchant?.category?.code || '';
  if (ALLOWED_MCCS.length && !ALLOWED_MCCS.includes(mcc)) {
    console.log(`Blocked MCC ${mcc}`); return false;
  }
  const month = new Date().toISOString().slice(0, 7);
  if (month !== currentMonth) { currentMonth = month; spentThisMonth = 0; }
  if (spentThisMonth + authorization.centsAmount > MONTHLY_CAP_CENTS) {
    console.log('Monthly cap exceeded'); return false;
  }
  return true;
};
const afterTransaction = async (transaction) => {
  const month = new Date().toISOString().slice(0, 7);
  if (month !== currentMonth) { currentMonth = month; spentThisMonth = 0; }
  spentThisMonth += transaction.centsAmount;
  console.log(`Infra monthly spend: R${(spentThisMonth / 100).toFixed(2)}`);
};
const afterDecline = async () => {};
module.exports = { beforeTransaction, afterTransaction, afterDecline };
