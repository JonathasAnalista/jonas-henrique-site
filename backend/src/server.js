require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { readDb, writeDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3333;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const JWT_SECRET = process.env.JWT_SECRET || '';

if (!ADMIN_PASSWORD || !JWT_SECRET) {
  console.warn('[aviso] Defina ADMIN_PASSWORD e JWT_SECRET no arquivo .env. Sem isso, o login do admin fica desativado.');
}
if (ADMIN_PASSWORD === 'troque-esta-senha' || JWT_SECRET.startsWith('troque-este-segredo')) {
  console.warn('[aviso] Você ainda está usando a senha/segredo de exemplo do .env.example. Troque antes de publicar!');
}

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({
  origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()),
}));
app.use(express.json({ limit: '1mb' }));

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || !JWT_SECRET) {
    return res.status(401).json({ error: 'Não autorizado. Faça login no painel admin.' });
  }
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
  }
}

function newId(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function extractYoutubeId(url) {
  if (!url) return '';
  const text = String(url).trim();
  const patterns = [
    /youtu\.be\/([\w-]{6,})/,
    /youtube\.com\/watch\?[^#]*v=([\w-]{6,})/,
    /youtube\.com\/embed\/([\w-]{6,})/,
    /youtube\.com\/shorts\/([\w-]{6,})/,
    /^([\w-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  return '';
}

function sortShows(shows) {
  return [...shows].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
}

// ---------- Rotas públicas ----------
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/config', (req, res) => res.json(readDb().config));
app.get('/api/shows', (req, res) => res.json(sortShows(readDb().shows)));
app.get('/api/videos', (req, res) => res.json(readDb().videos));
app.get('/api/repertoire', (req, res) => res.json(readDb().repertoire));
app.get('/api/content', (req, res) => {
  const db = readDb();
  res.json({ ...db, shows: sortShows(db.shows) });
});

// ---------- Login ----------
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!ADMIN_PASSWORD || !JWT_SECRET) {
    return res.status(503).json({ error: 'Login desativado: configure ADMIN_PASSWORD e JWT_SECRET no servidor.' });
  }
  if (username !== ADMIN_USER || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
  }
  const token = jwt.sign({ sub: username, role: 'admin' }, JWT_SECRET, { expiresIn: '12h' });
  return res.json({ token });
});

// ---------- Configurações (admin) ----------
app.put('/api/config', requireAuth, (req, res) => {
  const db = readDb();
  const allowed = ['artistName', 'heroPhrase', 'tagline', 'city', 'whatsapp', 'instagram'];
  for (const key of allowed) {
    if (typeof req.body?.[key] === 'string') db.config[key] = req.body[key].trim();
  }
  db.config.whatsapp = String(db.config.whatsapp || '').replace(/\D/g, '');
  writeDb(db);
  res.json(db.config);
});

// ---------- CRUD genérico ----------
function crudRoutes(resource, prefix, sanitize) {
  app.post(`/api/${resource}`, requireAuth, (req, res) => {
    const db = readDb();
    const item = sanitize(req.body || {}, res);
    if (!item) return;
    item.id = newId(prefix);
    db[resource].push(item);
    writeDb(db);
    res.status(201).json(item);
  });

  app.put(`/api/${resource}/:id`, requireAuth, (req, res) => {
    const db = readDb();
    const index = db[resource].findIndex((i) => i.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Item não encontrado.' });
    const item = sanitize(req.body || {}, res);
    if (!item) return;
    item.id = req.params.id;
    db[resource][index] = item;
    writeDb(db);
    return res.json(item);
  });

  app.delete(`/api/${resource}/:id`, requireAuth, (req, res) => {
    const db = readDb();
    const before = db[resource].length;
    db[resource] = db[resource].filter((i) => i.id !== req.params.id);
    if (db[resource].length === before) return res.status(404).json({ error: 'Item não encontrado.' });
    writeDb(db);
    return res.json({ ok: true });
  });
}

crudRoutes('shows', 'show', (body, res) => {
  const { date, city, venue, time, status } = body;
  if (!date || !city) {
    res.status(400).json({ error: 'Informe pelo menos a data e a cidade do show.' });
    return null;
  }
  const allowedStatus = ['confirmado', 'em-breve', 'esgotado', 'cancelado'];
  return {
    date: String(date),
    city: String(city).trim(),
    venue: String(venue || '').trim(),
    time: String(time || '').trim(),
    status: allowedStatus.includes(status) ? status : 'confirmado',
  };
});

crudRoutes('videos', 'video', (body, res) => {
  const url = String(body.url || '').trim();
  const youtubeId = extractYoutubeId(url);
  if (!youtubeId) {
    res.status(400).json({ error: 'Informe um link válido do YouTube.' });
    return null;
  }
  return {
    title: String(body.title || 'Vídeo').trim() || 'Vídeo',
    url: url || `https://youtu.be/${youtubeId}`,
    youtubeId,
  };
});

crudRoutes('repertoire', 'musica', (body, res) => {
  const title = String(body.title || '').trim();
  if (!title) {
    res.status(400).json({ error: 'Informe o nome da música.' });
    return null;
  }
  return {
    title,
    artist: String(body.artist || '').trim(),
    style: String(body.style || '').trim(),
  };
});

app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

app.listen(PORT, () => {
  console.log(`Backend do Jonas Henrique rodando em http://localhost:${PORT}`);
});
