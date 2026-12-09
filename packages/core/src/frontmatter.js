/**
 * Frontmatter reader for the single machine-readable field.
 *
 * The spec fixes exactly one field, so this module implements the YAML subset
 * that can carry a `description` scalar and ignores everything else: plain,
 * single-quoted, double-quoted, literal (`|`) and folded (`>`) styles. Nested
 * mappings, sequences and multi-document streams are out of scope by design; a
 * declaration that needs them is outside spec 1.0.
 *
 * Every style is normalized to one line of space-separated text, because the
 * summary channel is injected as a single list line.
 *
 * @module @machines/core/src/frontmatter
 */

const BOM = '\uFEFF'
const FENCE = '---'
const END = '...'

/** Collapse every whitespace run so a description can be injected as one line. */
export function normalizeDescription(value) {
  return String(value).replace(/\s+/g, ' ').trim()
}

/**
 * Split a declaration into its frontmatter block and its free body.
 * @param {string} text - file contents.
 * @returns {{ yaml: string[], body: string } | undefined} undefined without a closed frontmatter block.
 */
export function splitFrontmatter(text) {
  if (typeof text !== 'string') return undefined
  const source = text.startsWith(BOM) ? text.slice(1) : text
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  if (lines[0].trimEnd() !== FENCE) return undefined
  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index].trimEnd()
    if (line === FENCE || line === END) {
      return { yaml: lines.slice(1, index), body: lines.slice(index + 1).join('\n') }
    }
  }
  return undefined
}

/** Whether a line continues the current top-level scalar rather than starting a key. */
function isContinuation(line) {
  return line.trim() === '' || /^\s/.test(line)
}

/** Index of the closing quote, skipping doubled single quotes and backslash escapes. */
function findClosingQuote(text, quote) {
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quote === '"' && char === '\\') {
      index += 1
      continue
    }
    if (char !== quote) continue
    if (quote === "'" && text[index + 1] === "'") {
      index += 1
      continue
    }
    return index
  }
  return -1
}

/** Decode one double-quoted scalar body, falling back to a literal read on invalid escapes. */
function readDoubleQuoted(inner) {
  try {
    return JSON.parse(`"${inner.replace(/\n/g, '\\n')}"`)
  } catch {
    return inner.replace(/\\(.)/g, '$1')
  }
}

/** Assemble a literal (`|`) or folded (`>`) block scalar from its continuation lines. */
function readBlockScalar(indicator, continuation, keyIndent) {
  const indents = continuation
    .filter(line => line.trim() !== '')
    .map(line => line.length - line.trimStart().length)
  const declared = /\d/.exec(indicator)
  const indent = declared === null ? (indents.length > 0 ? Math.min(...indents) : keyIndent + 2) : Number(declared[0])
  const stripped = continuation.map((line) => {
    const width = line.length - line.trimStart().length
    return line.slice(Math.min(indent, width))
  })
  return indicator.startsWith('>')
    ? stripped.map(line => line.trim()).filter(line => line !== '').join(' ')
    : stripped.join('\n')
}

/** Parse a scalar in any supported style. */
function parseScalar(raw, continuation) {
  const value = raw.trim()
  if (value.startsWith('|') || value.startsWith('>')) {
    return readBlockScalar(value, continuation, raw.length - raw.trimStart().length)
  }
  if (value.startsWith('"') || value.startsWith("'")) {
    const quote = value[0]
    const rest = value.slice(1)
    const close = findClosingQuote(rest, quote)
    const inner = close === -1 ? [rest, ...continuation.map(line => line.trim())].join(' ') : rest.slice(0, close)
    return quote === '"' ? readDoubleQuoted(inner) : inner.replaceAll("''", "'")
  }
  // Plain scalar: a comment starts at " #", and indented lines fold with a space.
  const withoutComment = value.replace(/\s+#.*$/s, '')
  const extra = continuation.map(line => line.trim()).filter(line => line !== '')
  return [withoutComment, ...extra].join(' ')
}

/**
 * Extract `description` from frontmatter lines.
 * @param {string[]} yamlLines - lines between the fences.
 * @returns {string | undefined} normalized description; undefined when absent or empty.
 */
export function parseDescription(yamlLines) {
  if (!Array.isArray(yamlLines)) return undefined
  let index = 0
  while (index < yamlLines.length) {
    const line = yamlLines[index]
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) {
      index += 1
      continue
    }
    if (/^\s/.test(line)) {
      index += 1
      continue
    }
    const match = /^([A-Za-z0-9_.-]+)[ \t]*:(.*)$/.exec(line)
    if (match === null) {
      index += 1
      continue
    }
    let end = index + 1
    while (end < yamlLines.length && isContinuation(yamlLines[end])) end += 1
    if (match[1] === 'description') {
      const value = normalizeDescription(parseScalar(match[2], yamlLines.slice(index + 1, end)))
      // YAML forbids duplicate keys; take the first declaration, the one a reader sees first.
      return value === '' ? undefined : value
    }
    index = end
  }
  return undefined
}
