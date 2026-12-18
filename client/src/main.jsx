import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import './styles.css';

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
  const [activeExpertise, setActiveExpertise] = useState(null);
  useEffect(() => { request('/api/public/content').then(setItems).catch(() => setError('The portfolio content service is not connected yet.')); }, []);
  const profile = items.find(x => x.type === 'profile');
  const visibility = profile?.data?.visibility || {};
  const groups = ['education', 'skill', 'certification', 'experience', 'project', 'activity'];
  const labels = { education: 'Education', project: 'Selected Projects', certification: 'Certifications & Training', experience: 'Experience', skill: 'Technical Expertise', activity: 'Leadership & Activities' };
  return <><header className="top"><a className="brand" href="#home" onClick={() => setMenuOpen(false)}>MK<span>.</span></a><button className="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(v => !v)}>{menuOpen ? '✕' : '☰'}</button><nav className={menuOpen ? 'open' : ''} onClick={() => setMenuOpen(false)}><a href="#about">About</a><a href="#education">Education</a><a href="#expertise">Expertise</a><a href="#experience">Experience</a><a href="#projects">Projects</a><a href="#certifications">Certifications</a><a href="#gallery">Gallery</a><a href="#contact">Contact</a></nav><ThemeToggle theme={theme} onToggle={onToggleTheme}/></header>
    <main><section className="hero" id="home"><div className="hero-shell"><div className="hero-copy"><p className="eyebrow">COMPUTER SCIENCE · CYBERSECURITY · NETWORKING</p><h1>Miyawa <span>Kennedy</span></h1><h2>{profile?.data?.headline || 'Computer Science Graduate | CCFA | Cybersecurity & Network Security'}</h2><p>{profile?.summary || 'I build, support and explore technology across cybersecurity, digital forensics, network infrastructure, software development and data analytics.'}</p><div className="actions"><a className="btn primary" href="#projects">Explore my work</a><a className="btn outline" href="#contact">Get in touch</a></div><div className="hero-meta">{visibility.location !== false && profile?.data?.location ? `${profile.data.location} · ` : ''}Available for professional opportunities</div></div><div className="hero-art">{profile?.data?.profileImageUrl ? <img className="profile-portrait" src={profile.data.profileImageUrl} alt="Miyawa Kennedy"/> : <div className="orb"><span>MK</span></div>}<div className="float-card"><b>CCFA</b><small>Computer Forensics</small></div><div className="float-card second"><b>SECURITY</b><small>Think · Test · Protect</small></div></div></div></section>
    <section id="about"><div className="section-shell"><p className="eyebrow">01 / PROFILE</p><h2>About me</h2><p className="lead">{profile?.body || 'A Computer Science graduate with practical exposure to ICT support, network troubleshooting, cybersecurity assessment and technical projects. Interested in building reliable systems and strengthening digital security.'}</p></div></section>
    {error && <div className="notice notice-wrap">{error} Add and publish your profile content from the admin panel when the API is running.</div>}
    {groups.map((type, index) => { const records = items.filter(x => x.type === type); return <section id={type === 'education' ? 'education' : type === 'skill' ? 'expertise' : type === 'experience' ? 'experience' : type === 'project' ? 'projects' : type === 'certification' ? 'certifications' : 'activities'} key={type}><div className="section-shell"><p className="eyebrow">0{index + 2} / {type.toUpperCase()}</p><h2>{labels[type]}</h2>{records.length ? <div className="cards">{records.map(item => <article className={`card card-${item.type}`} key={item._id}>{item.data?.imageUrl && (item.type === 'certification' && /\.pdf($|\?)/i.test(item.data.imageUrl) ? <a className="text-link card-file" href={item.data.imageUrl} target="_blank" rel="noreferrer">View certificate PDF ↗</a> : <img src={item.data.imageUrl} alt={item.title}/>)}{Array.isArray(item.data?.galleryImages) && item.data.galleryImages.length > 0 && <div className="project-gallery">{item.data.galleryImages.map((url, i) => <img key={url + i} src={url} alt={`${item.title} screenshot ${i + 1}`}/>)}</div>}<div className="card-inner"><p className="tag">{item.data?.issuer || item.data?.organisation || item.data?.category || type}</p><h3>{item.title}</h3><p>{item.summary}</p>{item.body && <p className="muted">{item.body}</p>}{item.data?.technologies && <div className="chips">{(Array.isArray(item.data.technologies) ? item.data.technologies : String(item.data.technologies).split(',')).map(t => <span key={t}>{t}</span>)}</div>}{item.data?.repositoryVisibility === 'Private' && <small className="muted">Private repository · Selected evidence available on request</small>}{item.type === 'skill' ? <button type="button" className="text-link detail-trigger" onClick={() => setActiveExpertise(item)}>View Details →</button> : item.data?.url && <a className="text-link" href={item.data.url} target="_blank" rel="noreferrer">View details ↗</a>}</div></article>)}</div> : <p className="muted empty-state">Content will appear here once added and published in the admin panel.</p>}</div></section>; })}
    {activeExpertise && <div className="expertise-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setActiveExpertise(null); }}><section className="expertise-modal" role="dialog" aria-modal="true" aria-labelledby="expertise-modal-title"><button type="button" className="modal-close" aria-label="Close details" onClick={() => setActiveExpertise(null)}>×</button><p className="eyebrow">TECHNICAL EXPERTISE</p><h2 id="expertise-modal-title">{activeExpertise.title}</h2><div className="modal-accent"/>{activeExpertise.summary && <p className="modal-intro">{activeExpertise.summary}</p>}{activeExpertise.body && <div className="modal-description">{activeExpertise.body.split('\n').map((line, i) => <p key={i}>{line}</p>)}</div>}{Array.isArray(activeExpertise.data?.detailSections) && activeExpertise.data.detailSections.map((section, i) => <div className="modal-detail-section" key={i}><h3>{section.heading || section.title || `Details ${i + 1}`}</h3>{section.description && <p>{section.description}</p>}{Array.isArray(section.items) && <ul>{section.items.map((entry, j) => <li key={j}>{entry}</li>)}</ul>}</div>)}{activeExpertise.data?.technologies && <div className="modal-detail-section"><h3>Tools & technologies</h3><div className="chips">{(Array.isArray(activeExpertise.data.technologies) ? activeExpertise.data.technologies : String(activeExpertise.data.technologies).split(',')).map(t => <span key={t}>{t.trim()}</span>)}</div></div>}</section></div>}
    {items.some(item => Array.isArray(item.data?.generalGalleryImages) && item.data.generalGalleryImages.length) && <section id="gallery"><div className="section-shell"><p className="eyebrow">07 / GALLERY</p><h2>Technical gallery</h2><div className="public-gallery">{items.flatMap(item => (item.data?.generalGalleryImages || []).map((url, i) => <img key={`${item._id}-${i}`} src={url} alt={`${item.title} gallery image ${i + 1}`}/>))}</div></div></section>}
    <section id="contact" className="contact"><div className="section-shell contact-panel">
      <p className="eyebrow">08 / CONTACT</p>
      <h2>Let's connect.</h2>
      <p className="contact-intro">{profile?.data?.contactDescription || 'For professional opportunities, technical collaboration and enquiries, feel free to reach out.'}</p>
      <div className="contact-grid">
        {visibility.email !== false && profile?.data?.email && <a className="contact-item" href={`mailto:${profile.data.email}`}>
          <span className="contact-icon email-icon"><ContactIcon type="email" /></span>
          <span className="contact-copy"><small>Email</small><strong>{profile.data.email}</strong></span>
        </a>}
        {visibility.phone !== false && profile?.data?.phone && <a className="contact-item" href={`tel:${String(profile.data.phone).replace(/[^+\d]/g, '')}`}>
          <span className="contact-icon phone-icon"><ContactIcon type="phone" /></span>
          <span className="contact-copy"><small>Phone</small><strong>{profile.data.phone}</strong></span>
        </a>}
        {visibility.location !== false && profile?.data?.location && <div className="contact-item contact-location">
          <span className="contact-icon location-icon"><ContactIcon type="location" /></span>
          <span className="contact-copy"><small>Location</small><strong>{profile.data.location}</strong></span>
        </div>}
      </div>
      {(visibility.linkedin !== false && profile?.data?.linkedin || visibility.github !== false && profile?.data?.github) && <div className="contact-links">
        {visibility.linkedin !== false && profile?.data?.linkedin && <a className="social-contact linkedin-contact" href={profile.data.linkedin} target="_blank" rel="noopener noreferrer"><ContactIcon type="linkedin" /><span>LinkedIn</span></a>}
        {visibility.github !== false && profile?.data?.github && <a className="social-contact github-contact" href={profile.data.github} target="_blank" rel="noopener noreferrer"><ContactIcon type="github" /><span>GitHub</span></a>}
      </div>}
    </div></section></main><footer>© {new Date().getFullYear()} Miyawa Kennedy · Built with purpose.</footer></>;
}

function AdminPage({ theme, onToggleTheme }) {
  const [user, setUser] = useState(null), [items, setItems] = useState([]), [login, setLogin] = useState({ email: '', password: '' });
  const [form, setForm] = useState({ type: 'project', title: '', summary: '', body: '', data: '{}' });
  const [editing, setEditing] = useState(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [mediaCategory, setMediaCategory] = useState('profile'), [uploadBusy, setUploadBusy] = useState(false), [mediaMessage, setMediaMessage] = useState(''), [lastUpload, setLastUpload] = useState('');
  const [profileSettings, setProfileSettings] = useState({ headline: '', email: '', phone: '', location: '', linkedin: '', github: '', contactDescription: '', visibility: { email: true, phone: true, location: true, linkedin: true, github: true } });
  const [profileBusy, setProfileBusy] = useState(false), [profileMessage, setProfileMessage] = useState('');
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
  return <div className="admin-shell"><header className="admin-head"><div><p className="eyebrow">CONTENT MANAGEMENT</p><h1>Portfolio admin</h1><p className="muted">Signed in as {user.email}</p></div><div className="actions"><ThemeToggle theme={theme} onToggle={onToggleTheme}/><Link className="btn outline" to="/">View website</Link><button className="btn outline" onClick={logout}>Sign out</button></div></header><form className="profile-settings card" onSubmit={saveProfileSettings}>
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
  </form><section className="media-manager card"><div><p className="eyebrow">MEDIA LIBRARY</p><h2>Media & uploads</h2><p className="muted">Upload a profile photo, project screenshots, certificates or gallery images. Files are stored securely in Cloudinary.</p></div><div className="media-controls"><label>Attach upload to<select value={mediaCategory} onChange={e => setMediaCategory(e.target.value)}><option value="profile">Profile picture</option><option value="project">Project cover image</option><option value="project-gallery">Additional project screenshot</option><option value="certificate">Certificate image or PDF</option><option value="gallery">General portfolio gallery</option></select></label><label className="upload-drop"><span className="upload-symbol">↑</span><strong>{uploadBusy ? 'Uploading…' : 'Choose a file to upload'}</strong><small>JPG, PNG, WEBP, GIF or PDF · Maximum 10 MB</small><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" disabled={uploadBusy} onChange={e => { uploadMedia(e.target.files?.[0]); e.target.value = ''; }}/></label></div>{mediaMessage && <p className="notice">{mediaMessage}</p>}{lastUpload && <div className="uploaded-preview">{lastUpload.match(/\.pdf($|\?)/i) ? <span>PDF uploaded</span> : <img src={lastUpload} alt="Last uploaded media preview"/>}<button type="button" className="text-link" onClick={() => navigator.clipboard?.writeText(lastUpload)}>Copy uploaded URL</button></div>}</section><div className="admin-grid"><form className="editor card" onSubmit={save}><div className="row-between"><h2>{editing ? 'Edit content' : 'Add content'}</h2>{editing && <button type="button" className="text-link" onClick={reset}>Cancel edit</button>}</div><label>Content type<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['profile','education','project','certification','experience','skill','activity'].map(x => <option key={x}>{x}</option>)}</select></label><label>Title<input required maxLength="140" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label>Summary<textarea rows="3" maxLength="500" value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })}/></label><label>Description / details<textarea rows="6" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })}/></label><label>Additional fields (JSON)<textarea className="code-input" rows="9" value={form.data} onChange={e => setForm({ ...form, data: e.target.value })}/></label><p className="muted tiny">Examples: project fields include technologies, contribution, imageUrl and repositoryVisibility. Certification fields include issuer, issueDate, credentialId and imageUrl. Profile fields include headline, location, email, phone, linkedin, github, cvUrl and profileImageUrl. Project gallery uploads are added to galleryImages.</p><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save as draft'}</button>{message && <p className="notice">{message}</p>}</form><div className="content-list"><div className="row-between"><h2>Your content</h2><span className="muted">{items.length} items</span></div>{items.map(item => <article className="manage-item card" key={item._id}><div className="row-between"><span className="tag">{item.type}</span><span className={`status ${item.status}`}>{item.status}</span></div><h3>{item.title}</h3><p className="muted">{item.summary}</p><div className="manage-actions"><button onClick={() => startEdit(item)}>Edit</button>{item.status === 'draft' ? <button className="publish" onClick={() => action(item._id, 'publish')}>Publish</button> : <button onClick={() => action(item._id, 'unpublish')}>Unpublish</button>}<button className="danger" onClick={() => action(item._id, 'delete')}>Delete</button></div></article>)}{!items.length && <p className="muted">No content yet. Add your first item using the editor.</p>}</div></div></div>;
}

function App() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('mk-theme') || 'dark'; } catch { return 'dark'; } });
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('mk-theme', theme); } catch {} }, [theme]);
  const toggleTheme = () => setTheme(current => current === 'dark' ? 'light' : 'dark');
  return <BrowserRouter><Routes><Route path="/" element={<PublicSite theme={theme} onToggleTheme={toggleTheme}/>}/><Route path="/admin" element={<AdminPage theme={theme} onToggleTheme={toggleTheme}/>}/></Routes></BrowserRouter>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
