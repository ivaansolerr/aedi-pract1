const dotenv = require('dotenv');

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
const developmentSecret = 'dev-secret-change-me';
const jwtSecret = process.env.JWT_SECRET?.trim();
const databaseUrl = process.env.DATABASE_URL?.trim();

if (isProduction && (!jwtSecret || Buffer.byteLength(jwtSecret) < 32 || jwtSecret === developmentSecret)) {
  throw new Error('Configura un JWT_SECRET propio de al menos 32 bytes para producción.');
}
if (isProduction && !databaseUrl) {
  throw new Error('Configura DATABASE_URL con una base PostgreSQL persistente para producción.');
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 4000,
  JWT_SECRET: jwtSecret || developmentSecret,
  DATABASE_URL: databaseUrl || '',
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || '',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_KEY: process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || ''
};

module.exports = env;

