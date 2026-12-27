const state = {
  stablecoinBalanceUsd: 420.5,
  healthFactor: 1.85,
  monthlySpendZar: 0,
  currentMonth: new Date().toISOString().slice(0, 7),
};

export const mockChain = {
  async canCoverSpend(amountZar, zarToUsd = 0.055) {
    const requiredUsd = amountZar * zarToUsd;
    const hasBalance = state.stablecoinBalanceUsd >= requiredUsd;
    const healthy = state.healthFactor >= 1.2;
    return {
      allowed: hasBalance && healthy,
      stablecoinBalanceUsd: state.stablecoinBalanceUsd,
      healthFactor: state.healthFactor,
      requiredUsd: +requiredUsd.toFixed(2),
      reason: !hasBalance
        ? 'Insufficient liquid stablecoin balance'
        : !healthy
          ? 'Health factor too low'
          : 'OK',
    };
  },

  async reserveCollateral(amountZar, zarToUsd = 0.055) {
    const usd = amountZar * zarToUsd;
    state.stablecoinBalanceUsd = Math.max(0, +(state.stablecoinBalanceUsd - usd).toFixed(2));
    state.healthFactor = Math.max(1.0, +(state.healthFactor - 0.02).toFixed(3));
    return { ...state };
  },

  async checkMonthlyCap(amountZar, capZar) {
    const nowMonth = new Date().toISOString().slice(0, 7);
    if (nowMonth !== state.currentMonth) {
      state.currentMonth = nowMonth;
      state.monthlySpendZar = 0;
    }
    const wouldBe = state.monthlySpendZar + amountZar;
    return {
      allowed: wouldBe <= capZar,
      currentSpend: state.monthlySpendZar,
      wouldBe,
      remaining: Math.max(0, +(capZar - state.monthlySpendZar).toFixed(2)),
    };
  },

  async recordSpend(amountZar) {
    state.monthlySpendZar = +(state.monthlySpendZar + amountZar).toFixed(2);
  },

  getState() {
    return { ...state };
  },

  setBalance(usd) {
    state.stablecoinBalanceUsd = usd;
  },
  setHealthFactor(hf) {
    state.healthFactor = hf;
  },
  resetMonthlySpend() {
    state.monthlySpendZar = 0;
  },
};
