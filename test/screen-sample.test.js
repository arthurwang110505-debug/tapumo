const test = require("node:test");
const assert = require("node:assert/strict");
const { drawScreen, detailRect } = require("../app/screen-sample");

// A canvas that remembers what it was asked to draw, so the size of the
// picture can be checked without a browser.
function canvas() {
  const drawn = [];
  return {
    width: 0,
    height: 0,
    drawn,
    getContext: () => ({
      drawImage: (source, ...rest) => drawn.push(rest),
    }),
    toDataURL: (type, quality) => type + ":" + quality,
  };
}

test("the picture keeps the size Tapumo has always used", () => {
  const c = canvas();
  const url = drawScreen(c, {}, { x: 0, y: 0, width: 2560, height: 1440 });
  assert.equal(c.width, 1440);
  assert.equal(c.height, 810);
  assert.equal(url, "image/jpeg:0.78");
});

test("a smaller edge makes a smaller picture", () => {
  for (const [edge, wide, tall] of [
    [1280, 1280, 720],
    [1152, 1152, 648],
    [1024, 1024, 576],
    [960, 960, 540],
  ]) {
    const c = canvas();
    drawScreen(c, {}, { x: 0, y: 0, width: 2560, height: 1440 }, 68, edge);
    assert.equal(c.width, wide);
    assert.equal(c.height, tall);
  }
});

test("the quality of the picture can be changed", () => {
  const c = canvas();
  const url = drawScreen(
    c,
    {},
    { x: 0, y: 0, width: 800, height: 600 },
    70,
    1440,
  );
  assert.equal(url, "image/jpeg:0.7");
  // A picture that is already small enough is not made larger.
  assert.equal(c.width, 800);
  assert.equal(c.height, 600);
});

test("a tall screen is scaled by its long side", () => {
  const c = canvas();
  drawScreen(c, {}, { x: 0, y: 0, width: 1440, height: 2560 }, 78, 720);
  assert.equal(c.width, 405);
  assert.equal(c.height, 720);
});

test("a close-up keeps the shape it was given", () => {
  const { rect, region } = detailRect(2560, 1440, {
    x: 250,
    y: 500,
    w: 200,
    h: 150,
  });
  assert.deepEqual(rect, { x: 640, y: 720, width: 512, height: 216 });
  assert.equal(region.x, 250);
  assert.equal(region.y, 500);
});
