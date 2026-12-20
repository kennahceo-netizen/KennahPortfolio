import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import './styles.css';
import { WriteupsIndex, WriteupArticle, GalleryPage, WriteupsAdmin, GalleryAdmin } from './writeups-gallery.jsx';

const API = import.meta.env.VITE_API_URL || '';
async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function ThemeToggle({ theme, onToggle }) {
  return <button type="button" className="theme-toggle" onClick={onToggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
    <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span><span className="theme-label">{theme === 'dark' ? 'Light' : 'Dark'} mode</span>
  </button>;
}

function ContactIcon({ type }) {
  const icons = {
    email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></>,
    github: <><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.5c0-1 .1-1.5-.5-2 3.3-.4 6.5-1.6 6.5-7A5.4 5.4 0 0 0 20.5 6 5 5 0 0 0 20.4 2S19 1.6 16 3.5a13 13 0 0 0-8 0C5 1.6 3.6 2 3.6 2A5 5 0 0 0 3.5 6 5.4 5.4 0 0 0 2 9.5c0 5.4 3.2 6.6 6.5 7-.6.5-.6 1.2-.5 2V22" /></>
  };

  return (
    <svg
      className={`contact-svg contact-svg-${type}`}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
}

function PublicSite({ theme, onToggleTheme }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(() => window.location.hash.replace('#', '') || 'home');
  const [sectionHistory, setSectionHistory] = useState([]);
  const [activeDetail, setActiveDetail] = useState(null);
  useEffect(() => { request('/api/public/content').then(setItems).catch(() => setError('The portfolio content service is not connected yet.')); }, []);
  useEffect(() => {
    const sync = () => {
      setActiveSection(window.location.hash.replace('#', '') || 'home');
      setSectionHistory(current => current.slice(0, -1));
      setActiveDetail(null);
    };
    window.addEventListener('popstate', sync);
    return () => { window.removeEventListener('popstate', sync); };
  }, []);
  useEffect(() => {
    const close = e => { if (e.key === 'Escape') setActiveDetail(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  const profile = items.find(x => x.type === 'profile');
  const visibility = profile?.data?.visibility || {};
  const groups = [
    { type: 'education', id: 'education', label: 'Education', eyebrow: '02 / EDUCATION' },
    { type: 'skill', id: 'expertise', label: 'Expertise & Skills', eyebrow: '03 / EXPERTISE' },
    { type: 'experience', id: 'experience', label: 'Experience', eyebrow: '04 / EXPERIENCE' },
    { type: 'project', id: 'projects', label: 'Projects', eyebrow: '05 / PROJECTS' },
    { type: 'certification', id: 'certifications', label: 'Certifications', eyebrow: '06 / CERTIFICATIONS' },
    { type: 'activity', id: 'leadership', label: 'Leadership & Activities', eyebrow: '07 / LEADERSHIP' }
  ];
  const galleryImages = items.flatMap(item => (item.data?.generalGalleryImages || []).map((url, i) => ({ url, key: `${item._id}-${i}`, title: item.title })));
  const navItems = [
    { id: 'home', label: 'Home' }, { id: 'about', label: 'About' },
    ...groups.map(({ id, label }) => ({ id, label })),
    { id: 'writeups', label: 'Write-ups' }, { id: 'gallery', label: 'Gallery' },
    { id: 'contact', label: 'Contact' }
  ];
  function showSection(id) {
    if (!id || id === activeSection) { setMenuOpen(false); return; }
    setSectionHistory(current => [...current, activeSection]);
    window.history.pushState({ section: id }, '', `#${id}`);
    setActiveSection(id);
    setActiveDetail(null);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goBack() {
    if (sectionHistory.length) window.history.back();
    else showSection('home');
    setActiveDetail(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const currentGroup = groups.find(group => group.id === activeSection);
  const currentRecords = currentGroup ? items.filter(item => item.type === currentGroup.type) : [];
  const technologies = value => Array.isArray(value) ? value : String(value || '').split(',').map(x => x.trim()).filter(Boolean);
  const detailSections = item => Array.isArray(item.data?.detailSections) ? item.data.detailSections : [];
  const itemImage = item => item.data?.imageUrl && !/\.pdf($|\?)/i.test(item.data.imageUrl) ? item.data.imageUrl : '';
  const summary = item => item.summary || item.body?.slice(0, 150) || 'Open to explore the full details.';
  return <>
    <header className="top">
      <button className="brand" type="button" onClick={() => showSection('home')}>MK<span>.</span></button>
      <button className="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(v => !v)}><span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span><span>{menuOpen ? 'CLOSE' : 'MENU'}</span></button>
      <nav className={menuOpen ? 'open' : ''} aria-label="Main navigation">
        {navItems.map(nav => <button type="button" key={nav.id} className={activeSection === nav.id ? 'active' : ''} onClick={() => showSection(nav.id)}>{nav.label}</button>)}
      </nav>
      <ThemeToggle theme={theme} onToggle={onToggleTheme}/>
    </header>
    <main className="public-main">
      {activeSection === 'home' && <section className="hero section-view hero-home">
        <div className="hero-shell">
          <div className="hero-copy">
            <p className="eyebrow">COMPUTER SCIENCE · CYBERSECURITY · NETWORKING</p>
            <h1>Miyawa <span>Kennedy</span></h1>
            <h2>{profile?.data?.headline || 'Computer Science Graduate | CCFA | Cybersecurity & Network Security'}</h2>
            <p>{profile?.summary || 'I build, support and explore technology across cybersecurity, digital forensics, network infrastructure, software development and data analytics.'}</p>
            <div className="actions">
              <button className="btn primary" type="button" onClick={() => showSection('projects')}>Explore my work</button>
              <button className="btn outline" type="button" onClick={() => showSection('contact')}>Get in touch</button>
            </div>
            <div className="hero-meta">{visibility.location !== false && profile?.data?.location ? `${profile.data.location} · ` : ''}Available for professional opportunities</div>
          </div>
          <div className="hero-art">
            {profile?.data?.profileImageUrl ? <img className="profile-portrait" src={profile.data.profileImageUrl} alt="Miyawa Kennedy"/> : <div className="orb"><span>MK</span></div>}
            <div className="float-card"><b>CCFA</b><small>Computer Forensics</small></div>
            <div className="float-card second"><b>SECURITY</b><small>Think · Test · Protect</small></div>
          </div>
        </div>
      </section>}
      {activeSection === 'about' && <section className="section-view content-view"><div className="section-shell"><div className="section-toolbar"><button type="button" className="section-back" onClick={goBack}>← Back</button><span className="eyebrow">01 / PROFILE</span></div><h2>About me</h2><p className="lead">{profile?.body || profile?.summary || 'A Computer Science graduate with practical exposure to ICT support, network troubleshooting, cybersecurity assessment and technical projects. Interested in building reliable systems and strengthening digital security.'}</p></div></section>}
      {currentGroup && <section className="section-view content-view"><div className="section-shell"><div className="section-toolbar"><button type="button" className="section-back" onClick={goBack}>← Back</button><span className="eyebrow">{currentGroup.eyebrow}</span></div><h2>{currentGroup.label}</h2>
        {currentRecords.length ? <div className="cards compact-cards">{currentRecords.map(item => <article className={`card compact-card card-${item.type}`} key={item._id}>
          {itemImage(item) && <img className="compact-card-image" src={itemImage(item)} alt={item.title}/>}
          {item.data?.imageUrl && item.type === 'certification' && /\.pdf($|\?)/i.test(item.data.imageUrl) && <span className="file-pill">PDF certificate</span>}
          <div className="card-inner"><p className="tag">{item.data?.issuer || item.data?.organisation || item.data?.category || currentGroup.label}</p><h3>{item.title}</h3><p>{summary(item)}</p>
            {item.data?.repositoryVisibility === 'Private' && <small className="muted">Private repository · Evidence available on request</small>}
            <button type="button" className="text-link detail-trigger" onClick={() => setActiveDetail(item)}>View Details →</button>
          </div>
        </article>)}</div> : <p className="muted empty-state">Content will appear here once added and published in the admin panel.</p>}
      </div></section>}
      {activeSection === 'writeups' && <WriteupsIndex items={items}/>}
      {activeSection === 'gallery' && <GalleryPage items={items}/>}
      {activeSection === 'contact' && <section className="section-view content-view contact"><div className="section-shell contact-panel"><div className="section-toolbar"><button type="button" className="section-back" onClick={goBack}>← Back</button><span className="eyebrow">09 / CONTACT</span></div><h2>Let's connect.</h2><p className="contact-intro">{profile?.data?.contactDescription || 'For professional opportunities, technical collaboration and enquiries, feel free to reach out.'}</p>
        <div className="contact-grid">
          {visibility.email !== false && profile?.data?.email && <a className="contact-item" href={`mailto:${profile.data.email}`}><span className="contact-icon email-icon"><ContactIcon type="email" /></span><span className="contact-copy"><small>Email</small><strong>{profile.data.email}</strong></span></a>}
          {visibility.phone !== false && profile?.data?.phone && <a className="contact-item" href={`tel:${String(profile.data.phone).replace(/[^+\d]/g, '')}`}><span className="contact-icon phone-icon"><ContactIcon type="phone" /></span><span className="contact-copy"><small>Phone</small><strong>{profile.data.phone}</strong></span></a>}
          {visibility.location !== false && profile?.data?.location && <div className="contact-item contact-location"><span className="contact-icon location-icon"><ContactIcon type="location" /></span><span className="contact-copy"><small>Location</small><strong>{profile.data.location}</strong></span></div>}
        </div>
        {(visibility.linkedin !== false && profile?.data?.linkedin || visibility.github !== false && profile?.data?.github) && <div className="contact-links">
          {visibility.linkedin !== false && profile?.data?.linkedin && <a className="social-contact linkedin-contact" href={profile.data.linkedin} target="_blank" rel="noopener noreferrer"><ContactIcon type="linkedin" /><span>LinkedIn</span></a>}
          {visibility.github !== false && profile?.data?.github && <a className="social-contact github-contact" href={profile.data.github} target="_blank" rel="noopener noreferrer"><ContactIcon type="github" /><span>GitHub</span></a>}
        </div>}
      </div></section>}
      {error && <div className="notice notice-wrap">{error} Add and publish your profile content from the admin panel when the API is running.</div>}
    </main>
    <footer>© {new Date().getFullYear()} Miyawa Kennedy · Built with purpose.</footer>
    {activeDetail && <div className="expertise-backdrop detail-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setActiveDetail(null); }}><section className="expertise-modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-modal-title" aria-describedby="detail-modal-summary">
      <button type="button" className="modal-close" aria-label="Close details" onClick={() => setActiveDetail(null)}>×</button>
      <p className="eyebrow">{activeDetail.type?.toUpperCase() || 'PORTFOLIO DETAILS'}</p><h2 id="detail-modal-title">{activeDetail.title}</h2><div className="modal-accent"/>
      {activeDetail.summary && <p className="modal-intro" id="detail-modal-summary">{activeDetail.summary}</p>}
      {activeDetail.body && <div className="modal-description">{activeDetail.body.split('\n').map((line, i) => <p key={i}>{line}</p>)}</div>}
      {activeDetail.data?.issuer && <p className="detail-meta"><strong>Issuer:</strong> {activeDetail.data.issuer}</p>}
      {activeDetail.data?.organisation && <p className="detail-meta"><strong>Organisation:</strong> {activeDetail.data.organisation}</p>}
      {activeDetail.data?.category && <p className="detail-meta"><strong>Category:</strong> {activeDetail.data.category}</p>}
      {activeDetail.data?.issueDate && <p className="detail-meta"><strong>Date:</strong> {activeDetail.data.issueDate}</p>}
      {activeDetail.data?.credentialId && <p className="detail-meta"><strong>Credential ID:</strong> {activeDetail.data.credentialId}</p>}
      {activeDetail.data?.contribution && <div className="modal-detail-section"><h3>Contribution</h3><p>{activeDetail.data.contribution}</p></div>}
      {detailSections(activeDetail).map((section, i) => <div className="modal-detail-section" key={i}><h3>{section.heading || section.title || `Details ${i + 1}`}</h3>{section.description && <p>{section.description}</p>}{Array.isArray(section.items) && <ul>{section.items.map((entry, j) => <li key={j}>{entry}</li>)}</ul>}</div>)}
      {activeDetail.data?.technologies && <div className="modal-detail-section"><h3>Tools & technologies</h3><div className="chips">{technologies(activeDetail.data.technologies).map((t, i) => <span key={`${t}-${i}`}>{t}</span>)}</div></div>}
      {activeDetail.data?.repositoryVisibility === 'Private' && <p className="detail-meta">Private repository · Selected evidence available on request.</p>}
      {activeDetail.data?.imageUrl && (/\.pdf($|\?)/i.test(activeDetail.data.imageUrl) ? <a className="text-link" href={activeDetail.data.imageUrl} target="_blank" rel="noreferrer">Open certificate PDF ↗</a> : <img className="detail-feature-image" src={activeDetail.data.imageUrl} alt={`${activeDetail.title} visual`}/>)}
      {Array.isArray(activeDetail.data?.galleryImages) && activeDetail.data.galleryImages.length > 0 && <div className="detail-gallery">{activeDetail.data.galleryImages.map((url, i) => <img key={`${url}-${i}`} src={url} alt={`${activeDetail.title} image ${i + 1}`}/>)}</div>}
      {activeDetail.data?.url && <a className="text-link detail-external-link" href={activeDetail.data.url} target="_blank" rel="noreferrer">Open related link ↗</a>}
    </section></div>}
  </>;
}

function AdminPage({ theme, onToggleTheme }) {
  const [user, setUser] = useState(null), [items, setItems] = useState([]), [login, setLogin] = useState({ email: '', password: '' });
  const [form, setForm] = useState({ type: 'project', title: '', summary: '', body: '', data: '{}' });
  const [editing, setEditing] = useState(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [mediaCategory, setMediaCategory] = useState('profile'), [uploadBusy, setUploadBusy] = useState(false), [mediaMessage, setMediaMessage] = useState(''), [lastUpload, setLastUpload] = useState('');
  const [profileSettings, setProfileSettings] = useState({ headline: '', email: '', phone: '', location: '', linkedin: '', github: '', contactDescription: '', visibility: { email: true, phone: true, location: true, linkedin: true, github: true } });
  const [profileBusy, setProfileBusy] = useState(false), [profileMessage, setProfileMessage] = useState('');
  const [adminTab, setAdminTab] = useState('content');
  const navigate = useNavigate();
  async function refresh() { setItems(await request('/api/admin/content')); }
  async function loadProfileSettings() {
    const profile = await request('/api/admin/profile-settings');
    if (!profile) return;
    const data = profile.data || {};
    setProfileSettings(current => ({ ...current, ...data, visibility: { ...current.visibility, ...(data.visibility || {}) } }));
  }
  async function saveProfileSettings(e) {
    e.preventDefault();
    setProfileBusy(true);
    setProfileMessage('');
    try {
      await request('/api/admin/profile-settings', { method: 'PUT', body: JSON.stringify(profileSettings) });
      setProfileMessage('Profile and contact settings saved successfully.');
      await refresh();
    } catch (error) {
      setProfileMessage(error.message);
    } finally {
      setProfileBusy(false);
    }
  }
  function updateProfileField(field, value) {
    setProfileSettings(current => ({ ...current, [field]: value }));
  }
  function updateProfileVisibility(field, value) {
    setProfileSettings(current => ({ ...current, visibility: { ...current.visibility, [field]: value } }));
  }
  useEffect(() => { request('/api/auth/me').then(async u => { setUser(u); await refresh(); await loadProfileSettings(); }).catch(() => {}); }, []);
  async function signIn(e) { e.preventDefault(); setBusy(true); setMessage(''); try { const u = await request('/api/auth/login', { method: 'POST', body: JSON.stringify(login) }); setUser(u); await refresh(); await loadProfileSettings(); } catch (e) { setMessage(e.message); } finally { setBusy(false); } }
  function reset() { setEditing(null); setForm({ type: 'project', title: '', summary: '', body: '', data: '{}' }); }
  function startEdit(item) { setEditing(item._id); setForm({ type: item.type, title: item.title, summary: item.summary || '', body: item.body || '', data: JSON.stringify(item.data || {}, null, 2) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  async function save(e) { e.preventDefault(); setMessage(''); let data; try { data = JSON.parse(form.data || '{}'); } catch { setMessage('The additional fields must contain valid JSON.'); return; } setBusy(true); try { const payload = { ...form, data }; delete payload.dataText; const item = editing ? await request(`/api/admin/content/${editing}`, { method: 'PATCH', body: JSON.stringify(payload) }) : await request('/api/admin/content', { method: 'POST', body: JSON.stringify(payload) }); setMessage(item.status === 'published' ? 'Saved changes. This item remains published.' : 'Saved as draft. Review it and publish when ready.'); reset(); await refresh(); } catch (e) { setMessage(e.message); } finally { setBusy(false); } }
  async function action(id, verb) { if (verb === 'delete' && !confirm('Delete this content permanently?')) return; try { await request(`/api/admin/content/${id}${verb === 'delete' ? '' : `/${verb}`}`, { method: verb === 'delete' ? 'DELETE' : 'POST' }); await refresh(); } catch (e) { setMessage(e.message); } }
  async function uploadMedia(file) {
    if (!file) return;
    setMediaMessage('');
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
    if (!allowed.includes(file.type)) { setMediaMessage('Choose a JPG, PNG, WEBP, GIF or PDF file.'); return; }
    if (file.size > 10 * 1024 * 1024) { setMediaMessage('Maximum file size is 10 MB.'); return; }
    const requiredType = mediaCategory === 'profile' ? 'profile' : mediaCategory === 'certificate' ? 'certification' : (mediaCategory === 'gallery' ? 'activity' : 'project');
    if (form.type !== requiredType) { setMediaMessage(`First choose "${requiredType}" in the Content type field, then upload this file. This keeps the image attached to the correct portfolio item.`); return; }
    if (file.type === 'application/pdf' && !['certificate'].includes(mediaCategory)) { setMediaMessage('PDF uploads are available for certificates.'); return; }
    setUploadBusy(true);
    try {
      const signed = await request('/api/admin/media/sign', { method: 'POST', body: JSON.stringify({}) });
      const payload = new FormData();
      payload.append('file', file);
      payload.append('api_key', signed.apiKey);
      payload.append('timestamp', String(signed.timestamp));
      payload.append('folder', signed.folder);
      payload.append('signature', signed.signature);
      const response = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/auto/upload`, { method: 'POST', body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || 'Upload failed.');
      const url = result.secure_url;
      setLastUpload(url);
      let data;
      try { data = JSON.parse(form.data || '{}'); } catch { throw new Error('Fix the Additional fields JSON before attaching an upload.'); }
      if (mediaCategory === 'profile') data.profileImageUrl = url;
      else if (mediaCategory === 'project') data.imageUrl = url;
      else if (mediaCategory === 'certificate') data.imageUrl = url;
      else if (mediaCategory === 'project-gallery') data.galleryImages = [...(Array.isArray(data.galleryImages) ? data.galleryImages : []), url];
      else data.generalGalleryImages = [...(Array.isArray(data.generalGalleryImages) ? data.generalGalleryImages : []), url];
      setForm(current => ({ ...current, data: JSON.stringify(data, null, 2) }));
      setMediaMessage('Upload complete. The image URL has been added to Additional fields. Save this content as a draft, then publish it when ready.');
    } catch (e) { setMediaMessage(e.message); }
    finally { setUploadBusy(false); }
  }
  async function logout() { await request('/api/auth/logout', { method: 'POST' }); setUser(null); setItems([]); navigate('/admin'); }
  if (!user) return <div className="login-wrap"><div className="login-theme"><ThemeToggle theme={theme} onToggle={onToggleTheme}/></div><form className="login card" onSubmit={signIn}><Link to="/" className="back">← Public portfolio</Link><p className="eyebrow">PRIVATE ADMINISTRATION</p><h1>Sign in</h1><p className="muted">Only the portfolio administrator can access this area.</p><label>Email<input type="email" required value={login.email} onChange={e => setLogin({ ...login, email: e.target.value })}/></label><label>Password<input type="password" required value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })}/></label>{message && <p className="notice">{message}</p>}<button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button></form></div>;
  return <div className="admin-shell"><header className="admin-head"><div><p className="eyebrow">CONTENT MANAGEMENT</p><h1>Portfolio admin</h1><p className="muted">Signed in as {user.email}</p></div><div className="actions"><ThemeToggle theme={theme} onToggle={onToggleTheme}/><Link className="btn outline" to="/">View website</Link><button className="btn outline" onClick={logout}>Sign out</button></div></header><nav className="admin-tabs"><button className={adminTab === 'content' ? 'active' : ''} onClick={() => setAdminTab('content')}>Existing content</button><button className={adminTab === 'writeups' ? 'active' : ''} onClick={() => setAdminTab('writeups')}>Write-ups</button><button className={adminTab === 'gallery' ? 'active' : ''} onClick={() => setAdminTab('gallery')}>Gallery</button></nav>{adminTab === 'writeups' && <WriteupsAdmin/>}{adminTab === 'gallery' && <GalleryAdmin/>}{adminTab === 'content' && <><form className="profile-settings card" onSubmit={saveProfileSettings}>
    <div><p className="eyebrow">PUBLIC PROFILE</p><h2>Profile & contact settings</h2><p className="muted">Update the details shown on your public portfolio. Untick a visibility option to hide that detail from visitors.</p></div>
    <div className="profile-settings-grid">
      <label>Professional headline<input value={profileSettings.headline} onChange={e => updateProfileField('headline', e.target.value)} maxLength="180" placeholder="e.g. Computer Science Graduate | Cybersecurity"/></label>
      <label>Public email<input type="email" value={profileSettings.email} onChange={e => updateProfileField('email', e.target.value)} placeholder="you@example.com"/></label>
      <label>Phone number<input type="tel" value={profileSettings.phone} onChange={e => updateProfileField('phone', e.target.value)} placeholder="+254..."/></label>
      <label>Location<input value={profileSettings.location} onChange={e => updateProfileField('location', e.target.value)} placeholder="Kisumu, Kenya"/></label>
      <label>LinkedIn URL<input type="url" value={profileSettings.linkedin} onChange={e => updateProfileField('linkedin', e.target.value)} placeholder="https://linkedin.com/in/..."/></label>
      <label>GitHub URL<input type="url" value={profileSettings.github} onChange={e => updateProfileField('github', e.target.value)} placeholder="https://github.com/..."/></label>
      <label className="profile-description">Contact section introduction<textarea rows="3" value={profileSettings.contactDescription} onChange={e => updateProfileField('contactDescription', e.target.value)} placeholder="A short message inviting visitors to contact you."/></label>
    </div>
    <fieldset className="profile-visibility"><legend>Show on public website</legend>
      {['email', 'phone', 'location', 'linkedin', 'github'].map(field => <label key={field}><input type="checkbox" checked={profileSettings.visibility[field] !== false} onChange={e => updateProfileVisibility(field, e.target.checked)}/><span>{field === 'linkedin' ? 'LinkedIn' : field === 'github' ? 'GitHub' : field[0].toUpperCase() + field.slice(1)}</span></label>)}
    </fieldset>
    <button className="btn primary" disabled={profileBusy}>{profileBusy ? 'Saving profile…' : 'Save profile settings'}</button>
    {profileMessage && <p className="notice">{profileMessage}</p>}
  </form><section className="media-manager card"><div><p className="eyebrow">MEDIA LIBRARY</p><h2>Media & uploads</h2><p className="muted">Upload a profile photo, project screenshots, certificates or gallery images. Files are stored securely in Cloudinary.</p></div><div className="media-controls"><label>Attach upload to<select value={mediaCategory} onChange={e => setMediaCategory(e.target.value)}><option value="profile">Profile picture</option><option value="project">Project cover image</option><option value="project-gallery">Additional project screenshot</option><option value="certificate">Certificate image or PDF</option><option value="gallery">General portfolio gallery</option></select></label><label className="upload-drop"><span className="upload-symbol">↑</span><strong>{uploadBusy ? 'Uploading…' : 'Choose a file to upload'}</strong><small>JPG, PNG, WEBP, GIF or PDF · Maximum 10 MB</small><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" disabled={uploadBusy} onChange={e => { uploadMedia(e.target.files?.[0]); e.target.value = ''; }}/></label></div>{mediaMessage && <p className="notice">{mediaMessage}</p>}{lastUpload && <div className="uploaded-preview">{lastUpload.match(/\.pdf($|\?)/i) ? <span>PDF uploaded</span> : <img src={lastUpload} alt="Last uploaded media preview"/>}<button type="button" className="text-link" onClick={() => navigator.clipboard?.writeText(lastUpload)}>Copy uploaded URL</button></div>}</section><div className="admin-grid"><form className="editor card" onSubmit={save}><div className="row-between"><h2>{editing ? 'Edit content' : 'Add content'}</h2>{editing && <button type="button" className="text-link" onClick={reset}>Cancel edit</button>}</div><label>Content type<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['profile','education','project','certification','experience','skill','activity'].map(x => <option key={x}>{x}</option>)}</select></label><label>Title<input required maxLength="140" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label>Summary<textarea rows="3" maxLength="500" value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })}/></label><label>Description / details<textarea rows="6" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })}/></label><label>Additional fields (JSON)<textarea className="code-input" rows="9" value={form.data} onChange={e => setForm({ ...form, data: e.target.value })}/></label><p className="muted tiny">Examples: project fields include technologies, contribution, imageUrl and repositoryVisibility. Certification fields include issuer, issueDate, credentialId and imageUrl. Profile fields include headline, location, email, phone, linkedin, github, cvUrl and profileImageUrl. Project gallery uploads are added to galleryImages.</p><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save as draft'}</button>{message && <p className="notice">{message}</p>}</form><div className="content-list"><div className="row-between"><h2>Your content</h2><span className="muted">{items.length} items</span></div>{items.map(item => <article className="manage-item card" key={item._id}><div className="row-between"><span className="tag">{item.type}</span><span className={`status ${item.status}`}>{item.status}</span></div><h3>{item.title}</h3><p className="muted">{item.summary}</p><div className="manage-actions"><button onClick={() => startEdit(item)}>Edit</button>{item.status === 'draft' ? <button className="publish" onClick={() => action(item._id, 'publish')}>Publish</button> : <button onClick={() => action(item._id, 'unpublish')}>Unpublish</button>}<button className="danger" onClick={() => action(item._id, 'delete')}>Delete</button></div></article>)}{!items.length && <p className="muted">No content yet. Add your first item using the editor.</p>}</div></div></>}</div>;
}

function PublicArticleRoute() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { request('/api/public/content').then(setItems).catch(e => setError(e.message)); }, []);
  return <><header className="top article-top"><Link className="brand" to="/">MK<span>.</span></Link><Link className="section-back" to="/#writeups">All write-ups</Link></header>{error ? <div className="notice notice-wrap">{error}</div> : <WriteupArticle items={items}/>}<footer>© {new Date().getFullYear()} Miyawa Kennedy · Built with purpose.</footer></>;
}

function App() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('mk-theme') || 'dark'; } catch { return 'dark'; } });
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('mk-theme', theme); } catch {} }, [theme]);
  const toggleTheme = () => setTheme(current => current === 'dark' ? 'light' : 'dark');
  return <BrowserRouter><Routes><Route path="/" element={<PublicSite theme={theme} onToggleTheme={toggleTheme}/>}/><Route path="/admin" element={<AdminPage theme={theme} onToggleTheme={toggleTheme}/>}/><Route path="/writeups/:slug" element={<PublicArticleRoute/>}/></Routes></BrowserRouter>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
