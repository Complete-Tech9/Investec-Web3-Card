#!/usr/bin/env node
/**
 * Minimal settlement / DCA webhook server
 * Run with: node server/index.js
 *
 * In production this would:
 *  - Verify signatures
 *  - Talk to a CEX or on-chain DEX
 *  - Update collateral positions
 */

import express from 'express';
import { config } from '../src/config.js';

const app = express();
app.use(express.json());

const log = [];

app.get('/', (_req, res) => {
  res.json({
    service: 'investec-web3-settlement',
    endpoints: ['/dca', '/settlement', '/can-spend', '/logs'],
  });
});

app.post('/dca', (req, res) => {
  const entry = { type: 'dca', receivedAt: new Date().toISOString(), body: req.body };
  log.push(entry);
  console.log('🪙 DCA instruction received:', JSON.stringify(req.body, null, 2));
  // Here you would call Binance / Coinbase / on-chain swap
  res.json({ ok: true, message: 'DCA queued (mock)' });
});

app.post('/settlement', (req, res) => {
  const entry = { type: 'settlement', receivedAt: new Date().toISOString(), body: req.body };
  log.push(entry);
  console.log('📦 Settlement received:', JSON.stringify(req.body, null, 2));
  res.json({ ok: true });
});

app.post('/can-spend', (req, res) => {
  // Mock always-allow for the local server demo
  // Real version would read latest health factor from chain / cache
  const amountZar = Number(req.body?.amountZar || 0);
  res.json({
    allowed: amountZar < 15000,
    healthFactor: 1.85,
    stablecoinBalanceUsd: 4200,
    reason: amountZar < 15000 ? 'OK' : 'Amount too large for demo',
  });
});

app.get('/logs', (_req, res) => {
  res.json(log.slice(-50));
});

const port = config.port || 3847;
app.listen(port, () => {
  console.log(`🦓 Settlement server listening on http://localhost:${port}`);
  console.log('   POST /dca        – micro-DCA instructions');
  console.log('   POST /settlement – post-transaction settlement');
  console.log('   POST /can-spend  – collateral check used by beforeTransaction');
});
