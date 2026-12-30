// Both Electron's video frame and the Linux compositor supply native pixels.
// Keep the two edges inside the requested rectangle and return what we drew.
function detailRect(width, height, { x, y, w, h }) {
  const left = Math.ceil((width * x) / 1000);
  const top = Math.ceil((height * y) / 1000);
  const wide = Math.floor((width * (x + w)) / 1000) - left;
  const tall = Math.floor((height * (y + h)) / 1000) - top;
  if (!(
    wide > 0 &&
    tall > 0 &&
    left >= 0 &&
    top >= 0 &&
    left + wide <= width &&
    top + tall <= height
  ))
    throw Error("Invalid region");
  return {
    rect: { x: left, y: top, width: wide, height: tall },
    region: {
      x: (left * 1000) / width,
      y: (top * 1000) / height,
      w: (wide * 1000) / width,
      h: (tall * 1000) / height,
    },
  };
}

// The size of the picture is chosen by the caller, so a smaller picture can
// be tried without changing anything else. The quality is a number out of a
// hundred, like the one Electron's JPEG encoder uses.
function drawScreen(canvas, source, rect, quality = 78, edge = 1440) {
  const { x, y, width, height } = rect;
  const scale = Math.min(1, edge / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  canvas.getContext("2d").drawImage(source, x, y, width, height, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality / 100);
}

// Freeze just this frame while encoding both images. Only the close-up goes
// to the model. The overview stays local for focus and later click checks.
function detailSample(canvas, video, box, size = {}) {
  const sample = new VideoFrame(video, { timestamp: 0 });
  try {
    const { displayWidth: width, displayHeight: height } = sample;
    const { rect, region } = detailRect(width, height, box);
    const { quality = 78, edge = 1440, detail = 92 } = size;
    return {
      frame: drawScreen(
        canvas,
        sample,
        { x: 0, y: 0, width, height },
        quality,
        edge,
      ),
      image: drawScreen(
        document.createElement("canvas"),
        sample,
        rect,
        detail,
        edge,
      ),
      region,
    };
  } finally {
    sample.close();
  }
}
if (typeof module !== "undefined")
  module.exports = { detailRect, drawScreen, detailSample };
