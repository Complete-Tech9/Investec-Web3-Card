export const config = {
  isMock: (process.env.USE_MOCK || 'true').toLowerCase() === 'true',
  dcaPercent: Number(process.env.DCA_PERCENT || 5),
  dcaFixedCents: Number(process.env.DCA_FIXED_CENTS || 0),
  dcaAsset: process.env.DCA_ASSET || 'ETH',
  dcaWebhookUrl: process.env.DCA_WEBHOOK_URL || 'http://localhost:3847/dca',
  allowedMccs: (process.env.ALLOWED_MCCS || '5734,5045,7372')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  monthlyCapZar: Number(process.env.MONTHLY_CAP_ZAR || 2500),
  minCollateralUsd: Number(process.env.MIN_COLLATERAL_USD || 100),
  port: Number(process.env.PORT || 3847),
};
