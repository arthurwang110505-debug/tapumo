const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

// The sweep sends to the address in the environment, so it has to be set
// before the module is loaded.
const server = http.createServer();
const { ask, payloadFor } = require("../scripts/agnes-sweep");

const stream = (body) =>
  new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode(
            "data: " +
              JSON.stringify({
                id: "one",
                choices: [
                  {
                    index: 0,
                    delta: {
                      role: "assistant",
                      tool_calls: [
                        {
                          index: 0,
                          id: "call_1",
                          type: "function",
                          function: {
                            name: "desktop",
                            arguments:
                              '{"steps":[{"action":"label","x":500,"y":250,' +
                              '"text":"Start listening button","effect":"none"}]}',
                          },
                        },
                      ],
                    },
                  },
                ],
              }) +
              "\n\n",
          ),
        );
        controller.enqueue(
          new TextEncoder().encode(
            "data: " +
              JSON.stringify({
                id: "one",
                choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
              }) +
              "\n\n",
          ),
        );
        controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
        controller.close();
      },
    }),
    { status: 200, headers: { "content-type": "text/event-stream" } },
  );

test.before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.AGNES_BASE_URL =
    "http://127.0.0.1:" + server.address().port + "/v1";
  process.env.AGNES_MODEL = "agnes-test";
});

test.after(() => server.close());

test("the sweep sends the same request Tapumo sends", async () => {
  let sent;
  server.once("request", (req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      sent = JSON.parse(body);
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.end(
        "data: " +
          JSON.stringify({
            id: "one",
            choices: [
              {
                index: 0,
                delta: {
                  role: "assistant",
                  tool_calls: [
                    {
                      index: 0,
                      id: "call_1",
                      type: "function",
                      function: {
                        name: "desktop",
                        arguments:
                          '{"steps":[{"action":"label","x":500,"y":250,' +
                          '"text":"Start listening button","effect":"none"}]}',
                      },
                    },
                  ],
                },
              },
            ],
          }) +
          "\n\n" +
          "data: " +
          JSON.stringify({
            id: "one",
            choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
          }) +
          "\n\n" +
          "data: [DONE]\n\n",
      );
    });
  });
  const result = await ask(Buffer.from("fake"), "Start listening button");
  assert.deepEqual(result.point, [500, 250]);
  assert.equal(result.action, "label");
  assert.ok(result.totalMs >= 0);
  // The picture, the tool and the model's own switches are all there.
  assert.equal(sent.model, "agnes-test");
  assert.equal(sent.stream, true);
  assert.deepEqual(sent.chat_template_kwargs, { enable_thinking: false });
  assert.equal(sent.tools[0].function.name, "desktop");
  assert.ok(sent.tools[0].function.parameters.properties.steps);
  const content = sent.messages[1].content;
  assert.equal(content[0].text, "point to the Start listening button");
  assert.match(content[1].image_url.url, /^data:image\/jpeg;base64,/);
});

test("the sweep asks for one point and never asks twice", () => {
  const payload = payloadFor(Buffer.from("fake"), "the checkbox");
  assert.equal(payload.messages.length, 2);
  assert.equal(payload.messages[1].content.length, 2);
});
