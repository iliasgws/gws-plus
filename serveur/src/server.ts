import { createApp } from './app.js';
import { getConfig } from './config.js';
import { closePool, one } from './db.js';
import { runMigrations } from './migrate.js';
import { seedDemo } from './seed.js';

async function main(): Promise<void> {
  const config = getConfig();
  if (config.runMigrations) {
    const applied = await runMigrations();
    console.log(applied.length ? `Migrations appliquées: ${applied.join(', ')}` : 'Base déjà à jour');
  }
  if (config.seedDemo) {
    const existing = await one('SELECT 1 FROM parents WHERE id = $1', ['parent-demo']);
    if (!existing) {
      await seedDemo();
      console.log('Jeu de démonstration créé (données fictives).');
    }
  }
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`Serveur scolaire ${config.schoolName} démarré sur le port ${config.port}`);
  });
  const shutdown = async () => {
    server.close();
    await closePool();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch(async (error) => {
  console.error('Démarrage impossible:', (error as Error).message);
  await closePool();
  process.exit(1);
});
