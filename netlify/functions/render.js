const chromium = require("@sparticuz/chromium");
const puppeteer = require("puppeteer-core");
const { isValidTargetUrl } = require("../../src/app");

function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

const config = {
  navigationTimeoutMs: parseInteger(process.env.NAVIGATION_TIMEOUT_MS, 30000),
  renderDelayMs: parseInteger(process.env.RENDER_DELAY_MS, 1200),
  totalTimeoutMs: parseInteger(process.env.TOTAL_TIMEOUT_MS, 45000)
};

let browserPromise;

async function getBrowser() {
  if (!browserPromise) {
    const executablePath = await chromium.executablePath();
    browserPromise = puppeteer.launch({
      executablePath: executablePath,
      args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
      defaultViewport: chromium.defaultViewport,
      headless: chromium.headless,
      ignoreHTTPSErrors: true
    });
  }

  return browserPromise;
}

async function renderHtml(url) {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    page.setDefaultNavigationTimeout(config.navigationTimeoutMs);
    const response = await page.goto(url, { waitUntil: "networkidle2" });
    if (!response) {
      return { statusCode: 502, error: "Failed to load target URL" };
    }

    if (response.status() >= 400) {
      return { statusCode: 502, error: "Target page returned an error status" };
    }

    await new Promise((resolve) => setTimeout(resolve, config.renderDelayMs));
    const html = await page.content();
    return { statusCode: 200, html: html };
  } finally {
    await page.close().catch(() => undefined);
  }
}

exports.handler = async function handler(event) {
  const targetUrl = event.queryStringParameters && event.queryStringParameters.url;
  if (!targetUrl || typeof targetUrl !== "string") {
    return {
      statusCode: 400,
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ error: "Missing required query parameter: url" })
    };
  }

  if (!isValidTargetUrl(targetUrl)) {
    return {
      statusCode: 400,
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ error: "Invalid URL. Only http and https are allowed" })
    };
  }

  try {
    const result = await Promise.race([
      renderHtml(targetUrl),
      new Promise((resolve) => {
        setTimeout(() => {
          resolve({ statusCode: 504, error: "Rendering timed out" });
        }, config.totalTimeoutMs);
      })
    ]);

    if (result.statusCode !== 200) {
      return {
        statusCode: result.statusCode,
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ error: result.error })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store"
      },
      body: result.html
    };
  } catch (error) {
    if (String(error && error.name).toLowerCase().includes("timeout")) {
      return {
        statusCode: 504,
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ error: "Rendering timed out" })
      };
    }

    return {
      statusCode: 502,
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        error: "Failed to prerender target URL",
        detail: error && error.message ? error.message : "unknown error"
      })
    };
  }
};
