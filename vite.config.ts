import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { replayMiddleware } from './server/replay.mjs';
export default defineConfig({ plugins: [react(), { name: 'har-replay', configureServer(server) { server.middlewares.use(replayMiddleware); }, configurePreviewServer(server) { server.middlewares.use(replayMiddleware); } }], server: { host: '0.0.0.0', allowedHosts: true }, preview: { host: '0.0.0.0', allowedHosts: true } });
