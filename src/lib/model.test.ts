import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelClient, ModelRequest } from "./model";
import { summarizeVietnameseText } from "./model";

describe("summarizeVietnameseText", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "mock-api-key");
    vi.stubEnv("GEMINI_MODEL", "mock-model");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns validated JSON output", async () => {
    const requests: ModelRequest[] = [];
    const client: ModelClient = {
      generateContent: (request) => {
        requests.push(request);
        return Promise.resolve({ text: '{"summary":"Một câu tóm tắt"}' });
      },
    };

    await expect(
      summarizeVietnameseText("Tôi muốn đi dạo cuối tuần.", client),
    ).resolves.toEqual({
      success: true,
      data: { summary: "Một câu tóm tắt" },
    });
    expect(requests[0]).toMatchObject({
      model: "mock-model",
      config: {
        responseMimeType: "application/json",
        responseSchema: { required: ["summary"] },
      },
    });
  });

  it("returns invalid-output for malformed JSON", async () => {
    const result = await summarizeVietnameseText(
      "Một câu tiếng Việt.",
      createClient("{invalid"),
    );

    expect(result).toMatchObject({
      success: false,
      error: { kind: "invalid-output" },
    });
  });

  it("returns invalid-output when JSON does not match the schema", async () => {
    const result = await summarizeVietnameseText(
      "Một câu tiếng Việt.",
      createClient('{"summary":42}'),
    );

    expect(result).toMatchObject({
      success: false,
      error: { kind: "invalid-output" },
    });
  });

  it("returns timeout when the model client times out", async () => {
    const client: ModelClient = {
      generateContent: () => Promise.reject(new Error("request timed out")),
    };

    const result = await summarizeVietnameseText("Một câu tiếng Việt.", client);

    expect(result).toMatchObject({
      success: false,
      error: { kind: "timeout" },
    });
  });

  it("returns quota when the model client reports a quota limit", async () => {
    const quotaError = Object.assign(new Error("Quota limit"), { status: 429 });
    const client: ModelClient = {
      generateContent: () => Promise.reject(quotaError),
    };

    const result = await summarizeVietnameseText("Một câu tiếng Việt.", client);

    expect(result).toMatchObject({
      success: false,
      error: { kind: "quota" },
    });
  });

  it("returns missing-key without calling the model client", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const generateContent = vi.fn(() => Promise.resolve({ text: '{"summary":"x"}' }));
    const client: ModelClient = { generateContent };

    const result = await summarizeVietnameseText("Một câu tiếng Việt.", client);

    expect(result).toMatchObject({
      success: false,
      error: { kind: "missing-key" },
    });
    expect(generateContent).not.toHaveBeenCalled();
  });
});

function createClient(text: string): ModelClient {
  return { generateContent: () => Promise.resolve({ text }) };
}
