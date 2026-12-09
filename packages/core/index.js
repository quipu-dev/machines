/**
 * Reference implementation of the machines scan (spec 1.0, layer 1).
 *
 * Given a project root, the scan enumerates `machines/<name>/RESOURCE.md`, reads
 * the single machine-readable field, and returns a deterministic summary set.
 * It never probes a resource, never caches, never filters, and never writes.
 *
 * @module @machines/core
 */
export {
  DECLARATION_FILE,
  MACHINES_DIR,
  compareNames,
  scanMachines,
} from './src/scan.js'
export {
  parseDescription,
  normalizeDescription,
  splitFrontmatter,
} from './src/frontmatter.js'
export {
  HEADER,
  HINT,
  renderLocalResources,
} from './src/render.js'
