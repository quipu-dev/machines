import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderLocalResources, scanMachines } from '@machines/core'
import { createAgentCreatedHandler } from '../src/context.js'

const here = fileURLToPath(new URL('.', import.meta.url))
const examples = join(here, '..', '..', '..', 'examples')

const EXPECTED = [
  '## Local resources',
  'Read machines/<name>/RESOURCE.md when a task depends on a resource; the list is only an index.',
  '- depgraph: 本机缓存的项目依赖关系图，支持按模块查询',
  '- gpu-service: 本机 GPU 上的临时推理服务，按需启动，端口仅本机可见',
  '- local-db: 本机 SQLite 报表库，只读，含上周指标快照',
].join('\n')

/** Minimal harness: real core scan and render, fake DSH lifecycle. */
function harness(overrides = {}) {
  const injected = []
  const warnings = []
  const ctx = {
    workingDirectory: {
      get() {
        if (overrides.cwdError !== undefined) throw overrides.cwdError
        return overrides.cwd ?? examples
      },
    },
    logger: { warn: message => warnings.push(message) },
  }
  const agent = {
    session: {},
    inject: message => injected.push(message),
  }
  const handler = createAgentCreatedHandler({
    ctx,
    createUserMessage: input => input,
    scan: overrides.scan ?? scanMachines,
    render: overrides.render ?? renderLocalResources,
  })
  return { handler, injected, warnings, agent }
}

test('injects exactly the spec summary block on session creation', async () => {
  const { handler, injected, agent } = harness()
  await handler({ agent, source: 'user' })
  assert.equal(injected.length, 1)
  assert.deepEqual(injected[0].content, [{ type: 'text', text: EXPECTED }])
  assert.equal(injected[0].source.kind, 'machines')
  assert.equal(injected[0].source.form, 'notice')
  assert.match(injected[0].source.summary, /本机资源 3 个：depgraph, gpu-service, local-db/)
})

test('skips resume because history already carries the block', async () => {
  const { handler, injected, agent } = harness()
  await handler({ agent, source: 'resume' })
  assert.equal(injected.length, 0)
})

test('injects for subagents, which do not inherit parent context messages', async () => {
  const { handler, injected, agent } = harness()
  await handler({ agent, source: 'subagent' })
  assert.equal(injected.length, 1)
})

test('skips a project without machines/', async () => {
  const { handler, injected, agent } = harness({ cwd: join(here, '..') })
  await handler({ agent, source: 'user' })
  assert.equal(injected.length, 0)
})

test('skips when the working directory is unavailable', async () => {
  const { handler, injected, agent } = harness({ cwdError: new Error('no cwd') })
  await handler({ agent, source: 'user' })
  assert.equal(injected.length, 0)
})

test('injects nothing when every declaration is unreadable', async () => {
  const { handler, injected, agent } = harness({ scan: async () => [], render: () => '' })
  await handler({ agent, source: 'user' })
  assert.equal(injected.length, 0)
})

test('logs and swallows scan failures instead of failing session creation', async () => {
  const { handler, injected, warnings, agent } = harness({
    scan: async () => { throw new Error('EACCES') },
  })
  await handler({ agent, source: 'user' })
  assert.equal(injected.length, 0)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /EACCES/)
})
