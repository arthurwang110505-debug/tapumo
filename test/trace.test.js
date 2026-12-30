const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const file = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), "tapumo-trace-")),
  "trace.jsonl",
);
process.env.TAPUMO_TRACE = file;
const trace = require("../app/trace");

const lines = () =>
  fs
    .readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));

test("a phase records how long it took", () => {
  const end = trace.phase("capture");
  end();
  const [entry] = lines();
  assert.equal(entry.name, "capture");
  assert.equal(typeof entry.ms, "number");
  assert.ok(entry.ms >= 0);
});

test("what the caller measured is kept, and never the screen", () => {
  const end = trace.phase("request", { turn: "t1" });
  end({ failed: true });
  const entry = lines().at(-1);
  assert.equal(entry.turn, "t1");
  assert.equal(entry.failed, true);
  assert.ok(!("image" in entry));
});

test("a turn can be told apart from another one", () => {
  const first = trace.id();
  const second = trace.id();
  assert.notEqual(first, second);
  assert.equal(typeof first, "string");
});
