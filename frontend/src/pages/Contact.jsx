import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Mail, MessageSquare, Handshake, ArrowUpRight, Send, CheckCircle, ChevronDown, Compass, Loader2 } from 'lucide-react';
import { api, useApp } from '../context/AppContext';
import './Contact.css';

const subjects = ['General enquiry', 'Visitor support', 'Technical issue', 'Feedback', 'Collaboration', 'Other'];
const empty = { name: '', email: '', subject: '', message: '', website: '' };
const options = [[Mail,'General enquiries','Questions about MusePath and our collections.','General enquiry'],[MessageSquare,'Visitor support','Help with scanning, audio guides and personalized tours.','Visitor support'],[Handshake,'Collaborations','Museum partnerships and cultural projects.','Collaboration']];
const faqs = [
 ['Do I need an account to contact MusePath?', 'No. Anyone can submit an enquiry using this form.'],
 ['How can I report a technical issue?', 'Choose Technical issue and describe the problem, including your browser and device if relevant. Never include passwords.'],
 ['Can I suggest a new exhibit?', 'Yes. Choose Feedback and tell us about the exhibit you would like to see.'],
 ['Can museums collaborate with MusePath?', 'Choose Collaboration and describe your organization and proposed partnership.']
];
export default function Contact() {
 const { user } = useApp();
 const reduced = useReducedMotion();
 const [form,setForm] = useState(empty);
 const [busy,setBusy] = useState(false);
 const [error,setError] = useState('');
 const [success,setSuccess] = useState(false);
 const [active,setActive] = useState(null);
 const lock = useRef(false);
 const subjectRef = useRef(null);
 useEffect(()=>{setForm(f=>({...f,name:f.name||user?.name||'',email:f.email||user?.email||''}));},[user?.name,user?.email]);
 const change=e=>{const {name,value}=e.target;setForm(f=>({...f,[name]:value}));setSuccess(false);setError('');};
 function choose(subject){setForm(f=>({...f,subject}));setSuccess(false);setError('');subjectRef.current?.focus();}
 async function submit(e){
  e.preventDefault(); if(lock.current)return;
  setError('');setSuccess(false);
  const payload=Object.fromEntries(Object.entries(form).map(([k,v])=>[k,v.trim()]));
  if(payload.name.length<2||payload.name.length>100||payload.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)||!subjects.includes(payload.subject)||payload.message.length<10||payload.message.length>2000){setError('Please enter a valid name, email, subject and a message of 10–2000 characters.');return;}
  lock.current=true;setBusy(true);
  try{await api.post('/contact',payload);setSuccess(true);setForm({...empty,name:user?.name||'',email:user?.email||''});}
  catch(err){setError(err.response?.data?.message||'Unable to send your message. Please try again later.');}
  finally{lock.current=false;setBusy(false);}
 }
 const reveal=(delay=0)=>({initial:reduced?false:{opacity:0,y:24},whileInView:{opacity:1,y:0},viewport:{once:true,amount:.12},transition:{duration:reduced?0:.6,delay:reduced?0:delay}});
 return <div className="mp-contact">
  <section className="mp-contact-hero">
   <div className="mp-contact-orbit" aria-hidden="true"><div className="ct-ring ct-ring-one"/><div className="ct-ring ct-ring-two"/><div className="ct-ring ct-ring-three"/><Compass size={96} strokeWidth={.7}/></div>
   <div className="mp-contact-particles" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,top:`${(i*23)%100}%`,animationDelay:`${i*-.31}s`}}/>)}</div>
   <motion.div className="mp-contact-wrap" {...reveal()}><nav className="ct-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span aria-current="page">Contact us</span></nav><span className="mp-contact-kicker">MUSEPATH / CONTACT</span><h1>Let's start a <em>conversation.</em></h1><p>Every great discovery begins with a question. We would love to hear yours.</p></motion.div>
  </section>
  <section className="mp-contact-wrap mp-contact-grid">
   <motion.div {...reveal()}><span className="mp-contact-kicker">CONNECT WITH US</span><h2>We're here to help.</h2><p>Tell us how we can make your museum experience better.</p>
   {options.map(([Icon,title,description,subject],i)=><motion.button type="button" key={title} className="mp-contact-option" {...reveal(i*.08)} whileHover={reduced?{}:{x:5}} onClick={()=>choose(subject)} disabled={busy} aria-pressed={form.subject===subject}><span className="ct-option-icon"><Icon size={25}/></span><span className="ct-option-copy"><strong>{title}</strong><span>{description}</span></span><ArrowUpRight className="ct-option-arrow" size={18}/></motion.button>)}
   <Link className="mp-contact-link" to="/explore">Explore our collections <ArrowUpRight size={17}/></Link></motion.div>
   <motion.form className="mp-contact-form" {...reveal(.12)} onSubmit={submit} aria-busy={busy}>
    <span className="mp-contact-kicker">YOUR MESSAGE</span><h2>Send a message</h2><p>All fields are required.</p>
    <fieldset disabled={busy}>
    <label>Full name<input name="name" placeholder="Your full name" autoComplete="name" value={form.name} onChange={change} required minLength={2} maxLength={100}/></label>
    <label>Email address<input name="email" placeholder="you@example.com" type="email" autoComplete="email" value={form.email} onChange={change} required maxLength={254}/></label>
    <label>Subject<select ref={subjectRef} name="subject" value={form.subject} onChange={change} required><option value="">Select enquiry type</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Message<textarea name="message" placeholder="How can we help you?" value={form.message} onChange={change} required minLength={10} maxLength={2000} rows={6}/><small className="mp-contact-count">{form.message.length}/2000</small></label>
    <div className="ct-progress" aria-hidden="true"><motion.div animate={{width:`${form.message.length/20}%`}} transition={{duration:reduced?0:.2}}/></div>
    <div hidden><label>Leave blank<input name="website" value={form.website} onChange={change} tabIndex={-1} autoComplete="off"/></label></div>
    </fieldset>
    <AnimatePresence initial={false}>{error&&<motion.p key="error" initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} role="alert" className="mp-contact-error">{error}</motion.p>}{success&&<motion.p key="success" initial={reduced?false:{opacity:0,scale:.96}} animate={{opacity:1,scale:1}} exit={{opacity:0}} role="status" className="mp-contact-success"><CheckCircle size={24}/> Your message has been submitted successfully.</motion.p>}</AnimatePresence>
    <motion.button className="ct-submit" type="submit" disabled={busy} whileTap={reduced?{}:{scale:.98}}>{busy?'Sending…':'Send message'}{busy?<Loader2 className="ct-spinner" size={18}/>:<Send size={18}/>}</motion.button>
   </motion.form>
  </section>
  <motion.section className="mp-contact-wrap mp-contact-faq" {...reveal()}><span className="mp-contact-kicker">VISITOR INFORMATION</span><h2>Frequently asked questions</h2>{faqs.map(([q,a],i)=><article className="ct-faq-item" key={q}><h3><button type="button" aria-expanded={active===i} aria-controls={`ct-faq-${i}`} onClick={()=>setActive(active===i?null:i)}>{q}<ChevronDown size={20} className={active===i?'ct-open':''}/></button></h3><div id={`ct-faq-${i}`}><AnimatePresence initial={false}>{active===i&&<motion.div initial={reduced?false:{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={{duration:reduced?0:.3}} className="ct-faq-answer"><p>{a}</p></motion.div>}</AnimatePresence></div></article>)}</motion.section>
 </div>;
}
