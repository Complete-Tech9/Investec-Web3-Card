/**
 * Settlement & webhook dispatcher
 * Called from afterTransaction (or from the local simulator)
 */

import { config } from './config.js';
import { calculateDcaAmount, chooseAsset } from './dca.js';
import { zarToUsd } from './onchain.js';

/**
 * Build a settlement payload and send it to the webhook / server.
 */
export async function triggerSettlement(transaction) {
  const zarAmount = transaction.centsAmount / 100;
  const { dcaZar, method } = calculateDcaAmount(zarAmount);
  const asset = chooseAsset();

  const payload = {
    type: 'card_settlement',
    timestamp: new Date().toISOString(),
    transaction: {
      merchant: transaction.merchant?.name || 'Unknown',
      mcc: transaction.merchant?.category?.code || transaction.merchant?.category?.key,
      centsAmount: transaction.centsAmount,
      zarAmount,
      currency: 'ZAR',
    },
    collateral: {
      // In real flow these would be re-fetched
      note: 'Collateral already checked in beforeTransaction',
    },
    dca: {
      enabled: dcaZar > 0,
      amountZar: dcaZar,
      amountUsd: zarToUsd(dcaZar),
      method,
      asset,
    },
    actions: [],
  };

  // Suggested downstream actions
  if (dcaZar > 0) {
    payload.actions.push({
      type: 'spot_buy',
      asset,
      amountZar: dcaZar,
      note: 'Execute via CEX API or on-chain DEX aggregator',
    });
  }

  // Optional: queue a portion of stablecoin collateral if you want
  // payload.actions.push({ type: 'unwind_collateral', amountUsd: zarToUsd(zarAmount) });

  console.log('\n📤 Settlement payload:');
  console.log(JSON.stringify(payload, null, 2));

  if (config.isMock) {
    console.log('   (mock mode – webhook not called)');
    return { ok: true, mode: 'mock', payload };
  }

  try {
    const res = await fetch(config.settlementWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, status: res.status, payload };
  } catch (err) {
    console.error('Webhook failed:', err.message);
    return { ok: false, error: err.message, payload };
  }
}
