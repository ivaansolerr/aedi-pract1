const app = require('./src/app');
const { NODE_ENV, PORT } = require('./src/config/env');
const { query } = require('./src/config/db');

async function start() {
  if (NODE_ENV === 'production') {
    await query('SELECT 1 FROM works LIMIT 1');
    await query('SELECT 1 FROM push_subscriptions LIMIT 1');
  } else {
    await require('./src/config/seed').seedData();
  }
  app.listen(PORT, () => console.log(`Backend escuchando en el puerto ${PORT}`));
}

start().catch(() => {
  console.error('No se pudo iniciar el backend. Comprueba PostgreSQL y el esquema.');
  process.exit(1);
});
