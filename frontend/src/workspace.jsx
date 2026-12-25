import React,{useEffect,useState} from 'react';
import {FileText,Target,BriefcaseBusiness,MessagesSquare,Compass,UserRound,UploadCloud,ArrowRight,Check,BookOpen} from 'lucide-react';
const icons={'Resume Analyzer':FileText,'Skill Gap':Target,'Job Matches':BriefcaseBusiness,'Mock Interview':MessagesSquare,'Career Predictor':Compass,'My Profile':UserRound};
export default function Workspace({page,roles,user,setUser,refresh,api,json}){
  const [role,setRole]=useState('Data Analyst'),[category,setCategory]=useState('Technical'),[result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[question,setQuestion]=useState(''),[round,setRound]=useState(0);
  const [profile,setProfile]=useState(user.profile||{});
  const Icon=icons[page];
  useEffect(()=>{setResult(null);setError('');setRound(0);},[page]);
  useEffect(()=>{
    if(page==='Mock Interview') api('/question?role='+encodeURIComponent(role)+'&category='+category+'&round='+round).then(d=>setQuestion(d.question)).catch(e=>setError(e.message));
  },[page,role,category,round]);
  async function run(fn){setBusy(true);setError('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
  const career=()=>run(async()=>{setResult(await api('/career',json('POST',{role})));await refresh();});
  function submitResume(e){e.preventDefault();const form=new FormData(e.target);run(async()=>{setResult(await api('/resume',{method:'POST',body:form}));await refresh();});}
  function submitProfile(e){e.preventDefault();run(async()=>{const u=await api('/profile',json('PUT',profile));setUser(u);setResult({saved:true});});}
  function submitAnswer(e){e.preventDefault();const answer=new FormData(e.target).get('answer');run(async()=>{setResult(await api('/interview',json('POST',{role,category,answer,round})));await refresh();});}
  const roleSelect=<label>Career role<select value={role} onChange={e=>{setRole(e.target.value);setRound(0);setResult(null);}}>{roles.map(r=><option key={r.name}>{r.name}</option>)}</select></label>;
  return <>
    <div className="pageheading"><div><div className="eyebrow"><span className="dot"/> STUDENT TOOLKIT</div><h1>{page}</h1><p>{({'Resume Analyzer':'Review your resume structure and relevant skills.','Skill Gap':'Compare your skills with the requirements of a career role.','Job Matches':'Explore suitable roles based on your profile.','Mock Interview':'Practice role-specific questions and review your feedback.','Career Predictor':'Explore explainable career suggestions from your profile.','My Profile':'Keep your education, projects and interests up to date.'})[page]}</p></div></div>
    {error&&<div className="error">{error}</div>}
    <div className="panel workspace">
      <div className="paneltitle"><Icon size={21}/><h2>{page==='My Profile'?'Student details':'Assessment workspace'}</h2></div>
      {page==='Resume Analyzer'?<form onSubmit={submitResume}><label>Resume file · PDF or DOCX, up to 5 MB<input type="file" name="file" accept=".pdf,.docx" required/></label><label>Job description (optional)<textarea name="job_description" rows="5" placeholder="Paste a job description to compare skills"/></label><button className="primary" disabled={busy}><UploadCloud size={17}/> Analyze resume</button></form>:
      page==='My Profile'?<form onSubmit={submitProfile}>{['education','projects','interests','skills'].map(k=><label key={k}>{k[0].toUpperCase()+k.slice(1)}<textarea rows="2" value={profile[k]||''} onChange={e=>setProfile({...profile,[k]:e.target.value})}/></label>)}<button className="primary" disabled={busy}>Save profile</button></form>:
      page==='Mock Interview'?<><div className="formrow">{roleSelect}<label>Question type<select value={category} onChange={e=>{setCategory(e.target.value);setRound(0);setResult(null);}}>{['Technical','Aptitude','HR','Behavioral'].map(c=><option key={c}>{c}</option>)}</select></label></div><div className="question"><small>ROUND {round+1}</small><h3>{question||'Loading question…'}</h3></div><form onSubmit={submitAnswer} key={role+category+round}><label>Your answer<textarea name="answer" rows="5" required/></label><button className="primary" disabled={busy||!question}>Evaluate answer <ArrowRight size={16}/></button></form>{result&&<button className="secondary" onClick={()=>{setRound(round+1);setResult(null);}}>Next round</button>}</>:
      <>{roleSelect}<p className="muted">Uses skills from your latest resume and saved profile. Add skills in My Profile if you have not uploaded a resume.</p><button className="primary" onClick={career} disabled={busy}>Calculate recommendations <ArrowRight size={16}/></button></>}
    </div>
    {result&&<section className="panel workspace result"><div className="paneltitle"><Check size={20}/><h2>Results</h2></div>
      {result.saved&&<p>Profile saved.</p>}
      {result.score!==undefined&&<><div className="resultscore">{result.score}<small> / 100</small></div><p>{result.suggestion||'Resume compatibility estimate'}</p></>}
      {result.skills&&<p><b>Detected skills</b> · {result.skills.join(', ')||'None found'}</p>}
      {result.job_match!=null&&<p>Job description skill match · {result.job_match}%</p>}
      {result.missing_keywords?.length>0&&<p>Missing keywords · {result.missing_keywords.join(', ')}</p>}
      {result.suggestions?.map(s=><p key={s}>• {s}</p>)}
      {result.strengths&&<><p><b>Covered</b> · {result.strengths.join(', ')||'No expected terms found'}</p><p><b>Consider covering</b> · {result.weaknesses.join(', ')||'All expected terms covered'}</p></>}
      {result.recommendations&&(page==='Skill Gap'?[result.selected].filter(Boolean):result.recommendations).map(r=><article className="recommendation" key={r.name}><h3>{r.name} <span className="badge">{r.match}% skill match</span></h3><p>{r.description}</p><p><b>Matched</b> · {r.matched.join(', ')||'None'}</p><p><b>Missing</b> · {r.missing.join(', ')||'None'}</p><p><BookOpen size={15}/> {r.topics.join(' · ')}</p><small>Model confidence {r.model_probability}% · sample-trained guidance</small></article>)}
      {result.recommendations&&<p className="muted">Recommendations are educational guidance and do not guarantee employment.</p>}
    </section>}
  </>;
}

