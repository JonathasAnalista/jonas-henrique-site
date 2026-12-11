const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '..', 'data', 'db.json');
const NO_CHANGE = Symbol('NO_CHANGE');
const TABLE_NAME = 'jonas_henrique_site_data';

const seed = {
  config: {
    artistName: 'Jonas Henrique',
    heroPhrase: 'ao vivo, do jeito que o povo gosta',
    tagline: 'Sertanejo ao vivo para bares, casamentos e festas da cidade.',
    city: 'Ouro Fino, MG',
    whatsapp: '5535998475349',
    instagram: 'https://www.instagram.com/cantorjonashenrique/',
  },
  shows: [],
  videos: [
    { id: 'video-1', title: 'Vídeo 1', url: 'https://youtu.be/gzpszdoXBt0', youtubeId: 'gzpszdoXBt0' },
    { id: 'video-2', title: 'Vídeo 2', url: 'https://youtu.be/QApK725m0e4', youtubeId: 'QApK725m0e4' },
    { id: 'video-3', title: 'Vídeo 3', url: 'https://youtu.be/qC0tCh2NAL4', youtubeId: 'qC0tCh2NAL4' },
  ],
  repertoire: [],
};

class StorageConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StorageConfigurationError';
    this.statusCode = 503;
  }
}

function normalizeDb(data) {
  return {
    config: { ...seed.config, ...(data?.config || {}) },
    shows: Array.isArray(data?.shows) ? data.shows : [],
    videos: Array.isArray(data?.videos) ? data.videos : [],
    repertoire: Array.isArray(data?.repertoire) ? data.repertoire : [],
  };
}

function ensureDbFile() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2));
  }
}

function readLocalDb() {
  ensureDbFile();
  return normalizeDb(JSON.parse(fs.readFileSync(DB_PATH, 'utf8')));
}

function writeLocalDb(data) {
  ensureDbFile();
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DB_PATH);
  return data;
}

let pool;
let schemaPromise;

function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (!pool) {
    pool = new Pool({
      connectionString,
      // A small pool fits Vercel's serverless functions; Neon provides a pooled URL.
      max: 1,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return pool;
}

async function ensurePostgres(poolClient) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await poolClient.query(`
        CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
          id SMALLINT PRIMARY KEY CHECK (id = 1),
          data JSONB NOT NULL
        )
      `);
      const initialDb = normalizeDb(fs.existsSync(DB_PATH) ? readLocalDb() : seed);
      await poolClient.query(
        `INSERT INTO ${TABLE_NAME} (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING`,
        [JSON.stringify(initialDb)],
      );
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  await schemaPromise;
}

async function withPostgresConnection(callback) {
  const dbPool = getPool();
  if (!dbPool) {
    if (process.env.VERCEL) {
      throw new StorageConfigurationError('O banco PostgreSQL não está configurado. Defina DATABASE_URL nas variáveis de ambiente do backend na Vercel.');
    }
    return null;
  }

  const client = await dbPool.connect();
  try {
    await ensurePostgres(client);
    return await callback(client);
  } finally {
    client.release();
  }
}

async function readDb() {
  if (!process.env.DATABASE_URL) {
    if (process.env.VERCEL) {
      throw new StorageConfigurationError('O banco PostgreSQL não está configurado. Defina DATABASE_URL nas variáveis de ambiente do backend na Vercel.');
    }
    return readLocalDb();
  }

  return withPostgresConnection(async (client) => {
    const result = await client.query(`SELECT data FROM ${TABLE_NAME} WHERE id = 1`);
    return normalizeDb(result.rows[0]?.data || seed);
  });
}

async function updateDb(mutator) {
  if (!process.env.DATABASE_URL) {
    if (process.env.VERCEL) {
      throw new StorageConfigurationError('O banco PostgreSQL não está configurado. Defina DATABASE_URL nas variáveis de ambiente do backend na Vercel.');
    }
    const db = readLocalDb();
    const result = mutator(db);
    if (result === NO_CHANGE) return NO_CHANGE;
    writeLocalDb(db);
    return result;
  }

  return withPostgresConnection(async (client) => {
    await client.query('BEGIN');
    try {
      const current = await client.query(`SELECT data FROM ${TABLE_NAME} WHERE id = 1 FOR UPDATE`);
      const db = normalizeDb(current.rows[0]?.data || seed);
      const result = mutator(db);
      if (result === NO_CHANGE) {
        await client.query('ROLLBACK');
        return NO_CHANGE;
      }
      await client.query(`UPDATE ${TABLE_NAME} SET data = $1::jsonb WHERE id = 1`, [JSON.stringify(db)]);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    }
  });
}

module.exports = { readDb, updateDb, NO_CHANGE, seed, DB_PATH };
