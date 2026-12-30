// The size of the picture the model sees. A smaller picture is quicker to
// send and quicker to read, but small controls can be lost in it. Tapumo has
// always used 1440 pixels and JPEG 78, and that stays the default.
//
// Two ways to change it. The environment comes first, so a measurement can be
// taken without touching anybody's settings. The saved choice comes second,
// so the size can stay changed between runs.
const edge = 1440;
const quality = 78;
const limits = { edge: [640, 2160], quality: [40, 95] };

const number = (value, fallback, [low, high]) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < low || n > high) return fallback;
  return n;
};

// The same check the settings use, so a saved size and an accepted size
// cannot disagree.
const validEdge = (value) =>
  Number.isInteger(value) && value >= limits.edge[0] && value <= limits.edge[1];
const validQuality = (value) =>
  Number.isInteger(value) &&
  value >= limits.quality[0] &&
  value <= limits.quality[1];

// The zoom close-up is always sharp. It is a small part of the screen, and
// the model has to read a button in it.
const detail = 92;

function screenSize(config = {}, env = process.env) {
  return {
    edge: number(
      env.TAPUMO_SCREEN_EDGE ?? config.screenEdge,
      edge,
      limits.edge,
    ),
    quality: number(
      env.TAPUMO_SCREEN_QUALITY ?? config.screenQuality,
      quality,
      limits.quality,
    ),
    detail,
  };
}
module.exports = {
  screenSize,
  edge,
  quality,
  detail,
  limits,
  validEdge,
  validQuality,
};
