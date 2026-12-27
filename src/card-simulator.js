import { config } from './config.js';
import { mockChain } from './mock-chain.js';

export async function simulateTransaction(tx, hooks) {
  const authorization = {
    centsAmount: tx.centsAmount,
    currency: tx.currency || 'ZAR',
    merchant: {
      name: tx.merchantName || 'Test Merchant',
      category: { code: tx.mcc || '0000', key: tx.mcc || 'unknown' },
    },
    dateTime: new Date().toISOString(),
  };

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`💳 Simulating card transaction`);
  console.log(`   Merchant : ${authorization.merchant.name}`);
  console.log(`   MCC      : ${authorization.merchant.category.code}`);
  console.log(`   Amount   : R${(authorization.centsAmount / 100).toFixed(2)}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  let approved = true;
  if (typeof hooks.beforeTransaction === 'function') {
    try {
      approved = await hooks.beforeTransaction(authorization);
    } catch (err) {
      console.error('beforeTransaction threw:', err.message);
      approved = false;
    }
  }

  if (!approved) {
    console.log('❌ Transaction DECLINED by beforeTransaction');
    if (typeof hooks.afterDecline === 'function') {
      await hooks.afterDecline({ ...authorization, declined: true });
    }
    return { approved: false, authorization };
  }

  console.log('✅ Transaction APPROVED');

  const transaction = { ...authorization, cleared: true };
  if (typeof hooks.afterTransaction === 'function') {
    try {
      await hooks.afterTransaction(transaction);
    } catch (err) {
      console.error('afterTransaction error:', err.message);
    }
  }

  return { approved: true, authorization: transaction };
}

export function createHooks(mode = 'collateral') {
  if (mode === 'collateral') {
    return {
      async beforeTransaction(authorization) {
        const amountZar = authorization.centsAmount / 100;
        const check = await mockChain.canCoverSpend(amountZar);
        console.log(`   On-chain check → balance $${check.stablecoinBalanceUsd} | HF ${check.healthFactor}`);
        console.log(`   Required ≈ $${check.requiredUsd} → ${check.reason}`);
        if (!check.allowed) {
          console.log(`   ⛔ Blocking spend: ${check.reason}`);
          return false;
        }
        return true;
      },
      async afterTransaction(transaction) {
        const amountZar = transaction.centsAmount / 100;
        await mockChain.reserveCollateral(amountZar);
        const state = mockChain.getState();
        console.log(`   🔒 Collateral reserved. New balance ≈ $${state.stablecoinBalanceUsd} | HF ${state.healthFactor}`);
      },
      async afterDecline() {
        console.log('   (decline logged)');
      },
    };
  }

  if (mode === 'dca') {
    return {
      async beforeTransaction() {
        return true;
      },
      async afterTransaction(transaction) {
        const amountCents = transaction.centsAmount;
        let saveCents = config.dcaFixedCents > 0
          ? config.dcaFixedCents
          : Math.round((amountCents * config.dcaPercent) / 100);

        const remainder = amountCents % 100;
        if (remainder > 0 && config.dcaFixedCents === 0) {
          saveCents = Math.max(saveCents, 100 - remainder);
        }

        if (saveCents < 50) {
          console.log('   DCA amount too small – skipping');
          return;
        }

        console.log(`   🪙 Micro-DCA → save R${(saveCents / 100).toFixed(2)} into ${config.dcaAsset}`);
        console.log(`   (In production this would POST to ${config.dcaWebhookUrl})`);
      },
      async afterDecline() {},
    };
  }

  if (mode === 'restricted') {
    return {
      async beforeTransaction(authorization) {
        const mcc = authorization.merchant.category.code;
        const amountZar = authorization.centsAmount / 100;

        if (config.allowedMccs.length && !config.allowedMccs.includes(mcc)) {
          console.log(`   ⛔ MCC ${mcc} not in allow-list [${config.allowedMccs.join(', ')}]`);
          return false;
        }

        const cap = await mockChain.checkMonthlyCap(amountZar, config.monthlyCapZar);
        if (!cap.allowed) {
          console.log(`   ⛔ Monthly cap exceeded (R${cap.currentSpend.toFixed(2)} / R${config.monthlyCapZar})`);
          return false;
        }

        console.log(`   MCC OK | Monthly remaining R${cap.remaining.toFixed(2)}`);
        return true;
      },
      async afterTransaction(transaction) {
        const amountZar = transaction.centsAmount / 100;
        await mockChain.recordSpend(amountZar);
        const state = mockChain.getState();
        console.log(`   📊 Monthly spend now R${state.monthlySpendZar.toFixed(2)}`);
      },
      async afterDecline() {},
    };
  }

  throw new Error(`Unknown mode: ${mode}`);
}
