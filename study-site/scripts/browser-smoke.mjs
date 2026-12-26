import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(scriptDir, "..");
const shotDir = path.resolve(siteDir, "qa-screenshots");
const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9337;
const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-review-qa-"));
await fsp.mkdir(shotDir, { recursive: true });

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml"
};

const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const target = path.resolve(siteDir, relative);
    if (!target.startsWith(`${siteDir}${path.sep}`) && target !== path.join(siteDir, "index.html")) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const body = await fsp.readFile(target);
    response.writeHead(200, { "Content-Type": mime[path.extname(target)] || "application/octet-stream" });
    response.end(body);
  } catch (_) {
    response.writeHead(404).end("Not found");
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const httpBase = `http://127.0.0.1:${server.address().port}`;
const fileBase = pathToFileURL(path.join(siteDir, "index.html")).href;

const chrome = spawn(chromePath, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profileDir}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--hide-scrollbars",
  "about:blank"
], { stdio: "ignore", windowsHide: true });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function pollJson(url, attempts = 80) {
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch (_) {}
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

let ws;
try {
  await pollJson(`http://127.0.0.1:${port}/json/version`);
  const targets = await pollJson(`http://127.0.0.1:${port}/json/list`);
  const target = targets.find(item => item.type === "page");
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  let nextId = 0;
  const pending = new Map();
  const runtimeErrors = [];
  ws.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else if (message.method === "Runtime.exceptionThrown") {
      runtimeErrors.push(message.params.exceptionDetails.text);
    } else if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      runtimeErrors.push(message.params.entry.text);
    }
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async (expression, timeout = 6000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await evaluate(expression)) return;
      await sleep(80);
    }
    const pageState = await evaluate("({ hash: location.hash, text: document.body?.innerText?.slice(0, 160) || '', scripts: document.scripts.length })");
    throw new Error(`Condition timed out: ${expression}; state=${JSON.stringify(pageState)}; runtimeErrors=${JSON.stringify(runtimeErrors)}`);
  };
  const viewport = async (width, height, mobile = false) => {
    await send("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: 1, mobile,
      screenWidth: width, screenHeight: height
    });
  };
  const navigate = async url => {
    await send("Page.navigate", { url });
    await waitFor("document.readyState === 'complete'");
    await sleep(120);
  };
  const screenshot = async name => {
    const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    await fsp.writeFile(path.join(shotDir, name), Buffer.from(result.data, "base64"));
  };
  const overflow = () => evaluate("({ inner: innerWidth, scroll: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth - innerWidth })");
  const goHash = async hash => {
    await evaluate(`location.hash = ${JSON.stringify(hash)}`);
    await sleep(180);
  };
  const check = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");

  // Local file://: full learning and mistake workflow.
  await viewport(1440, 1000);
  await navigate(fileBase);
  await waitFor("document.querySelectorAll('.chapter-card').length === 6");
  check(await evaluate("document.querySelectorAll('.picker-question').length") === 0, "Home should not render picker");
  check(await evaluate("document.body.innerText.includes('60') && document.styleSheets.length >= 1"), "Home content or stylesheet missing");
  await screenshot("home-light-1440.png");
  await evaluate("document.getElementById('themeToggle').click()");
  await waitFor("document.documentElement.dataset.theme === 'dark'");
  await screenshot("home-dark-1440.png");
  const homeMetrics = await overflow();
  check(homeMetrics.overflow <= 1, `1440 home overflows horizontally: ${JSON.stringify(homeMetrics)}`);

  await goHash("#chapter/ch1");
  await waitFor("document.querySelectorAll('.knowledge-section').length === 3");
  check(await evaluate("document.querySelectorAll('.example-card').length === 2"), "Chapter 1 examples missing");
  check(await evaluate("document.querySelectorAll('.question-watermark').length") === 0, "Chapter page should not fake original questions");
  const chapterMetrics = await overflow();
  check(chapterMetrics.overflow <= 1, `Chapter overflows at 1440: ${JSON.stringify(chapterMetrics)}`);

  await goHash("#practice");
  await waitFor("document.querySelectorAll('.picker-question').length === 60");
  await screenshot("practice-light-1440.png");
  await evaluate("document.querySelectorAll('.picker-question')[1].click()");
  await sleep(100);
  await evaluate("document.querySelectorAll('.picker-question')[0].click()");
  await waitFor("!!document.querySelector('.selection-dock')");
  check(await evaluate("document.querySelector('.selection-dock strong').textContent.includes('2')"), "Manual selection did not add two questions");
  check(await evaluate("JSON.parse(localStorage.getItem('ai-review-progress-2026-v1')).selectedQuestions.join(',') === '1002,1001'"), "Manual selection did not preserve click order");
  await evaluate("document.querySelector('[data-action=\"start-selected\"]').click()");
  await waitFor("!!document.querySelector('.quiz-card')");
  check(await evaluate("document.querySelector('.quiz-card .question-id').textContent.trim() === '#1002'"), "Manual practice did not preserve question order");
  check(await evaluate("document.querySelector('.question-watermark').textContent.trim() === 'AI 生成'"), "Quiz watermark missing");

  // Deliberately submit a wrong answer to verify immediate grading and persistent mistakes.
  await evaluate(`(() => {
    const stem = document.querySelector('.quiz-card h1').textContent.trim();
    const question = AI_EXTRA_QUESTIONS.find(item => item.stem === stem);
    const correct = question.options[question.accepted[0]];
    const option = [...document.querySelectorAll('.answer-option')].find(button => button.children[1].textContent.trim() !== correct);
    option.click();
  })()`);
  await waitFor("!!document.querySelector('.answer-feedback.is-wrong')");
  await sleep(350);
  await screenshot("quiz-wrong-1440.png");
  check(await evaluate("JSON.parse(localStorage.getItem('ai-review-progress-2026-v1')).mistakes.length === 1"), "Wrong answer was not stored");
  check(await evaluate("document.getElementById('mistakeBadge').textContent.trim() === '1'"), "Mistake badge did not update");
  check(await evaluate("document.querySelector('.feedback-explanation').textContent.length > 20"), "Explanation missing after grading");

  await goHash("#mistakes");
  await waitFor("document.querySelectorAll('.mistake-card').length === 1");
  await screenshot("mistakes-light-1440.png");
  check(await evaluate("document.querySelector('.mistake-card .question-watermark').textContent.trim() === 'AI 生成'"), "Mistake watermark missing");
  await evaluate("document.querySelector('.mistake-card details').open = true");
  check(await evaluate("document.querySelector('.mistake-explanation').textContent.length > 20"), "Mistake explanation missing");
  await evaluate("document.querySelector('[data-action=\"clear-mistakes\"]').click()");
  await waitFor("document.getElementById('appDialog').open === true");
  check(await evaluate("document.getElementById('appDialog').contains(document.activeElement)"), "Confirmation dialog did not receive focus");
  await evaluate("document.getElementById('appDialog').close('cancel')");
  await sleep(80);
  check(await evaluate("document.querySelectorAll('.mistake-card').length === 1"), "Canceling the dialog changed the mistake book");
  await evaluate(`(() => {
    window.__exportBlob = null;
    const originalCreate = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => { window.__exportBlob = blob; return originalCreate(blob); };
    HTMLAnchorElement.prototype.click = function () {};
  })()`);
  await evaluate("document.querySelector('[data-action=\"export-mistakes\"]').click()");
  await waitFor("window.__exportBlob instanceof Blob");
  const exportedHtml = await evaluate("window.__exportBlob.text()");
  check(exportedHtml.includes("人工智能专题复习错题本") && exportedHtml.includes("正确答案") && exportedHtml.includes("解析") && exportedHtml.includes("AI 生成") && exportedHtml.includes("@media print"), "Standalone mistake export is incomplete");

  // A later correct response must not erase the mistake.
  await evaluate("document.querySelector('[data-action=\"start-mistakes\"]').click()");
  await waitFor("!!document.querySelector('.quiz-card')");
  await evaluate(`(() => {
    const stem = document.querySelector('.quiz-card h1').textContent.trim();
    const question = AI_EXTRA_QUESTIONS.find(item => item.stem === stem);
    const correct = question.options[question.accepted[0]];
    [...document.querySelectorAll('.answer-option')].find(button => button.children[1].textContent.trim() === correct).click();
  })()`);
  await waitFor("!!document.querySelector('.answer-feedback.is-correct')");
  await sleep(350);
  await evaluate("document.querySelector('[data-action=\"next-question\"]').click()");
  await waitFor("!!document.querySelector('.result-card')");
  await screenshot("result-light-1440.png");
  await goHash("#mistakes");
  await waitFor("document.querySelectorAll('.mistake-card').length === 1");
  check(await evaluate("JSON.parse(localStorage.getItem('ai-review-progress-2026-v1')).mistakes.length === 1"), "Correct retry removed the mistake");

  // Chapter/count random filters keep the requested scope size.
  await goHash("#practice");
  await waitFor("document.getElementById('randomChapter') && document.getElementById('randomCount')");
  await evaluate(`(() => {
    const chapter = document.getElementById('randomChapter');
    chapter.value = 'ch5';
    chapter.dispatchEvent(new Event('change', { bubbles: true }));
    const count = document.getElementById('randomCount');
    count.value = '5';
    count.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('[data-action="start-random"]').click();
  })()`);
  await waitFor("!!document.querySelector('.quiz-card')");
  check(await evaluate("document.querySelector('.quiz-meta').textContent.includes('第 1 / 5 题')"), "Random filter did not respect count=5");
  check(await evaluate("document.querySelector('.quiz-card .question-id').textContent.trim().startsWith('#5')"), "Random filter did not respect chapter=ch5");

  // Width and route matrix, including screenshots for the required breakpoints.
  const routeChecks = [
    ["home", "#home", "document.querySelectorAll('.chapter-card').length === 6"],
    ["chapter", "#chapter/ch3", "document.querySelectorAll('.knowledge-section').length === 3"],
    ["practice", "#practice", "document.querySelectorAll('.picker-question').length === 60"],
    ["mistakes", "#mistakes", "document.querySelectorAll('.mistake-card').length === 1"]
  ];
  const widths = [1440, 1280, 390];
  const overflowReport = {};
  for (const width of widths) {
    await viewport(width, width === 390 ? 844 : 900, width === 390);
    overflowReport[width] = {};
    for (const [name, hash, ready] of routeChecks) {
      await goHash(hash);
      await waitFor(ready);
      const metrics = await overflow();
      overflowReport[width][name] = metrics.overflow;
      check(metrics.overflow <= 1, `${name} overflows by ${metrics.overflow}px at ${width}px`);
      const unnamedControls = await evaluate("[...document.querySelectorAll('button,a')].filter(el => !(el.innerText || '').trim() && !el.getAttribute('aria-label')).length");
      check(unnamedControls === 0, `${name} has ${unnamedControls} controls without an accessible name at ${width}px`);
    }
  }
  await goHash("#home");
  if (await evaluate("document.documentElement.dataset.theme === 'dark'")) {
    await evaluate("document.getElementById('themeToggle').click()");
  }
  await sleep(350);
  await viewport(390, 844, true);
  await waitFor("document.querySelectorAll('.chapter-card').length === 6");
  await screenshot("home-light-390.png");
  await goHash("#chapter/ch6");
  await waitFor("document.querySelectorAll('.knowledge-section').length === 3");
  await screenshot("chapter-light-390.png");
  await goHash("#practice");
  await waitFor("document.querySelectorAll('.picker-question').length === 60");
  await evaluate("document.querySelector('[data-action=\"start-random\"]').click()");
  await waitFor("!!document.querySelector('.quiz-card')");
  await screenshot("quiz-light-390.png");

  // HTTP static serving check: document, CSS, scripts and favicon all load.
  await viewport(1280, 900);
  await navigate(`${httpBase}/#home`);
  await waitFor("document.querySelectorAll('.chapter-card').length === 6");
  const resources = await evaluate("performance.getEntriesByType('resource').map(item => ({ name: item.name, size: item.transferSize }))");
  check(resources.length >= 4, "HTTP resources did not load");
  check(resources.every(item => `http://127.0.0.1:${server.address().port}`.startsWith(new URL(item.name).origin)), "Resource left the local origin");
  await screenshot("home-http-1280.png");

  const report = {
    result: "passed",
    fileUrl: fileBase,
    httpUrl: `${httpBase}/`,
    questions: await evaluate("AI_EXTRA_QUESTIONS.length"),
    resources: resources.map(item => item.name.split("/").pop()),
    overflow: overflowReport,
    runtimeErrors
  };
  await fsp.writeFile(path.join(shotDir, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  check(runtimeErrors.length === 0, `Runtime errors: ${runtimeErrors.join("; ")}`);
} finally {
  try { ws?.close(); } catch (_) {}
  try { chrome.kill(); } catch (_) {}
  await new Promise(resolve => server.close(resolve));
  await sleep(250);
  try { await fsp.rm(profileDir, { recursive: true, force: true }); } catch (_) {}
}
