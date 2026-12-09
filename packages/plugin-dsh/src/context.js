/**
 * One-shot summary injection when a session is created.
 *
 * The handler is free of DSH imports so it can be unit-tested with fakes;
 * `index.js` supplies the real scanner and message constructor.
 *
 * @module @machines/plugin-dsh/src/context
 */

/**
 * Whether an `agent/created` event should inject.
 * Resume replays the earlier injection from history, so injecting again would
 * duplicate the block; subagents get their own block because they do not
 * inherit the parent's durable context message.
 * @param {string | undefined} source - creation source reported by the event.
 */
export function shouldInject(source) {
  return source !== 'resume'
}

/**
 * Build the injected message, or undefined when the project declares no resource.
 * @param {{
 *   ctx: { workingDirectory: { get: (session: unknown) => string }, logger?: { warn?: (message: string) => void } },
 *   createUserMessage: (input: object) => unknown,
 *   scan: (projectRoot: string) => Promise<Array<{ name: string, description: string, path: string }>>,
 *   render: (resources: Array<{ name: string, description: string }>) => string,
 * }} options
 */
export function createAgentCreatedHandler({ ctx, createUserMessage, scan, render }) {
  return async ({ agent, source } = {}) => {
    if (!shouldInject(source)) return
    let cwd
    try {
      cwd = ctx.workingDirectory.get(agent?.session)
    } catch {
      return
    }
    if (typeof cwd !== 'string' || cwd === '') return

    try {
      const resources = await scan(cwd)
      const text = render(resources)
      if (text === '') return
      const names = resources.map(resource => resource.name).join(', ')
      agent.inject(createUserMessage({
        content: [{ type: 'text', text }],
        source: {
          kind: 'machines',
          form: 'notice',
          summary: `本机资源 ${resources.length} 个：${names}`,
        },
      }))
    } catch (error) {
      ctx.logger?.warn?.(`machines: context injection failed: ${String(error)}`)
    }
  }
}
