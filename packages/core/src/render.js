/**
 * Summary rendering (spec 1.0, plugin behaviour step 2).
 *
 * The rendered text is the whole injection: a header and one `name: description`
 * line per resource, with no extra guidance and no file paths. The model that
 * wants a resource reads `machines/<name>/RESOURCE.md` (step 3).
 *
 * @module @machines/core/src/render
 */

/** Fixed section header of the summary channel. */
export const HEADER = '## Local resources'

/**
 * Fixed instruction line. It lives in the block, not in a per-adapter system
 * prompt, so every adapter that renders the summary carries the same guidance
 * and the read path is stated next to the data.
 */
export const HINT = 'Read machines/<name>/RESOURCE.md when a task depends on a resource; the list is only an index.'

/**
 * Render the summary block.
 * @param {Array<{ name: string, description: string }>} resources - scanned summaries.
 * @returns {string} the block, or an empty string when there is nothing to inject.
 */
export function renderLocalResources(resources) {
  if (!Array.isArray(resources) || resources.length === 0) return ''
  return [HEADER, HINT, ...resources.map(resource => `- ${resource.name}: ${resource.description}`)].join('\n')
}
