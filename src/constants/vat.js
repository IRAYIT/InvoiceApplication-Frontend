export const VAT_RATES = [25, 12, 6, 0];

export const getVatRateOptions = (currentRate) => {
  const rate = Number(currentRate);
  return !Number.isFinite(rate) || VAT_RATES.includes(rate) ? VAT_RATES : [...VAT_RATES, rate];
};
