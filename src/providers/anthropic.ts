/**
 * Anthropic-backed Analyzer (ADR-0002: one provider behind the narrow
 * interface; OpenAI-compatible, local, and MCP/agent providers slot in
 * beside it later).
 *
 * Uses raw HTTP through an injected HttpPost rather than the Anthropic SDK:
 * inside Obsidian the request must go through requestUrl (CORS, mobile
 * support), and tests inject a mock. Structured output comes from forced
 * tool use with a strict schema (ADR-0001); the response is still
 * re-validated by core/schema before anything is rendered.
 */
import type { Analyzer } from "../core/analyzer";
import { buildCapturePrompt, buildContextPrompt, buildSystemPrompt } from "../core/prompt";
import { buildProposalInputSchema, validateProposalDraft } from "../core/schema";
import type { AnalysisContext, Capture, ProposalDraft } from "../core/types";

export interface HttpResponse {
  status: number;
  /** Parsed JSON body. */
  body: unknown;
}

/** The one seam to the outside world; wired to Obsidian's requestUrl at runtime. */
export type HttpPost = (
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
) => Promise<HttpResponse>;

export const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5";
export const PROPOSE_FILING_TOOL_NAME = "propose_filing";

const MESSAGES_URL = "https://api.anthropic.com/v1/messages";
const API_VERSION = "2023-06-01";
const MAX_TOKENS = 16000;

export interface AnthropicAnalyzerOptions {
  /** Injected so the provider never touches secret storage itself. */
  getApiKey: () => Promise<string>;
  model: string;
  httpPost: HttpPost;
}

export class AnthropicAnalyzer implements Analyzer {
  constructor(private readonly options: AnthropicAnalyzerOptions) {}

  async analyze(capture: Capture, context: AnalysisContext): Promise<ProposalDraft> {
    const categoryNames = context.categories.map((c) => c.name);
    const apiKey = await this.options.getApiKey();

    const response = await this.options.httpPost(
      MESSAGES_URL,
      {
        "x-api-key": apiKey,
        "anthropic-version": API_VERSION,
        "content-type": "application/json",
      },
      {
        model: this.options.model,
        max_tokens: MAX_TOKENS,
        // Forced tool choice requires thinking off; filing is mechanical anyway.
        thinking: { type: "disabled" },
        system: buildSystemPrompt(),
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: buildContextPrompt(context),
                // Categories, templates, and established Registry are
                // identical across a batch run — cache the shared prefix.
                cache_control: { type: "ephemeral" },
              },
              { type: "text", text: buildCapturePrompt(capture, context) },
            ],
          },
        ],
        tools: [
          {
            name: PROPOSE_FILING_TOOL_NAME,
            description:
              "Record the filing proposal for the captured note: its category, " +
              "title, tags, developed sections, and development questions.",
            strict: true,
            input_schema: buildProposalInputSchema(categoryNames),
          },
        ],
        tool_choice: { type: "tool", name: PROPOSE_FILING_TOOL_NAME },
      },
    );

    if (response.status !== 200) {
      throw new Error(`Anthropic API error ${response.status}: ${describeError(response.body)}`);
    }

    const toolInput = extractToolInput(response.body);
    const result = validateProposalDraft(toolInput, categoryNames);
    if (!result.ok) {
      throw new Error(`AI response failed schema validation: ${result.errors.join("; ")}`);
    }
    return result.draft;
  }
}

function describeError(body: unknown): string {
  const error = (body as { error?: { message?: string } } | null)?.error;
  return typeof error?.message === "string" ? error.message : JSON.stringify(body);
}

function extractToolInput(body: unknown): unknown {
  const message = body as {
    content?: { type: string; name?: string; input?: unknown }[];
    stop_reason?: string;
  };
  const toolUse = message.content?.find(
    (block) => block.type === "tool_use" && block.name === PROPOSE_FILING_TOOL_NAME,
  );
  if (!toolUse) {
    throw new Error(
      `Anthropic response contained no ${PROPOSE_FILING_TOOL_NAME} tool call ` +
        `(stop_reason: ${message.stop_reason ?? "unknown"})`,
    );
  }
  return toolUse.input;
}
