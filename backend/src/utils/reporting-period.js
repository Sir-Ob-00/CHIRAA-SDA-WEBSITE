export const currentPeriod = () => new Date().toISOString().slice(0, 7);
export const currentQuarter = () => `${new Date().getUTCFullYear()}-Q${Math.ceil((new Date().getUTCMonth() + 1) / 3)}`;
