import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import {LayoutDashboard, FileText, ScanSearch, BriefcaseBusiness, MessagesSquare, Compass, UserRound, Sparkles, ArrowUpRight, ArrowRight, Target, TrendingUp, ChartNoAxesCombined, GraduationCap, PanelLeftClose, Menu, LogOut, Check, UploadCloud, BookOpen, Wifi, WifiOff, Layers3, Zap, ChevronRight, LockKeyhole} from 'lucide-react';
import './style.css';
import './theme.css';
import Workspace from './workspace.jsx';

const nav = [
  ['Dashboard',LayoutDashboard],['Resume Analyzer',FileText],['Skill Gap',ScanSearch],
  ['Job Matches',BriefcaseBusiness],['Mock Interview',MessagesSquare],['Career Predictor',Compass],['My Profile',UserRound]
];
const demo = {overall:76,ats:82,skill:74,interview:68,practice:80,rounds:4,history:[],suggestions:[]};
const nativeApp = Capacitor.isNativePlatform();
const defaultMobileServer = 'https://placement-path-demo.onrender.com';
const apiAddress = () => nativeApp ? (localStorage.getItem('placement_api_url') || defaultMobileServer) : '';
async function api(path, options={}) {
  const address = apiAddress();
  if(nativeApp && !address) throw new Error('Connect your Placement Path server first.');
  const res = await fetch(address+'/api'+path,{credentials:'include',...options});
  const data = await res.json();
  if(!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const json = (method,body) => ({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
if (nativeApp && import.meta.env.VITE_ANDROID_SMOKE_TEST === '1') {
  import('./mobileSmoke.js').then(({runMobileSmoke})=>runMobileSmoke(api,json));
}
function App(){
  const [user,setUser]=useState(null), [page,setPage]=useState('Dashboard'), [auth,setAuth]=useState(''), [metrics,setMetrics]=useState(demo), [roles,setRoles]=useState([]), [error,setError]=useState(''), [mobile,setMobile]=useState(false);
  const [endpoint,setEndpoint]=useState(apiAddress), [connection,setConnection]=useState(false), [connectionAttempt,setConnectionAttempt]=useState(0), [serverState,setServerState]=useState('connecting');
  async function refresh(){const d=await api('/dashboard');setMetrics(d);}
  useEffect(()=>{if(nativeApp && !endpoint) return;setError('');setServerState('connecting');api('/roles').then(r=>{setRoles(r);setServerState('connected');if(nativeApp) console.info('Placement Path API connected');}).catch(()=>{setServerState('offline');if(nativeApp) console.warn('Placement Path API unavailable');setError('Unable to reach the server. Check your connection settings.');});api('/me').then(u=>{setUser(u);refresh().catch(()=>{});}).catch(()=>{});},[endpoint,connectionAttempt]);
  function connect(address){localStorage.setItem('placement_api_url',address);setEndpoint(address);setConnectionAttempt(n=>n+1);setConnection(false);setUser(null);setMetrics(demo);setPage('Dashboard');}
  function navigate(p){setMobile(false);setError('');if(!user && p!=='Dashboard'){setAuth('Login');return;}setPage(p);}
  async function logout(){try{await api('/logout',{method:'POST'});setUser(null);setMetrics(demo);setPage('Dashboard');}catch(e){setError(e.message);}}
  return <div className={'shell '+(nativeApp?'nativeapp':'')}>
    <aside className={'sidebar '+(mobile?'open':'')}>
      <div className="brand"><div className="brandmark"><Layers3 size={23}/></div><div><strong>Placement<span>Path</span></strong><small>CAREER WORKSPACE</small></div><button className="mobileclose iconbtn" onClick={()=>setMobile(false)}><PanelLeftClose size={19}/></button></div>
      <div className="navlabel">WORKSPACE</div>
      <nav>{nav.map(([label,Icon])=><button key={label} className={'navitem '+(page===label?'active':'')} onClick={()=>navigate(label)}><Icon size={19}/><span>{label}</span>{page===label&&<ChevronRight size={15} className="navarrow"/>}</button>)}</nav>
      <div className="sidebottom"><div className="sidecard"><div className="sideicon"><Sparkles size={18}/></div><strong>Your career toolkit</strong><p>Build your skills, one step at a time.</p><button onClick={()=>navigate('Career Predictor')}>Explore paths <ArrowRight size={14}/></button></div></div>
    </aside>
    {mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}
    <main>
      <header className="topbar"><div className="crumb"><button className="menu iconbtn" onClick={()=>setMobile(true)}><Menu size={21}/></button><span>Workspace</span><ChevronRight size={15}/><b>{page}</b></div>
        <div className="account">{nativeApp&&<button className="iconbtn" title={'Server '+serverState} aria-label={'Server '+serverState} onClick={()=>setConnection(true)}>{serverState==='offline'?<WifiOff size={19}/>:<Wifi size={19}/>}</button>}{user?<><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><b>{user.name}</b><button className="iconbtn" title="Sign out" onClick={logout}><LogOut size={18}/></button></>:<><button className="plain" onClick={()=>setAuth('Login')}>Sign in</button><button className="primary compact" onClick={()=>setAuth('Register')}>Create account <ArrowRight size={15}/></button></>}</div>
      </header>
      <div className="content">
        {error&&<div className="error">{error}</div>}
        {page==='Dashboard'?<Dashboard data={metrics} user={user} onGo={navigate} onRegister={()=>setAuth('Register')}/>:<Workspace page={page} roles={roles} user={user} setUser={setUser} refresh={refresh} api={api} json={json}/>}
      </div>
    </main>
    {nativeApp&&<nav className="bottomnav" aria-label="Mobile navigation">
      {[['Dashboard',LayoutDashboard],['Resume Analyzer',FileText],['Mock Interview',MessagesSquare],['Career Predictor',Compass]].map(([label,Icon])=><button key={label} className={page===label?'selected':''} onClick={()=>navigate(label)}><Icon size={20}/><span>{({'Resume Analyzer':'Resume','Mock Interview':'Interview','Career Predictor':'Careers'})[label]||label}</span></button>)}
      <button onClick={()=>setMobile(true)}><Menu size={20}/><span>More</span></button>
    </nav>}
    {auth&&<Auth mode={auth} setMode={setAuth} close={()=>setAuth('')} onSuccess={async u=>{setUser(u);setAuth('');setPage('Dashboard');await refresh();}}/>}
    {connection&&<Connection address={endpoint} onSave={connect} close={()=>setConnection(false)}/>}
  </div>;
}
function Connection({address,onSave,close}){
  const [value,setValue]=useState(address),[error,setError]=useState('');
  function submit(e){e.preventDefault();try{const url=new URL(value.trim());if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/') throw new Error();onSave(url.origin);}catch{setError('Enter the HTTPS address of your Placement Path server, for example https://placement.example.com.');}}
  return <div className="overlay"><div className="modal"><button className="close" aria-label="Close" onClick={close}>×</button><div className="metricicon blue"><Layers3 size={20}/></div><h2>Connect to Placement Path</h2><p className="muted">Enter your running backend server address to use assessments and save your progress.</p><form onSubmit={submit}><label>Server address<input type="url" placeholder="https://placement.example.com" value={value} onChange={e=>setValue(e.target.value)} required/></label>{error&&<div className="error">{error}</div>}<button className="primary">Connect <ArrowRight size={16}/></button></form></div></div>;
}
function HeroArt(){return <svg className="heroart" viewBox="0 0 340 210" aria-hidden="true">
  <defs><linearGradient id="bar" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#8fceff"/><stop offset="1" stopColor="#3980ee" stopOpacity=".4"/></linearGradient></defs>
  <g fill="none" stroke="#a9d2ff" opacity=".24"><ellipse cx="175" cy="108" rx="148" ry="79" transform="rotate(-17 175 108)"/><ellipse cx="175" cy="108" rx="118" ry="63" transform="rotate(-17 175 108)"/><path d="M22 158 L310 53 M50 186 L322 91"/></g>
  <g transform="translate(79 27) skewY(-9)"><rect x="0" y="0" width="190" height="132" rx="14" fill="#173c86" stroke="#92bfff" strokeOpacity=".6"/>
  <g stroke="#9fc8ff" opacity=".24"><path d="M20 40H170 M20 66H170 M20 92H170 M20 116H170"/></g>
  <rect x="20" y="15" width="52" height="5" rx="2" fill="#bcdcff" opacity=".8"/><circle cx="169" cy="18" r="4" fill="#7bcaff"/>
  <g fill="url(#bar)"><rect x="25" y="85" width="18" height="31" rx="4"/><rect x="55" y="69" width="18" height="47" rx="4"/><rect x="85" y="75" width="18" height="41" rx="4"/><rect x="115" y="48" width="18" height="68" rx="4"/><rect x="145" y="33" width="18" height="83" rx="4"/></g>
  <path d="M34 78L64 61 94 67 124 40 154 25" fill="none" stroke="#d2efff" strokeWidth="2.5" strokeLinecap="round"/></g>
  <g fill="#a9dcff"><circle cx="42" cy="96" r="3"/><circle cx="292" cy="48" r="3"/><path d="M282 144l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>
</svg>}
function Dashboard({data,user,onGo,onRegister}){
  const cards=[['Resume ATS',data.ats,FileText,'blue'],['Skill Match',data.skill,Target,'violet'],['Interview Score',data.interview,MessagesSquare,'teal'],['Practice Progress',data.practice,TrendingUp,'amber']];
  return <>
    <div className="pageheading"><div><div className="eyebrow"><span className="dot"/> {user?'STUDENT WORKSPACE':'DEMO WORKSPACE'}</div><h1>{user?'Welcome back, '+user.name.split(' ')[0]:'Placement dashboard'}</h1><p>{user?'Your placement preparation at a glance.':'Explore your placement workspace with a sample dashboard.'}</p></div></div>
    <section className="hero"><div className="herotext"><div className="herotag"><Sparkles size={14}/> PLACEMENT READINESS</div><div className="heroscore">{data.overall}<span>/ 100</span></div><p>{user?'Your current readiness score':'Sample readiness score'}</p><div className="herotrack"><i style={{width:data.overall+'%'}}/></div></div><HeroArt/></section>
    <div className="sectionhead"><div><h2>Performance overview</h2><p>Key metrics across your preparation journey</p></div>{!user&&<span className="badge">Sample data</span>}</div>
    <div className="metricgrid">{cards.map(([label,value,Icon,color])=><article className="metric" key={label}><div className={'metricicon '+color}><Icon size={20}/></div><div className="metriclabel">{label}</div><div className="metricvalue">{value}<span>%</span></div><div className={'track '+color}><i style={{width:value+'%'}}/></div></article>)}</div>
    <div className="lowergrid"><section className="panel"><div className="paneltitle"><ChartNoAxesCombined size={19}/><h2>Readiness breakdown</h2></div><p className="muted">Your progress by assessment area</p><div className="bars">{cards.map(([label,value,,color])=><div className="barrow" key={label}><div><span>{label}</span><b>{value}%</b></div><div className={'track '+color}><i style={{width:value+'%'}}/></div></div>)}</div></section>
    <section className="panel"><div className="paneltitle"><Zap size={19}/><h2>Recommended next steps</h2></div><p className="muted">Continue building your readiness</p><div className="steps">{[['Analyze your resume','Check structure and keywords','Resume Analyzer',FileText],['Explore skill gaps','Compare skills with a role','Skill Gap',Target],['Practice an interview','Build confidence with feedback','Mock Interview',MessagesSquare]].map(([title,desc,dest,Icon])=><button className="step" key={title} onClick={()=>onGo(dest)}><span className="stepicon"><Icon size={17}/></span><span><b>{title}</b><small>{desc}</small></span><ArrowUpRight size={16}/></button>)}</div></section></div>
    {!user&&<div className="previewcall"><span><b>Ready to start your own journey?</b> Create an account to save your assessments.</span><button className="primary" onClick={onRegister}>Get started <ArrowRight size={16}/></button></div>}
  </>;
}
function Auth({mode,setMode,close,onSuccess}){
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setError('');setBusy(true);const f=Object.fromEntries(new FormData(e.target));try{await onSuccess(await api(mode==='Login'?'/login':'/register',json('POST',f)));}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <div className="overlay" onMouseDown={close}><div className="modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={close}>×</button><div className="metricicon blue"><LockKeyhole size={20}/></div><h2>{mode==='Login'?'Sign in to PlacementPath':'Create your account'}</h2><p className="muted">Save your progress and personalize your workspace.</p>
  <form onSubmit={submit} key={mode}>{mode==='Register'&&<label>Full name<input name="name" required maxLength="100"/></label>}<label>Email<input name="email" type="email" required/></label><label>Password<input name="password" type="password" required minLength="8"/></label>{error&&<div className="error">{error}</div>}<button className="primary" disabled={busy}>{mode==='Login'?'Sign in':'Create account'} <ArrowRight size={16}/></button></form>
  <button className="switch" onClick={()=>{setMode(mode==='Login'?'Register':'Login');setError('');}}>{mode==='Login'?'New here? Create an account':'Already registered? Sign in'}</button></div></div>;
}

createRoot(document.getElementById('root')).render(<App/>);

