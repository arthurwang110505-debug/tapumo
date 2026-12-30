// Opt-in timing for the model path. Set TAPUMO_TRACE to a file path to write
// one JSON line per phase, or to 1 for a file in the temporary folder. While
// the variable is empty nothing is written and no file is opened, so the cost
// of a turned off trace is one read of the environment.
//
// The lines carry the name of the phase, how long it took in milliseconds and
// whatever the caller measured. They never carry the screen, the words or the
// key, so the file is safe to keep.
const { appendFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

// Null means the environment has not been read yet. An empty string means it
// was read and the trace is off.
let file = null;
function path() {
  if (file !== null) return file;
  const value = process.env.TAPUMO_TRACE;
  file = !value
    ? ""
    : value === "1"
      ? join(tmpdir(), "tapumo-trace.jsonl")
      : value;
  return file;
}
const on = () => !!path();

function write(name, data) {
  const target = path();
  if (!target) return;
  try {
    appendFileSync(
      target,
      JSON.stringify({ t: Date.now(), name, ...data }) + "\n",
    );
  } catch {
    // A trace that cannot be written must never break a request.
  }
}

// A short id, so the lines of one request can be told apart from another's.
let count = 0;
const id = () => "t" + (++count).toString(36);

// Starts a phase. Call the result to record how long it took.
function phase(name, extra = {}) {
  const start = performance.now();
  return (data = {}) =>
    write(name, {
      ...extra,
      ...data,
      ms: Math.round(performance.now() - start),
    });
}

module.exports = { on, write, phase, id };
