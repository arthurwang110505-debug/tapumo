// Opt-in. Measures what a smaller screen picture costs and saves on the real
// service. It sends the seven published pointing fixtures to the provider and
// scores every answer against the original pixels, so a smaller picture can
// be compared with the one Tapumo sends today.
//
//   AGNES_API_KEY=… node scripts/start.js scripts/agnes-sweep.js
//
// The key, the address and the model come from the environment. The sizes to
// try come from TAPUMO_SWEEP_SIZES, as a list of edge:quality pairs. Every
// line of the result is written to docs/benchmarks/agnes-resolution.jsonl.
//
// The request is the one Tapumo sends: the same instructions, the same
// desktop tool, the same picture and the same stream. Only the size of the
// picture and the quality of its JPEG change.
process.on("uncaughtException", (e) => {
  console.error(e);
  process.exit(1);
});
const fs = require("node:fs");
const path = require("node:path");
const { readMessage } = require("../app/chat-stream");
const { desktopTool } = require("../app/zoom");
const { quickInstructions: instructions } = require("../app/realtime");
const { controls, score, fixture } = require("./pointing");

const electron = process.versions.electron ? require("electron") : null;
const nativeImage = electron?.nativeImage;
const screen = electron?.screen;

const key = process.env.AGNES_API_KEY || "";
// Read when a request is made, so a test can point it somewhere else.
const root = () =>
  (process.env.AGNES_BASE_URL || "https://apihub.agnes-ai.com/v1").replace(
    /\/+$/,
    "",
  );
const model = process.env.AGNES_MODEL || "agnes-3.0-flash";
const out = path.resolve(
  __dirname,
  "../docs/benchmarks/agnes-resolution.jsonl",
);

// 1440 and 78 is what Tapumo sends today. The others are smaller.
const sizes = (
  process.env.TAPUMO_SWEEP_SIZES || "1440:78,1280:72,1152:70,1024:68,960:66"
)
  .split(",")
  .map((pair) => {
    const [edge, quality] = pair.split(":").map(Number);
    return { edge, quality };
  })
  .filter(({ edge, quality }) => edge > 0 && quality > 0);

const log = (entry) => console.log(JSON.stringify(entry));
const picture = (bytes) => "data:image/jpeg;base64," + bytes.toString("base64");

// The picture the model sees. A fixture is never made larger than it is, so
// a small fixture keeps its own pixels instead of being blurred up.
function sample(png, edge, quality) {
  let img = nativeImage.createFromBuffer(png);
  const { width, height } = img.getSize();
  if (Math.max(width, height) > edge)
    img = img.resize(width >= height ? { width: edge } : { height: edge });
  return img.toJPEG(quality);
}

// A picture of the whole screen, for the size and the time a real request
// costs. The fixture is made big enough to cover the display, cut to the
// shape of the display and then brought down to the edge, which is the path a
// real screen takes.
function screenShot(png, edge, quality) {
  const display = screen?.getPrimaryDisplay?.()?.size || {
    width: 2560,
    height: 1440,
  };
  const img = nativeImage.createFromBuffer(png);
  const { width, height } = img.getSize();
  const scale = Math.max(display.width / width, display.height / height);
  const wide = img.resize({ width: Math.round(width * scale) });
  const cut = wide.getSize();
  const cropped = wide.crop({
    x: Math.max(0, Math.floor((cut.width - display.width) / 2)),
    y: Math.max(0, Math.floor((cut.height - display.height) / 2)),
    width: Math.min(display.width, cut.width),
    height: Math.min(display.height, cut.height),
  });
  const size = cropped.getSize();
  const scaled =
    Math.max(size.width, size.height) > edge
      ? cropped.resize(
          size.width >= size.height ? { width: edge } : { height: edge },
        )
      : cropped;
  return scaled.toJPEG(quality);
}

const tool = desktopTool({ zoom: () => {} });

function payloadFor(image, target) {
  return {
    model: process.env.AGNES_MODEL || model,
    stream: true,
    messages: [
      { role: "system", content: instructions + "\n" },
      {
        role: "user",
        content: [
          { type: "text", text: "point to the " + target },
          { type: "image_url", image_url: { url: picture(image) } },
        ],
      },
    ],
    tools: [{ type: "function", function: tool }],
    chat_template_kwargs: { enable_thinking: false },
  };
}

async function ask(image, target) {
  const body = JSON.stringify(payloadFor(image, target));
  const signal = AbortSignal.timeout(90000);
  const started = Date.now();
  const response = await fetch(root() + "/chat/completions", {
    method: "POST",
    redirect: "error",
    signal,
    headers: {
      ...(key ? { Authorization: "Bearer " + key } : {}),
      "Content-Type": "application/json",
    },
    body,
  });
  const headersMs = Date.now() - started;
  if (!response.ok)
    throw Error("The service returned " + response.status + ".");
  let firstMs = null;
  const message = await readMessage(
    response,
    signal,
    () => {
      if (firstMs === null) firstMs = Date.now() - started;
    },
    "Agnes AI",
  );
  const totalMs = Date.now() - started;
  let steps = [];
  const call = message?.tool_calls?.[0];
  if (call) {
    try {
      steps = JSON.parse(call.function.arguments)?.steps ?? [];
    } catch {}
  }
  const step = steps.find(
    (s) => Number.isFinite(s?.x) && Number.isFinite(s?.y),
  );
  return {
    point: step ? [step.x, step.y] : null,
    action: step?.action ?? null,
    steps,
    headersMs,
    firstMs,
    totalMs,
    text: message?.content ?? null,
  };
}

async function main() {
  if (!key) throw Error("Set AGNES_API_KEY to the key of the service.");
  if (!nativeImage)
    throw Error("Run this with scripts/start.js, under Electron.");
  // The size of the display is only known once the app is ready.
  await electron.app.whenReady();
  fs.writeFileSync(out, "");
  for (const { edge, quality } of sizes) {
    // One request that is not measured, so the first measured one does not
    // pay for a cold connection.
    const warm = await ask(
      sample(fs.readFileSync(fixture("permissions")), edge, quality),
      "Start listening button",
    );
    log({ provider: "agnes", model, edge, quality, warmup: warm.point });
    for (const [screen, target, box] of controls) {
      const png = fs.readFileSync(fixture(screen));
      const bytes = sample(png, edge, quality);
      const result = await ask(bytes, target);
      const { hit } = score(png, box, result.point);
      const entry = {
        provider: "agnes",
        model,
        edge,
        quality,
        bytes: bytes.length,
        screen,
        target,
        box,
        point: result.point,
        action: result.action,
        hit,
        headersMs: result.headersMs,
        firstMs: result.firstMs,
        ms: result.totalMs,
      };
      log(entry);
      fs.appendFileSync(out, JSON.stringify(entry) + "\n");
    }
    // The cost of a whole screen at this size.
    const full = screenShot(
      fs.readFileSync(fixture("permissions")),
      edge,
      quality,
    );
    const result = await ask(full, "Start listening button");
    const entry = {
      provider: "agnes",
      model,
      edge,
      quality,
      screen: "full",
      bytes: full.length,
      headersMs: result.headersMs,
      firstMs: result.firstMs,
      ms: result.totalMs,
    };
    log(entry);
    fs.appendFileSync(out, JSON.stringify(entry) + "\n");
  }
  log({ done: out });
}
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
module.exports = { ask, payloadFor, sizes };
