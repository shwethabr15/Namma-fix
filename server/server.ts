import { createApp } from './app.ts';
import { connectDatabase } from './config/db.ts';
import { env } from './config/env.ts';
import { seedBaselineTaxonomy, seedDevelopmentDemoData } from './utils/seedData.ts';

async function startBackendOnly() {
  await connectDatabase();
  await seedBaselineTaxonomy();
  if (env.enableDevDemoSeed) {
    await seedDevelopmentDemoData();
  }

  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[NammaFix API] Listening on port ${env.port} (${env.nodeEnv})`);
  });
}

startBackendOnly().catch((err) => {
  console.error('[NammaFix API] Fatal startup error:', err);
  process.exit(1);
});
