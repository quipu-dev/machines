/**
 * DeepSeek Harness adapter for machines (spec 1.0, layer 2).
 *
 * Glue only: scan the session's project root with `@machines/core`, and when the
 * project has at least one declaration, inject the summary block once per
 * session. The injection is a visible user-role context message, not a
 * system-prompt section, so the transcript shows exactly what the model was told.
 *
 * Inherit, don't reimplement: availability probing, caching, filtering and
 * health checks stay out of this adapter (spec "插件行为" / whitepaper 3.3).
 *
 * @module @machines/plugin-dsh
 */
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { renderLocalResources, scanMachines } from '@machines/core'
import { createAgentCreatedHandler } from './src/context.js'

export const name = 'machines'

/** Services this Host-only plugin requires. */
export const inject = ['workingDirectory']

/**
 * Register the `agent/created` listener.
 * @param {import('@deepseek-ai/dsh-core').Context} ctx
 */
export function apply(ctx) {
  if (typeof ctx.on !== 'function') return
  ctx.on('agent/created', createAgentCreatedHandler({
    ctx,
    createUserMessage,
    scan: scanMachines,
    render: renderLocalResources,
  }))
}
