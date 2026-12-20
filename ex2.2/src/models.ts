import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { MockLanguageModelV4 } from 'ai/test'

export const unlabeled = '<input id="topic" name="topic" type="text">'
export const labeled = '<label for="topic">Study topic</label><input id="topic" name="topic" type="text">'

export function mockModel(next: (step: number) => { tool: string; input: object } | undefined) {
  let step = 0
  return new MockLanguageModelV4({
    doGenerate: async () => {
      const call = next(++step)
      return {
        content: call ? [{ type: 'tool-call' as const, toolCallId: `call-${step}`,
          toolName: call.tool, input: JSON.stringify(call.input) }]
          : [{ type: 'text' as const, text: 'Review complete.' }],
        finishReason: { unified: call ? 'tool-calls' : 'stop', raw: undefined },
        usage: {
          inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 0, text: 0, reasoning: 0 },
        },
        warnings: [],
      }
    },
  })
}

export function qaMock(needsLabel: boolean) {
  return mockModel((step) => {
    if (step === 1) return { tool: 'inspectSource', input: { path: 'index.html' } }
    if (step === 2 && needsLabel) return { tool: 'proposePatch', input: { path: 'index.html', before: unlabeled, after: labeled } }
  })
}

export function liveModel(authorized: boolean) {
  const key = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_MODEL
  if (!authorized || !key || !model) throw new Error('Live Gemini requires opt-in, API key and model ID.')
  return createGoogleGenerativeAI({ apiKey: key })(model)
}
