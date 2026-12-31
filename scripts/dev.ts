/* Starts the game server and the page together. With "npm run dev -- --host", phones in the same
   network can join as well. */
import path from 'node:path';
import { createServer } from 'vite';
import '../server/main.ts';

const vite = await createServer({
  configFile: path.join(import.meta.dirname, '../vite.config.ts'),
  server: {
    host: process.argv.includes('--host'),
    ...(process.env.PORT && { port: Number(process.env.PORT), strictPort: true }),
  },
});
await vite.listen();
vite.printUrls();
