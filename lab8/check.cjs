"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = __dirname;
const results = [];

function run(name, fn) {
  try { fn(); results.push({ name, status: "passed" }); }
  catch (error) { results.push({ name, status: "failed", error: error.message }); }
}
function parseCsv(source) {
  const rows = []; let row = []; let field = ""; let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field.length === 0) quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      row.push(field); if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = []; field = ""; if (ch === "\r" && source[i + 1] === "\n") i += 1;
    } else field += ch;
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field");
  if (field.length > 0 || row.length > 0) { row.push(field); if (row.some((cell) => cell.length > 0)) rows.push(row); }
  if (rows.length < 2) throw new Error("CSV must contain a header and at least one row");
  const headers = rows[0];
  if (new Set(headers).size !== headers.length) throw new Error("CSV has duplicate headers");
  return rows.slice(1).map((cells, index) => {
    if (cells.length !== headers.length) throw new Error("CSV row " + (index + 2) + " has an incorrect cell count");
    return Object.fromEntries(headers.map((header, i) => [header, cells[i]]));
  });
}
function bool(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error("Expected true/false, received: " + value);
}
function number(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error("Expected a finite number, received: " + value);
  return parsed;
}
function readCsv(file, converters) {
  return parseCsv(fs.readFileSync(path.join(root, "data", file), "utf8")).map((row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, converters[key] ? converters[key](value) : value]))
  );
}
const studios = readCsv("studios.csv", { id: number, capacity: number, available: bool });
const equipment = readCsv("equipment.csv", { id: number, hourly_rate: number, available: bool });
const bookings = readCsv("bookings.csv", {
  id: number, studio_id: number, equipment_id: number, start_at: number, duration_hours: number, paid: bool
});
const seed = JSON.parse(fs.readFileSync(path.join(root, "data", "seed.json"), "utf8"));
const openapi = JSON.parse(fs.readFileSync(path.join(root, "docs", "openapi.json"), "utf8"));

run("CSV files contain 10 records each", () => {
  assert.equal(studios.length, 10); assert.equal(equipment.length, 10); assert.equal(bookings.length, 10);
});
run("CSV data matches seed.json exactly", () => {
  assert.deepEqual(seed.studios, studios); assert.deepEqual(seed.equipment, equipment); assert.deepEqual(seed.bookings, bookings);
});
run("Primary IDs are unique positive integers", () => {
  for (const [label, rows] of [["studios", studios], ["equipment", equipment], ["bookings", bookings]]) {
    const ids = rows.map((row) => row.id);
    assert.equal(new Set(ids).size, ids.length, label + " has duplicate IDs");
    assert.ok(ids.every((id) => Number.isInteger(id) && id > 0), label + " has invalid IDs");
  }
});
run("All booking references resolve", () => {
  const studioIds = new Set(studios.map((row) => row.id));
  const equipmentIds = new Set(equipment.map((row) => row.id));
  for (const booking of bookings) {
    assert.ok(studioIds.has(booking.studio_id), "booking " + booking.id + " has missing studio reference");
    assert.ok(equipmentIds.has(booking.equipment_id), "booking " + booking.id + " has missing equipment reference");
  }
});
run("Field values satisfy the declared model", () => {
  assert.ok(studios.every((row) => Number.isInteger(row.capacity) && row.capacity > 0));
  assert.ok(equipment.every((row) => ["camera", "audio", "support", "light"].includes(row.category)));
  assert.ok(equipment.every((row) => row.hourly_rate >= 0));
  assert.ok(bookings.every((row) => row.title.trim().length > 0));
  assert.ok(bookings.every((row) => Number.isInteger(row.duration_hours) && row.duration_hours > 0));
  assert.ok(bookings.every((row) => Number.isSafeInteger(row.start_at) && row.start_at > 1000000000000));
  assert.ok(bookings.every((row) => ["planned", "confirmed", "completed"].includes(row.status)));
});
run("Documented status distribution and sample record are correct", () => {
  const counts = bookings.reduce((acc, row) => { acc[row.status] = (acc[row.status] || 0) + 1; return acc; }, {});
  assert.deepEqual(counts, { planned: 4, confirmed: 3, completed: 3 });
  assert.equal(bookings.find((row) => row.id === 1).title, "Интервью для студсовета");
});
run("OpenAPI 3 contract defines all five CRUD operations", () => {
  assert.equal(openapi.openapi, "3.0.3");
  const collection = openapi.paths["/smirnov_241_bookings"];
  const item = openapi.paths["/smirnov_241_bookings/{id}"];
  assert.ok(collection && item);
  assert.ok(collection.get && collection.post);
  assert.ok(item.get && item.patch && item.delete);
  assert.ok(collection.get.parameters.some((p) => p.name === "status" && p.in === "query" && p.required === false));
  assert.ok(item.get.responses["404"] && item.patch.responses["404"] && item.delete.responses["404"]);
  assert.ok(collection.post.responses["400"]);
  assert.ok(openapi.components.schemas.CreateBooking.required.includes("duration_hours"));
  assert.equal(openapi.components.schemas.Booking.properties.start_at.format, "int64");
});
run("OpenAPI path parameter and PATCH body are correctly specified", () => {
  const item = openapi.paths["/smirnov_241_bookings/{id}"];
  assert.ok(item.parameters.some((parameter) => parameter.name === "id" && parameter.in === "path" && parameter.required === true && parameter.schema.type === "integer"));
  const patch = item.patch;
  const schema = patch.requestBody.content["application/json"].schema;
  assert.equal(schema.minProperties, 1);
  assert.equal(schema.additionalProperties, false);
  assert.ok(!schema.required || schema.required.length === 0, "PATCH fields must remain optional");
  for (const code of ["200", "400", "404"]) assert.ok(patch.responses[code], "PATCH response " + code + " is missing");
});
run("CSV headers match the three-table schema", () => {
  assert.deepEqual(Object.keys(studios[0]).sort(), ["available", "capacity", "id", "location", "name"]);
  assert.deepEqual(Object.keys(equipment[0]).sort(), ["available", "category", "hourly_rate", "id", "name"]);
  assert.deepEqual(Object.keys(bookings[0]).sort(), ["duration_hours", "equipment_id", "id", "paid", "start_at", "status", "studio_id", "title"]);
});
run("Documentation distinguishes the contract from a live Xano deployment", () => {
  const apiDoc = fs.readFileSync(path.join(root, "docs", "api.md"), "utf8");
  const report = fs.readFileSync(path.join(root, "docs", "report.md"), "utf8");
  assert.match(apiDoc, /не автоматически сгенерированная документация Xano/i);
  assert.match(report, /ещё требуют выполнения в аккаунте Xano/i);
});
const summary = {
  lab: "8 — Xano", checked_at: new Date().toISOString(),
  scope: "static project assets only; no live Xano workspace or endpoint was contacted",
  passed: results.filter((item) => item.status === "passed").length,
  failed: results.filter((item) => item.status === "failed").length, results
};
fs.mkdirSync(path.join(root, "evidence"), { recursive: true });
fs.writeFileSync(path.join(root, "evidence", "static-validation.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
if (summary.failed > 0) process.exitCode = 1;
