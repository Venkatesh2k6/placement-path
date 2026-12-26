import React, {useEffect, useState} from 'react';
import {GraduationCap, Search, MapPin, Check, Sparkles, BookOpen, Plus, X, Code2, Users, Heart, FolderOpen} from 'lucide-react';

const blankOptions={qualifications:[],technical:{},soft:[],interests:{},projectIdeas:[]};
const split=value=>(value||'').split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
const unique=values=>[...new Set(values.filter(Boolean))];

function Chips({items, selected, onToggle}) {
  return <div className="choicechips">{items.map(item=><button type="button" key={item} className={selected.includes(item)?'chosen':''} aria-pressed={selected.includes(item)} onClick={()=>onToggle(item)}>{selected.includes(item)?<Check size={14}/>:<Plus size={14}/>} {item}</button>)}</div>;
}
function Section({icon:Icon, title, description, children}) {
  return <section className="profileSection"><div className="profileSectionHead"><span><Icon size={20}/></span><div><h2>{title}</h2><p>{description}</p></div></div>{children}</section>;
}

export default function ProfileForm({user,setUser,api,json,onSaved}) {
  const initial=user.profile||{};
  const [options,setOptions]=useState(blankOptions),[states,setStates]=useState([]);
  const [form,setForm]=useState(()=>({
    institution:initial.institution||'',institution_code:initial.institution_code||'',
    institution_state:initial.institution_state||'',qualification:initial.qualification||'',
    technical_skills:initial.technical_skills||[],soft_skills:initial.soft_skills||[],
    interest_tags:initial.interest_tags||[],projects:initial.projects||'',
    extraSkills:initial.technical_skills?.length||initial.soft_skills?.length? '':initial.skills||'',
    extraInterests:initial.interest_tags?.length?'':initial.interests||'',
    legacyEducation:initial.education&&!initial.institution?initial.education:''
  }));
  const [query,setQuery]=useState(initial.institution||''),[open,setOpen]=useState(false);
  const [matches,setMatches]=useState([]),[loading,setLoading]=useState(false),[lookupError,setLookupError]=useState('');
  const [active,setActive]=useState(-1),[error,setError]=useState(''),[saved,setSaved]=useState(false),[busy,setBusy]=useState(false);
  const [customDegree,setCustomDegree]=useState(false);
  const update=(key,value)=>{setForm(f=>({...f,[key]:value}));setSaved(false);};
  const toggle=(key,value)=>update(key,form[key].includes(value)?form[key].filter(v=>v!==value):[...form[key],value]);
  useEffect(()=>{
    let live=true;
    Promise.all([api('/profile-options'),api('/institutions/states')]).then(([o,s])=>{if(live){setOptions(o);setStates(s);}}).catch(()=>{if(live)setLookupError('Could not load profile options. Please try again.');});
    return ()=>{live=false;};
  },[api]);
  useEffect(()=>{
    if(!open)return;
    let live=true;
    setLoading(true);setActive(-1);setLookupError('');
    const timer=setTimeout(()=>{
      const params=new URLSearchParams({q:query,state:form.institution_state});
      api('/institutions?'+params.toString()).then(rows=>{if(live){setMatches(rows);setLoading(false);}}).catch(()=>{if(live){setMatches([]);setLoading(false);setLookupError('Institution search is unavailable. You can enter its name manually.');}});
    },180);
    return ()=>{live=false;clearTimeout(timer);};
  },[query,form.institution_state,open,api]);
  function selectInstitution(row){
    setForm(f=>({...f,institution:row.name,institution_code:row.code,institution_state:row.state||f.institution_state}));
    setQuery(row.name);setOpen(false);setActive(-1);setSaved(false);
  }
  function useTyped(){
    const name=query.trim();
    if(!name)return;
    setForm(f=>({...f,institution:name,institution_code:''}));setOpen(false);setSaved(false);
  }
  function keyDown(e){
    if(e.key==='Escape'){setOpen(false);return;}
    if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);setActive(i=>Math.min(i+1,matches.length-1));}
    if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(i-1,0));}
    if(e.key==='Enter'&&open){e.preventDefault();if(active>=0&&matches[active])selectInstitution(matches[active]);else useTyped();}
  }
  async function submit(e){
    e.preventDefault();setError('');setSaved(false);
    const institution=(form.institution||query).trim();
    if(!institution){setError('Choose an institution or enter its name.');return;}
    if(!form.qualification.trim()){setError('Choose or enter your qualification.');return;}
    const payload={...form,institution,institution_code:form.institution||''?form.institution_code:'',
      education:[form.qualification,institution,form.institution_state].filter(Boolean).join(' · '),
      skills:unique([...form.technical_skills,...form.soft_skills,...split(form.extraSkills)]).join(', '),
      interests:unique([...form.interest_tags,...split(form.extraInterests)]).join(', ')};
    delete payload.extraSkills;delete payload.extraInterests;delete payload.legacyEducation;
    setBusy(true);
    try{const updated=await api('/profile',json('PUT',payload));setUser(updated);setForm(f=>({...f,institution}));setQuery(institution);setOpen(false);setSaved(true);onSaved?.();}
    catch(err){setError(err.message);}finally{setBusy(false);}
  }
  return <form className="profileForm" onSubmit={submit}>
    {error&&<div className="error">{error}</div>}{saved&&<div className="successNotice"><Check size={17}/> Profile saved</div>}
    <Section icon={GraduationCap} title="Education" description="Search colleges and universities across India.">
      <label>State or union territory<select value={form.institution_state} onChange={e=>{setForm(f=>({...f,institution_state:e.target.value,institution:'',institution_code:''}));setQuery('');setOpen(false);setSaved(false);}}><option value="">All India</option>{states.map(s=><option key={s}>{s}</option>)}</select></label>
      <div className="institutionPicker"><label htmlFor="institution-search">College or university</label>
        <div className="searchField"><Search size={17}/><input id="institution-search" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="institution-results" aria-activedescendant={active>=0?'institution-'+active:undefined}
          placeholder="Search by name, AISHE code or district" value={query} maxLength={200}
          onFocus={()=>setOpen(true)} onKeyDown={keyDown}
          onBlur={()=>setOpen(false)} onChange={e=>{setQuery(e.target.value);setForm(f=>({...f,institution:'',institution_code:''}));setOpen(true);setSaved(false);}}/></div>
        {open&&<div className="institutionResults" onMouseDown={e=>e.preventDefault()}>
          <div className="resultHint">{loading?'Searching…':query.trim()?'Matching institutions':'Browse institutions'} · AISHE-derived directory</div>
          <div role="listbox" id="institution-results">{!loading&&matches.map((r,i)=><button type="button" role="option" aria-selected={active===i} id={'institution-'+i} key={r.code} className={active===i?'highlight':''} onClick={()=>selectInstitution(r)}><b>{r.name}</b><small><MapPin size={12}/> {[r.district,r.state,r.code].filter(Boolean).join(' · ')}</small></button>)}</div>
          {!loading&&!matches.length&&<p className="resultHint">No matches. Try another spelling or enter the name manually.</p>}
          {query.trim()&&<button type="button" className="manualChoice" onClick={useTyped}>Use “{query.trim()}” as entered</button>}
        </div>}
        {form.institution_code&&<small className="selectedInstitution"><Check size={14}/> Selected · {form.institution_code}</small>}
        {lookupError&&<small className="fieldHint">{lookupError}</small>}
      </div>
      <label>Qualification<select value={customDegree||(form.qualification&&options.qualifications.length>0&&!options.qualifications.includes(form.qualification))?'Other':form.qualification} onChange={e=>{const v=e.target.value;setCustomDegree(v==='Other');update('qualification',v==='Other'?'':v);}}><option value="">Choose qualification</option>{options.qualifications.map(q=><option key={q}>{q}</option>)}</select></label>
      {(customDegree||(form.qualification&&!options.qualifications.includes(form.qualification)&&options.qualifications.length>0))&&<label>Enter qualification<input value={form.qualification} onChange={e=>{setCustomDegree(true);update('qualification',e.target.value);}} placeholder="Your qualification"/></label>}
      {form.legacyEducation&&<small className="fieldHint">Previously saved education · {form.legacyEducation}</small>}
    </Section>
    <Section icon={Code2} title="Technical skills" description="Select tools and technologies you know.">
      {Object.entries(options.technical).map(([group,items])=><div className="choiceGroup" key={group}><h3>{group}</h3><Chips items={items} selected={form.technical_skills} onToggle={v=>toggle('technical_skills',v)}/></div>)}
    </Section>
    <Section icon={Users} title="Non-technical skills" description="Choose transferable and workplace skills.">
      <Chips items={options.soft} selected={form.soft_skills} onToggle={v=>toggle('soft_skills',v)}/>
      <label>Other skills <small className="fieldHint">Separate with commas</small><input value={form.extraSkills} onChange={e=>update('extraSkills',e.target.value)} placeholder="e.g. Public speaking"/></label>
    </Section>
    <Section icon={Heart} title="Interests & activities" description="Pick sports, creative interests and extracurricular activities.">
      {Object.entries(options.interests).map(([group,items])=><div className="choiceGroup" key={group}><h3>{group}</h3><Chips items={items} selected={form.interest_tags} onToggle={v=>toggle('interest_tags',v)}/></div>)}
      <label>Other interests<input value={form.extraInterests} onChange={e=>update('extraInterests',e.target.value)} placeholder="Add interests, separated by commas"/></label>
    </Section>
    <Section icon={FolderOpen} title="Projects" description="Describe your work or use a project area as a starting point.">
      <div className="choiceGroup"><h3>Project areas</h3><div className="choicechips">{options.projectIdeas.map(idea=><button type="button" key={idea} onClick={()=>{if(!form.projects.includes(idea))update('projects',(form.projects?form.projects+'\n':'')+idea+': ');}}><Plus size={14}/> {idea}</button>)}</div></div>
      <label>Project details<textarea rows="4" value={form.projects} onChange={e=>update('projects',e.target.value)} placeholder="Project name, what you built, tools and outcomes"/></label>
    </Section>
    <div className="profileActions"><button className="primary" disabled={busy}><Sparkles size={16}/> {busy?'Saving…':'Save profile'}</button></div>
  </form>;
}

