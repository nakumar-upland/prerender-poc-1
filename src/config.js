function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function getConfig() {
  return {
    port: parseInteger(process.env.PORT, 3000),
    navigationTimeoutMs: parseInteger(process.env.NAVIGATION_TIMEOUT_MS, 30000),
    renderDelayMs: parseInteger(process.env.RENDER_DELAY_MS, 1200),
    totalTimeoutMs: parseInteger(process.env.TOTAL_TIMEOUT_MS, 45000),
    maxConcurrency: parseInteger(process.env.MAX_CONCURRENCY, 4)
  };
}

module.exports = {
  getConfig
};
