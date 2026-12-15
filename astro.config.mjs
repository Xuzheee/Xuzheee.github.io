import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwind from '@astrojs/tailwind';
import { caseAccess } from './server/case-access.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://Xuzheee.github.io',
  base: '/',
  devToolbar: { enabled: false },
  integrations: [mdx(), tailwind({ applyBaseStyles: false })],
  vite: {
    plugins: [{
      name: 'mori-private-case',
      configureServer(server) { server.middlewares.use(caseAccess); },
    }],
    server: {
      cors: false,
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/output/**', '**/.moriwebsite-private/**'] },
    },
    optimizeDeps: {
      include: [
        'three',
        'three/addons/loaders/SVGLoader.js',
        'three/addons/environments/RoomEnvironment.js',
      ],
    },
  },
});
