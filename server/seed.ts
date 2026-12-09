import { connectDatabase, disconnectDatabase } from './config/db.ts';
import { env } from './config/env.ts';
import { seedBaselineTaxonomy, seedDevelopmentDemoData } from './utils/seedData.ts';

async function runSeed() {
  try {
    await connectDatabase();
    await seedBaselineTaxonomy();

    if (!env.isProduction) {
      await seedDevelopmentDemoData();
      console.log('[Seed] Completed development database seeding.');
    } else {
      console.log(
        '[Seed] Production mode detected: baseline departments and categories verified. Demo users are skipped.'
      );
    }
  } finally {
    await disconnectDatabase();
  }
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
