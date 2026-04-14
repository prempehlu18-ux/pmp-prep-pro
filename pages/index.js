import { useState, useEffect } from "react";

const QUESTION_BANK = [
  { id:1, domain:"People", topic:"Conflict Management", question:"A senior stakeholder and a team member are in constant conflict over technical decisions, causing delays. As the PM, what should you do FIRST?", options:["Escalate to the sponsor","Facilitate a meeting to understand root cause","Remove the team member","Document in risk register"], answer:1, explanation:"PMI prioritizes collaborative conflict resolution. Bring parties together first — escalation is a last resort." },
  { id:2, domain:"People", topic:"Leadership", question:"Your team is highly experienced and self-motivated. Which leadership style is MOST appropriate?", options:["Directive","Coaching","Delegating","Commanding"], answer:2, explanation:"Delegating suits high-skill, high-motivation teams. The PM provides autonomy and trusts the team to self-manage." },
  { id:3, domain:"People", topic:"Team Building", question:"A new project team has just been formed. According to Tuckman's model, which stage are they in?", options:["Storming","Norming","Performing","Forming"], answer:3, explanation:"Forming is the first stage where team members meet and understand the project scope." },
  { id:4, domain:"Process", topic:"Schedule Management", question:"Your project has a CPI of 0.85 and SPI of 0.92. What does this indicate?", options:["Over budget and ahead of schedule","Under budget and behind schedule","Over budget and behind schedule","On budget and ahead of schedule"], answer:2, explanation:"CPI < 1 = over budget. SPI < 1 = behind schedule." },
  { id:5, domain:"Process", topic:"Risk Management", question:"During execution, a previously identified risk occurs. What should the PM consult FIRST?", options:["Issue log","Risk register","Change log","Stakeholder register"], answer:1, explanation:"The risk register contains pre-planned responses. Implement the planned response documented there." },
];

const callClaude = async (prompt) => {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: prompt }] })
  });
  const data = await res.json();
  return data.content?.[0]?.text || "";
};

export default function PMPPrepApp() {
  const [screen, setScreen] = useState("home");
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(230 * 60);
  const [examStarted, setExamStarted] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiExplanation, setAiExplanation] = useState("");
  const [studyPlan, setStudyPlan] = useState("");

  const score = Object.values(answers).filter(a => a.correct).length;
  const total = questions.length;
  const pct = total ? Math.round((score / total) * 100) : 0;

  useEffect(() => {
    if (!examStarted || screen !== "exam") return;
    if (timeLeft <= 0) { setScreen("results"); setExamStarted(false); return; }
    const t = setInterval(() => setTimeLeft(p => p - 1), 1000);
    return () => clearInterval(t);
  }, [examStarted, screen, timeLeft]);

  const fmt = (s) => `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor((s%3600)/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  const startExam = () => {
    setQuestions([...QUESTION_BANK]);
    setCurrent(0); setSelected(null); setAnswers({});
    setTimeLeft(230*60); setExamStarted(true); setScreen("exam");
  };

  const handleAnswer = (idx) => {
    if (answers[current] !== undefined) return;
    setSelected(idx);
    setAnswers(prev => ({...prev, [current]: { chosen: idx, correct: idx === questions[current].answer }}));
  };

  const getAIExplanation = async () => {
    setAiLoading(true); setAiExplanation("");
    const q = questions[current];
    const text = await callClaude(`You are a PMP exam coach. Student answered: "${q.question}" with "${q.options[answers[current]?.chosen]}" but correct is "${q.options[q.answer]}". Give a 3-sentence explanation referencing PMI PMBOK. Be direct.`);
    setAiExplanation(text); setAiLoading(false);
  };

  const getStudyPlan = async () => {
    setAiLoading(true); setStudyPlan(""); setScreen("study-plan");
    const text = await callClaude(`You are a PMP exam coach. Student scored ${pct}%. Create a focused 2-week study plan. Be specific and use plain text.`);
    setStudyPlan(text); setAiLoading(false);
  };

  const q = questions[current];
  const answered = answers[current];

  const C = { bg:"#0a0a0f", gold:"#c9a84c", text:"#e8e4d9", muted:"#6a6560", border:"#1e1e2e", green:"#4caf76", red:"#e05252", blue:"#4a9eff" };
  const btn = (v="primary") => ({ background:v==="primary"?C.gold:"transparent", color:v==="primary"?"#0a0a0f":C.gold, border:`1px solid ${C.gold}`, padding:"13px 32px", fontSize:"14px", fontFamily:"Georgia,serif", cursor:"pointer", letterSpacing:"1px" });
  const optStyle = (idx) => {
    const base = { display:"block", width:"100%", textAlign:"left", padding:"15px 20px", marginBottom:"10px", background:"transparent", border:`1px solid ${C.border}`, color:"#c8c4d8", fontSize:"15px", fontFamily:"Georgia,serif", cursor:"pointer" };
    if (!answered) return selected===idx ? {...base, borderColor:C.gold, background:"#c9a84c11"} : base;
    if (idx===q.answer) return {...base, borderColor:C.green, color:C.green, background:"#4caf7611"};
    if (idx===answered.chosen && !answered.correct) return {...base, borderColor:C.red, color:C.red, background:"#e0525211"};
    return base;
  };

  const Nav = () => (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 32px",borderBottom:`1px solid ${C.border}`,background:C.bg,position:"sticky",top:0,zIndex:100}}>
      <div style={{fontSize:"18px",fontWeight:"bold",color:C.gold,letterSpacing:"2px",cursor:"pointer"}} onClick={()=>setScreen("home")}>PMP PREP PRO</div>
      {screen==="exam" && <div style={{color:timeLeft<600?C.red:C.gold,fontFamily:"monospace",fontSize:"17px"}}>⏱ {fmt(timeLeft)}</div>}
      {screen==="exam" && <button style={{...btn("ghost"),padding:"7px 16px",fontSize:"12px"}} onClick={()=>{setScreen("results");setExamStarted(false);}}>End Exam</button>}
    </div>
  );

  if (screen==="home") return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <Nav/>
      <div style={{maxWidth:"860px",margin:"0 auto",padding:"72px 32px",textAlign:"center"}}>
        <div style={{fontSize:"11px",color:C.gold,letterSpacing:"4px",marginBottom:"20px"}}>AI-POWERED · PMP EXAM PREP</div>
        <h1 style={{fontSize:"52px",fontWeight:"normal",lineHeight:1.15,marginBottom:"20px"}}>Pass your PMP exam<br/><span style={{color:C.gold,fontStyle:"italic"}}>on the first attempt.</span></h1>
        <p style={{fontSize:"17px",color:C.muted,lineHeight:1.8,maxWidth:"540px",margin:"0 auto 44px"}}>Timed mock exams, AI coaching, personalized study plans. Built for serious PMP candidates.</p>
        <div style={{display:"flex",gap:"14px",justifyContent:"center",flexWrap:"wrap",marginBottom:"60px"}}>
          <button style={btn("primary")} onClick={startExam}>Start Mock Exam →</button>
          <a href="https://buy.stripe.com/7sY6oHej18Kp50s7c2b7y00" target="_blank" style={{display:"inline-block",padding:"14px 32px",background:C.gold,color:"#000",fontFamily:"Georgia,serif",fontSize:"15px",letterSpacing:"1px",textDecoration:"none",marginTop:"8px"}}>Get Full Access — $19.99</a>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:"1px",background:C.border,border:`1px solid ${C.border}`}}>
          {[["⏱","Mock Exams","Timed questions across all 3 ECO domains"],["🤖","AI Coaching","Explanations for every wrong answer"],["📊","Weak Areas","AI identifies your gaps"],["📅","Study Plans","2-week adaptive plans"]].map(([icon,title,desc])=>(
            <div key={title} style={{background:C.bg,padding:"26px 20px",textAlign:"left"}}>
              <div style={{fontSize:"22px",marginBottom:"10px"}}>{icon}</div>
              <div style={{fontSize:"11px",color:C.gold,letterSpacing:"2px",marginBottom:"7px"}}>{title}</div>
              <div style={{fontSize:"12px",color:C.muted,lineHeight:1.6}}>{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (screen==="exam" && q) return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <Nav/>
      <div style={{height:"3px",background:C.border}}><div style={{height:"100%",background:C.gold,width:`${((current+1)/total)*100}%`,transition:"width 0.3s"}}/></div>
      <div style={{maxWidth:"740px",margin:"0 auto",padding:"36px 24px"}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:"24px",fontSize:"13px",color:C.muted}}>
          <span>Question {current+1} of {total}</span>
          <span>{Object.keys(answers).length} answered</span>
        </div>
        <div style={{display:"inline-block",background:"#c9a84c22",border:"1px solid #c9a84c44",color:C.gold,padding:"3px 12px",fontSize:"11px",letterSpacing:"2px",marginBottom:"16px"}}>{q.domain} · {q.topic}</div>
        <p style={{fontSize:"18px",lineHeight:1.8,marginBottom:"26px"}}>{q.question}</p>
        <div>{q.options.map((opt,i)=>(
          <button key={i} style={optStyle(i)} onClick={()=>handleAnswer(i)}>
            <span style={{color:"#44445a",marginRight:"10px"}}>{String.fromCharCode(65+i)}.</span>{opt}
          </button>
        ))}</div>
        {answered && (
          <div style={{background:"#0a0f1e",border:"1px solid #1e3060",padding:"20px",marginTop:"18px"}}>
            <div style={{color:C.blue,fontSize:"11px",letterSpacing:"2px",marginBottom:"10px"}}>💡 EXPLANATION</div>
            <p style={{color:"#8ab0e0",lineHeight:1.7,fontSize:"14px",marginBottom:"14px"}}>{q.explanation}</p>
            {!aiExplanation && <button style={{...btn("ghost"),fontSize:"12px",padding:"8px 16px",borderColor:C.blue,color:C.blue}} onClick={getAIExplanation} disabled={aiLoading}>{aiLoading?"Generating...":"Get deeper AI explanation →"}</button>}
            {aiExplanation && <div style={{marginTop:"12px",padding:"14px",background:"#050a14",borderLeft:`3px solid ${C.blue}`,color:"#c8d8f0",lineHeight:1.8,fontSize:"14px"}}>{aiExplanation}</div>}
          </div>
        )}
        <div style={{display:"flex",justifyContent:"space-between",marginTop:"28px"}}>
          <button style={{...btn("ghost"),fontSize:"13px",padding:"10px 20px"}} disabled={current===0} onClick={()=>{setCurrent(c=>c-1);setSelected(null);setAiExplanation("");}}>← Prev</button>
          {current<total-1
            ?<button style={{...btn("primary"),fontSize:"13px",padding:"10px 22px"}} onClick={()=>{setCurrent(c=>c+1);setSelected(null);setAiExplanation("");}}>Next →</button>
            :<button style={{...btn("primary"),fontSize:"13px",padding:"10px 22px"}} onClick={()=>{setScreen("results");setExamStarted(false);}}>Finish Exam</button>}
        </div>
      </div>
    </div>
  );

  if (screen==="results") return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <Nav/>
      <div style={{maxWidth:"700px",margin:"0 auto",padding:"56px 24px",textAlign:"center"}}>
        <div style={{fontSize:"11px",color:C.muted,letterSpacing:"3px",marginBottom:"16px"}}>EXAM COMPLETE</div>
        <div style={{fontSize:"88px",color:C.gold,fontWeight:"normal",lineHeight:1}}>{pct}%</div>
        <div style={{fontSize:"16px",color:C.muted,margin:"12px 0 8px"}}>{score} of {total} correct</div>
        <div style={{fontSize:"13px",color:pct>=70?C.green:C.red,marginBottom:"40px"}}>{pct>=70?"✦ PASSING SCORE":"⚠ BELOW 70% — Keep studying!"}</div>
        <div style={{display:"flex",gap:"14px",justifyContent:"center",flexWrap:"wrap"}}>
          <button style={btn("primary")} onClick={getStudyPlan} disabled={aiLoading}>{aiLoading?"Generating...":"Generate AI Study Plan"}</button>
          <button style={btn("ghost")} onClick={startExam}>Retake Exam</button>
        </div>
      </div>
    </div>
  );

  if (screen==="study-plan") return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"Georgia,serif"}}>
      <Nav/>
      <div style={{maxWidth:"740px",margin:"0 auto",padding:"44px 24px"}}>
        <div style={{fontSize:"11px",color:C.gold,letterSpacing:"3px",marginBottom:"10px"}}>AI-GENERATED</div>
        <h2 style={{fontSize:"24px",fontWeight:"normal",marginBottom:"28px"}}>Your Personalized Study Plan</h2>
        {aiLoading?<div style={{color:C.blue,textAlign:"center",padding:"60px"}}>✦ AI is crafting your plan...</div>
          :<div style={{background:"#0f0f1a",border:`1px solid ${C.border}`,padding:"28px",whiteSpace:"pre-wrap",lineHeight:1.9,fontSize:"14px",color:"#c8c4d8"}}>{studyPlan}</div>}
        <div style={{marginTop:"24px"}}><button style={btn("primary")} onClick={startExam}>Practice Again</button></div>
      </div>
    </div>
  );

  return null;
}