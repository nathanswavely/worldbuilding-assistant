import type { AnalysisContext, Capture, ProposalDraft } from "./types";

/**
 * The single narrow AI contract (ADR-0002). Everything behind it is
 * swappable: Anthropic today; OpenAI-compatible, local, or MCP/agent
 * providers later — each is just another Analyzer.
 *
 * Future seams (out of scope for the first slice, extend here when needed):
 * - Capture splitting: widen the return to 0..n drafts.
 * - Needs-attention: add a declined outcome carrying the AI's reason.
 */
export interface Analyzer {
  analyze(capture: Capture, context: AnalysisContext): Promise<ProposalDraft>;
}
