// Astro 4's static preview omits project Vite plugins. Mount the same local
// handler as the dev server, serving only the public dist directory.
import { preview } from 'vite';
import { parseArgs } from 'node:util';
import { caseAccess } from './case-access.mjs';

const { values } = parseArgs({ options: {
  host: { type: 'string', default: '127.0.0.1' },
  port: { type: 'string', default: '4321' },
  strictPort: { type: 'boolean' },
} });
const server = await preview({
  configFile: false,
  appType: 'mpa',
  preview: { host: values.host, port: Number(values.port), strictPort: values.strictPort, cors: false },
  plugins: [{
    name: 'mori-case-preview',
    configurePreviewServer(server) {
      server.middlewares.use(caseAccess);
    },
  }],
});
server.printUrls();
