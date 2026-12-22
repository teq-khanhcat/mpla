import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

export const modelOutputSchema = z.object({
  summary: z.string(),
});

export type ModelOutput = z.infer<typeof modelOutputSchema>;

export type ModelErrorKind =
  | "missing-key"
  | "timeout"
  | "quota"
  | "invalid-output"
  | "other";

export type ModelResult =
  | { success: true; data: ModelOutput }
  | { success: false; error: { kind: ModelErrorKind; message: string } };

export interface ModelRequest {
  model: string;
  contents: string;
  config: {
    responseMimeType: string;
    responseSchema: {
      type: Type;
      properties: Record<string, { type: Type }>;
      required: string[];
    };
  };
}

export interface ModelClient {
  generateContent: (request: ModelRequest) => Promise<{ text?: string | null }>;
}

const REQUEST_TIMEOUT_MS = 15_000;
const outputSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
  },
  required: ["summary"],
} satisfies ModelRequest["config"]["responseSchema"];

export async function summarizeVietnameseText(
  input: string,
  client?: ModelClient,
): Promise<ModelResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      success: false,
      error: { kind: "missing-key", message: "GEMINI_API_KEY is not set." },
    };
  }

  const model = process.env.GEMINI_MODEL;
  if (!model) {
    return {
      success: false,
      error: { kind: "other", message: "GEMINI_MODEL is not set." },
    };
  }

  try {
    const activeClient =
      client ??
      createGoogleGenAIClient(apiKey, REQUEST_TIMEOUT_MS);
    const response = await activeClient.generateContent({
      model,
      contents: `Tóm tắt câu sau bằng tiếng Việt. Trả về một đối tượng JSON có trường "summary" là chuỗi.\n\n${input}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: outputSchema,
      },
    });

    if (typeof response.text !== "string") {
      return invalidOutput();
    }

    let output: unknown;
    try {
      output = JSON.parse(response.text);
    } catch {
      return invalidOutput();
    }

    const parsedOutput = modelOutputSchema.safeParse(output);
    if (!parsedOutput.success) {
      return invalidOutput();
    }

    return { success: true, data: parsedOutput.data };
  } catch (error) {
    return {
      success: false,
      error: {
        kind: classifyError(error),
        message: getErrorMessage(error),
      },
    };
  }
}

function createGoogleGenAIClient(apiKey: string, timeoutMs: number): ModelClient {
  const genAI = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: timeoutMs },
  });

  return {
    generateContent: async (request) => {
      const response = await genAI.models.generateContent(request);
      return { text: response.text };
    },
  };
}

function invalidOutput(): ModelResult {
  return {
    success: false,
    error: { kind: "invalid-output", message: "Gemini returned invalid JSON output." },
  };
}

function classifyError(error: unknown): ModelErrorKind {
  if (error instanceof Error && /timeout|timed out/i.test(`${error.name} ${error.message}`)) {
    return "timeout";
  }

  if (typeof error === "object" && error !== null) {
    if ("status" in error && error.status === 429) {
      return "quota";
    }
    if ("code" in error && (error.code === 429 || error.code === "RESOURCE_EXHAUSTED")) {
      return "quota";
    }
    if ("message" in error && typeof error.message === "string" && /quota|resource_exhausted/i.test(error.message)) {
      return "quota";
    }
  }

  return "other";
}

function getErrorMessage(error: unknown): string {
  switch (classifyError(error)) {
    case "timeout":
      return "Gemini request timed out.";
    case "quota":
      return "Gemini quota exceeded.";
    default:
      return "Gemini request failed.";
  }
}
