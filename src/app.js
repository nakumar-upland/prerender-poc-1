const express = require("express");

function isValidTargetUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function createApp(options) {
  const app = express();
  const renderHtml = options.renderHtml;
  const logger = options.logger;
  const RenderError = options.RenderError;

  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.get("/render", async (req, res) => {
    const targetUrl = req.query.url;
    if (!targetUrl || typeof targetUrl !== "string") {
      res.status(400).json({ error: "Missing required query parameter: url" });
      return;
    }

    if (!isValidTargetUrl(targetUrl)) {
      res.status(400).json({ error: "Invalid URL. Only http and https are allowed" });
      return;
    }

    try {
      const html = await renderHtml(targetUrl);
      res.status(200).type("text/html; charset=utf-8").send(html);
    } catch (error) {
      const status = error instanceof RenderError ? error.statusCode : 500;
      logger.logError("Request render failed", {
        url: targetUrl,
        error: error && error.message
      });
      res.status(status).json({ error: error.message || "Unexpected render error" });
    }
  });

  return app;
}

module.exports = {
  createApp,
  isValidTargetUrl
};
