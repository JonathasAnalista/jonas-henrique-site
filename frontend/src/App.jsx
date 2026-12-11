import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api.js';
import { fallbackContent } from './fallback.js';

function waLink(whatsapp, message) {
  const number = String(whatsapp || '').replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function formatDate(dateString) {
  if (!dateString) return { day: '--', label: 'Data a anunciar' };
  const date = new Date(`${dateString}T12:00:00`);
  if (Number.isNaN(date.getTime())) return { day: '--', label: dateString };
  return {
    day: String(date.getDate()).padStart(2, '0'),
    label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }),
  };
}

const statusLabels = {
  confirmado: 'Confirmado',
  'em-breve': 'Em breve',
  esgotado: 'Esgotado',
  cancelado: 'Cancelado',
};

export default function App() {
  const [content, setContent] = useState(fallbackContent);
  const [menuOpen, setMenuOpen] = useState(false);
  const [form, setForm] = useState({ name: '', eventType: 'Festa', date: '', city: '', format: 'Show com playback' });

  useEffect(() => {
    apiFetch('/api/content')
      .then((data) => setContent({ ...fallbackContent, ...data, config: { ...fallbackContent.config, ...data.config } }))
      .catch(() => {
        // Mantém os dados iniciais: a capa nunca fica em branco se a API cair.
      });
  }, []);

  const { config, shows, videos, repertoire } = content;
  const quoteMessage = 'Olá, Jonas! Quero pedir uma proposta de show. Pode me passar mais informações?';
  const agendaMessage = 'Olá, Jonas! Quero consultar sua agenda e saber as datas disponíveis para um show.';

  const repertoireByStyle = useMemo(() => {
    const groups = {};
    for (const song of repertoire) {
      const style = song.style || 'Repertório';
      if (!groups[style]) groups[style] = [];
      groups[style].push(song);
    }
    return groups;
  }, [repertoire]);

  function submitQuote(event) {
    event.preventDefault();
    const lines = [
      'Olá, Jonas! Quero pedir uma proposta de show.',
      form.name && `Meu nome: ${form.name}`,
      `Tipo de evento: ${form.eventType}`,
      `Formato do show: ${form.format}`,
      form.date && `Data: ${form.date}`,
      form.city && `Cidade: ${form.city}`,
    ].filter(Boolean);
    window.open(waLink(config.whatsapp, lines.join('\n')), '_blank', 'noopener,noreferrer');
  }

  const navItems = [
    ['Início', '#inicio'],
    ['Vídeos', '#videos'],
    ['Agenda', '#agenda'],
    ['Repertório', '#repertorio'],
    ['Propostas', '#propostas'],
    ['Sobre', '#sobre'],
    ['Contratar', '#contratar'],
  ];

  return (
    <div className="site">
      <header className="header">
        <a className="brand" href="#inicio">{config.artistName.toUpperCase()}</a>
        <button
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
        >
          {menuOpen ? '×' : '☰'}
        </button>
        <nav id="site-navigation" className={menuOpen ? 'nav open' : 'nav'}>
          {navItems.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
          ))}
          <a className="btn btn-whats btn-small" href={waLink(config.whatsapp, quoteMessage)} target="_blank" rel="noreferrer">
            Contratar show
          </a>
        </nav>
      </header>

      <main>
        <section className="hero" id="inicio">
          <img className="hero-image" src="/hero.jpg" alt={`${config.artistName} com violão em palco de show`} />
          <div className="hero-overlay" />
          <div className="hero-content">
            <div className="hero-copy">
              <span className="badge">Cantor sertanejo · {config.city}</span>
              <h1>
                <span>{config.artistName.split(' ')[0]}</span>
                <span className="gold">{config.artistName.split(' ').slice(1).join(' ')}</span>
              </h1>
              <p className="hero-phrase">{config.heroPhrase}</p>
              <p className="hero-tagline">{config.tagline}</p>
              <div className="hero-actions">
                <a className="btn btn-whats" href={waLink(config.whatsapp, quoteMessage)} target="_blank" rel="noreferrer">
                  Contratar show
                </a>
                <a className="btn btn-outline" href="#videos">▶ Ver vídeos</a>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="videos">
          <p className="eyebrow">Vídeos</p>
          <h2>Veja os vídeos</h2>
          <div className="video-grid">
            {videos.map((video) => (
              <article className="video-card" key={video.id}>
                <div className="video-frame">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
                    title={video.title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <h3>{video.title}</h3>
              </article>
            ))}
          </div>
        </section>

        <section className="section section-alt" id="agenda">
          <p className="eyebrow">Agenda</p>
          <h2>Próximos shows</h2>
          <p className="section-text">Confira onde o Jonas vai tocar — e garanta a sua data antes que ela feche.</p>
          {shows.length === 0 ? (
            <div className="empty-box">
              <p><strong>Agenda em atualização.</strong></p>
              <p>Novos shows serão anunciados aqui. Quer uma data para o seu evento?</p>
            </div>
          ) : (
            <div className="show-list">
              {shows.map((show) => {
                const date = formatDate(show.date);
                return (
                  <article className="show-item" key={show.id}>
                    <div className="show-date"><strong>{date.day}</strong><span>data</span></div>
                    <div>
                      <h3>{date.label}{show.time ? ` · ${show.time}` : ''}</h3>
                      <p>{[show.venue, show.city].filter(Boolean).join(' — ')}</p>
                    </div>
                    <span className="status">{statusLabels[show.status] || 'Confirmado'}</span>
                  </article>
                );
              })}
            </div>
          )}
          <div className="agenda-actions">
            <a className="btn btn-whats" href={waLink(config.whatsapp, agendaMessage)} target="_blank" rel="noreferrer">
              Consultar agenda no WhatsApp
            </a>
            <a className="btn btn-outline" href="#contratar">Pedir orçamento</a>
          </div>
        </section>

        <section className="section" id="repertorio">
          <p className="eyebrow">Repertório</p>
          <h2>Modão, sofrência e pra dançar</h2>
          {repertoire.length === 0 ? (
            <p className="section-text">
              Repertório sertanejo para todos os momentos da festa, do modão ao universitário.
              Consulte as músicas pelo WhatsApp e monte a lista do seu evento.
            </p>
          ) : (
            Object.entries(repertoireByStyle).map(([style, songs]) => (
              <div className="repertoire-group" key={style}>
                <h3>{style}</h3>
                <ul>
                  {songs.map((song) => (
                    <li key={song.id}>{song.title}{song.artist ? ` — ${song.artist}` : ''}</li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        <section className="section section-alt" id="propostas">
          <p className="eyebrow">Propostas de shows</p>
          <h2>Três formatos para o seu evento</h2>
          <div className="proposal-grid">
            <article className="proposal-card">
              <h3>Voz e violão</h3>
              <p>Formato intimista, ideal para bares, restaurantes, casamentos e eventos menores.</p>
              <a className="btn btn-whats" target="_blank" rel="noreferrer"
                href={waLink(config.whatsapp, 'Olá, Jonas! Quero uma proposta de show VOZ E VIOLÃO. Pode me passar mais informações?')}>
                Pedir proposta
              </a>
            </article>
            <article className="proposal-card">
              <h3>Show com playback</h3>
              <p>Som mais completo e animado, ideal para festas, aniversários e eventos maiores, para o público dançar.</p>
              <a className="btn btn-whats" target="_blank" rel="noreferrer"
                href={waLink(config.whatsapp, 'Olá, Jonas! Quero uma proposta de show COM PLAYBACK. Pode me passar mais informações?')}>
                Pedir proposta
              </a>
            </article>
            <article className="proposal-card">
              <h3>Show com banda completa</h3>
              <p>Uma apresentação ao vivo com banda, ideal para festas e eventos que pedem um show ainda mais completo.</p>
              <a className="btn btn-whats" target="_blank" rel="noreferrer"
                href={waLink(config.whatsapp, 'Olá, Jonas! Quero uma proposta de show COM BANDA COMPLETA. Pode me passar mais informações?')}>
                Pedir proposta
              </a>
            </article>
          </div>
        </section>

        <section className="section" id="sobre">
          <p className="eyebrow">Sobre</p>
          <h2>{config.artistName}</h2>
          <p className="section-text">
            Cantor sertanejo de {config.city}, com opções de show em voz e violão, com playback ou com banda completa para bares,
            restaurantes, casamentos, festas e aniversários.
          </p>
          <p className="section-text">
            Acompanhe no Instagram:{' '}
            <a href={config.instagram} target="_blank" rel="noreferrer">@cantorjonashenrique</a>
          </p>
        </section>

        <section className="section section-alt" id="contratar">
          <p className="eyebrow">Contratar</p>
          <h2>Peça sua proposta</h2>
          <p className="section-text">Preencha e envie: a mensagem chega pronta no WhatsApp do Jonas.</p>
          <form className="quote-form" onSubmit={submitQuote}>
            <label>Seu nome
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Como posso te chamar?" />
            </label>
            <label>Tipo de evento
              <select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
                <option>Festa</option><option>Aniversário</option><option>Casamento</option>
                <option>Bar ou restaurante</option><option>Outro evento</option>
              </select>
            </label>
            <label>Formato do show
              <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
                <option>Show com playback</option><option>Voz e violão</option>
              </select>
            </label>
            <label>Data do evento
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
            <label>Cidade
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Cidade do evento" />
            </label>
            <button className="btn btn-whats" type="submit">Enviar pelo WhatsApp</button>
          </form>
        </section>
      </main>

      <footer className="footer">
        <strong>{config.artistName.toUpperCase()}</strong>
        <p>{config.city} · <a href={config.instagram} target="_blank" rel="noreferrer">Instagram</a> ·{' '}
          <a href="https://www.tiktok.com/@jonashenriquecantor" target="_blank" rel="noreferrer">TikTok</a> ·{' '}
          <a href={waLink(config.whatsapp, quoteMessage)} target="_blank" rel="noreferrer">WhatsApp</a>
        </p>
      </footer>
    </div>
  );
}
