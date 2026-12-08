"use strict";
/* Live Xano smoke test. Set XANO_API_BASE_URL to the API group base URL. */
import assert from "node:assert/strict";
const rawBase = process.env.XANO_API_BASE_URL;
if (!rawBase) { console.error("Set XANO_API_BASE_URL first. See lab8/docs/xano-setup.md."); process.exit(2); }
const base = rawBase.replace(/\/+$/, "");
const collectionPath = (process.env.XANO_BOOKINGS_PATH || "/smirnov_241_bookings").replace(/^\/?/, "/");
const collectionUrl = base + collectionPath;
const headers = { "Content-Type": "application/json" };
if (process.env.XANO_API_KEY) headers.Authorization = "Bearer " + process.env.XANO_API_KEY;

async function request(url, method, body) {
  const response = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { status: response.status, body: json, text };
}
function dataOf(result) {
  return result.body && Object.prototype.hasOwnProperty.call(result.body, "data") ? result.body.data : result.body;
}
function assertOkEnvelope(result, expectedStatus) {
  assert.equal(result.status, expectedStatus, "unexpected HTTP status; body=" + result.text);
  assert.ok(result.body && result.body.status === "ok", "expected success envelope");
}
(async () => {
  const tests = []; let createdId = null;
  try {
    const all = await request(collectionUrl, "GET");
    assertOkEnvelope(all, 200); assert.ok(Array.isArray(dataOf(all))); assert.equal(dataOf(all).length, 10);
    tests.push({ test: "GET list", status: "passed", records: dataOf(all).length });

    const filtered = await request(collectionUrl + "?status=planned", "GET");
    assertOkEnvelope(filtered, 200); assert.equal(dataOf(filtered).length, 4);
    tests.push({ test: "GET list filtered by status", status: "passed", records: dataOf(filtered).length });

    const one = await request(collectionUrl + "/1", "GET");
    assertOkEnvelope(one, 200); assert.equal(dataOf(one).title, "Интервью для студсовета");
    tests.push({ test: "GET by ID", status: "passed", id: 1 });

    const invalid = await request(collectionUrl, "POST", {
      title: "Invalid duration test", studio_id: 1, equipment_id: 1,
      start_at: Date.now() + 86400000, duration_hours: 0, status: "planned", paid: false
    });
    assert.equal(invalid.status, 400, "duration_hours=0 must return HTTP 400");
    tests.push({ test: "POST rejects duration_hours=0", status: "passed" });

    const invalidReference = await request(collectionUrl, "POST", {
      title: "Invalid reference test", studio_id: 999999, equipment_id: 1,
      start_at: Date.now() + 86400000, duration_hours: 1, status: "planned", paid: false
    });
    assert.equal(invalidReference.status, 400, "nonexistent Table Reference must return HTTP 400");
    tests.push({ test: "POST rejects nonexistent studio reference", status: "passed" });

    const missingPatch = await request(collectionUrl + "/999999999", "PATCH", { status: "confirmed" });
    assert.equal(missingPatch.status, 404, "PATCH of missing record must return HTTP 404");
    tests.push({ test: "PATCH missing ID returns 404", status: "passed" });

    const missingDelete = await request(collectionUrl + "/999999999", "DELETE");
    assert.equal(missingDelete.status, 404, "DELETE of missing record must return HTTP 404");
    tests.push({ test: "DELETE missing ID returns 404", status: "passed" });

    const created = await request(collectionUrl, "POST", {
      title: "Smoke test " + new Date().toISOString(), studio_id: 1, equipment_id: 1,
      start_at: Date.now() + 172800000, duration_hours: 1, status: "planned", paid: false
    });
    assert.ok([200, 201].includes(created.status), "POST should return 200 or 201; body=" + created.text);
    assert.ok(created.body && created.body.status === "ok", "POST should return success envelope");
    createdId = dataOf(created).id;
    assert.ok(Number.isInteger(createdId), "POST response must contain the new numeric id");
    tests.push({ test: "POST create", status: "passed", id: createdId });

    const patched = await request(collectionUrl + "/" + createdId, "PATCH", { status: "confirmed" });
    assertOkEnvelope(patched, 200); assert.equal(dataOf(patched).status, "confirmed");
    tests.push({ test: "PATCH update", status: "passed", id: createdId });

    const deleted = await request(collectionUrl + "/" + createdId, "DELETE");
    assertOkEnvelope(deleted, 200); assert.equal(dataOf(deleted).deleted, true);
    const deletedId = dataOf(deleted).id; createdId = null;
    tests.push({ test: "DELETE", status: "passed", id: deletedId });

    const afterDelete = await request(collectionUrl + "/" + deletedId, "GET");
    assert.equal(afterDelete.status, 404); tests.push({ test: "GET after DELETE returns 404", status: "passed" });

    const missing = await request(collectionUrl + "/999999999", "GET");
    assert.equal(missing.status, 404); tests.push({ test: "GET missing ID returns 404", status: "passed" });

    console.log(JSON.stringify({ status: "passed", tests }, null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: "failed", error: error.message, tests }, null, 2));
    process.exitCode = 1;
  } finally {
    if (createdId !== null) { try { await request(collectionUrl + "/" + createdId, "DELETE"); } catch {} }
  }
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
