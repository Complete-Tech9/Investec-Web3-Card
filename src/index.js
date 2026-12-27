#!/usr/bin/env node
import { config } from './config.js';
import { simulateTransaction, createHooks } from './card-simulator.js';
import { mockChain } from './mock-chain.js';

const mode = process.argv[2] || 'collateral';

const demos = {
  collateral: {
    title: 'Crypto-Collateralized Fiat Spending',
    description: 'Approve card swipe only if on-chain collateral / health factor covers the amount',
    txs: [
      { centsAmount: 85000, merchantName: 'Takealot', mcc: '5311' },
      { centsAmount: 250000, merchantName: 'Flight Centre', mcc: '4511' },
    ],
  },
  dca: {
    title: 'Round-Up Micro-DCA Engine',
    description: 'After every swipe, calculate spare change / % and prepare a DCA instruction',
    txs: [
      { centsAmount: 4750, merchantName: 'Woolworths', mcc: '5411' },
      { centsAmount: 12900, merchantName: 'Uber', mcc: '4121' },
    ],
  },
  restricted: {
    title: 'Zero-Exposure Virtual Card (Infra / Nodes)',
    description: 'Only allow specific MCCs + hard monthly cap',
    txs: [
      { centsAmount: 45000, merchantName: 'Alchemy', mcc: '5734' },
      { centsAmount: 12000, merchantName: 'Steam', mcc: '5816' },
      { centsAmount: 180000, merchantName: 'AWS', mcc: '5734' },
    ],
  },
};

async function main() {
  const demo = demos[mode];
  if (!demo) {
    console.log('Usage: node src/index.js [collateral|dca|restricted]');
    process.exit(1);
  }

  console.log(`\n🦓 Investec Web3 Card`);
  console.log(`   Mode: ${config.isMock ? 'MOCK' : 'LIVE'}`);
  console.log(`\n▶ ${demo.title}`);
  console.log(`  ${demo.description}\n`);

  mockChain.setBalance(420.5);
  mockChain.setHealthFactor(1.85);
  mockChain.resetMonthlySpend();

  const hooks = createHooks(mode);

  for (const tx of demo.txs) {
    await simulateTransaction(tx, hooks);
  }

  console.log('\n✅ Demo finished.\n');
  console.log('Try the other modes:');
  console.log('  node src/index.js dca');
  console.log('  node src/index.js restricted');
  console.log('\nCard code examples are in the card-code/ folder – paste them into the Investec Card IDE.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
