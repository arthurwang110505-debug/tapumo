# Opensky test data

[Methods and limits](../latency.md) · [Scoring code](../../scripts/results.js) · [Original screenshots](screenshots/) · [Local setup](../local.md)

Run `npm run results` from the project root. No API calls or model downloads. Each JSONL file has one JSON object per line. Times are milliseconds. In the pointing files, `point` is in 0–1000 coordinates and `box` is in original PNG pixels. The original `hit` flags use the first version of the test, which misplaced the checkbox. The scorer applies the [corrected reference rectangle](../latency.md#pointing-at-controls) without changing the logs. An unanswered question counts as a miss.

- [Voice scroll with ChatGPT connected](scroll-chatgpt.jsonl) and [local Whisper alone](scroll-local.jsonl) record the first changed pixels in an offscreen Electron window. Each file has one setup row, a warm-up and ten alternating scrolls. [How to reproduce the test](../fast-voice.md#run-the-test).
- [Gemini Live](gemini.jsonl) transcribes the eight setup and first-action measurements from the [original table](../latency.md#raw-timings).
- [Local overlay](overlay.jsonl) records all 20 warm submissions in order.
- Whisper [first pass](whisper.jsonl) and [repeat](whisper-repeat.jsonl) include one first request before each set of five warm requests.
- MiniCPM [initial](minicpm-start.jsonl), [warm](minicpm-warm.jsonl), [Memory Saver](minicpm-saver.jsonl) and [repeat](minicpm-saver-repeat.jsonl) share the same changing-circle test. Memory figures are KiB.
- Original PNGs with [Qwen3-VL 2B](qwen3-vl-2b.jsonl), [4B](qwen3-vl-4b.jsonl), [8B](qwen3-vl-8b.jsonl), [Gemma 3 4B](gemma3-4b.jsonl) and [Studio Qwen4](studio-qwen4.jsonl). The [earlier 4B run](qwen3-vl-4b-repeat.jsonl) illustrates run-to-run variation.

## Smaller screenshots

I tried resizing each image and saving it as a JPEG at quality 78. Each run made seven separate requests. The tests ran at different times on a working Mac. These results don’t isolate the cost of resizing.

| Model                                                         | Long edge |    Median | Corrected hits |
| ------------------------------------------------------------- | --------: | --------: | -------------: |
| [Qwen3-VL 2B](qwen-2b-480.jsonl)                              |       480 |  1,919 ms |            6/7 |
| [Qwen3-VL 2B](qwen-2b-640.jsonl)                              |       640 |  2,023 ms |            7/7 |
| [Qwen3-VL 4B](qwen-4b-480.jsonl)                              |       480 |  3,130 ms |            7/7 |
| [Qwen3-VL 4B](qwen-4b-640.jsonl)                              |       640 |  2,867 ms |            7/7 |
| [Qwen4 35B-A3B, 10 GB Memory Saver](studio-qwen4-saver.jsonl) |       640 | 16,149 ms |            7/7 |

The 2B model at 480 pixels didn’t give a usable point for **Skip for now**. I included that attempt in both the timing and the score. A separate fully loaded Studio run lost its connection during warm-up, before any valid point. It has no timing in the table.

## A cloud service at several sizes

`npm run bench:agnes` sends the same seven fixtures to Agnes AI at several sizes and writes [agnes-resolution.jsonl](agnes-resolution.jsonl). Each line has the edge, the JPEG quality, the number of bytes, the point the model chose, whether it was inside the target, and the time to the first line, to the first word and to the finished answer. Lines with `"screen":"full"` are a whole screen at that size.

The file is written by the run, so it is only here after somebody has run the sweep with a key. [How to read it and how to use a smaller picture](../agnes-latency.md).
