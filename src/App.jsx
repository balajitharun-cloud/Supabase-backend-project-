import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BriefcaseBusiness,
  Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardList,
  Clock3, Command, FolderKanban, LayoutDashboard, LogOut, Menu,
  MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles,
  Trash2, UserRound, X
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

const initials = (name = "You") => name.split(" ").map(x => x[0]).slice(0, 2).join("").toUpperCase();
const dateLabel = (date) => date ? new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "No due date";

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password, options: { data: { full_name: name } }
        });
        if (error) throw error;
        setMessage("Account created. Check your email if confirmation is enabled.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  }

  async function reset() {
    if (!email) return setMessage("Enter your email address first.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    setMessage(error ? error.message : "Password reset email sent.");
  }

  return <main className="auth-shell">
    <div className="auth-brand"><div className="brand-mark"><Command size={21}/></div><span>orbit<span className="brand-dot">.</span></span></div>
    <section className="auth-card">
      <div className="eyebrow"><Sparkles size={14}/> YOUR WORKSPACE, IN FOCUS</div>
      <h1>{mode === "login" ? "Welcome back." : "Create your space."}</h1>
      <p className="muted">Plan projects, keep tasks moving, and make room for great work.</p>
      <form onSubmit={submit} className="auth-form">
        {mode === "signup" && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Alex Morgan" required /></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required /></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>
        <button className="btn btn-primary full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      {message && <div className="notice">{message}</div>}
      {mode === "login" && <button className="text-button forgot" onClick={reset}>Forgot password?</button>}
      <div className="auth-switch">{mode === "login" ? "New to Orbit?" : "Already have an account?"}
        <button className="text-button" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("");}}>{mode==="login"?"Create an account":"Sign in"}</button>
      </div>
    </section>
    <p className="auth-foot"><ShieldCheck size={14}/> Secure sign-in powered by Supabase Auth</p>
  </main>;
}

function SetupScreen() {
  return <main className="setup-shell">
    <div className="auth-brand"><div className="brand-mark"><Command size={21}/></div><span>orbit<span className="brand-dot">.</span></span></div>
    <section className="setup-card">
      <div className="setup-icon"><Settings size={25}/></div>
      <h1>Connect your Supabase project</h1>
      <p className="muted">The frontend is ready. Add your project URL and publishable key to connect authentication and database features.</p>
      <ol>
        <li>Rename <code>.env.example</code> to <code>.env.local</code>.</li>
        <li>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</li>
        <li>Run <code>npm install</code>, then <code>npm run dev</code>.</li>
      </ol>
      <div className="notice"><ShieldCheck size={16}/> Use only the Supabase publishable key in browser code. Never expose a service-role or secret key.</div>
    </section>
  </main>;
}

function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedProject, setSelectedProject] = useState("all");
  const [page, setPage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(({data}) => { setSession(data.session); setAuthLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (session?.user) loadWorkspace(); }, [session?.user?.id]);

  async function loadWorkspace() {
    const user = session?.user;
    if (!user) return;
    const [p, t, me] = await Promise.all([
      supabase.from("projects").select("*").order("created_at", {ascending:false}),
      supabase.from("tasks").select("*").order("created_at", {ascending:false}),
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
    ]);
    if (p.error || t.error) setToast(p.error?.message || t.error?.message);
    else { setProjects(p.data || []); setTasks(t.data || []); }
    setProfile(me.data || null);
  }

  async function notify(message) { setToast(message); window.setTimeout(()=>setToast(""), 3200); }
  async function createProject(e) {
    e.preventDefault(); setBusy(true);
    const form = new FormData(e.currentTarget);
    const {data,error} = await supabase.from("projects").insert({
      user_id: session.user.id, title: form.get("title"), description: form.get("description")
    }).select().single();
    setBusy(false);
    if (error) return notify(error.message);
    setProjects(old=>[data,...old]); setShowProjectModal(false); notify("Project created.");
  }
  async function createTask(e) {
    e.preventDefault(); setBusy(true);
    const form = new FormData(e.currentTarget);
    const projectId = form.get("project_id");
    const {data,error} = await supabase.from("tasks").insert({
      user_id: session.user.id, project_id: projectId, title: form.get("title"),
      description: form.get("description"), due_date: form.get("due_date") || null
    }).select().single();
    setBusy(false);
    if (error) return notify(error.message);
    setTasks(old=>[data,...old]); setShowTaskModal(false); notify("Task added.");
  }
  async function updateTask(task, patch) {
    const {data,error} = await supabase.from("tasks").update(patch).eq("id",task.id).select().single();
    if (error) return notify(error.message);
    setTasks(old=>old.map(t=>t.id===task.id?data:t)); notify("Task updated.");
  }
  async function removeProject(project) {
    if (!confirm(`Delete "${project.title}" and its tasks?`)) return;
    const {error} = await supabase.from("projects").delete().eq("id",project.id);
    if (error) return notify(error.message);
    setProjects(old=>old.filter(p=>p.id!==project.id));
    setTasks(old=>old.filter(t=>t.project_id!==project.id));
    if (selectedProject===project.id) setSelectedProject("all");
    notify("Project deleted.");
  }
  async function removeTask(task) {
    const {error} = await supabase.from("tasks").delete().eq("id",task.id);
    if (error) return notify(error.message);
    setTasks(old=>old.filter(t=>t.id!==task.id)); notify("Task deleted.");
  }
  async function logout() { const {error}=await supabase.auth.signOut(); if(error) notify(error.message); }

  const activeTasks = tasks.filter(t=>t.status!=="completed");
  const completedTasks = tasks.filter(t=>t.status==="completed");
  const filteredTasks = useMemo(()=>tasks.filter(t=>
    (selectedProject==="all" || t.project_id===selectedProject) &&
    (t.title.toLowerCase().includes(search.toLowerCase()))
  ),[tasks,selectedProject,search]);
  const projectName = (id)=>projects.find(p=>p.id===id)?.title || "Unknown project";

  if (!isSupabaseConfigured) return <SetupScreen/>;
  if (authLoading) return <div className="loading-screen"><div className="spinner"/>Loading your workspace…</div>;
  if (!session) return <AuthScreen/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"open":""}`}>
      <div className="sidebar-brand"><div className="brand-mark"><Command size={20}/></div><span>orbit<span className="brand-dot">.</span></span><button className="icon-btn mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace-switch"><div className="workspace-avatar">O</div><div><b>Orbit Studio</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        {[["Overview",LayoutDashboard],["Projects",FolderKanban],["All tasks",ClipboardList]].map(([label,Icon])=>
          <button key={label} className={`nav-item ${page===label?"active":""}`} onClick={()=>{setPage(label);setMobileNav(false);}}>
            <Icon size={17}/><span>{label}</span>{label==="All tasks"&&<span className="nav-count">{activeTasks.length}</span>}
          </button>)}
      </nav>
      <div className="nav-label projects-label">YOUR PROJECTS <button className="tiny-add" onClick={()=>setShowProjectModal(true)}><Plus size={14}/></button></div>
      <nav className="project-nav">
        {projects.slice(0,7).map((p,i)=><button key={p.id} className={`nav-item project-nav-item ${selectedProject===p.id?"active":""}`} onClick={()=>{setSelectedProject(p.id);setPage("Projects");setMobileNav(false);}}><span className={`project-dot dot-${i%5}`}/><span className="truncate">{p.title}</span></button>)}
        {!projects.length&&<p className="empty-side">Your projects will show here.</p>}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-item"><CircleHelp size={17}/><span>Help center</span></button>
        <div className="user-card"><div className="user-avatar">{initials(profile?.full_name || session.user.email)}</div><div className="user-meta"><b>{profile?.full_name || "Your account"}</b><small>{session.user.email}</small></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={16}/></button></div>
      </div>
    </aside>

    {mobileNav&&<button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left"><button className="icon-btn mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div></div>
        <div className="topbar-actions">
          <div className="search-box"><Search size={16}/><input placeholder="Search tasks…" value={search} onChange={e=>setSearch(e.target.value)}/><kbd>⌘ K</kbd></div>
          <button className="icon-btn notification-btn" title="Notifications"><Bell size={18}/><i/></button>
          <div className="top-avatar">{initials(profile?.full_name || session.user.email)}</div>
        </div>
      </header>

      <div className="content">
        <div className="welcome-row">
          <div><div className="eyebrow"><Sparkles size={13}/> YOUR PERSONAL WORKSPACE</div><h1>{page==="Overview"?"Good things are in motion.":page}</h1><p className="muted">{page==="Overview"?"Here’s a snapshot of what’s happening across your projects.":"Keep your work organized and moving forward."}</p></div>
          <button className="btn btn-primary" onClick={()=>page==="Projects"?setShowProjectModal(true):setShowTaskModal(true)}><Plus size={17}/>{page==="Projects"?"New project":"Add a task"}</button>
        </div>

        {page==="Overview" && <>
          <section className="stats-grid">
            <StatCard label="Total projects" value={projects.length} note="In your workspace" icon={BriefcaseBusiness} tone="violet" />
            <StatCard label="Active tasks" value={activeTasks.length} note="Ready to make progress" icon={Activity} tone="blue" trend="up"/>
            <StatCard label="Completed" value={completedTasks.length} note="Tasks across all projects" icon={CheckCircle2} tone="green" trend="up"/>
            <StatCard label="Completion rate" value={tasks.length?`${Math.round(completedTasks.length/tasks.length*100)}%`:"0%"} note="Of all your tasks" icon={ArrowUpRight} tone="orange"/>
          </section>
          <div className="dashboard-grid">
            <section className="panel task-panel">
              <div className="panel-heading"><div><h2>Recent tasks</h2><p>Your latest work, all in one place.</p></div><button className="link-button" onClick={()=>setPage("All tasks")}>View all <ArrowUpRight size={14}/></button></div>
              <TaskList tasks={tasks.slice(0,5)} projectName={projectName} onToggle={updateTask} onDelete={removeTask}/>
            </section>
            <section className="panel projects-panel">
              <div className="panel-heading"><div><h2>Projects</h2><p>A little progress adds up.</p></div><button className="icon-btn" onClick={()=>setPage("Projects")}><MoreHorizontal size={18}/></button></div>
              {projects.slice(0,4).map(p=><ProjectRow key={p.id} project={p} tasks={tasks.filter(t=>t.project_id===p.id)} onClick={()=>{setSelectedProject(p.id);setPage("Projects");}}/> )}
              {!projects.length&&<EmptyState title="No projects yet" text="Create a project to give your tasks a home." action="Create project" onClick={()=>setShowProjectModal(true)}/>}
            </section>
          </div>
          <section className="focus-banner"><div className="focus-icon"><Sparkles size={20}/></div><div><b>Small steps. Meaningful momentum.</b><p>Pick one task and give it your focus today.</p></div><button className="btn btn-light" onClick={()=>setShowTaskModal(true)}>Plan a task <ArrowUpRight size={15}/></button></section>
        </>}

        {page==="Projects"&&<section className="panel full-panel">
          <div className="panel-heading"><div><h2>{selectedProject==="all"?"All projects":projectName(selectedProject)}</h2><p>{projects.length} project{projects.length===1?"":"s"} in your workspace</p></div>{selectedProject!=="all"&&<button className="link-button" onClick={()=>setSelectedProject("all")}>Clear filter <X size={14}/></button>}</div>
          <div className="project-grid">{projects.filter(p=>selectedProject==="all"||p.id===selectedProject).map(p=><ProjectCard key={p.id} project={p} tasks={tasks.filter(t=>t.project_id===p.id)} onOpen={()=>{setSelectedProject(p.id);setPage("All tasks");}} onDelete={()=>removeProject(p)}/> )}</div>
          {!projects.length&&<EmptyState title="Your first project starts here" text="Create a project, then add tasks to track progress." action="Create project" onClick={()=>setShowProjectModal(true)}/>}
        </section>}

        {page==="All tasks"&&<section className="panel full-panel">
          <div className="panel-heading"><div><h2>All tasks</h2><p>Everything you need to move forward.</p></div><select className="filter-select" value={selectedProject} onChange={e=>setSelectedProject(e.target.value)}><option value="all">All projects</option>{projects.map(p=><option value={p.id} key={p.id}>{p.title}</option>)}</select></div>
          <TaskList tasks={filteredTasks} projectName={projectName} onToggle={updateTask} onDelete={removeTask} showProject/>
          {!filteredTasks.length&&<EmptyState title="Nothing on your list" text="Add a task or change your search to find work." action="Add a task" onClick={()=>setShowTaskModal(true)}/>}
        </section>}
      </div>
      <footer className="footer"><span>Made for focused work.</span><span><ShieldCheck size={13}/> Secured by Supabase</span></footer>
    </main>

    {showProjectModal&&<Modal title="Create a project" subtitle="Give your next big idea a place to grow." onClose={()=>setShowProjectModal(false)}><form onSubmit={createProject} className="modal-form"><label>Project name<input name="title" placeholder="e.g. Website redesign" required maxLength={100}/></label><label>Description <span className="optional">Optional</span><textarea name="description" rows="3" placeholder="What are you working on?"/></label><div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={()=>setShowProjectModal(false)}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy?"Creating…":"Create project"}</button></div></form></Modal>}
    {showTaskModal&&<Modal title="Add a task" subtitle="Turn a plan into a next step." onClose={()=>setShowTaskModal(false)}><form onSubmit={createTask} className="modal-form"><label>Task name<input name="title" placeholder="What needs to get done?" required maxLength={150}/></label><label>Project<select name="project_id" required defaultValue={selectedProject!=="all"?selectedProject:projects[0]?.id}><option value="" disabled>Select a project</option>{projects.map(p=><option value={p.id} key={p.id}>{p.title}</option>)}</select></label><label>Description <span className="optional">Optional</span><textarea name="description" rows="3" placeholder="Add a little context…"/></label><label>Due date <span className="optional">Optional</span><input name="due_date" type="date"/></label><div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={()=>setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" disabled={busy||!projects.length}>{busy?"Adding…":"Add task"}</button></div>{!projects.length&&<p className="form-hint">Create a project before adding tasks.</p>}</form></Modal>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function StatCard({label,value,note,icon:Icon,tone,trend}) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={18}/></div></div><div className="stat-value">{value}</div><div className="stat-note">{trend&&<ArrowUpRight size={13}/>} {note}</div></div>;
}
function TaskList({tasks,projectName,onToggle,onDelete,showProject=false}) {
  return <div className="task-list">{tasks.map(task=><div className="task-row" key={task.id}>
    <button className={`task-check ${task.status==="completed"?"checked":""}`} onClick={()=>onToggle(task,{status:task.status==="completed"?"pending":"completed"})} aria-label="Toggle task"><Check size={13}/></button>
    <div className="task-info"><b className={task.status==="completed"?"done":""}>{task.title}</b><span>{showProject?projectName(task.project_id):projectName(task.project_id)} · Due {dateLabel(task.due_date)}</span></div>
    <span className={`status-pill ${task.status}`}>{task.status.replace("_"," ")}</span>
    <button className="icon-btn row-delete" onClick={()=>onDelete(task)} title="Delete task"><Trash2 size={15}/></button>
  </div>)}</div>;
}
function ProjectRow({project,tasks,onClick}) {
  const complete=tasks.filter(t=>t.status==="completed").length, pct=tasks.length?Math.round(complete/tasks.length*100):0;
  return <button className="project-row" onClick={onClick}><div className="project-row-top"><span className="project-symbol"><FolderKanban size={16}/></span><div className="project-row-title"><b>{project.title}</b><small>{tasks.length} tasks</small></div><span className="percent">{pct}%</span></div><div className="progress"><i style={{width:`${pct}%`}}/></div></button>;
}
function ProjectCard({project,tasks,onOpen,onDelete}) {
  const done=tasks.filter(t=>t.status==="completed").length,pct=tasks.length?Math.round(done/tasks.length*100):0;
  return <article className="project-card"><div className="project-card-head"><span className="project-symbol"><FolderKanban size={17}/></span><button className="icon-btn" onClick={onDelete} title="Delete project"><Trash2 size={15}/></button></div><h3>{project.title}</h3><p>{project.description||"A space for your next great idea."}</p><div className="project-card-meta"><span>{tasks.length} tasks</span><b>{pct}% complete</b></div><div className="progress"><i style={{width:`${pct}%`}}/></div><button className="project-open" onClick={onOpen}>View tasks <ArrowUpRight size={14}/></button></article>;
}
function EmptyState({title,text,action,onClick}) {
  return <div className="empty-state"><div className="empty-icon"><ClipboardList size={22}/></div><h3>{title}</h3><p>{text}</p>{action&&<button className="btn btn-secondary" onClick={onClick}><Plus size={15}/>{action}</button>}</div>;
}
function Modal({title,subtitle,onClose,children}) {
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="modal"><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-btn" onClick={onClose}><X size={19}/></button></div>{children}</section></div>;
}

export default App;