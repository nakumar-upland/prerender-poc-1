const { getConfig } = require("./config");
const { createRenderer } = require("./renderer");
const { createApp } = require("./app");
const { logError, logInfo } = require("./logger");

const config = getConfig();
const renderer = createRenderer(config);
const app = createApp({
  renderHtml: renderer.renderHtml,
  logger: { logError, logInfo },
  RenderError: renderer.RenderError
});

const server = app.listen(config.port, () => {
  logInfo("Prerender service listening", { port: config.port });
});

async function shutdown(signal) {
  logInfo("Shutdown initiated", { signal: signal });

  await new Promise((resolve) => {
    server.close(() => {
      resolve();
    });
  });

  try {
    await renderer.closeBrowser();
  } catch (error) {
    logError("Error closing browser during shutdown", { error: error && error.message });
  }

  process.exit(0);
}

process.on("SIGINT", () => {
  shutdown("SIGINT").catch((error) => {
    logError("SIGINT shutdown failed", { error: error && error.message });
    process.exit(1);
  });
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM").catch((error) => {
    logError("SIGTERM shutdown failed", { error: error && error.message });
    process.exit(1);
  });
});
