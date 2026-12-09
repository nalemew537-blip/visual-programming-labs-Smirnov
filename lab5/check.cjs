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
    viewport: { width: 1920, height: 1080 },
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

    async function importFromFile(file) {
    await page.goto(base + "/typebots/create", { waitUntil: "networkidle" });
    // The file input belongs to the import form even when its label is hidden.
    const input = page.locator('input[type="file"][accept*="json" i]');
    if (await input.count() === 1) {
      await input.setInputFiles(file);
    } else {
      const upload = page.getByRole("button", { name: /import a file/i });
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        upload.click(),
      ]);
      await chooser.setFiles(file);
    }
      await page.waitForURL(/\/typebots\/[^/]+\/edit\/?$/);
      await page.getByText("Start", {exact:true}).first().waitFor();
      const closeVideo = page.getByRole("button", {name:"Close", exact:true});
      if (await closeVideo.count() === 1 && await closeVideo.isVisible()) await closeVideo.click();
    }
    await importFromFile(path.resolve("lab5/exports/template-before.json"));
    await page.getByText("Welcom", {exact:true}).first().waitFor();
    await page.screenshot({path:path.join(shots, "template-before.png")});
    await importFromFile(flowPath);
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

    const editorText = await page.locator("body").innerText();
    const expectedEditorLabels = [
      "lab5-smirnov-bot — СДП УИР 241",
      "Приветствие",
      "Меню",
      "Погода",
      "Другой вопрос",
      "Расписание",
      "Open-Meteo",
      "Температура",
      "СДП УИР 241",
    ];
    const missingLabels = expectedEditorLabels.filter((label) => !editorText.includes(label));
    if (missingLabels.length > 0) {
      throw new Error("Imported editor is missing expected content: " + missingLabels.join(", "));
    }
    const importedFacts = {
      editorTitle: expectedEditorLabels[0],
      expectedGroupsVisible: ["Приветствие", "Меню", "Погода", "Другой вопрос", "Расписание"],
      variablesVisible: ["Имя", "Температура", "СДП УИР 241"],
      conditionAndWebhookContentVisible: true,
    };
    result.importedFlow = importedFacts;
    record("Import final JSON and verify flow in Typebot editor", "passed", importedFacts);

    // Use the actual authenticated editor's Publish control rather than guessing
    // a REST endpoint that may require a separate API token.
    const publishButton = page.getByRole("button", { name: /^publish$/i }).first();
    await publishButton.waitFor({ state: "visible", timeout: 30000 });
    await publishButton.click({ timeout: 30000 });
    await page.waitForFunction(
      () => [...document.querySelectorAll("button")].some((item) => item.textContent.trim() === "Published"),
      null,
      { timeout: 45000 }
    );
    await page.screenshot({ path: path.join(shots, "04-published-editor.png"), fullPage: true });
    await page.goto(base + "/typebots/" + botId + "/edit", {waitUntil:"networkidle"});
    // The board menu is the rightmost menu trigger on the flow toolbar.
    const menuButtons = page.locator('button[aria-haspopup="menu"]:visible');
    const menus = await menuButtons.evaluateAll(buttons => buttons.map((button, index) => {
      const box = button.getBoundingClientRect();
      return { index, x: box.x, y: box.y };
    }));
    const boardMenu = menus.filter(box => box.y >= 50 && box.y < 130).sort((a,b) => b.x-a.x)[0];
    if (!boardMenu) throw new Error("Cannot locate the flow toolbar menu");
    await menuButtons.nth(boardMenu.index).click();
    const downloadPending = page.waitForEvent("download");
    await page.getByText(/export (flow|bot|typebot)/i).first().click();
    const download = await downloadPending;
    const exportPath = path.join(out, "editor-export.json");
    await download.saveAs(exportPath);
    const exported = JSON.parse(fs.readFileSync(exportPath, "utf8"));
    if (exported.id !== botId || exported.name !== expectedEditorLabels[0])
      throw new Error("Exported file does not match the imported bot");
    record("Download published flow from the editor", "passed");
    const shareUrl = base + "/typebots/" + botId + "/share";
    await page.goto(shareUrl, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(shots, "05-share.png"), fullPage: true });
    const shareBody = await page.locator("body").innerText();
    const publicId = await page.locator("p.truncate").first().evaluate((element) => {
      const row = element.parentElement;
      const preview = row?.querySelector("button");
      return preview?.textContent?.trim() ?? "";
    });
    if (!publicId || !/^[a-zA-Z0-9-]+$/.test(publicId)) {
      throw new Error("Share page did not expose a valid editable public ID. ID=" + publicId + "; page text: " + shareBody.slice(0, 2500));
    }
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
    await page.getByRole("button", {name: "Отправить", exact: true}).last().click();
    await page.getByText(/Для актуального расписания/).waitFor({ timeout: 30000 });
    await page.screenshot({ path: path.join(shots, "06-viewer-condition.png"), fullPage: true });
    record("Viewer greeting and condition branch", "passed", {
      nameEntered: "Арсений",
      question: "расписание",
      branch: "Расписание",
    });

    // Start fresh viewer sessions so prior answers cannot select a branch.
    for (const scenario of ["fallback", "weather"]) {
      const guest = await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
      try {
        const chat = await guest.newPage();
        await chat.goto(publicUrl);
        const input = chat.locator('input[type="text"], textarea').first();
        await input.fill("Анна");
        await input.press("Enter");
        if (scenario === "fallback") {
          await chat.getByText("Другой вопрос", {exact:true}).last().click();
          await chat.locator("textarea").last().fill("Как подготовить отчёт?");
          await chat.getByRole("button", {name:"Отправить", exact:true}).last().click();
          await chat.getByText(/Спасибо за вопрос!/).waitFor();
        } else {
          await chat.getByText("Погода в Гродно", {exact:true}).last().click();
          await chat.getByText(/Температура в Гродно:/).waitFor();
          const message = chat.getByText(/Температура в Гродно:.*°C/s).last();
          const answer = await message.innerText();
          await chat.getByText("Как обновляются данные?", {exact:true}).last().waitFor();
          result.weatherAnswer = answer.trim().slice(0, 250);
          if (!/Гродно:\s*[-−]?\d+(?:[.,]\d+)?\s*°C/.test(answer)) {
            await chat.screenshot({
              path: path.join(shots, "viewer-weather-failure.png"),
              animations: "disabled",
            });
            record("Viewer weather", "failed", { answer: result.weatherAnswer });
            throw Error("Typebot Viewer did not display a numeric Open-Meteo temperature");
          }
        }
        await chat.screenshot({path:path.join(shots,"viewer-"+scenario+".png"), animations:"disabled"});
        record("Viewer "+scenario, "passed");
      } finally {
        await guest.close();
      }
    }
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
