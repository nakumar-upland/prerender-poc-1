const puppeteer = require("puppeteer");
const { Semaphore } = require("./semaphore");
const { logError, logInfo } = require("./logger");

class RenderError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "RenderError";
    this.statusCode = statusCode;
  }
}

function createRenderer(config) {
  const semaphore = new Semaphore(config.maxConcurrency);
  let browserPromise;

  function getBrowser() {
    if (!browserPromise) {
      browserPromise = puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
      });
    }

    return browserPromise;
  }

  async function closeBrowser() {
    if (!browserPromise) {
      return;
    }

    try {
      const browser = await browserPromise;
      await browser.close();
    } finally {
      browserPromise = undefined;
    }
  }

  async function renderHtml(url) {
    return semaphore.use(async () => {
      const browser = await getBrowser();
      const page = await browser.newPage();
      const timeoutHandle = setTimeout(() => {
        page.close().catch(() => undefined);
      }, config.totalTimeoutMs);

      try {
        page.setDefaultNavigationTimeout(config.navigationTimeoutMs);
        const response = await page.goto(url, { waitUntil: "networkidle2" });
        if (!response) {
          throw new RenderError("Failed to load target URL", 502);
        }

        const statusCode = response.status();
        if (statusCode >= 400) {
          throw new RenderError("Target page returned an error status", 502);
        }

        await new Promise((resolve) => setTimeout(resolve, config.renderDelayMs));
        return await page.content();
      } catch (error) {
        if (error instanceof RenderError) {
          throw error;
        }

        if (String(error && error.message).includes("Target closed")) {
          throw new RenderError("Rendering timed out", 504);
        }

        logError("Render failed", { url: url, error: error && error.message });
        throw new RenderError("Failed to prerender target URL", 502);
      } finally {
        clearTimeout(timeoutHandle);
        await page.close().catch(() => undefined);
      }
    });
  }

  function getQueueState() {
    return {
      active: semaphore.active,
      queued: semaphore.queue.length
    };
  }

  logInfo("Renderer initialized", { maxConcurrency: config.maxConcurrency });

  return {
    renderHtml,
    closeBrowser,
    getQueueState,
    RenderError
  };
}

module.exports = {
  createRenderer,
  RenderError
};
