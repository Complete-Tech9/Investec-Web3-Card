/**
 * Round-up / percentage Micro-DCA calculator
 */

import { config } from './config.js';

/**
 * Calculate how much ZAR should be used for the DCA buy.
 * @param {number} swipeZar - original transaction amount in Rands
 * @returns {{ dcaZar: number, method: string }}
 */
export function calculateDcaAmount(swipeZar) {
  let dcaZar = 0;
  let method = 'none';

  if (config.dcaRoundUp) {
    // Round up to next whole Rand
    const cents = Math.round(swipeZar * 100);
    const remainder = cents % 100;
    if (remainder > 0) {
      dcaZar = (100 - remainder) / 100;
      method = 'round-up';
    }
  }

  // Also apply percentage on top (or instead)
  if (config.dcaPercent > 0) {
    const pct = +(swipeZar * (config.dcaPercent / 100)).toFixed(2);
    dcaZar = +(dcaZar + pct).toFixed(2);
    method = method === 'round-up' ? 'round-up + percent' : 'percent';
  }

  // Minimum sensible amount
  if (dcaZar < 1) {
    return { dcaZar: 0, method: 'too-small' };
  }

  return { dcaZar, method };
}

/**
 * Decide which asset to buy (simple rotation / preference).
 * Real version could read from user preference or market conditions.
 */
export function chooseAsset() {
  // Simple mock preference
  const options = ['ETH', 'BTC', 'USDC'];
  const idx = Math.floor(Date.now() / 1000) % options.length;
  return options[idx];
}
