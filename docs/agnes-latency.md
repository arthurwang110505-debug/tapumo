# Making Agnes faster

Agnes runs on the chat-completions path: `Agnes → WhisperGateway → ChatCompletions`. Every round sends the words and one JPEG of the screen to `https://apihub.agnes-ai.com/v1/chat/completions`, waits for a stream, runs the actions, and then sends a new picture of the changed screen.

There are two things worth measuring, and this page explains how to measure both on your own computer.

- **Where the wait is.** A trace file records every phase of a request, so the time can be split into the parts that are on this computer and the parts that are with the service.
- **What the picture costs.** The picture is the biggest thing in the request. A sweep sends the same seven published pointing fixtures to the service at several sizes and records the time and whether the answer was right.

Nothing here changes what Tapumo does by itself. The size of the picture stays at 1440 pixels and JPEG 78 until a measurement says otherwise.

## 1. Trace one request

Set `TAPUMO_TRACE` before starting Tapumo:

```bash
TAPUMO_TRACE=1 npm start          # writes trace.jsonl next to preferences.json
TAPUMO_TRACE=/tmp/tapumo.jsonl npm start
```

Every phase is one line of JSON. The lines never carry the screen, the words or the key.

| Name             | What it covers                                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| `turn`           | The whole request, from the first word to the last action.                                                            |
| `transcript`     | Turning the recorded words into text.                                                                                 |
| `capture`        | Taking the picture and reading the screen.                                                                            |
| `capture.total`  | The same, with the waiting for the screen to settle counted.                                                          |
| `capture.wait`   | Only the waiting: the bar leaving, the screen settling.                                                               |
| `capture.pixels` | Only the picture itself.                                                                                              |
| `access.map`     | Reading the names of the buttons. It now runs while the picture is taken, so it is usually ready before it is needed. |
| `request`        | From sending the request to the answer's first line.                                                                  |
| `first.word`     | From sending the request to the model's first word.                                                                   |
| `answer`         | From sending the request to the finished answer.                                                                      |
| `act`            | Running the actions on the desktop.                                                                                   |

The `bytes` of `capture` is the length of the picture, and the `bytes` of `request` is the length of the whole body that was sent. The three numbers that matter for the service are `request`, `first.word` and `answer`. If `capture.total` is small next to them, this computer is not the problem, and the size of the picture is.

## 2. Sweep the size of the picture

```bash
AGNES_API_KEY=… npm run bench:agnes
```

The sweep sends the [seven pointing fixtures](benchmarks/README.md) to the service at every size in `TAPUMO_SWEEP_SIZES` (`1440:78,1280:72,1152:70,1024:68,960:66` by default), scores every answer against the original pixels, and writes [agnes-resolution.jsonl](benchmarks/agnes-resolution.jsonl).

Each line has the size, the quality, the number of bytes, the point the model chose, whether it was inside the target, and three times: `headersMs` (the answer's first line), `firstMs` (the first word) and `ms` (the whole answer). Lines with `"screen":"full"` are a whole screen at that size, which is what a real request costs.

Two things to read in it:

- **The time.** `ms` for the `full` lines is the price of one round at that size. The picture is read by the model before it answers, so a smaller picture is a shorter wait.
- **The small targets.** The `command` and `preferences` fixtures hold the smallest things on the screen: a 32 × 31 pixel icon and a 33 × 33 pixel checkbox. They are the first to be lost when the picture gets smaller. Check the `hit` of those two lines at every size.

The address and the model can be changed too: `AGNES_BASE_URL` and `AGNES_MODEL`.

## 3. Use a smaller picture

Once a size has been measured, it can be used in two ways.

For one run, in the environment:

```bash
TAPUMO_SCREEN_EDGE=1024 TAPUMO_SCREEN_QUALITY=68 npm start
```

For good, in `preferences.json`, next to the other settings:

```json
{ "screenEdge": 1024, "screenQuality": 68 }
```

The edge is the longest side of the picture, from 640 to 2160. The quality is the JPEG quality, from 40 to 95. Anything outside those ranges is ignored, and the picture stays at 1440 and 78.

The close-up that a zoom makes is always sharp, and always 92. It is a small part of the screen, and the model has to read a button in it.

## What has not been measured here

The numbers in this repository were measured on the machines named in each document. Nothing in this file has been run against the real service, because the service was not reachable from the machine the code was written on. Run the trace and the sweep on your own computer before you change anything, and keep the trace file: it is the only record of where the wait was.
