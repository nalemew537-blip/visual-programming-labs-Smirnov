"use strict";

const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const base = "http://localhost:8080";
const viewer = "http://127.0.0.1:8081";
const email = "lab5@example.com";
const out = "lab5/evidence";
const shots = "lab5/screenshots";
const flowPath = path.resolve("lab5/exports/flow-01-faq.json");

const result = {
  lab: "5 — Typebot",
  target: "disposable self-hosted Typebot instance in GitHub Actions",
  checks: [],
  apiErrors: [],
  pageErrors: [],
};

const record = (name, status, details) => {
  result.checks.push({ name, status, ...(details ? { details } : {}) });
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  fs.mkdirSync(shots, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    locale: "en-US",
  });
  const page = await context.newPage();

  page.on("pageerror", (error) => {
    result.pageErrors.push(String(error.message).slice(0, 500));
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      result.pageErrors.push(String(message.text()).slice(0, 500));
    }
  });
  page.on("response", async (response) => {
    if (response.status() < 400 || !response.url().startsWith(base)) return;
    let body = "";
    try { body = await response.text(); } catch {}
    let pathname = "";
    try { pathname = new URL(response.url()).pathname; } catch {}
    result.apiErrors.push({
      method: response.request().method(),
      status: response.status(),
      path: pathname,
      body: body.slice(0, 1200),
    });
  });

  try {
    await page.goto(base + "/register", { waitUntil: "domcontentloaded" });
    await page.locator('input[type="email"]').waitFor({ timeout: 60000 });
    await page.screenshot({ path: path.join(shots, "01-registration.png") });
    await page.locator('input[type="email"]').fill(email);
    await page.locator('button[type="submit"]').click();

    let mail;
    for (let i = 0; i < 45; i += 1) {
      const response = await fetch("http://localhost:8025/api/v1/messages");
      const data = await response.json();
      if (data.messages && data.messages.length > 0) {
        mail = await fetch(
          "http://localhost:8025/api/v1/message/" + data.messages[0].ID
        ).then((r) => r.json());
        break;
      }
      await page.waitForTimeout(1000);
    }
    if (!mail) throw new Error("Local verification email was not received");

    const mailBody = String(mail.Text || "") + " " + String(mail.HTML || "");
    const links = mailBody.replaceAll("&amp;", "&").match(/https?:\/\/[^\s"'<>]+/g) || [];
    let token;
    for (const link of links) {
      try {
        const url = new URL(link);
        const candidate = url.searchParams.get("token");
        if (candidate && /^\d{6}$/.test(candidate)) {
          token = candidate;
          break;
        }
      } catch {}
    }
    if (!token) token = String(mail.Text || "").match(/\b\d{6}\b/)?.[0];
    if (!token) throw new Error("Verification code could not be extracted from local Mailpit");

    const otp = page.locator('input[autocomplete="one-time-code"], input[data-input-otp]').first();
    if (await otp.isVisible().catch(() => false)) {
      await otp.fill(token);
      await otp.press("Enter").catch(() => {});
    } else {
      const callback = new URL(base + "/api/auth/callback/nodemailer");
      callback.searchParams.set("token", token);
      callback.searchParams.set("email", email);
      callback.searchParams.set("callbackUrl", base + "/typebots");
      await page.goto(callback.toString(), { waitUntil: "domcontentloaded" });
    }

    await page.waitForTimeout(2000);
    const sessionResponse = await page.request.get(base + "/api/auth/session");
    const session = await sessionResponse.json().catch(() => ({}));
    if (!session.user) throw new Error("Typebot session was not authenticated");
    record("Register and authenticate local owner", "passed");
    await page.goto(base + "/typebots", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    const workspaceInput = page.getByRole("textbox", { name: /workspace/i }).first();
    if (await workspaceInput.isVisible().catch(() => false)) {
      await workspaceInput.fill("Smirnov / СДП УИР 241");
      await page.getByRole("button", { name: /create|continue/i }).first().click();
      await page.waitForTimeout(1500);
    }
    await page.screenshot({ path: path.join(shots, "02-workspace.png") });

    await page.goto(base + "/typebots/create", { waitUntil: "domcontentloaded" });
    const importInput = page.locator('input[type="file"]').first();
    await importInput.waitFor({ state: "attached", timeout: 45000 });
    await importInput.setInputFiles(flowPath);

    try {
      await page.waitForFunction(
        () => /^\/typebots\/[^/]+\/edit\/?$/.test(window.location.pathname),
        null,
        { timeout: 45000 }
      );
    } catch (error) {
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(shots, "03-import-failure.png"), fullPage: true });
      const body = (await page.locator("body").innerText().catch(() => "")).slice(0, 3500);
      const alerts = await page.locator('[role="alert"], [data-sonner-toast]').allInnerTexts().catch(() => []);
      throw new Error(
        "Import did not open the editor. URL=" + page.url() +
        "; alerts=" + JSON.stringify(alerts) +
        "; body=" + body
      );
    }

    const match = new URL(page.url()).pathname.match(/^\/typebots\/([^/]+)\/edit\/?$/);
    if (!match) throw new Error("Imported typebot ID could not be read from " + page.url());
    const botId = match[1];
    result.botId = botId;
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(shots, "03-imported-flow.png"), fullPage: true });

    const getBot = await page.request.get(base + "/api/v1/typebots/" + botId);
    if (!getBot.ok()) throw new Error("Imported bot API returned HTTP " + getBot.status());
    const payload = await getBot.json();
    const bot = payload.typebot;
    if (!bot) throw new Error("Typebot API response did not contain typebot");
    const groupTitles = (bot.groups || []).map((group) => group.title);
    const variableNames = (bot.variables || []).map((variable) => variable.name);
    const allBlocks = (bot.groups || []).flatMap((group) => group.blocks || []);
    const blockTypes = allBlocks.map((block) => block.type);
    const importedFacts = {
      name: bot.name,
      groupCount: groupTitles.length,
      groupTitles,
      variableNames,
      hasCondition: blockTypes.includes("Condition"),
      hasWebhook: blockTypes.includes("Webhook"),
    };
    result.importedFlow = importedFacts;

    if (!String(bot.name).includes("lab5-smirnov-bot")) {
      throw new Error("Imported typebot name did not match the project");
    }
    if (groupTitles.length !== 10 || variableNames.length !== 4) {
      throw new Error("Imported typebot has an unexpected number of groups or variables");
    }
    if (!groupTitles.includes("Расписание") || !blockTypes.includes("Condition") || !blockTypes.includes("Webhook")) {
      throw new Error("Imported flow is missing the schedule, condition or webhook block");
    }
    record("Import final JSON into Typebot editor", "passed", importedFacts);

    const publishButton = page.getByRole("button", { name: /^publish$/i }).first();
    await publishButton.waitFor({ state: "visible", timeout: 20000 });
    await publishButton.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(shots, "04-published-editor.png"), fullPage: true });

    const shareUrl = base + "/typebots/" + botId + "/share";
    await page.goto(shareUrl, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(shots, "05-share.png"), fullPage: true });

    const refreshed = await page.request.get(base + "/api/v1/typebots/" + botId);
    if (!refreshed.ok()) throw new Error("Could not read the typebot after publish");
    const refreshedData = await refreshed.json();
    let publicId = refreshedData.typebot?.publicId;
    if (!publicId) {
      const publishedResponse = await page.request.get(
        base + "/api/v1/typebots/" + botId + "/publishedTypebot"
      );
      if (publishedResponse.ok()) {
        const publishedData = await publishedResponse.json();
        publicId = publishedData.publishedTypebot?.publicId;
      }
    }
    if (!publicId) {
      const shareInputs = await page.locator("input").evaluateAll((els) => els.map((el) => el.value));
      const candidate = shareInputs.find((value) => value.includes("/"));
      if (candidate) publicId = candidate.split("/").filter(Boolean).pop();
    }
    if (!publicId) throw new Error("Publish did not produce a public Typebot ID");
    const publicUrl = viewer + "/" + publicId;
    result.localViewerUrl = publicUrl;
    record("Publish Typebot and obtain viewer URL", "passed", { publicUrl });

    await page.goto(publicUrl, { waitUntil: "domcontentloaded" });
    const nameInput = page.locator('input[type="text"], textarea').first();
    await nameInput.waitFor({ state: "visible", timeout: 30000 });
    await nameInput.fill("Арсений");
    await nameInput.press("Enter");
    await page.getByText("Другой вопрос", { exact: true }).last().click({ timeout: 30000 });

    const questionInput = page.locator('textarea, input[type="text"]').last();
    await questionInput.waitFor({ state: "visible", timeout: 20000 });
    await questionInput.fill("расписание");
    await questionInput.press("Enter");
    await page.getByText(/Для актуального расписания/).waitFor({ timeout: 30000 });
    await page.screenshot({ path: path.join(shots, "06-viewer-condition.png"), fullPage: true });
    record("Viewer greeting and condition branch", "passed", {
      nameEntered: "Арсений",
      question: "расписание",
      branch: "Расписание",
    });

    result.status = "passed";
  } catch (error) {
    result.status = "failed";
    result.error = String(error.message).slice(0, 3500);
    try {
      if (!fs.existsSync(path.join(shots, "03-import-failure.png"))) {
        await page.screenshot({ path: path.join(shots, "99-failure.png"), fullPage: true });
      }
    } catch {}
    process.exitCode = 1;
  } finally {
    fs.writeFileSync(path.join(out, "results.json"), JSON.stringify(result, null, 2) + "\n");
    console.log(JSON.stringify(result, null, 2));
    await browser.close();
  }
})().catch((error) => {
  console.error("Typebot runtime test crashed: " + error.message);
  process.exitCode = 1;
});
