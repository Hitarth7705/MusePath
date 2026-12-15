import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ScanLine, Landmark, Layers, Headphones, RefreshCw } from "lucide-react";
import { api, useApp } from "../context/AppContext";
import ExhibitCard from "../components/ExhibitCard";
import HeroArtifact from "../components/HeroArtifact";
import HomeSections from "../components/HomeSections";
import "./Home.css";

function Counter({ value, reduced }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (reduced) { setCount(value); return; }
    let frame; const start = performance.now();
    const tick = now => { const p = Math.min((now-start)/900,1); setCount(Math.round(value*(1-Math.pow(1-p,3)))); if(p<1) frame=requestAnimationFrame(tick); };
    frame=requestAnimationFrame(tick); return ()=>cancelAnimationFrame(frame);
  }, [value,reduced]);
  return <span>{count}</span>;
}
export default function Home() {
  const {user}=useApp();
  const reduced=useReducedMotion();
  const [items,setItems]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true); setError(false);
    api.get("/exhibits",{signal:controller.signal}).then(({data})=>{
      if(!Array.isArray(data)) throw new Error("Invalid exhibit response");
      if(!controller.signal.aborted) setItems(data);
    }).catch(()=>{if(!controller.signal.aborted)setError(true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[attempt]);
  const featured=[...items.filter(x=>x.featured),...items.filter(x=>!x.featured)].slice(0,3);
  const stats=[[Landmark,items.length,"Exhibits"],[Layers,new Set(items.map(x=>x.category).filter(Boolean)).size,"Collections"],[Headphones,items.filter(x=>x.audioText?.trim()||x.audio).length,"Audio guides"]];
  return <div className="mh-home">
    <section className="mh-home-hero">
      <div className="mh-home-photo" aria-hidden="true"/><div className="mh-home-shade" aria-hidden="true"/>
      <div className="mh-home-art" aria-hidden="true"><HeroArtifact/></div>
      <div className="mh-home-shell mh-home-hero-content">
        <motion.div initial={reduced?false:{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.8}}>
          <span className="mh-home-label">THE MUSEUM, REIMAGINED</span>
          <h1>Where history<br/>comes <em>alive.</em></h1>
          <p>Every exhibit has a story. Discover extraordinary collections, uncover hidden histories and create a museum journey entirely your own.</p>
          <div className="mh-home-actions"><Link className="mh-home-btn" to="/explore">Explore the collection <ArrowUpRight size={19}/></Link><Link className="mh-home-btn secondary" to={user?"/scan":"/login"}><ScanLine size={19}/> Scan an exhibit</Link></div>
        </motion.div>
        <a className="mh-home-scroll" href="#home-collection">SCROLL TO DISCOVER <span>↓</span></a>
      </div>
    </section>
    <section className="mh-home-stats mh-home-shell" aria-label="Collection statistics">
      {stats.map(([Icon,value,label])=><div key={label}><Icon size={25}/><strong>{loading||error?"—":<Counter value={value} reduced={reduced}/>}</strong><span>{label}</span></div>)}
    </section>
    <section className="mh-home-shell mh-home-collection" id="home-collection">
      <div className="mh-home-heading"><div><span className="mh-home-label">HANDPICKED FOR THE CURIOUS</span><h2>Stories worth <em>exploring.</em></h2></div><Link to="/explore">View all exhibits <ArrowUpRight size={18}/></Link></div>
      {loading?<div className="mh-home-grid" role="status" aria-label="Loading exhibits">{[1,2,3].map(n=><div key={n} className="mh-home-skeleton"/>)}</div>:error?<div role="alert" className="mh-home-status">Unable to load the collection. <button onClick={()=>setAttempt(n=>n+1)}><RefreshCw size={16}/> Retry</button></div>:featured.length?<div className="mh-home-grid">{featured.map((item,i)=><motion.div key={item._id} initial={reduced?false:{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:reduced?0:i*.12}}><ExhibitCard item={item}/></motion.div>)}</div>:<p className="mh-home-status">The collection is currently empty.</p>}
    </section>
    <HomeSections/>
  </div>;
}
