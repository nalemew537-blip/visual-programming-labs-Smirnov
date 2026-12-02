"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const dir = __dirname;
const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, status: "passed" }); }
  catch (error) { results.push({ name, status: "failed", error: error.message }); }
}
const flow = JSON.parse(fs.readFileSync(path.join(dir, "exports", "flow-01-faq.json"), "utf8"));
const template = JSON.parse(fs.readFileSync(path.join(dir, "exports", "template-before.json"), "utf8"));
const groups = flow.groups || [];
const edges = flow.edges || [];
const events = flow.events || [];
const variables = flow.variables || [];
const groupIds = new Set(groups.map((x) => x.id));
const blockMap = new Map();
const itemIds = new Set();
const edgeIds = new Set(edges.map((x) => x.id));
const variableIds = new Set(variables.map((x) => x.id));
for (const group of groups) for (const block of group.blocks || []) {
  blockMap.set(block.id, block);
  for (const item of block.items || []) itemIds.add(item.id);
}
function walk(value, fn) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) return value.forEach((item) => walk(item, fn));
  fn(value);
  Object.values(value).forEach((item) => walk(item, fn));
}
test("Both source and customized Typebot JSON files parse", () => {
  assert.equal(flow.version, "6.1");
  assert.ok(template.id && template.groups && template.events);
  assert.match(flow.name, /СДП УИР 241/);
});
test("Customized flow contains 10 groups and 4 variables", () => {
  assert.equal(groups.length, 10);
  assert.equal(variables.length, 4);
  assert.deepEqual(new Set(variables.map((x) => x.name)), new Set(["Имя", "Вопрос", "Температура", "Группа"]));
});
test("All event, group, block, item, edge and variable IDs are unique", () => {
  const all = [];
  for (const event of events) all.push(event.id);
  for (const group of groups) {
    all.push(group.id);
    for (const block of group.blocks || []) {
      all.push(block.id);
      for (const item of block.items || []) all.push(item.id);
    }
  }
  for (const edge of edges) all.push(edge.id);
  for (const variable of variables) all.push(variable.id);
  assert.equal(new Set(all).size, all.length, "duplicate identifier found");
});
test("All graph edges resolve to existing events, blocks, items and groups", () => {
  for (const edge of edges) {
    const from = edge.from || {};
    const to = edge.to || {};
    if (from.eventId) assert.ok(events.some((x) => x.id === from.eventId), "unknown event " + from.eventId);
    if (from.blockId) assert.ok(blockMap.has(from.blockId), "unknown source block " + from.blockId);
    if (from.itemId) assert.ok(itemIds.has(from.itemId), "unknown source item " + from.itemId);
    if (to.groupId) assert.ok(groupIds.has(to.groupId), "unknown target group " + to.groupId);
    if (to.blockId) assert.ok(blockMap.has(to.blockId), "unknown target block " + to.blockId);
  }
  for (const event of events) if (event.outgoingEdgeId) assert.ok(edgeIds.has(event.outgoingEdgeId));
  for (const block of blockMap.values()) {
    if (block.outgoingEdgeId) assert.ok(edgeIds.has(block.outgoingEdgeId));
    for (const item of block.items || []) if (item.outgoingEdgeId) assert.ok(edgeIds.has(item.outgoingEdgeId));
  }
});
test("All variable references point to declared variables", () => {
  walk(flow, (object) => {
    if (typeof object.variableId === "string") assert.ok(variableIds.has(object.variableId), "unknown variable " + object.variableId);
  });
});
test("Greeting flow includes name input, group variable and empty-name condition", () => {
  const blocks = [...blockMap.values()];
  const nameInput = blocks.find((x) => x.id === "lab5-name-input");
  const groupSet = blocks.find((x) => x.id === "lab5-set-group");
  const condition = blocks.find((x) => x.id === "lab5-condition");
  assert.equal(nameInput.type, "text input");
  assert.equal(nameInput.options.variableId, "lab5-name-variable-0001");
  assert.equal(groupSet.type, "Set variable");
  assert.equal(groupSet.options.expressionToEvaluate, "СДП УИР 241");
  assert.equal(condition.type, "Condition");
  const comparison = condition.items[0].content.comparisons[0];
  assert.equal(comparison.variableId, "lab5-question-var-0001");
  assert.equal(comparison.comparisonOperator, "Equal to");
  assert.equal(comparison.value, "расписание");
});
test("Weather HTTP request uses Open-Meteo and maps temperature", () => {
  const webhook = blockMap.get("lab5-weather-http");
  assert.equal(webhook.type, "Webhook");
  assert.equal(webhook.options.webhook.method, "GET");
  assert.equal(webhook.options.webhook.url, "https://api.open-meteo.com/v1/forecast");
  assert.ok(webhook.options.webhook.queryParams.some((x) => x.key === "current" && x.value === "temperature_2m"));
  assert.ok(webhook.options.responseVariableMapping.some((x) => x.variableId === "lab5-temp-variable-0001"));
});
test("Original template is retained separately from the customized flow", () => {
  assert.notEqual(template.name, flow.name);
  assert.ok(template.groups.length > 0);
});
const summary = {
  lab: "5 — Typebot",
  scope: "static Typebot export validation; live import and publication are not included",
  passed: results.filter((x) => x.status === "passed").length,
  failed: results.filter((x) => x.status === "failed").length,
  results
};
const evidence = path.join(dir, "evidence");
fs.mkdirSync(evidence, { recursive: true });
fs.writeFileSync(path.join(evidence, "static-validation.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
if (summary.failed) process.exitCode = 1;
