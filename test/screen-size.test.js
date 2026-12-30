const test = require("node:test");
const assert = require("node:assert/strict");
const { screenSize, edge, quality, limits } = require("../app/screen-size");

test("the picture keeps the size Tapumo has always used", () => {
  assert.deepEqual(screenSize({}, {}), {
    edge: 1440,
    quality: 78,
    detail: 92,
  });
  assert.equal(edge, 1440);
  assert.equal(quality, 78);
});

test("a smaller picture can be asked for, and a saved one is kept", () => {
  assert.equal(screenSize({ screenEdge: 1024 }, {}).edge, 1024);
  assert.equal(screenSize({ screenQuality: 70 }, {}).quality, 70);
  assert.equal(screenSize({}, { TAPUMO_SCREEN_EDGE: "960" }).edge, 960);
  assert.equal(screenSize({}, { TAPUMO_SCREEN_QUALITY: "66" }).quality, 66);
});

test("the environment wins over the saved choice", () => {
  const size = screenSize(
    { screenEdge: 1024, screenQuality: 70 },
    { TAPUMO_SCREEN_EDGE: "1280", TAPUMO_SCREEN_QUALITY: "72" },
  );
  assert.equal(size.edge, 1280);
  assert.equal(size.quality, 72);
});

test("a size that makes no sense is ignored", () => {
  for (const value of [0, -1, 12.5, "wide", null, undefined, 9999]) {
    assert.equal(screenSize({ screenEdge: value }, {}).edge, 1440);
    assert.equal(screenSize({ screenQuality: value }, {}).quality, 78);
  }
});

test("the limits are the ones the picture can use", () => {
  assert.deepEqual(limits, { edge: [640, 2160], quality: [40, 95] });
  assert.equal(screenSize({ screenEdge: limits.edge[0] }, {}).edge, 640);
  assert.equal(screenSize({ screenEdge: limits.edge[1] }, {}).edge, 2160);
  assert.equal(screenSize({ screenEdge: limits.edge[1] + 1 }, {}).edge, 1440);
});
