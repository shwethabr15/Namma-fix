import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApp } from './server/app.ts';
import { connectDatabase } from './server/config/db.ts';
import { env } from './server/config/env.ts';
import { seedBaselineTaxonomy, seedDevelopmentDemoData } from './server/utils/seedData.ts';

async function bootstrapServer() {
  await connectDatabase();
  await seedBaselineTaxonomy();
  if (env.enableDevDemoSeed) {
    await seedDevelopmentDemoData();
  }

  const app = createApp();

  if (!env.isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[NammaFix] Server running at http://0.0.0.0:${env.port} (${env.nodeEnv})`);
  });
}

bootstrapServer().catch((err) => {
  console.error('[NammaFix] Server failed to start:', err);
  process.exit(1);
});
