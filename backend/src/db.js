const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '..', 'data', 'db.json');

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

function ensureDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2));
  }
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const data = JSON.parse(raw);
  return {
    config: { ...seed.config, ...(data.config || {}) },
    shows: Array.isArray(data.shows) ? data.shows : [],
    videos: Array.isArray(data.videos) ? data.videos : [],
    repertoire: Array.isArray(data.repertoire) ? data.repertoire : [],
  };
}

function writeDb(data) {
  ensureDb();
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DB_PATH);
  return data;
}

module.exports = { readDb, writeDb, seed, DB_PATH };
