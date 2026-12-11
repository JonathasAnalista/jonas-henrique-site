import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './api.js';

const emptyShow = { date: '', city: '', venue: '', time: '', status: 'confirmado' };
const emptyVideo = { title: '', url: '' };
const emptySong = { title: '', artist: '', style: '' };

export default function Admin() {
  const [token, setToken] = useState(localStorage.getItem('adminToken') || '');
  const [login, setLogin] = useState({ username: '', password: '' });
  const [content, setContent] = useState(null);
  const [tab, setTab] = useState('shows');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(emptyShow);
  const [editingShow, setEditingShow] = useState(null);
  const [videoForm, setVideoForm] = useState(emptyVideo);
  const [editingVideo, setEditingVideo] = useState(null);
  const [songForm, setSongForm] = useState(emptySong);
  const [editingSong, setEditingSong] = useState(null);
  const [configForm, setConfigForm] = useState(null);

  const load = useCallback(async () => {
    const data = await apiFetch('/api/content');
    setContent(data);
    setConfigForm(data.config);
  }, []);

  useEffect(() => {
    if (token) load().catch((e) => setError(e.message));
  }, [token, load]);

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(login) });
      localStorage.setItem('adminToken', data.token);
      setToken(data.token);
    } catch (e) {
      setError(e.message);
    }
  }

  function logout() {
    localStorage.removeItem('adminToken');
    setToken('');
    setContent(null);
  }

  async function run(action, successMessage) {
    setError('');
    setNotice('');
    try {
      await action();
      await load();
      setNotice(successMessage);
    } catch (e) {
      setError(e.message);
      if (e.message.includes('login') || e.message.includes('Sessão')) logout();
    }
  }

  if (!token) {
    return (
      <div className="admin-page">
        <form className="admin-card login-card" onSubmit={handleLogin}>
          <h1>Painel Admin</h1>
          <p>Jonas Henrique — entre para editar agenda, vídeos e configurações do site.</p>
          {error && <p className="alert error">{error}</p>}
          <label>Usuário
            <input value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} autoComplete="username" required />
          </label>
          <label>Senha
            <input type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} autoComplete="current-password" required />
          </label>
          <button className="btn btn-gold" type="submit">Entrar</button>
          <a href="/">← Voltar para o site</a>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <h1>Painel Admin</h1>
          <p>Edite as informações do site do Jonas Henrique.</p>
        </div>
        <div className="admin-header-actions">
          <a className="btn btn-outline" href="/">Ver site</a>
          <button className="btn btn-outline" onClick={logout}>Sair</button>
        </div>
      </header>

      {error && <p className="alert error">{error}</p>}
      {notice && <p className="alert success">{notice}</p>}
      {!content && <p>Carregando…</p>}

      {content && (
        <>
          <nav className="admin-tabs">
            {[['shows', 'Shows / Agenda'], ['videos', 'Vídeos'], ['repertoire', 'Repertório'], ['config', 'Configurações']].map(([key, label]) => (
              <button key={key} className={tab === key ? 'tab active' : 'tab'} onClick={() => setTab(key)}>{label}</button>
            ))}
          </nav>

          {tab === 'shows' && (
            <section className="admin-card">
              <h2>{editingShow ? 'Editar show' : 'Adicionar show'}</h2>
              <form className="admin-form" onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  if (editingShow) await apiFetch(`/api/shows/${editingShow}`, { method: 'PUT', body: JSON.stringify(showForm) });
                  else await apiFetch('/api/shows', { method: 'POST', body: JSON.stringify(showForm) });
                  setShowForm(emptyShow); setEditingShow(null);
                }, 'Show salvo com sucesso.');
              }}>
                <label>Data<input type="date" required value={showForm.date} onChange={(e) => setShowForm({ ...showForm, date: e.target.value })} /></label>
                <label>Cidade<input required value={showForm.city} onChange={(e) => setShowForm({ ...showForm, city: e.target.value })} placeholder="Ex.: Ouro Fino, MG" /></label>
                <label>Local<input value={showForm.venue} onChange={(e) => setShowForm({ ...showForm, venue: e.target.value })} placeholder="Nome do bar, salão…" /></label>
                <label>Horário<input value={showForm.time} onChange={(e) => setShowForm({ ...showForm, time: e.target.value })} placeholder="Ex.: 21h" /></label>
                <label>Status
                  <select value={showForm.status} onChange={(e) => setShowForm({ ...showForm, status: e.target.value })}>
                    <option value="confirmado">Confirmado</option>
                    <option value="em-breve">Em breve</option>
                    <option value="esgotado">Esgotado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </label>
                <div className="form-actions">
                  <button className="btn btn-gold" type="submit">{editingShow ? 'Salvar alterações' : 'Adicionar show'}</button>
                  {editingShow && <button type="button" className="btn btn-outline" onClick={() => { setEditingShow(null); setShowForm(emptyShow); }}>Cancelar</button>}
                </div>
              </form>
              <ul className="admin-list">
                {content.shows.map((show) => (
                  <li key={show.id}>
                    <span><strong>{show.date}</strong> — {show.city}{show.venue ? ` · ${show.venue}` : ''}{show.time ? ` · ${show.time}` : ''} ({show.status})</span>
                    <span className="list-actions">
                      <button onClick={() => { setEditingShow(show.id); setShowForm(show); }}>Editar</button>
                      <button onClick={() => window.confirm('Apagar este show?') && run(() => apiFetch(`/api/shows/${show.id}`, { method: 'DELETE' }), 'Show apagado.')}>Apagar</button>
                    </span>
                  </li>
                ))}
                {content.shows.length === 0 && <li>Nenhum show cadastrado ainda.</li>}
              </ul>
            </section>
          )}

          {tab === 'videos' && (
            <section className="admin-card">
              <h2>{editingVideo ? 'Editar vídeo' : 'Adicionar vídeo do YouTube'}</h2>
              <form className="admin-form" onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  if (editingVideo) await apiFetch(`/api/videos/${editingVideo}`, { method: 'PUT', body: JSON.stringify(videoForm) });
                  else await apiFetch('/api/videos', { method: 'POST', body: JSON.stringify(videoForm) });
                  setVideoForm(emptyVideo); setEditingVideo(null);
                }, 'Vídeo salvo com sucesso.');
              }}>
                <label>Título<input value={videoForm.title} onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })} placeholder="Ex.: Show ao vivo em Ouro Fino" /></label>
                <label>Link do YouTube<input required value={videoForm.url} onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })} placeholder="https://youtu.be/…" /></label>
                <div className="form-actions">
                  <button className="btn btn-gold" type="submit">{editingVideo ? 'Salvar alterações' : 'Adicionar vídeo'}</button>
                  {editingVideo && <button type="button" className="btn btn-outline" onClick={() => { setEditingVideo(null); setVideoForm(emptyVideo); }}>Cancelar</button>}
                </div>
              </form>
              <ul className="admin-list">
                {content.videos.map((video) => (
                  <li key={video.id}>
                    <span><strong>{video.title}</strong> — {video.url}</span>
                    <span className="list-actions">
                      <button onClick={() => { setEditingVideo(video.id); setVideoForm(video); }}>Editar</button>
                      <button onClick={() => window.confirm('Apagar este vídeo?') && run(() => apiFetch(`/api/videos/${video.id}`, { method: 'DELETE' }), 'Vídeo apagado.')}>Apagar</button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tab === 'repertoire' && (
            <section className="admin-card">
              <h2>{editingSong ? 'Editar música' : 'Adicionar música ao repertório'}</h2>
              <form className="admin-form" onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  if (editingSong) await apiFetch(`/api/repertoire/${editingSong}`, { method: 'PUT', body: JSON.stringify(songForm) });
                  else await apiFetch('/api/repertoire', { method: 'POST', body: JSON.stringify(songForm) });
                  setSongForm(emptySong); setEditingSong(null);
                }, 'Música salva com sucesso.');
              }}>
                <label>Música<input required value={songForm.title} onChange={(e) => setSongForm({ ...songForm, title: e.target.value })} /></label>
                <label>Artista original<input value={songForm.artist} onChange={(e) => setSongForm({ ...songForm, artist: e.target.value })} /></label>
                <label>Estilo<input value={songForm.style} onChange={(e) => setSongForm({ ...songForm, style: e.target.value })} placeholder="Ex.: Modão, Sofrência, Universitário" /></label>
                <div className="form-actions">
                  <button className="btn btn-gold" type="submit">{editingSong ? 'Salvar alterações' : 'Adicionar música'}</button>
                  {editingSong && <button type="button" className="btn btn-outline" onClick={() => { setEditingSong(null); setSongForm(emptySong); }}>Cancelar</button>}
                </div>
              </form>
              <ul className="admin-list">
                {content.repertoire.map((song) => (
                  <li key={song.id}>
                    <span><strong>{song.title}</strong>{song.artist ? ` — ${song.artist}` : ''}{song.style ? ` (${song.style})` : ''}</span>
                    <span className="list-actions">
                      <button onClick={() => { setEditingSong(song.id); setSongForm(song); }}>Editar</button>
                      <button onClick={() => window.confirm('Apagar esta música?') && run(() => apiFetch(`/api/repertoire/${song.id}`, { method: 'DELETE' }), 'Música apagada.')}>Apagar</button>
                    </span>
                  </li>
                ))}
                {content.repertoire.length === 0 && <li>Nenhuma música cadastrada ainda. Adicione as que você realmente toca.</li>}
              </ul>
            </section>
          )}

          {tab === 'config' && configForm && (
            <section className="admin-card">
              <h2>Configurações do site</h2>
              <form className="admin-form" onSubmit={(e) => {
                e.preventDefault();
                run(() => apiFetch('/api/config', { method: 'PUT', body: JSON.stringify(configForm) }), 'Configurações salvas com sucesso.');
              }}>
                <label>Nome artístico<input value={configForm.artistName} onChange={(e) => setConfigForm({ ...configForm, artistName: e.target.value })} /></label>
                <label>Frase da capa<input value={configForm.heroPhrase} onChange={(e) => setConfigForm({ ...configForm, heroPhrase: e.target.value })} /></label>
                <label>Descrição da capa<input value={configForm.tagline} onChange={(e) => setConfigForm({ ...configForm, tagline: e.target.value })} /></label>
                <label>Cidade base<input value={configForm.city} onChange={(e) => setConfigForm({ ...configForm, city: e.target.value })} /></label>
                <label>WhatsApp (com DDI e DDD, só números)<input value={configForm.whatsapp} onChange={(e) => setConfigForm({ ...configForm, whatsapp: e.target.value })} placeholder="5535998475349" /></label>
                <label>Instagram (link completo)<input value={configForm.instagram} onChange={(e) => setConfigForm({ ...configForm, instagram: e.target.value })} /></label>
                <button className="btn btn-gold" type="submit">Salvar configurações</button>
              </form>
            </section>
          )}
        </>
      )}
    </div>
  );
}
