# Site Jonas Henrique

Site do cantor sertanejo **Jonas Henrique** (Ouro Fino, MG), feito para vender shows:
capa com foto de palco, vídeos do YouTube, agenda de próximos shows, repertório,
propostas (voz e violão e show com playback) e contato direto pelo WhatsApp.

O projeto tem **frontend e backend separados** e um **painel admin** para o Jonas
editar shows, vídeos, repertório e configurações sem mexer no código.

## Estrutura de pastas

```text
jonas-henrique-site/
├── frontend/            # React + Vite (o site e o painel admin)
│   ├── public/hero.jpg  # imagem principal otimizada da capa
│   └── src/
│       ├── App.jsx      # site público
│       ├── Admin.jsx    # painel admin (rota /admin)
│       ├── api.js       # endereço da API (VITE_API_URL)
│       └── fallback.js  # dados iniciais se a API estiver fora do ar
├── backend/             # Node + Express (API REST)
│   ├── src/server.js    # rotas públicas e protegidas
│   ├── src/db.js        # leitura/escrita do banco em JSON + dados iniciais
│   └── data/db.json     # banco de dados (shows, vídeos, repertório, config)
├── package.json         # scripts de conveniência na raiz
└── README.md
```

## Como rodar no seu computador

Pré-requisito: [Node.js](https://nodejs.org) instalado (versão 18 ou mais nova).

### 1. Backend

```bash
cd backend
cp .env.example .env   # no Windows: copy .env.example .env
npm install
npm run dev
```

O backend sobe em `http://localhost:3333`.

### 2. Frontend (em outro terminal)

```bash
cd frontend
cp .env.example .env   # no Windows: copy .env.example .env
npm install
npm run dev
```

O site abre em `http://localhost:5173` e o painel admin em `http://localhost:5173/admin`.

> Atalho na raiz do projeto: `npm run install:all` instala tudo,
> `npm run dev:backend` e `npm run dev:frontend` sobem cada parte.

## Painel admin

- Endereço: `/admin` (ex.: `http://localhost:5173/admin`)
- Login de exemplo do `.env.example`: usuário **`admin`**, senha **`troque-esta-senha`**

### ⚠️ Troque a senha antes de publicar!

A senha do admin fica nas variáveis de ambiente do **backend** (arquivo `backend/.env`):

```env
ADMIN_USER=admin
ADMIN_PASSWORD=sua-senha-forte-aqui
JWT_SECRET=uma-frase-longa-aleatoria-e-secreta
```

Troque `ADMIN_PASSWORD` e `JWT_SECRET`, reinicie o backend e pronto.
Nunca suba o arquivo `.env` para o GitHub (ele já está no `.gitignore`).

No painel você pode:

- **Shows / Agenda:** adicionar, editar e apagar datas (data, cidade, local, horário e status)
- **Vídeos:** adicionar, editar e apagar links do YouTube
- **Repertório:** adicionar, editar e apagar músicas (nome, artista e estilo).
  O repertório começa vazio de propósito: cadastre as músicas que você realmente toca.
- **Configurações:** nome artístico, frase da capa, cidade, WhatsApp e Instagram

## Como subir para o GitHub

1. Crie um repositório vazio no GitHub (sem README, para não dar conflito).
2. Na pasta do projeto, rode:

```bash
git init
git add .
git commit -m "Site Jonas Henrique: frontend, backend e painel admin"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/jonas-henrique-site.git
git push -u origin main
```

Confira antes do `git add` que o `.env` **não** entrou (o `.gitignore` já cuida disso).

## Como publicar (sugestão gratuita)

### Backend no Render, Railway ou Vercel

Em um serviço Node tradicional, crie um serviço web apontando para a pasta `backend/` do repositório. Use `npm install` para instalação e `npm start` para iniciar. O arquivo JSON local só é persistente se a plataforma tiver um disco persistente montado; configure `DB_PATH` para um caminho dentro desse disco.

Na Vercel, o backend precisa de um armazenamento externo porque o disco da função não serve para guardar alterações. Uma opção é criar um banco PostgreSQL no Neon e definir `DATABASE_URL` nas variáveis de ambiente do backend. Use a connection string pooled do Neon com SSL habilitado e publique uma nova implantação depois de adicionar a variável.

Configure também as variáveis de ambiente do backend:

- `ADMIN_USER`, `ADMIN_PASSWORD` (senha forte!) e `JWT_SECRET` (segredo longo).
- `CORS_ORIGIN` com o endereço do frontend publicado.
- `PORT`, geralmente definida automaticamente pela plataforma.
- `DATABASE_URL` com a connection string do PostgreSQL quando usar Neon ou outro provedor compatível.

Anote a URL pública do backend e use-a como `VITE_API_URL` no frontend.

O backend continua usando `backend/data/db.json` no desenvolvimento local quando `DATABASE_URL` não está configurada. Ao conectar um PostgreSQL pela primeira vez, ele cria a tabela e inicializa o conteúdo a partir dos dados locais disponíveis.

### Frontend na Vercel ou Netlify

1. Importe o repositório e defina a pasta raiz como `frontend/`.
2. Comando de build: `npm run build` · Pasta de saída: `dist`
3. Configure a variável de ambiente:
   - `VITE_API_URL` = URL pública do backend (ex.: `https://jonas-backend.onrender.com`)
4. Publique. O arquivo `vercel.json` (Vercel) e o `public/_redirects` (Netlify)
   já cuidam para a rota `/admin` funcionar ao recarregar a página.
5. Volte no backend e confirme que `CORS_ORIGIN` está com o endereço final do frontend.

Se a API estiver fora do ar, o site mostra os dados iniciais (nome, cidade,
WhatsApp, Instagram e os 3 vídeos) para a capa nunca ficar em branco.

## API (resumo)

Rotas públicas de leitura:

- `GET /api/health`
- `GET /api/content` — tudo de uma vez (config, shows, vídeos, repertório)
- `GET /api/config`, `GET /api/shows`, `GET /api/videos`, `GET /api/repertoire`

Rotas protegidas (precisam do token do login):

- `POST /api/auth/login` — `{ "username": "...", "password": "..." }` → `{ "token": "..." }`
- `PUT /api/config`
- `POST|PUT|DELETE /api/shows`, `/api/videos`, `/api/repertoire`

## Dados iniciais

- WhatsApp de contratação: (35) 99847-5349
- Instagram: https://www.instagram.com/cantorjonashenrique/
- Cidade base: Ouro Fino, MG
- 3 vídeos do YouTube já cadastrados
- Agenda vazia (adicione os shows pelo painel) e repertório vazio (cadastre suas músicas)
