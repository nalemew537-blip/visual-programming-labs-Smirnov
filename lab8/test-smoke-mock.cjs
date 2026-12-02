"use strict";

const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");

const root = __dirname;
const seed = JSON.parse(fs.readFileSync(path.join(root, "data", "seed.json"), "utf8"));
let bookings = structuredClone(seed.bookings);
let nextId = Math.max(0, ...bookings.map((row) => row.id)) + 1;

function send(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(payload));
}

async function readBody(request) {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1");
    const prefix = "/smirnov_241_bookings";
    if (!url.pathname.startsWith(prefix)) return send(response, 404, { status: "error", message: "Not found" });
    const suffix = url.pathname.slice(prefix.length).replace(/^\/+/, "");
    const id = suffix ? Number(suffix) : null;

    if (request.method === "GET" && id === null) {
      const status = url.searchParams.get("status");
      const data = status ? bookings.filter((row) => row.status === status) : bookings;
      return send(response, 200, { status: "ok", data });
    }

    if (request.method === "GET" && Number.isInteger(id)) {
      const record = bookings.find((row) => row.id === id);
      return record
        ? send(response, 200, { status: "ok", data: record })
        : send(response, 404, { status: "error", message: "Booking not found" });
    }

    if (request.method === "POST" && id === null) {
      const body = await readBody(request);
      const studioExists = seed.studios.some((row) => row.id === body.studio_id);
      const equipmentExists = seed.equipment.some((row) => row.id === body.equipment_id);
      if (!body.title || !Number.isInteger(body.duration_hours) || body.duration_hours <= 0 || !studioExists || !equipmentExists) {
        return send(response, 400, { status: "error", message: "Invalid booking" });
      }
      const record = { id: nextId++, ...body };
      bookings.push(record);
      return send(response, 201, { status: "ok", data: record });
    }

    if (request.method === "PATCH" && Number.isInteger(id)) {
      const index = bookings.findIndex((row) => row.id === id);
      if (index < 0) return send(response, 404, { status: "error", message: "Booking not found" });
      const body = await readBody(request);
      if (!Object.keys(body).length) return send(response, 400, { status: "error", message: "Empty patch" });
      bookings[index] = { ...bookings[index], ...body };
      return send(response, 200, { status: "ok", data: bookings[index] });
    }

    if (request.method === "DELETE" && Number.isInteger(id)) {
      const index = bookings.findIndex((row) => row.id === id);
      if (index < 0) return send(response, 404, { status: "error", message: "Booking not found" });
      bookings.splice(index, 1);
      return send(response, 200, { status: "ok", data: { id, deleted: true } });
    }

    return send(response, 405, { status: "error", message: "Method not allowed" });
  } catch (error) {
    return send(response, 500, { status: "error", message: error.message });
  }
});

(async () => {
  const result = {
    lab: "8 — Xano",
    scope: "mock contract test only; does not connect to or verify a live Xano workspace",
  };

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = "http://127.0.0.1:" + address.port;

  try {
    const child = spawn(process.execPath, [path.join(root, "smoke-test.mjs")], {
      cwd: root,
      env: { ...process.env, XANO_API_BASE_URL: baseUrl },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });

    const exitCode = await new Promise((resolve, reject) => {
      child.on("error", reject);
      child.on("close", resolve);
    });

    result.exitCode = exitCode;
    result.smokeTest = stdout.trim() ? JSON.parse(stdout) : null;
    result.stderr = stderr.trim();
    result.passed = exitCode === 0 && result.smokeTest?.status === "passed";

    const evidence = path.join(root, "evidence");
    fs.mkdirSync(evidence, { recursive: true });
    fs.writeFileSync(path.join(evidence, "mock-smoke-test.json"), JSON.stringify(result, null, 2) + "\n");

    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
