const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp, isValidTargetUrl } = require("../src/app");

function createTestServer(renderImpl) {
  const app = createApp({
    renderHtml: renderImpl,
    logger: {
      logError: () => undefined,
      logInfo: () => undefined
    },
    RenderError: class RenderError extends Error {
      constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
      }
    }
  });

  return app.listen(0);
}

test("isValidTargetUrl accepts only http and https URLs", () => {
  assert.equal(isValidTargetUrl("https://example.com"), true);
  assert.equal(isValidTargetUrl("http://example.com/path?a=1"), true);
  assert.equal(isValidTargetUrl("ftp://example.com"), false);
  assert.equal(isValidTargetUrl("not-a-url"), false);
});

test("GET /render returns 400 for missing URL", async () => {
  const server = createTestServer(async () => "<html></html>");

  try {
    const port = server.address().port;
    const response = await fetch("http://127.0.0.1:" + port + "/render");
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error, /Missing required query parameter/);
  } finally {
    server.close();
  }
});

test("GET /render returns HTML when renderer succeeds", async () => {
  const server = createTestServer(async () => "<html><body>ok</body></html>");

  try {
    const port = server.address().port;
    const response = await fetch(
      "http://127.0.0.1:" + port + "/render?url=" + encodeURIComponent("https://example.com")
    );
    const body = await response.text();

    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.match(body, /<body>ok<\/body>/);
  } finally {
    server.close();
  }
});
