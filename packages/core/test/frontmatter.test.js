import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDescription, parseDescription, splitFrontmatter } from '../index.js'

const describe = (text) => {
  const split = splitFrontmatter(text)
  return split === undefined ? undefined : parseDescription(split.yaml)
}

test('reads a plain scalar', () => {
  assert.equal(describe('---\ndescription: 本机索引\n---\n'), '本机索引')
})

test('strips a trailing comment from a plain scalar', () => {
  assert.equal(describe('---\ndescription: 本机索引 # 说明\n---\n'), '本机索引')
})

test('treats a spaced hash as a comment, as YAML does', () => {
  assert.equal(describe('---\ndescription: 表 #1 索引\n---\n'), '表')
  assert.equal(describe('---\ndescription: 表#1索引\n---\n'), '表#1索引')
  assert.equal(describe("---\ndescription: '表 #1 索引'\n---\n"), '表 #1 索引')
})

test('decodes single quotes, including the doubled escape', () => {
  assert.equal(describe("---\ndescription: 'it''s local'\n---\n"), "it's local")
})

test('decodes double quotes and escapes', () => {
  assert.equal(describe('---\ndescription: "line\\nbreak"\n---\n'), 'line break')
})

test('folds a literal block scalar', () => {
  assert.equal(describe('---\ndescription: |\n  第一行\n  第二行\n---\n'), '第一行 第二行')
})

test('folds a folded block scalar', () => {
  assert.equal(describe('---\ndescription: >\n  第一行\n  第二行\n---\n'), '第一行 第二行')
})

test('finds description after other keys', () => {
  assert.equal(describe('---\ntitle: x\ntags:\n  - a\ndescription: 目标\n---\n'), '目标')
})

test('takes the first duplicate key', () => {
  assert.equal(describe('---\ndescription: 先\ndescription: 后\n---\n'), '先')
})

test('accepts CRLF and a BOM', () => {
  assert.equal(describe('\uFEFF---\r\ndescription: 兼容\r\n---\r\n'), '兼容')
})

test('accepts an explicit document end', () => {
  assert.equal(describe('---\ndescription: 结束\n...\n'), '结束')
})

test('returns undefined without frontmatter', () => {
  assert.equal(describe('# 只有正文\n'), undefined)
})

test('returns undefined for an unclosed block', () => {
  assert.equal(describe('---\ndescription: 没有结束\n'), undefined)
})

test('returns undefined for missing or empty description', () => {
  assert.equal(describe('---\ntitle: x\n---\n'), undefined)
  assert.equal(describe("---\ndescription: ''\n---\n"), undefined)
  assert.equal(parseDescription(undefined), undefined)
})

test('normalizes whitespace to one line', () => {
  assert.equal(normalizeDescription('  a\n\n b\tc  '), 'a b c')
})

test('splitFrontmatter returns the body', () => {
  const split = splitFrontmatter('---\ndescription: x\n---\n正文\n')
  assert.equal(split?.body, '正文\n')
})
