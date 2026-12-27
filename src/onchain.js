/**
 * On-chain collateral & price helpers.
 * In mock mode everything is local.
 * In real mode you would plug in ethers / viem + Aave / Compound / vault RPCs.
 */

import { config } from './config.js';

/**
 * Returns current liquid stablecoin balance (USD) + health factor.
 * Real implementation would call:
 *   - Aave getUserAccountData
 *   - or a stablecoin vault balanceOf + price oracle
 */
export async function getCollateralStatus() {
  if (config.isMock) {
    return {
      stablecoinBalanceUsd: config.mockStablecoinBalanceUsd,
      healthFactor: config.mockHealthFactor,
      source: 'mock',
    };
  }

  // Placeholder for real integration
  // const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  // const aave = new ethers.Contract(AAVE_POOL, ABI, provider);
  // const data = await aave.getUserAccountData(userAddress);
  throw new Error('Real on-chain integration not configured. Set USE_MOCK=true or implement RPC calls.');
}

/**
 * Convert ZAR amount to USD using a simple mock rate.
 * Real version would use a FX oracle or CEX ticker.
 */
export function zarToUsd(zarAmount) {
  // Rough mock rate – replace with real FX feed
  const zarPerUsd = 18.2;
  return +(zarAmount / zarPerUsd).toFixed(2);
}

/**
 * Decide whether a fiat swipe should be approved given current collateral.
 */
export async function canApproveSwipe(zarAmount) {
  const { stablecoinBalanceUsd, healthFactor } = await getCollateralStatus();
  const usdNeeded = zarToUsd(zarAmount);

  const reasons = [];

  if (healthFactor < config.minHealthFactor) {
    reasons.push(
      `Health factor ${healthFactor.toFixed(2)} is below minimum ${config.minHealthFactor}`
    );
  }

  const maxSpendable = stablecoinBalanceUsd * config.maxCollateralUtilisation;
  if (usdNeeded > maxSpendable) {
    reasons.push(
      `Required $${usdNeeded} exceeds ${config.maxCollateralUtilisation * 100}% of available collateral ($${maxSpendable.toFixed(2)})`
    );
  }

  const approved = reasons.length === 0;

  return {
    approved,
    reasons,
    details: {
      zarAmount,
      usdNeeded,
      stablecoinBalanceUsd,
      healthFactor,
      maxSpendable,
    },
  };
}
