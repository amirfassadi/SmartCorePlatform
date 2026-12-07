import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const directory = new URL("../", import.meta.url);
const schema = JSON.parse(
  await readFile(new URL("operation-v1.schema.json", directory), "utf8"),
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(schema);

const validateTimestamp = ajv.getSchema(
  "operation-v1.schema.json#/$defs/Timestamp",
);
const validateRequest = ajv.getSchema(
  "operation-v1.schema.json#/$defs/TradingRequestCreate",
);
const validateResponse = ajv.getSchema(
  "operation-v1.schema.json#/$defs/TradingRequestCreateResponse",
);
const validateError = ajv.getSchema(
  "operation-v1.schema.json#/$defs/OperationError",
);

assert.ok(validateTimestamp);
assert.ok(validateRequest);
assert.ok(validateResponse);
assert.ok(validateError);

async function example(name) {
  return JSON.parse(await readFile(new URL(`examples/${name}`, directory), "utf8"));
}

test("rejects February 30", () => {
  assert.equal(validateTimestamp("2026-02-30T00:00:00Z"), false);
});

test("rejects April 31", () => {
  assert.equal(validateTimestamp("2026-04-31T00:00:00Z"), false);
});

test("rejects February 29 in a non-leap year", () => {
  assert.equal(validateTimestamp("2025-02-29T00:00:00Z"), false);
});

test("accepts February 29 in a leap year", () => {
  assert.equal(validateTimestamp("2024-02-29T00:00:00Z"), true);
});

test("accepts a valid UTC timestamp", () => {
  assert.equal(validateTimestamp("2026-11-30T00:33:24Z"), true);
});

test("accepts a valid timestamp with an offset", () => {
  assert.equal(validateTimestamp("2026-11-30T04:03:24+03:30"), true);
});

test("rejects a timestamp without a time zone", () => {
  assert.equal(validateTimestamp("2026-11-30T00:33:24"), false);
});

test("accepts the existing valid request examples", async () => {
  for (const name of [
    "web-operation-request.json",
    "future-interface-operation-request.json",
  ]) {
    assert.equal(validateRequest(await example(name)), true, name);
  }
});

test("accepts the existing success and error examples", async () => {
  assert.equal(
    validateResponse(await example("operation-success.json")),
    true,
  );
  assert.equal(validateError(await example("operation-error.json")), true);
});

test("rejects the existing invalid request example", async () => {
  assert.equal(
    validateRequest(await example("invalid-operation-request.json")),
    false,
  );
});
