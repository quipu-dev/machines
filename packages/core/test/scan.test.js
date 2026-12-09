import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareNames, renderLocalResources, scanMachines } from '../index.js'

const here = fileURLToPath(new URL('.', import.meta.url))
const cases = join(here, 'fixtures', 'cases')
const examples = join(here, '..', '..', '..', 'examples')

const expectedExamples = [
  { name: 'depgraph', description: '本机缓存的项目依赖关系图，支持按模块查询' },
  { name: 'gpu-service', description: '本机 GPU 上的临时推理服务，按需启动，端口仅本机可见' },
  { name: 'local-db', description: '本机 SQLite 报表库，只读，含上周指标快照' },
]

test('scans the examples as the cross-adapter reference output', async () => {
  const resources = await scanMachines(examples)
  assert.deepEqual(
    resources.map(({ name, description }) => ({ name, description })),
    expectedExamples,
  )
  assert.equal(renderLocalResources(resources), [
    '## Local resources',
    'Read machines/<name>/RESOURCE.md when a task depends on a resource; the list is only an index.',
    '- depgraph: 本机缓存的项目依赖关系图，支持按模块查询',
    '- gpu-service: 本机 GPU 上的临时推理服务，按需启动，端口仅本机可见',
    '- local-db: 本机 SQLite 报表库，只读，含上周指标快照',
  ].join('\n'))
})

test('ignores non-directories, missing declarations, and files without a description', async () => {
  const resources = await scanMachines(cases)
  assert.deepEqual(resources, [
    { name: 'block', description: '多行的字面量描述 第二行也应该被折叠成一行', path: 'machines/block/RESOURCE.md' },
    { name: 'quoted', description: "单引号里的 it's 描述", path: 'machines/quoted/RESOURCE.md' },
    { name: 'valid', description: '本机有效的声明样例', path: 'machines/valid/RESOURCE.md' },
  ])
})

test('orders by resource name independent of host locale', async () => {
  const resources = await scanMachines(cases)
  assert.deepEqual(resources.map(({ name }) => name), ['block', 'quoted', 'valid'])
})

test('orders by Unicode code point, not by UTF-16 code unit', () => {
  // A code-unit comparison puts the astral character first; a code-point comparison does not.
  assert.equal(compareNames('\uE000', '😀'), -1)
  assert.equal(compareNames('B', 'a'), -1)
  assert.equal(compareNames('same', 'same'), 0)
})

test('returns an empty set when machines/ does not exist', async () => {
  assert.deepEqual(await scanMachines(join(here, 'fixtures', 'none')), [])
})

test('renders nothing when there is nothing to inject', () => {
  assert.equal(renderLocalResources([]), '')
  assert.equal(renderLocalResources(undefined), '')
})

test('never probes or filters a resource that has no data yet', async () => {
  // The fixture declares no data files at all; the scan still reports it.
  const resources = await scanMachines(cases)
  assert.ok(resources.some(({ name }) => name === 'valid'))
})

test('is deterministic and writes nothing', async () => {
  const before = await snapshot(cases)
  const first = await scanMachines(cases)
  const second = await scanMachines(cases)
  const after = await snapshot(cases)
  assert.deepEqual(first, second)
  assert.deepEqual(after, before)
})

/** Sorted `path:mtimeMs:size` list of every file under a directory. */
async function snapshot(directory) {
  const entries = []
  const walk = async (current) => {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const path = join(current, entry.name)
      if (entry.isDirectory()) await walk(path)
      else {
        const info = await stat(path)
        entries.push(`${path}:${info.mtimeMs}:${info.size}`)
      }
    }
  }
  await walk(directory)
  return entries.sort()
}
