import { describe, expect, it, vi } from "vitest";
import { NO_NEW_FACTS_RULE } from "../core/prompt";
import type { AnalysisContext, Capture } from "../core/types";
import { AnthropicAnalyzer, PROPOSE_FILING_TOOL_NAME, type HttpPost } from "./anthropic";

const CAPTURE: Capture = {
  path: "Inbox/dragon rider idea.md",
  content: "A woman named Mara rides dragons over the northern peaks.",
};

const CONTEXT: AnalysisContext = {
  categories: [
    { name: "Character", folder: "World/Characters", templatePath: "Templates/Character.md" },
    { name: "Location", folder: "World/Locations", templatePath: "Templates/Location.md" },
  ],
  templates: { Character: "## Overview\n", Location: "## Overview\n" },
  registry: {
    established: { Character: ["Torvald the Blacksmith"] },
    proposed: ["Emberwing"],
  },
};

const VALID_TOOL_INPUT = {
  category: "Character",
  title: "Mara the Dragon Rider",
  tags: ["character"],
  sections: [{ heading: "Overview", content: "Mara rides dragons." }],
  developmentQuestions: ["How old is Mara?"],
};

function successResponse(toolInput: unknown) {
  return {
    status: 200,
    body: {
      content: [
        { type: "tool_use", id: "toolu_1", name: PROPOSE_FILING_TOOL_NAME, input: toolInput },
      ],
      stop_reason: "tool_use",
    },
  };
}

function makeAnalyzer(httpPost: HttpPost) {
  return new AnthropicAnalyzer({
    getApiKey: async () => "sk-ant-test",
    model: "claude-sonnet-5",
    httpPost,
  });
}

describe("AnthropicAnalyzer request shape", () => {
  it("sends a schema-constrained forced tool call with auth headers", async () => {
    const httpPost = vi.fn().mockResolvedValue(successResponse(VALID_TOOL_INPUT));
    await makeAnalyzer(httpPost).analyze(CAPTURE, CONTEXT);

    expect(httpPost).toHaveBeenCalledOnce();
    const [url, headers, body] = httpPost.mock.calls[0]! as [
      string,
      Record<string, string>,
      Record<string, unknown>,
    ];

    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(headers["x-api-key"]).toBe("sk-ant-test");
    expect(headers["anthropic-version"]).toBe("2023-06-01");

    expect(body["model"]).toBe("claude-sonnet-5");
    expect(body["tool_choice"]).toEqual({ type: "tool", name: PROPOSE_FILING_TOOL_NAME });

    const tool = (body["tools"] as Record<string, unknown>[])[0]!;
    expect(tool["strict"]).toBe(true);
    const schema = tool["input_schema"] as { properties: { category: { enum: string[] } } };
    expect(schema.properties.category.enum).toEqual(["Character", "Location"]);

    expect(body["system"]).toContain(NO_NEW_FACTS_RULE);
    const messages = body["messages"] as {
      role: string;
      content: { type: string; text: string; cache_control?: unknown }[];
    }[];
    const [contextBlock, captureBlock] = messages[0]!.content;
    expect(contextBlock!.text).toContain("[[Torvald the Blacksmith]]");
    expect(contextBlock!.cache_control).toEqual({ type: "ephemeral" });
    expect(captureBlock!.text).toContain(CAPTURE.content);
    expect(captureBlock!.text).toContain("[[Emberwing]]");
    expect(captureBlock!.cache_control).toBeUndefined();
  });
});

describe("AnthropicAnalyzer response handling", () => {
  it("returns the validated draft from the tool_use block", async () => {
    const httpPost = vi.fn().mockResolvedValue(successResponse(VALID_TOOL_INPUT));
    const draft = await makeAnalyzer(httpPost).analyze(CAPTURE, CONTEXT);
    expect(draft).toEqual(VALID_TOOL_INPUT);
  });

  it("rejects schema-invalid tool input with the validation errors", async () => {
    const httpPost = vi
      .fn()
      .mockResolvedValue(successResponse({ ...VALID_TOOL_INPUT, category: "Spaceship" }));
    await expect(makeAnalyzer(httpPost).analyze(CAPTURE, CONTEXT)).rejects.toThrow(/category/);
  });

  it("surfaces API errors with status and message", async () => {
    const httpPost = vi.fn().mockResolvedValue({
      status: 401,
      body: { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } },
    });
    await expect(makeAnalyzer(httpPost).analyze(CAPTURE, CONTEXT)).rejects.toThrow(
      /401.*invalid x-api-key/,
    );
  });

  it("fails clearly when the response carries no tool_use block", async () => {
    const httpPost = vi.fn().mockResolvedValue({
      status: 200,
      body: { content: [{ type: "text", text: "I refuse." }], stop_reason: "refusal" },
    });
    await expect(makeAnalyzer(httpPost).analyze(CAPTURE, CONTEXT)).rejects.toThrow(/refusal/);
  });
});
