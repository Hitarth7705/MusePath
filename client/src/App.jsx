import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Routes, Route, Link, NavLink, useNavigate, useParams, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { ArrowRight, ArrowUpRight, AudioLines, Bookmark, Check, ChevronLeft, Clock, Compass, Headphones, Heart, MapPin, Menu, Minus, Pause, Play, Plus, QrCode, Search, Send, Settings, Share2, Star, Volume2, X } from 'lucide-react';
import { exhibits as seed } from './data';
const API = import.meta.env.VITE_API_URL || '/api';
const fade = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 }, transition: { duration: .23 } };
function useLocal(key, init) {
    const [v, set] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(key)) ?? init;
        }
        catch {
            return init;
        }
    });
    useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v]);
    return [v, set];
}
function MotionLayer() {
    const location = useLocation();
    const bar = useRef(null);
    useEffect(() => {
        let frame = 0;
        const update = () => {
            const max = document.documentElement.scrollHeight - innerHeight;
            if (bar.current)
                bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
        };
        const scroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', scroll, { passive: true });
        window.addEventListener('resize', scroll);
        const observer = new IntersectionObserver(entries => entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('revealed');
                observer.unobserve(e.target);
            }
        }), { threshold: .08 });
        const seen = new WeakSet();
        const scan = () => document.querySelectorAll('.intro,.section-head,.steps>div,.cta,.tour-item,.admin-row,.review,footer>div').forEach((el, i) => {
            if (seen.has(el))
                return;
            seen.add(el);
            el.style.setProperty('--delay', `${(i % 3) * 65}ms`);
            el.classList.add('reveal');
            observer.observe(el);
        });
        scan();
        const changes = new MutationObserver(scan);
        changes.observe(document.querySelector('#root'), { childList: true, subtree: true });
        return () => {
            changes.disconnect();
            observer.disconnect();
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', scroll);
            window.removeEventListener('resize', scroll);
        };
    }, [location.pathname]);
    return <div className="scroll-progress" ref={bar} aria-hidden="true"/>;
}
function App() {
    const [items, setItems] = useState(seed), [favs, setFavs] = useLocal('muse-favorites', []), [tour, setTour] = useLocal('muse-tour', []), [menu, setMenu] = useState(false), [toast, setToast] = useState('');
    const location = useLocation();
    useEffect(() => {
        fetch(API + '/exhibits').then(r => r.ok ? r.json() : Promise.reject()).then(d => {
            if (d.length)
                setItems(d);
        }).catch(() => {
        });
    }, []);
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        setMenu(false);
        speechSynthesis.cancel();
    }, [location.pathname]);
    function notify(msg) {
        setToast(msg);
        setTimeout(() => setToast(''), 2600);
    }
    function toggleFav(id) {
        setFavs(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
        notify(favs.includes(id) ? 'Removed from favorites' : 'Added to favorites');
    }
    function toggleTour(id) {
        setTour(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
        notify(tour.includes(id) ? 'Removed from tour' : 'Added to your tour');
    }
    ;
    const ctx = { items, favs, tour, toggleFav, toggleTour, notify, setItems };
    return <MotionConfig reducedMotion="user"><MotionLayer /><header className="nav"><Link to="/" className="logo"><span className="logo-mark">✳</span> MusePath<span className="logo-dot">.</span></Link><nav className={menu ? 'navlinks open' : 'navlinks'}><NavLink to="/explore">Explore</NavLink><NavLink to="/tour">My Tour <small>{tour.length || ''}</small></NavLink><NavLink to="/favorites">Favorites</NavLink><NavLink to="/scan">Scan Exhibit</NavLink><NavLink to="/about">
  About
</NavLink></nav><div className="nav-actions"><Link className="nav-cta" to="/scan"><QrCode size={16}/> Scan QR</Link><button className="menu-btn" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button></div></header><main><AnimatePresence mode="wait"><Routes location={location} key={location.pathname}><Route path="/" element={<Home {...ctx}/>}/><Route path="/explore" element={<Explore {...ctx}/>}/><Route path="/exhibit/:id" element={<Detail {...ctx}/>}/><Route path="/tour" element={<Tour {...ctx}/>}/><Route path="/favorites" element={<Favorites {...ctx}/>}/><Route path="/scan" element={<Scan {...ctx}/>}/><Route path="/feedback" element={<Feedback notify={notify}/>}/><Route path="/admin" element={<Admin {...ctx}/>}/><Route path="*" element={<Home {...ctx}/>}/></Routes></AnimatePresence></main><footer><div><Link to="/" className="logo light"><span className="logo-mark">✳</span> MusePath<span className="logo-dot">.</span></Link><p>Every object has a story.<br />Find yours.</p></div><div><span>EXPLORE</span><Link to="/explore">Collections</Link><Link to="/tour">Build a tour</Link><Link to="/scan">Scan an exhibit</Link></div><div><span>CONNECT</span><Link to="/feedback">Share feedback</Link><Link to="/favorites">Saved favorites</Link><Link to="/admin">Museum admin</Link></div><div className="footer-end">© 2026 MusePath<br />Made for curious minds.</div></footer><AnimatePresence>{toast && <motion.div role="status" className="toast" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}><Check size={16}/>{toast}</motion.div>}</AnimatePresence></MotionConfig>;
}
function SectionHead({ eyebrow, title, desc, action }) {
    return <div className="section-head"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{desc && <p>{desc}</p>}</div>{action}</div>;
}
function Card({ e, favs, toggleFav, toggleTour, tour }) {
    return <motion.article className="exhibit-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -7 }} transition={{ duration: .28 }}><Link to={'/exhibit/' + (e._id || e.id)} className="card-image" style={{ backgroundImage: `url(${e.image})` }}><span className="card-tag">{e.category}</span><span className="card-open"><ArrowUpRight size={18}/></span></Link><div className="card-meta">{e.room} <span>·</span> {e.year}</div><div className="card-title-row"><Link to={'/exhibit/' + (e._id || e.id)}><h3>{e.title}</h3></Link><button className={'icon-btn ' + (favs.includes(e._id || e.id) ? 'active' : '')} onClick={() => toggleFav(e._id || e.id)} aria-label="Favorite"><Heart size={19} fill={favs.includes(e._id || e.id) ? 'currentColor' : 'none'}/></button></div><p>{e.artist}</p><button className="card-add" onClick={() => toggleTour(e._id || e.id)}>{tour.includes(e._id || e.id) ? <Check size={15}/> : <Plus size={15}/>} {tour.includes(e._id || e.id) ? 'Added to tour' : 'Add to my tour'}</button></motion.article>;
}
function Home(c) {
    return <motion.div {...fade}><section className="hero"><div className="hero-image"/><div className="hero-overlay"/><div className="hero-content"><div className="hero-kicker"><span className="line"/> A NEW WAY TO EXPERIENCE ART</div><h1>Art has a story.<br /><em>Find yours.</em></h1><p>Step closer to the extraordinary. Discover the stories behind every masterpiece, at your own pace.</p><div className="hero-buttons"><Link to="/explore" className="btn btn-gold">Explore the collection <ArrowUpRight size={17}/></Link><Link to="/scan" className="btn btn-outline">Scan an exhibit <QrCode size={17}/></Link></div></div><div className="hero-bottom"><span>SCROLL TO DISCOVER</span><span>01 / 03</span></div></section><section className="intro wrap"><div className="intro-label">THE MUSEPATH EXPERIENCE <span>✳</span></div><div><h2>A museum visit,<br /><em>made personal.</em></h2><p>From the first curious glance to the last unforgettable detail, MusePath brings every exhibit to life through stories, sound, and exploration.</p><Link to="/tour" className="text-link">Create your own journey <ArrowUpRight size={17}/></Link></div></section><section className="featured wrap"><SectionHead eyebrow="CURATED FOR THE CURIOUS" title={<>Stories worth <em>discovering.</em></>} desc="A glimpse into the extraordinary things waiting to be found." action={<Link to="/explore" className="text-link">View all exhibits <ArrowUpRight size={16}/></Link>}/><div className="cards-grid">{c.items.slice(0, 3).map(e => <Card key={e._id || e.id} e={e} {...c}/>)}</div></section><section className="how"><div className="wrap"><SectionHead eyebrow="SIMPLE BY DESIGN" title={<>Your journey, <em>your way.</em></>}/><div className="steps"><div><span className="step-no">01</span><div className="step-icon"><QrCode /></div><h3>Scan & discover</h3><p>Find an exhibit code, scan it, and uncover the story behind the artwork.</p></div><div><span className="step-no">02</span><div className="step-icon"><Headphones /></div><h3>Listen & learn</h3><p>Enjoy immersive audio guides and fascinating details at your own pace.</p></div><div><span className="step-no">03</span><div className="step-icon"><Compass /></div><h3>Make it yours</h3><p>Build a personal tour and save the pieces that stay with you.</p></div></div></div></section><section className="cta wrap"><div><div className="eyebrow">YOUR NEXT DISCOVERY AWAITS</div><h2>Wonder is just<br /><em>one scan away.</em></h2><Link to="/scan" className="btn btn-dark">Start exploring <ArrowUpRight size={17}/></Link></div><div className="cta-art">✳</div></section></motion.div>;
}
function Explore(c) {
    const [q, setQ] = useState(''), [cat, setCat] = useState('All');
    const cats = ['All', ...new Set(c.items.map(x => x.category))];
    const filtered = c.items.filter(x => (cat === 'All' || x.category === cat) && [x.title, x.artist, x.code, x.category].join(' ').toLowerCase().includes(q.toLowerCase()));
    return <motion.div {...fade} className="wrap page"><div className="eyebrow">THE COLLECTION</div><h1 className="page-title">Explore the <em>extraordinary.</em></h1><p className="page-sub">Art, history, and ideas waiting to be discovered. Find what moves you.</p><div className="filterbar"><div className="search"><Search size={18}/><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search exhibits, artists, or codes..."/></div><div className="chips">{cats.map(x => <button className={cat === x ? 'selected' : ''} onClick={() => setCat(x)} key={x}>{x}</button>)}</div></div><div className="results-count">{filtered.length} EXHIBITS TO DISCOVER</div><div className="cards-grid">{filtered.map(e => <Card key={e._id || e.id} e={e} {...c}/>)}</div>{!filtered.length && <div className="empty">No exhibits found. Try another search.</div>}</motion.div>;
}
function Detail(c) {
    const { id } = useParams();
    const e = c.items.find(x => (x._id || x.id) === id);
    const [playing, setPlaying] = useState(false);
    useEffect(() => () => speechSynthesis.cancel(), [id]);
    if (!e)
        return <div className="wrap page"><h2>Exhibit not found</h2><Link to="/explore">Back to collection</Link></div>;
    const key = e._id || e.id;
    function speak() {
        if (playing) {
            speechSynthesis.cancel();
            setPlaying(false);
        }
        else {
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(`${e.title}. ${e.description} ${e.story || ''}`);
            u.rate = .88;
            u.onend = () => setPlaying(false);
            speechSynthesis.speak(u);
            setPlaying(true);
        }
    }
    return <motion.div {...fade} className="detail"><div className="wrap detail-back"><Link to="/explore"><ChevronLeft size={17}/> Back to collection</Link><span>{e.room} / {e.code}</span></div><div className="detail-grid"><div className="detail-image"><img src={e.image} alt={e.title}/></div><div className="detail-copy"><div className="eyebrow">{e.category.toUpperCase()} · {e.year}</div><h1>{e.title}</h1><p className="detail-artist">By {e.artist}</p><div className="gold-line"/><h3>The story behind the art</h3><p>{e.description}</p><p>{e.story}</p><div className="detail-info"><span><MapPin size={16}/> {e.room}</span><span><Clock size={16}/> {e.duration} min listen</span></div><div className={"audio-panel " + (playing ? "is-playing" : "")}><div className="audio-symbol"><AudioLines size={24}/></div><div><strong>Audio guide</strong><small>Listen to the story · {e.duration} min approx.</small></div><button onClick={speak} aria-label={playing ? 'Pause narration' : 'Play narration'}>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</button></div><div className="detail-buttons"><button className="btn btn-dark" onClick={() => c.toggleTour(key)}>{c.tour.includes(key) ? <Check size={17}/> : <Plus size={17}/>} {c.tour.includes(key) ? 'Added to tour' : 'Add to my tour'}</button><button className="btn btn-line" onClick={() => c.toggleFav(key)}><Heart size={17} fill={c.favs.includes(key) ? 'currentColor' : 'none'}/>{c.favs.includes(key) ? 'Saved' : 'Save'}</button></div></div></div></motion.div>;
}
function Tour(c) {
    const selected = c.tour.map(id => c.items.find(x => (x._id || x.id) === id)).filter(Boolean);
    const minutes = selected.reduce((s, x) => s + (x.duration || 4), 0);
    return <motion.div {...fade} className="wrap page"><div className="eyebrow">PERSONALIZED EXPLORATION</div><h1 className="page-title">Your museum, <em>your journey.</em></h1><p className="page-sub">Build a route that follows your curiosity. Add exhibits and explore at your own pace.</p><div className="tour-layout"><div><div className="tour-summary"><div><span>YOUR ITINERARY</span><strong>{selected.length} stops</strong></div><div><span>ESTIMATED AUDIO TIME</span><strong>{minutes} min</strong></div></div>{selected.length ? selected.map((e, i) => <div className="tour-item" key={e._id || e.id}><div className="tour-index">{String(i + 1).padStart(2, '0')}</div><img src={e.image}/><div className="tour-item-copy"><small>{e.room} · {e.duration} MIN</small><Link to={'/exhibit/' + (e._id || e.id)}><h3>{e.title}</h3></Link><p>{e.artist}</p></div><button onClick={() => c.toggleTour(e._id || e.id)} title="Remove"><X size={19}/></button></div>) : <div className="empty"><Compass size={36}/><h3>Your journey starts here</h3><p>Add exhibits from the collection to build your personal tour.</p><Link className="btn btn-dark" to="/explore">Browse exhibits <ArrowRight size={16}/></Link></div>}</div><aside className="tour-side"><div className="eyebrow">MAKE IT MEMORABLE</div><h2>Follow your <em>curiosity.</em></h2><p>Choose the pieces that inspire you. Your itinerary is saved automatically on this device.</p><Link to="/explore" className="btn btn-gold">{selected.length ? 'Add more exhibits' : 'Explore collection'} <ArrowUpRight size={17}/></Link></aside></div></motion.div>;
}
function Favorites(c) {
    const list = c.items.filter(e => c.favs.includes(e._id || e.id));
    return <motion.div {...fade} className="wrap page"><div className="eyebrow">YOUR PERSONAL COLLECTION</div><h1 className="page-title">Pieces you <em>love.</em></h1><p className="page-sub">A home for every artwork that caught your eye.</p>{list.length ? <div className="cards-grid">{list.map(e => <Card key={e._id || e.id} e={e} {...c}/>)}</div> : <div className="empty"><Heart size={36}/><h3>No favorites yet</h3><p>Tap the heart on any exhibit to save it here.</p><Link to="/explore" className="btn btn-dark">Discover exhibits <ArrowRight size={16}/></Link></div>}</motion.div>;
}
function Scan(c) {
    const [code, setCode] = useState(''), [active, setActive] = useState(false), [err, setErr] = useState('');
    const navigate = useNavigate();
    function go(val) {
        const v = val.trim();
        let parsed = v;
        try {
            const url = new URL(v);
            parsed = url.pathname.split('/').pop();
        }
        catch {
        }
        const e = c.items.find(x => x.code?.toLowerCase() === parsed.toLowerCase() || (x._id || x.id) === parsed);
        if (e)
            navigate('/exhibit/' + (e._id || e.id));
        else
            setErr('Exhibit not found. Try a code like MP-001.');
    }
    useEffect(() => {
        if (!active)
            return;
        let scanner, closed = false;
        (async () => {
            try {
                const { Html5Qrcode } = await import('html5-qrcode');
                if (closed)
                    return;
                scanner = new Html5Qrcode('reader');
                await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 230 }, txt => {
                    go(txt);
                    scanner?.stop().catch(() => {
                    });
                    setActive(false);
                }, () => {
                });
            }
            catch (e) {
                setErr('Camera unavailable. Allow camera access or enter the code manually.');
                setActive(false);
            }
        })();
        return () => {
            closed = true;
            scanner?.stop().catch(() => {
            });
        };
    }, [active]);
    return <motion.div {...fade} className="wrap page scan-page"><div className="eyebrow">INSTANT DISCOVERY</div><h1 className="page-title">Scan. Discover. <em>Wonder.</em></h1><p className="page-sub">Point your camera at an exhibit QR code, or enter its unique code to discover its story.</p><div className="scanner-box"><div className="scanner-visual">{active ? <div id="reader"/> : <div className="scan-illustration"><QrCode size={90} strokeWidth={1}/><span className="scan-corner tl"/><span className="scan-corner tr"/><span className="scan-corner bl"/><span className="scan-corner br"/></div>}</div><h3>Every artwork has a story</h3><p>Scan the QR code displayed beside an exhibit.</p><button className="btn btn-dark" onClick={() => {
            setErr('');
            setActive(!active);
        }}>{active ? 'Stop camera' : 'Open QR scanner'} <QrCode size={17}/></button><div className="or">OR ENTER AN EXHIBIT CODE</div><form className="code-form" onSubmit={e => {
            e.preventDefault();
            go(code);
        }}><input value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. MP-001"/><button type="submit"><ArrowRight size={20}/></button></form>{err && <p className="error">{err}</p>}<small>Try demo codes MP-001 through MP-006</small></div></motion.div>;
}
function Feedback({ notify }) {
    const [rating, setRating] = useState(5), [name, setName] = useState(''), [message, setMessage] = useState(''), [done, setDone] = useState(false);
    async function submit(e) {
        e.preventDefault();
        if (!message.trim())
            return;
        try {
            const r = await fetch(API + '/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, rating, message }) });
            if (!r.ok)
                throw Error();
            setDone(true);
            notify('Thank you for your feedback!');
        }
        catch {
            notify('Backend unavailable. Start the server to submit feedback.');
        }
    }
    return <motion.div {...fade} className="wrap page feedback-page"><div className="eyebrow">WE VALUE YOUR VOICE</div><h1 className="page-title">Tell us about <em>your visit.</em></h1><p className="page-sub">Your thoughts help us make every museum journey more meaningful.</p>{done ? <div className="empty"><Check size={42}/><h2>Thank you for sharing!</h2><Link to="/" className="btn btn-dark">Back to home</Link></div> : <form className="feedback-form" onSubmit={submit}><label>HOW WAS YOUR EXPERIENCE?</label><div className="stars">{[1, 2, 3, 4, 5].map(i => <button type="button" onClick={() => setRating(i)} key={i}><Star size={34} fill={i <= rating ? '#b08a52' : 'none'} color="#b08a52"/></button>)}</div><label>YOUR NAME <span>(OPTIONAL)</span></label><input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" maxLength={80}/><label>YOUR FEEDBACK</label><textarea required value={message} onChange={e => setMessage(e.target.value)} rows={5} maxLength={2000} placeholder="What did you love? What could we improve?"/><button className="btn btn-dark" type="submit">Submit feedback <Send size={17}/></button></form>}</motion.div>;
}
function Admin(c) {
    const [pin, setPin] = useState(sessionStorage.getItem('muse-admin-pin') || ''), [authenticated, setAuth] = useState(false), [form, setForm] = useState({ title: '', artist: '', year: '', category: 'Painting', room: 'Gallery 01', image: '', description: '', story: '', duration: 4 }), [feedback, setFeedback] = useState([]), [error, setError] = useState('');
    async function request(path, opts = {}) {
        const r = await fetch(API + path, { ...opts, headers: { 'Content-Type': 'application/json', 'x-admin-key': pin, ...opts.headers } });
        if (!r.ok)
            throw Error((await r.json().catch(() => ({}))).error || 'Request failed');
        return r.json();
    }
    async function login(e) {
        e.preventDefault();
        try {
            await request('/admin/check');
            sessionStorage.setItem('muse-admin-pin', pin);
            setAuth(true);
            setError('');
            const f = await request('/admin/feedback');
            setFeedback(f);
        }
        catch (e) {
            setError(e.message);
        }
    }
    async function add(e) {
        e.preventDefault();
        try {
            const x = await request('/exhibits', { method: 'POST', body: JSON.stringify(form) });
            c.setItems(s => [...s, x]);
            c.notify('Exhibit published');
            setForm({ title: '', artist: '', year: '', category: 'Painting', room: 'Gallery 01', image: '', description: '', story: '', duration: 4 });
        }
        catch (e) {
            setError(e.message);
        }
    }
    async function remove(id) {
        if (!confirm('Delete this exhibit?'))
            return;
        try {
            await request('/exhibits/' + id, { method: 'DELETE' });
            c.setItems(s => s.filter(x => (x._id || x.id) !== id));
            c.notify('Exhibit removed');
        }
        catch (e) {
            setError(e.message);
        }
    }
    return <motion.div {...fade} className="wrap page admin-page"><div className="eyebrow">MUSEUM MANAGEMENT</div><h1 className="page-title">Curate the <em>collection.</em></h1>{!authenticated ? <form className="feedback-form" onSubmit={login}><p>Enter the administrator key configured on the server.</p><label>ADMIN KEY</label><input type="password" required value={pin} onChange={e => setPin(e.target.value)}/><button className="btn btn-dark">Unlock dashboard <ArrowRight size={16}/></button>{error && <p className="error">{error}</p>}</form> : <div className="admin-layout"><form className="feedback-form" onSubmit={add}><h2>Publish an exhibit</h2>{Object.keys(form).map(k => <React.Fragment key={k}><label>{k.toUpperCase()}</label>{k === 'description' || k === 'story' ? <textarea required={k === 'description'} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}/> : <input required={['title', 'artist', 'image', 'description'].includes(k)} type={k === 'duration' ? 'number' : 'text'} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}/>}</React.Fragment>)}<button className="btn btn-dark">Publish exhibit <Plus size={16}/></button>{error && <p className="error">{error}</p>}</form><div><h2>Current exhibits ({c.items.length})</h2>{c.items.map(x => <div className="admin-row" key={x._id || x.id}><span>{x.title}</span><button onClick={() => remove(x._id || x.id)}>Delete</button></div>)}<h2 className="feedback-heading">Visitor feedback ({feedback.length})</h2>{feedback.map(f => <div className="review" key={f._id}><strong>{f.name || 'Anonymous'} · {f.rating}/5</strong><p>{f.message}</p></div>)}</div></div>}</motion.div>;
}
export default App;
