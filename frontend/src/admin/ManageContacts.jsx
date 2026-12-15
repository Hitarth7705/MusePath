import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Mail, MailOpen, CheckCircle, MessageSquare, Inbox, Search, Download, RefreshCw, Trash2, X, ArrowUpRight } from 'lucide-react';
import { api } from '../context/AppContext';
import './ManageContacts.css';

const statuses = ['new', 'read', 'replied', 'resolved'];
const label = s => s.charAt(0).toUpperCase() + s.slice(1);
const date = value => value ? new Date(value).toLocaleString() : '—';
const errorText = e => e.response?.data?.message || 'Unable to complete the request. Please try again.';
const csvCell = value => {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};

export default function ManageContacts() {
  const reduced = useReducedMotion();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get('/admin/contacts'); setItems(Array.isArray(data) ? data : []); }
    catch (e) { setError(errorText(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!selected) return;
    const handler = e => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selected]);
  const current = items.find(x => x._id === selected);
  const filtered = useMemo(() => items.filter(x => (filter === 'all' || x.status === filter) && [x.name,x.email,x.subject,x.message].some(v => String(v ?? '').toLowerCase().includes(search.trim().toLowerCase()))), [items, search, filter]);
  const stats = [['all','Total enquiries',Inbox],['new','New messages',Mail],['read','Read',MailOpen],['replied','Replied',MessageSquare],['resolved','Resolved',CheckCircle]];
  async function update(id, status) {
    setBusy(true); setError(''); setNotice('');
    try { const { data } = await api.patch(`/admin/contacts/${id}/status`, { status }); setItems(old => old.map(x => x._id === id ? data.contact : x)); setNotice('Message status updated.'); }
    catch(e) { setError(errorText(e)); }
    finally { setBusy(false); }
  }
  async function remove(id) {
    if (!window.confirm('Permanently delete this enquiry?')) return;
    setBusy(true); setError(''); setNotice('');
    try { await api.delete(`/admin/contacts/${id}`); setItems(old => old.filter(x => x._id !== id)); setSelected(null); setNotice('Enquiry deleted.'); }
    catch(e) { setError(errorText(e)); }
    finally { setBusy(false); }
  }
  function exportCSV() {
    const rows = [['Name','Email','Subject','Message','Status','Received'], ...filtered.map(x => [x.name,x.email,x.subject,x.message,x.status,date(x.createdAt)])];
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'musepath-contacts.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="mc-page">
    <motion.header className="mc-header" initial={reduced ? false : {opacity:0,y:15}} animate={{opacity:1,y:0}}>
      <div><span className="mc-kicker">VISITOR RELATIONS / INBOX</span><h1>Contact messages</h1><p>Connect with visitors and manage their enquiries.</p></div>
      <div className="mc-actions"><button onClick={load} disabled={loading || busy}><RefreshCw size={17}/> Refresh</button><button className="mc-primary" onClick={exportCSV} disabled={loading || !filtered.length}><Download size={17}/> Export CSV</button></div>
    </motion.header>
    <div className="mc-stats">{stats.map(([key,title,Icon],i) => <motion.button key={key} className={`mc-stat ${filter === key ? 'mc-active' : ''}`} onClick={() => setFilter(key)} aria-pressed={filter === key} initial={reduced ? false : {opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{delay:reduced ? 0 : i*.07}}><Icon size={23}/><strong>{key === 'all' ? items.length : items.filter(x => x.status === key).length}</strong><span>{title}</span></motion.button>)}</div>
    {error && <p className="mc-error" role="alert">{error}</p>}{notice && <p className="mc-notice" role="status">{notice}</p>}
    <div className="mc-toolbar"><label className="mc-search"><Search size={19}/><input aria-label="Search enquiries" placeholder="Search enquiries..." value={search} onChange={e => setSearch(e.target.value)}/></label><select aria-label="Filter status" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map(s => <option key={s} value={s}>{label(s)}</option>)}</select><span>{filtered.length} messages</span></div>
    {loading ? <p role="status" className="mc-empty">Loading enquiries…</p> : !filtered.length ? <div className="mc-empty"><Inbox size={38}/><h3>No matching enquiries</h3><p>New contact submissions will appear here.</p></div> : <div className="mc-grid">{filtered.map((x,i) => <motion.article key={x._id} className="mc-card" initial={reduced ? false : {opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:reduced ? 0 : Math.min(i*.035,.3)}}><div className="mc-card-top"><span className="mc-avatar">{x.name?.slice(0,1).toUpperCase() || '?'}</span><div><h3>{x.name}</h3><p>{x.email}</p></div><span className={`mc-status mc-${x.status}`}>{label(x.status)}</span></div><h4>{x.subject}</h4><p className="mc-preview">{x.message}</p><small>{date(x.createdAt)}</small><div className="mc-card-bottom"><button onClick={() => setSelected(x._id)}>View message <ArrowUpRight size={16}/></button><button aria-label={`Delete message from ${x.name}`} disabled={busy} onClick={() => remove(x._id)}><Trash2 size={17}/></button></div></motion.article>)}</div>}
    <AnimatePresence>{current && <motion.div className="mc-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => setSelected(null)}><motion.section role="dialog" aria-modal="true" aria-labelledby="mc-dialog-title" className="mc-modal" initial={reduced ? false : {scale:.96,y:20}} animate={{scale:1,y:0}} onClick={e => e.stopPropagation()}><div className="mc-modal-top"><h2 id="mc-dialog-title">Enquiry details</h2><button autoFocus aria-label="Close message" onClick={() => setSelected(null)}><X size={22}/></button></div><h3>{current.subject}</h3><p><strong>From:</strong> {current.name}</p><p>{current.email}</p><small>{date(current.createdAt)}</small><div className="mc-message">{current.message}</div>{error && <p role="alert" className="mc-error">{error}</p>}<label className="mc-status-control">Message status<select disabled={busy} value={current.status} onChange={e => update(current._id,e.target.value)}>{statuses.map(s => <option key={s} value={s}>{label(s)}</option>)}</select></label><div className="mc-actions"><a className="mc-primary" href={`mailto:${encodeURIComponent(current.email)}?subject=${encodeURIComponent('Re: '+current.subject)}`}><Mail size={17}/> Reply by email</a><button disabled={busy} onClick={() => remove(current._id)}><Trash2 size={17}/> Delete</button></div></motion.section></motion.div>}</AnimatePresence>
  </section>;
}
