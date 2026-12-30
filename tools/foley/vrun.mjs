// (lead, B-37) Run a TypeScript tool that needs Vite's transform. A tool that reads the tests' real town imports code
// that reads `import.meta.env` (src/render/photo/load.ts), which plain `tsx` does not give: it stops at once with
// "Cannot read properties of undefined (reading 'BASE_URL')". This loads the file as the tests do, from the repository's
// root:
//
//   node tools/foley/vrun.mjs tools/foley/places.ts walk <out.json>
//
// The tool sees its own arguments where it would under tsx (process.argv[2] onwards).
import { createServer } from 'vite';

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/foley/vrun.mjs <tool.ts> [its arguments…]');
  process.exit(2);
}
const server = await createServer({
  root: process.cwd(),
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
});
process.argv.splice(1, 2, file);
let failed = false;
try {
  await server.ssrLoadModule('/' + file.replace(/^\.?\//, ''));
  // A tool's last writes are its own: give them a turn of the loop before the server goes.
  await new Promise((r) => setTimeout(r, 50));
} catch (e) {
  failed = true;
  console.error(e);
}
await server.close();
process.exit(failed ? 1 : 0);
