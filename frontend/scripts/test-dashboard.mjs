import { build } from 'vite'
import { writeFile, unlink } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const output = new URL('../.dashboard-dom-test.cjs', import.meta.url)
try {
  const result = await build({ configFile: false, logLevel: 'error', esbuild: { jsx: 'automatic' }, build: { ssr: process.argv[2] || 'scripts/dashboard-dom.test.jsx', write: false, minify: false, rollupOptions: { output: { format: 'cjs' } } } })
  await writeFile(output, result.output.find(chunk => chunk.type === 'chunk' && chunk.isEntry).code)
  const check = spawnSync(process.execPath, [fileURLToPath(output), ...process.argv.slice(3)], { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'development' } })
  if (check.error) throw check.error
  process.exitCode = check.status || 0
} finally { await unlink(output).catch(() => {}) }
