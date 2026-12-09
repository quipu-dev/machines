/**
 * Directory scan for `machines/<name>/RESOURCE.md` (spec 1.0).
 *
 * The scan is a pure read of one filesystem state: no availability probe, no
 * cache, no filter, no write-back. A malformed or unreadable declaration yields
 * no summary; it is not an error and not a reason to touch the file.
 *
 * @module @machines/core/src/scan
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseDescription, splitFrontmatter } from './frontmatter.js'

/** Directory that holds resource subdirectories, relative to the project root. */
export const MACHINES_DIR = 'machines'

/** Fixed declaration file name. */
export const DECLARATION_FILE = 'RESOURCE.md'

/**
 * Compare names by Unicode code point: independent of host locale and of the
 * UTF-16 surrogate layout, so `\uE000` sorts before an astral character.
 * @param {string} left
 * @param {string} right
 * @returns {number} negative, zero, or positive.
 */
export function compareNames(left, right) {
  const leftPoints = Array.from(left)
  const rightPoints = Array.from(right)
  const shared = Math.min(leftPoints.length, rightPoints.length)
  for (let index = 0; index < shared; index += 1) {
    const a = leftPoints[index].codePointAt(0)
    const b = rightPoints[index].codePointAt(0)
    if (a !== b) return a < b ? -1 : 1
  }
  return leftPoints.length - rightPoints.length
}

/**
 * Read the description of one declaration file.
 * @param {string} file - absolute path.
 * @returns {Promise<string | undefined>} normalized description.
 */
async function readDeclaredDescription(file) {
  let text
  try {
    text = await readFile(file, 'utf8')
  } catch {
    return undefined
  }
  const split = splitFrontmatter(text)
  if (split === undefined) return undefined
  return parseDescription(split.yaml)
}

/**
 * Scan one project root.
 * @param {string} projectRoot - directory that contains `machines/`.
 * @returns {Promise<Array<{ name: string, description: string, path: string }>>} summaries, ordered by name.
 */
export async function scanMachines(projectRoot) {
  const root = join(projectRoot, MACHINES_DIR)
  let entries
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return []
  }
  const resources = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const path = `${MACHINES_DIR}/${entry.name}/${DECLARATION_FILE}`
    const description = await readDeclaredDescription(join(projectRoot, path))
    if (description === undefined) continue
    resources.push({ name: entry.name, description, path })
  }
  return resources.sort((left, right) => compareNames(left.name, right.name))
}
