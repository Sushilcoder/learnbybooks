import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import { upload as uploadToBlob } from "@vercel/blob/client";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { api, dashboardPath, loginPath, type Role, type User } from "./api";

type CatalogVideo = {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string | null;
  duration_seconds: number;
  subject: string;
  class_level: number;
  board: string;
};

const roles: Role[] = ["student", "school", "teacher", "admin"];

function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link className={`brand ${small ? "brand-small" : ""}`} to="/">
      <span className="brand-mark"><BookOpen size={small ? 19 : 21} strokeWidth={2.2} /></span>
      <span>learn<span className="brand-purple">beyond</span><strong>books</strong></span>
    </Link>
  );
}

function HomePage() {
  const [catalog, setCatalog] = useState<{ videos: CatalogVideo[] }>({ videos: [] });
  const [menuOpen, setMenuOpen] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    api<{ videos: CatalogVideo[] }>("/public/catalog")
      .then(setCatalog)
      .catch(() => setLoadError("Video previews are temporarily unavailable."));
  }, []);

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Logo />
          <button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <nav className={menuOpen ? "main-nav nav-open" : "main-nav"}>
            <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#schools" onClick={() => setMenuOpen(false)}>For schools</a>
            <a href="#students" onClick={() => setMenuOpen(false)}>For students</a>
            <Link to="/videos" onClick={() => setMenuOpen(false)}>Explore videos</Link>
            <Link to="/about" onClick={() => setMenuOpen(false)}>About</Link>
            <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
            <div className="nav-logins">
              <Link className="nav-login" to="/login/school">School login</Link>
              <Link className="nav-login" to="/login/student">Student login</Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> LEARNING THAT GOES FURTHER</div>
            <h1>Transforming education through <span>visual learning.</span></h1>
            <p className="hero-description">
              Curriculum-based videos, thoughtfully designed lessons and assessments that make learning click for every student.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#schools">Partner with us <ArrowRight size={17} /></a>
              <a className="button button-quiet" href="#videos"><span className="play-circle"><Play size={13} fill="currentColor" /></span> Explore learning</a>
            </div>
            <div className="hero-trust">
              <div className="avatar-stack"><span>R</span><span>A</span><span>S</span><span>+</span></div>
              <span>Helping curious minds grow, every day</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="art-glow" />
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-book book-back"><span>LEARN</span><i /></div>
            <div className="hero-book book-front">
              <div className="book-head"><span className="tiny-sun" /><span className="book-lines"><i /><i /></span></div>
              <div className="book-illustration">
                <div className="hill hill-one" /><div className="hill hill-two" />
                <span className="tree tree-one" /><span className="tree tree-two" />
                <span className="student-figure"><i /></span>
              </div>
              <div className="book-footer"><strong>Every lesson,</strong><br />a new discovery.</div>
            </div>
            <div className="floating-note note-top"><span className="note-icon"><Sparkles size={16} /></span><span><b>Learning made visual</b><small>See the ideas come alive</small></span></div>
            <div className="floating-note note-bottom"><span className="note-icon note-icon-green"><Check size={16} /></span><span><b>Progress that adds up</b><small>Little wins, every day</small></span></div>
            <span className="art-sparkle sparkle-one">✦</span><span className="art-sparkle sparkle-two">✦</span>
          </div>
        </section>

        <section className="trust-strip">
          <span>BUILT FOR BRIGHTER CLASSROOMS</span>
          <div><GraduationCap size={19} /> Curriculum aligned</div>
          <div><ShieldCheck size={18} /> School focused</div>
          <div><Sparkles size={18} /> Made for curiosity</div>
        </section>

        <section className="section section-centered feature-section">
          <div className="section-kicker">A BETTER WAY TO LEARN</div>
          <h2>Beyond the page.<br /><span>Into understanding.</span></h2>
          <p className="section-intro">Bring lessons to life with the right mix of visual storytelling, structured content and meaningful practice.</p>
          <div className="feature-grid">
            <FeatureCard icon={<Video />} number="01" title="Video lessons" text="Clear, engaging explanations help make complex ideas feel simple." />
            <FeatureCard icon={<BookOpen />} number="02" title="Curriculum aligned" text="Explore learning built around boards, classes and subjects." />
            <FeatureCard icon={<CircleHelp />} number="03" title="Practice & assess" text="Check understanding with focused tests and assessments." />
            <FeatureCard icon={<ArrowUpRight />} number="04" title="Progress that matters" text="Celebrate growth and see where the next step can happen." />
          </div>
        </section>

        <section className="solutions-section" id="schools">
          <div className="section-kicker">ONE PLATFORM, MORE POSSIBILITY</div>
          <h2>Learning that works<br /><span>for everyone.</span></h2>
          <div className="solution-grid">
            <article className="solution-card school-card">
              <div className="solution-icon"><GraduationCap size={23} /></div>
              <div className="solution-label">FOR SCHOOLS</div>
              <h3>Give every classroom<br />room to grow.</h3>
              <p>Bring quality digital lessons and student insights together in one place, built around the needs of your school.</p>
              <ul><li><Check /> Lessons across subjects</li><li><Check /> School-wide student insights</li><li><Check /> Resources for teachers</li></ul>
              <Link to="/register/school" className="button button-dark">Explore school solutions <ArrowRight size={16} /></Link>
              <div className="solution-art school-art"><div className="school-building"><i /><i /><i /><span /></div></div>
            </article>
            <article className="solution-card student-card" id="students">
              <div className="solution-icon"><BookOpen size={22} /></div>
              <div className="solution-label">FOR STUDENTS</div>
              <h3>Make your next<br />big discovery.</h3>
              <p>Follow your curiosity with friendly video lessons, chapter-by-chapter learning and practice that builds confidence.</p>
              <ul><li><Check /> Learn at your own pace</li><li><Check /> Explore your class subjects</li><li><Check /> Track your progress</li></ul>
              <Link to="/register/student" className="button button-light">Start learning <ArrowRight size={16} /></Link>
              <div className="solution-art student-art"><div className="planet"><span /><i /></div><div className="small-star">✦</div></div>
            </article>
          </div>
        </section>

        <section className="section video-section" id="videos">
          <div className="video-heading">
            <div><div className="section-kicker">A SNEAK PEEK</div><h2>Curiosity starts<br /><span>with one lesson.</span></h2></div>
            <Link to="/videos" className="text-link">Explore the library <ArrowRight size={16} /></Link>
          </div>
          {loadError && <p className="muted">{loadError}</p>}
          {catalog.videos.length ? (
            <div className="video-grid">
              {catalog.videos.slice(0, 3).map((video, index) => (
                <article className="preview-card" key={video.id}>
                  <div className={`preview-image preview-${index}`} style={video.thumbnail_url ? { backgroundImage: `url("${video.thumbnail_url}")` } : undefined}>
                    <span className="preview-play"><Play size={15} fill="currentColor" /></span>
                    <span className="preview-tag">CLASS {video.class_level}</span>
                    <span className="preview-time">{formatDuration(video.duration_seconds)}</span>
                  </div>
                  <div className="preview-meta"><span>{video.subject}</span><span>{video.board}</span></div>
                  <h3>{video.title}</h3>
                  <p>{video.description || "A new lesson is ready to explore."}</p>
                </article>
              ))}
            </div>
          ) : !loadError ? (
            <div className="empty-preview"><div className="empty-icon"><Video size={21} /></div><strong>New lessons are on the way</strong><span>Our learning library will appear here as lessons are published.</span></div>
          ) : null}
        </section>

        <section className="steps-section">
          <div className="steps-copy"><div className="section-kicker">SIMPLE TO GET STARTED</div><h2>Three steps to<br /><span>learning that sticks.</span></h2><p>From first hello to a fresh perspective, getting started is easy.</p></div>
          <div className="steps-list">
            <Step number="01" title="Choose your access" text="Register as a school or sign up as an individual student." />
            <Step number="02" title="Find your next lesson" text="Explore your curriculum, subjects and video lessons." />
            <Step number="03" title="Practice and progress" text="Take an assessment, celebrate your wins and keep going." />
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div><div className="section-kicker">LET'S TALK ABOUT LEARNING</div><h2>Have a school in mind?<br /><span>We'd love to hear.</span></h2><p>Tell us what your learners need. Our team will help you find the right way forward.</p></div>
          <EnquiryForm />
        </section>
      </main>
      <footer className="site-footer">
        <Logo small />
        <span>Making learning more meaningful, one lesson at a time.</span>
        <div><a href="#schools">For schools</a><a href="#students">For students</a><Link to="/videos">Explore videos</Link><Link to="/about">About</Link><Link to="/login/admin">Admin access</Link></div>
        <small>© {new Date().getFullYear()} Learn Beyond Books</small>
      </footer>
    </div>
  );
}

function ExploreVideosPage() {
  const [catalog, setCatalog] = useState<{ boards: Array<{ id: number; name: string }>; subjects: Array<{ id: number; name: string; class_level: number; board: string }>; videos: CatalogVideo[] }>({ boards: [], subjects: [], videos: [] });
  const [search, setSearch] = useState("");
  const [board, setBoard] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    api<typeof catalog>("/public/catalog").then(setCatalog).catch((e) => setError(e.message));
  }, []);
  const subjects = catalog.subjects.filter((item) =>
    (!board || item.board === board) && (!classLevel || item.class_level === Number(classLevel)),
  );
  const videos = catalog.videos.filter((item) =>
    (!board || item.board === board)
    && (!classLevel || item.class_level === Number(classLevel))
    && (!subject || item.subject === subject)
    && `${item.title} ${item.description} ${item.subject} ${item.board}`.toLowerCase().includes(search.toLowerCase()),
  );
  return <div className="site-shell">
    <CompactPublicHeader />
    <main className="explore-page">
      <div className="section-kicker">A LIBRARY FOR CURIOUS MINDS</div><h1>Explore video lessons.</h1><p className="explore-intro">Browse the curriculum, find a topic that interests you and preview the learning available across our community.</p>
      <div className="explore-controls">
        <label className="explore-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search lessons, subjects or topics" /></label>
        <select value={board} onChange={(e) => { setBoard(e.target.value); setSubject(""); }} aria-label="Filter by educational board"><option value="">All boards</option>{catalog.boards.map((item) => <option value={item.name} key={item.id}>{item.name}</option>)}</select>
        <select value={classLevel} onChange={(e) => { setClassLevel(e.target.value); setSubject(""); }} aria-label="Filter by class"><option value="">All classes</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>Class {i + 1}</option>)}</select>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Filter by subject"><option value="">All subjects</option>{Array.from(new Set(subjects.map((item) => item.name))).map((name) => <option value={name} key={name}>{name}</option>)}</select>
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      {videos.length ? <><div className="explore-results-count">{videos.length} lesson{videos.length === 1 ? "" : "s"} to explore</div><div className="video-grid explore-grid">{videos.map((video, index) => <article className="preview-card" key={video.id}><div className={`preview-image preview-${index % 3}`} style={video.thumbnail_url ? { backgroundImage: `url("${video.thumbnail_url}")` } : undefined}><span className="preview-play"><Play size={15} fill="currentColor" /></span><span className="preview-tag">CLASS {video.class_level}</span><span className="preview-time">{formatDuration(video.duration_seconds)}</span></div><div className="preview-meta"><span>{video.subject}</span><span>{video.board}</span></div><h3>{video.title}</h3><p>{video.description || `${video.subject} · Class ${video.class_level}`}</p></article>)}</div></> : !error && <EmptyState title="No lessons match just yet" message="Try another search or filter. More previews appear as lessons are published." icon={<Video />} />}
      <div className="explore-access"><ShieldCheck size={18} /><span><b>Ready to keep learning?</b> Sign in or register for access to full lessons and assessments.</span><Link className="text-link" to="/register/student">Get started <ArrowRight size={14} /></Link></div>
    </main>
    <footer className="site-footer"><Logo small /><span>Making learning more meaningful, one lesson at a time.</span><div><Link to="/">Home</Link><Link to="/about">About</Link><Link to="/login/admin">Admin access</Link></div><small>© {new Date().getFullYear()} Learn Beyond Books</small></footer>
  </div>;
}

function AboutPage() {
  return <div className="site-shell">
    <CompactPublicHeader />
    <main className="about-page"><div className="section-kicker">OUR PURPOSE</div><h1>Learning can go<br /><span>beyond the book.</span></h1><p className="about-lead">Learn Beyond Books helps schools and students find fresh ways to connect with what they learn — through thoughtful lessons, visual explanations and room to grow.</p>
      <div className="about-story-grid"><article><span className="about-story-icon"><Sparkles size={20} /></span><h2>Our mission</h2><p>Make high-quality, curriculum-based visual learning more engaging and accessible for school communities and curious students.</p></article><article><span className="about-story-icon"><GraduationCap size={20} /></span><h2>Our focus</h2><p>Schools come first. We bring lesson libraries, practice assessments and learning insights into a platform shaped around classroom needs.</p></article><article><span className="about-story-icon"><BookOpen size={20} /></span><h2>Our approach</h2><p>Organized by board, class and subject, with clear pathways for students to explore lessons at their own pace and build confidence.</p></article></div>
      <section className="about-cta"><div><div className="section-kicker">LET'S LEARN TOGETHER</div><h2>Make room for a new perspective.</h2><p>See how Learn Beyond Books could support your school or your learning journey.</p></div><Link className="button button-primary" to="/register/school">Partner with us <ArrowRight size={15} /></Link></section>
    </main><footer className="site-footer"><Logo small /><span>Making learning more meaningful, one lesson at a time.</span><div><Link to="/videos">Explore videos</Link><Link to="/#contact">Contact</Link><Link to="/login/admin">Admin access</Link></div><small>© {new Date().getFullYear()} Learn Beyond Books</small></footer>
  </div>;
}

function CompactPublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className="topbar"><div className="topbar-inner"><Logo /><button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button><nav className={menuOpen ? "main-nav nav-open" : "main-nav"}><Link onClick={() => setMenuOpen(false)} to="/">Home</Link><Link onClick={() => setMenuOpen(false)} to="/videos">Explore videos</Link><Link onClick={() => setMenuOpen(false)} to="/about">About</Link><Link onClick={() => setMenuOpen(false)} to="/#contact">Contact</Link><div className="nav-logins"><Link className="nav-login" onClick={() => setMenuOpen(false)} to="/login/school">School login</Link><Link className="nav-login" onClick={() => setMenuOpen(false)} to="/login/student">Student login</Link></div></nav></div></header>;
}

function FeatureCard({ icon, number, title, text }: { icon: React.ReactNode; number: string; title: string; text: string }) {
  return <article className="feature-card"><div className="feature-top"><span className="feature-icon">{icon}</span><span>{number}</span></div><h3>{title}</h3><p>{text}</p></article>;
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return <article className="step-row"><span className="step-number">{number}</span><div><h3>{title}</h3><p>{text}</p></div><ArrowDownRight size={18} /></article>;
}

function EnquiryForm() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await api<{ message: string }>("/public/enquiries", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form)),
      });
      setMessage(result.message);
      formElement.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send your enquiry.");
    } finally {
      setBusy(false);
    }
  }
  return <form className="enquiry-form" onSubmit={submit}>
    <label>Your name<input name="name" required minLength={2} placeholder="e.g. Alex Morgan" /></label>
    <label>School or organization<input name="organization" placeholder="Your school name" /></label>
    <div className="form-row"><label>Email address<input name="email" type="email" required placeholder="you@school.edu" /></label><label>Phone<input name="phone" type="tel" placeholder="Optional" /></label></div>
    <label>How can we help?<textarea name="message" required minLength={10} rows={3} placeholder="Tell us a little about your learning goals..." /></label>
    {message && <div className="inline-message">{message}</div>}
    <button className="button button-primary" disabled={busy}>{busy ? "Sending..." : "Send an enquiry"} <ArrowRight size={16} /></button>
  </form>;
}

function AuthPage() {
  const { role: roleParam } = useParams();
  const role = roles.includes(roleParam as Role) ? roleParam as Role : "student";
  const isRegister = useLocation().pathname.startsWith("/register");
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [boards, setBoards] = useState<Array<{ id: number; name: string }>>([]);

  useEffect(() => {
    if (isRegister && (role === "student" || role === "school")) {
      api<{ boards: Array<{ id: number; name: string }> }>("/public/catalog")
        .then((result) => setBoards(result.boards))
        .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load education boards."));
    }
  }, [isRegister, role]);

  if (isRegister && role === "admin") return <Navigate to="/login/admin" replace />;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const values = Object.fromEntries(form);
    try {
      const path = isRegister
        ? `/auth/${role}/register`
        : `/auth/${role}/login`;
      const result = await api<{ user?: User; message?: string }>(path, {
        method: "POST",
        body: JSON.stringify(values),
      });
      if (isRegister) {
        setNotice(result.message || "Your registration has been submitted.");
        formElement.reset();
      } else if (result.user) {
        navigate(dashboardPath(result.user.role), { replace: true });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to continue.");
    } finally {
      setBusy(false);
    }
  }

  if (isRegister && role === "teacher") return <Navigate to="/login/teacher" replace />;
  const title = role === "admin" ? "Welcome back" : isRegister ? "Let's get you started" : "Welcome back";
  const roleTitle = role === "admin" ? "Administrator" : role === "school" ? "School" : role === "teacher" ? "Teacher" : "Student";
  return <main className="auth-page">
    <div className="auth-top"><Logo /><Link to="/">Back to home <ArrowRight size={15} /></Link></div>
    <div className="auth-layout">
      <section className="auth-aside">
        <div className="section-kicker">LEARN BEYOND BOOKS</div>
        <h1>Big ideas.<br /><span>Bright futures.</span></h1>
        <p>Learning should open doors. We're here to help every student find their way through them.</p>
        <div className="auth-illustration"><div className="auth-orb" /><div className="auth-paper"><div /><div /><div /><span><BookOpen size={37} /></span></div><Sparkles className="auth-spark" size={24} /></div>
        <div className="auth-aside-note"><ShieldCheck size={17} /> Safe, supportive learning spaces</div>
      </section>
      <section className="auth-card">
        <div className="auth-card-head"><span className="auth-role">{roleTitle} portal</span><span className="auth-lock"><ShieldCheck size={17} /></span></div>
        <h2>{title}</h2>
        <p className="auth-subtitle">{isRegister ? "Create your account to begin your learning journey." : "Sign in to pick up where you left off."}</p>
        <div className="role-tabs">
          {roles.filter((item) => item !== "admin" && (!isRegister || item !== "teacher") || !isRegister).map((item) => (
            <Link className={item === role ? "role-tab active" : "role-tab"} key={item} to={`${isRegister ? "/register" : "/login"}/${item}`}>
              {item === "student" ? "Student" : item === "school" ? "School" : item === "teacher" ? "Teacher" : "Admin"}
            </Link>
          ))}
        </div>
        {error && <div className="form-alert error-alert">{error}</div>}
        {notice && <div className="form-alert success-alert">{notice}</div>}
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label>{role === "school" ? "School name" : "Full name"}<input name="fullName" required minLength={2} placeholder={role === "school" ? "e.g. Greenfield Academy" : "e.g. Jamie Rivera"} /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
          {isRegister && role === "student" && <>
            <div className="form-row"><label>Mobile number<input name="phone" type="tel" required minLength={7} placeholder="+1 555 123 4567" /></label><label>Education board<select name="board" required defaultValue=""><option value="" disabled>{boards.length ? "Select board" : "No boards available"}</option>{boards.map((board) => <option value={board.name} key={board.id}>{board.name}</option>)}</select></label></div>
            <div className="form-row"><label>Class / standard<select name="classLevel" required defaultValue=""><option value="" disabled>Select class</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>Class {i + 1}</option>)}</select></label><label>School name <small>(optional)</small><input name="schoolName" placeholder="Your school" /></label></div>
          </>}
          {isRegister && role === "school" && <>
            <div className="form-row"><label>Registration number<input name="registrationNumber" required placeholder="School registration ID" /></label><label>Principal / administrator<input name="principalName" required placeholder="Full name" /></label></div>
            <div className="form-row"><label>Contact number<input name="phone" type="tel" required minLength={7} placeholder="Phone number" /></label><label>Educational board<select name="board" required defaultValue=""><option value="" disabled>{boards.length ? "Select board" : "No boards available"}</option>{boards.map((board) => <option value={board.name} key={board.id}>{board.name}</option>)}</select></label></div>
            <label>School address<input name="address" required minLength={5} placeholder="Street, city, region" /></label>
            <label>Number of students<input name="studentCount" type="number" min="0" required placeholder="0" /></label>
          </>}
          <label>Password<input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={8} required placeholder={isRegister ? "At least 8 characters" : "Enter your password"} /></label>
          {!isRegister && <div className="forgot-row"><span>Secure sign-in</span><span>Need help? Contact your administrator</span></div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"} <ArrowRight size={16} /></button>
        </form>
        {role !== "admin" && <p className="auth-switch">{isRegister ? "Already have an account?" : "New to Learn Beyond Books?"} <Link to={`${isRegister ? "/login" : "/register"}/${role}`}>{isRegister ? "Sign in" : "Register now"}</Link></p>}
        {role === "admin" && <p className="admin-note">Administrator access is invitation-only. <Link to="/">Return to public site</Link></p>}
      </section>
    </div>
  </main>;
}

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: Role }) {
  const location = useLocation();
  const routeRole = role || location.pathname.slice(1) as Role;
  const [state, setState] = useState<{ loading: boolean; user: User | null }>({ loading: true, user: null });
  useEffect(() => {
    let active = true;
    api<{ user: User }>("/auth/me")
      .then(({ user }) => { if (active) setState({ loading: false, user }); })
      .catch(() => { if (active) setState({ loading: false, user: null }); });
    return () => { active = false; };
  }, []);
  if (state.loading) return <div className="screen-loading"><div className="loader" />Loading your learning space...</div>;
  if (!roles.includes(routeRole)) return <Navigate to="/" replace />;
  if (!state.user) return <Navigate to={loginPath(roles.includes(routeRole) ? routeRole : "student")} replace state={{ from: location.pathname }} />;
  if (roles.includes(routeRole) && state.user.role !== routeRole) return <Navigate to={dashboardPath(state.user.role)} replace />;
  return <>{children}</>;
}

type DashboardItem = { label: string; icon: React.ReactNode; key: string };
const navItems: Record<Role, DashboardItem[]> = {
  admin: [
    { label: "Overview", icon: <LayoutDashboard />, key: "overview" },
    { label: "Approvals", icon: <ShieldCheck />, key: "approvals" },
    { label: "Academic content", icon: <BookOpen />, key: "content" },
    { label: "Video Management", icon: <Video />, key: "videos" },
    { label: "Assessments", icon: <CircleHelp />, key: "assessments" },
    { label: "Subscriptions", icon: <Sparkles />, key: "subscriptions" },
    { label: "Admin accounts", icon: <ShieldCheck />, key: "admins" },
    { label: "Enquiries", icon: <CircleHelp />, key: "enquiries" },
  ],
  school: [
    { label: "Overview", icon: <LayoutDashboard />, key: "overview" },
    { label: "My school", icon: <GraduationCap />, key: "school" },
    { label: "Students", icon: <Users />, key: "students" },
    { label: "Teachers", icon: <Users />, key: "teachers" },
    { label: "Classes", icon: <BookOpen />, key: "classes" },
    { label: "Learning library", icon: <Video />, key: "videos" },
    { label: "Assessments", icon: <CircleHelp />, key: "assessments" },
    { label: "Student performance", icon: <ArrowUpRight />, key: "performance" },
    { label: "Subscription", icon: <Sparkles />, key: "subscription" },
  ],
  teacher: [
    { label: "Overview", icon: <LayoutDashboard />, key: "overview" },
    { label: "Assigned videos", icon: <Video />, key: "videos" },
    { label: "Assessments", icon: <CircleHelp />, key: "assessments" },
    { label: "Student progress", icon: <ArrowUpRight />, key: "performance" },
  ],
  student: [
    { label: "My learning", icon: <LayoutDashboard />, key: "overview" },
    { label: "Video lessons", icon: <Video />, key: "videos" },
    { label: "Assessments", icon: <CircleHelp />, key: "assessments" },
    { label: "My results", icon: <Check />, key: "results" },
    { label: "My progress", icon: <ArrowUpRight />, key: "progress" },
    { label: "My subscription", icon: <Sparkles />, key: "subscription" },
    { label: "My profile", icon: <Users />, key: "profile" },
  ],
};

function DashboardPage() {
  const { role: roleParam } = useParams();
  const role = roleParam as Role;
  const [user, setUser] = useState<User | null>(null);
  const [active, setActive] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const loadUser = useCallback(async () => {
    const result = await api<{ user: User }>("/auth/me");
    setUser(result.user);
  }, []);
  useEffect(() => { loadUser().catch(() => navigate(loginPath(role), { replace: true })); }, [loadUser, navigate, role]);
  useEffect(() => {
    const next = new URLSearchParams(location.search).get("tab");
    if (next && navItems[role].some((item) => item.key === next)) setActive(next);
  }, [location.search, role]);

  async function logout() {
    await api("/auth/logout", { method: "POST" });
    navigate("/", { replace: true });
  }
  const currentItem = navItems[role].find((item) => item.key === active) || navItems[role][0];
  if (!user) return <div className="screen-loading"><div className="loader" />Loading your dashboard...</div>;

  return <div className="dashboard-layout">
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand"><Logo small /><button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">
        {navItems[role].map((item) => (
          <button key={item.key} className={active === item.key ? "side-link active" : "side-link"} onClick={() => { setActive(item.key); setMenuOpen(false); }}>
            {item.icon}<span>{item.label}</span>{active === item.key && <span className="active-mark" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><span className="help-icon"><CircleHelp size={17} /></span><b>Need a hand?</b><p>We’re here to help you keep learning.</p><a href="mailto:hello@learnbeyondbooks.com">Get support <ArrowRight size={13} /></a></div>
        <div className="profile-mini"><span className="user-avatar">{user.full_name.charAt(0).toUpperCase()}</span><div><b>{user.full_name}</b><small>{role === "admin" ? "Administrator" : role === "school" ? "School account" : role === "teacher" ? "Teacher account" : "Student account"}</small></div><button onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button></div>
      </div>
    </aside>
    <div className="dashboard-main">
      <header className="dash-topbar">
        <button className="mobile-menu dash-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <div className="breadcrumbs">Workspace <ChevronRight size={14} /> <b>{currentItem.label}</b></div>
        <div className="dash-top-right"><span className="today-date">{new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</span><span className="top-avatar">{user.full_name.charAt(0).toUpperCase()}</span></div>
      </header>
      <main className="dash-content">
        {role === "student" && location.pathname.startsWith("/student/videos/") && <VideoPlayerPage />}
        {role === "admin" && active === "overview" && <AdminOverview onNavigate={setActive} />}
        {role === "admin" && active === "approvals" && <ApprovalPanel />}
        {role === "admin" && active === "content" && <ContentPanel />}
        {role === "admin" && active === "videos" && <VideoManagementPanel />}
        {role === "admin" && active === "assessments" && <AdminAssessments />}
        {role === "admin" && active === "subscriptions" && <AdminSubscriptions />}
        {role === "admin" && active === "admins" && <AdminAccounts user={user} />}
        {role === "admin" && active === "enquiries" && <EnquiriesPanel />}
        {role === "student" && active === "overview" && !location.pathname.startsWith("/student/videos/") && <StudentOverview user={user} onNavigate={setActive} />}
        {role === "school" && (active === "overview" || active === "school") && <SchoolOverview user={user} />}
        {role === "school" && active === "students" && <SchoolStudents />}
        {role === "school" && active === "teachers" && <SchoolTeachers />}
        {role === "school" && active === "classes" && <SchoolClasses />}
        {role === "school" && active === "videos" && <SchoolLibraryPanel />}
        {role === "school" && active === "assessments" && <SchoolAssessments />}
        {role === "school" && active === "performance" && <SchoolPerformance />}
        {role === "school" && active === "subscription" && <SubscriptionPage role="school" />}
        {role === "student" && active === "videos" && <StudentVideos />}
        {role === "student" && active === "assessments" && <StudentAssessments />}
        {role === "student" && active === "results" && <StudentResults />}
        {role === "student" && active === "progress" && <StudentProgress />}
        {role === "student" && active === "subscription" && <SubscriptionPage role="student" />}
        {role === "student" && active === "profile" && <ProfilePage user={user} />}
        {role === "teacher" && active === "overview" && <TeacherOverview user={user} />}
        {role === "teacher" && active === "videos" && <TeacherVideos />}
        {role === "teacher" && active === "assessments" && <TeacherAssessments />}
        {role === "teacher" && active === "performance" && <TeacherPerformance />}
      </main>
    </div>
  </div>;
}

type Metric = { label: string; value: string | number; trend?: string; icon: React.ReactNode; tone: string };
function MetricCard({ metric }: { metric: Metric }) {
  return <article className="metric-card"><div className="metric-top"><span>{metric.label}</span><span className={`metric-icon ${metric.tone}`}>{metric.icon}</span></div><div className="metric-value">{metric.value}</div><div className="metric-foot">{metric.trend || "Updated just now"}</div></article>;
}

function PageTitle({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-title-row"><div><div className="section-kicker">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function AdminOverview({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Record<string, unknown>>("/admin/overview").then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorState message={error} />;
  const metrics: Metric[] = [
    { label: "Registered students", value: Number(data?.students ?? 0), icon: <Users />, tone: "blue", trend: `${data?.approved_students ?? 0} approved` },
    { label: "Partner schools", value: Number(data?.schools ?? 0), icon: <GraduationCap />, tone: "purple", trend: `${data?.approved_schools ?? 0} approved` },
    { label: "Pending reviews", value: Number(data?.pending_students || 0) + Number(data?.pending_schools || 0), icon: <Clock3 />, tone: "orange", trend: "Waiting for your review" },
    { label: "Active subscriptions", value: Number(data?.active_subscriptions ?? 0), icon: <Sparkles />, tone: "green" },
  ];
  return <>
    <PageTitle eyebrow="YOUR PLATFORM AT A GLANCE" title="Good to see you." description="Here’s what’s happening across Learn Beyond Books today." />
    <div className="metric-grid">{metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}</div>
    <div className="admin-overview-grid">
      <section className="dash-panel approval-summary">
        <div className="panel-heading"><div><h2>Review registrations</h2><p>Keep new learners moving forward.</p></div><button className="panel-link" onClick={() => onNavigate("approvals")}>View all <ArrowRight size={15} /></button></div>
        <div className="approval-counters">
          <button onClick={() => onNavigate("approvals")}><span className="counter-icon orange"><Users size={18} /></span><span><b>{String(data?.pending_students ?? 0)}</b><small>Student applications</small></span><ChevronRight size={17} /></button>
          <button onClick={() => onNavigate("approvals")}><span className="counter-icon purple"><GraduationCap size={18} /></span><span><b>{String(data?.pending_schools ?? 0)}</b><small>School applications</small></span><ChevronRight size={17} /></button>
        </div>
      </section>
      <section className="dash-panel content-summary">
        <div className="panel-heading"><div><h2>Learning library</h2><p>Published learning resources.</p></div><button className="icon-quiet" onClick={() => onNavigate("content")} aria-label="Manage content"><ArrowUpRight size={17} /></button></div>
        <div className="content-stats"><div><b>{String(data?.subjects ?? 0)}</b><span>Subjects</span></div><div><b>{String(data?.videos ?? 0)}</b><span>Video lessons</span></div><div><b>{String(data?.assessments ?? 0)}</b><span>Assessments</span></div></div>
        <button className="content-link" onClick={() => onNavigate("content")}>Manage academic content <ArrowRight size={15} /></button>
      </section>
    </div>
    <section className="dash-panel platform-note"><div className="note-badge"><Sparkles size={18} /></div><div><b>A thoughtful learning experience starts with great content.</b><p>Add your curriculum boards and subjects to start building the library.</p></div><button className="button button-primary button-small" onClick={() => onNavigate("content")}>Manage content <ArrowRight size={14} /></button></section>
  </>;
}

type ApprovalRecord = {
  id: string; full_name: string; email: string; status: string; created_at: string;
  phone?: string; board?: string; class_level?: number; school_name?: string; registration_number?: string; student_count?: number;
};
function ApprovalPanel() {
  const [role, setRole] = useState<"student" | "school">("student");
  const [records, setRecords] = useState<ApprovalRecord[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState("pending");
  const load = useCallback(() => api<{ records: ApprovalRecord[] }>(`/admin/approvals?role=${role}&status=${filter}`).then((r) => setRecords(r.records)).catch((e) => setError(e.message)), [filter, role]);
  useEffect(() => { setError(""); load(); }, [load]);
  async function updateStatus(record: ApprovalRecord, status: "approved" | "rejected" | "suspended") {
    setBusy(record.id);
    setError("");
    try {
      await api(`/admin/users/${record.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update account.");
    } finally {
      setBusy(null);
    }
  }
  return <>
    <PageTitle eyebrow="ACCOUNT MANAGEMENT" title="Registration approvals" description="Review student and school applications before they join the learning community." />
    <div className="panel-controls">
      <div className="segmented-control">{(["student", "school"] as const).map((item) => <button key={item} className={role === item ? "selected" : ""} onClick={() => setRole(item)}>{item === "student" ? "Students" : "Schools"}</button>)}</div>
      <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></select>
    </div>
    {error && <div className="form-alert error-alert">{error}</div>}
    <section className="dash-panel data-panel">
      {records.length === 0 ? <EmptyState title={`No ${filter} ${role} applications`} message="When new registrations arrive, they will show up here." icon={<ShieldCheck />} /> : (
        <div className="table-scroll"><table><thead><tr><th>{role === "school" ? "School" : "Student"}</th><th>Details</th><th>Registered</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {records.map((record) => <tr key={record.id}><td><div className="table-person"><span className="user-avatar table-avatar">{record.full_name.charAt(0)}</span><span><b>{record.full_name}</b><small>{record.email}</small></span></div></td><td>{role === "student" ? `Class ${record.class_level} · ${record.board}` : `${record.registration_number} · ${record.student_count} students`}</td><td>{new Date(record.created_at).toLocaleDateString()}</td><td><span className={`status-pill status-${record.status}`}>{record.status}</span></td><td><div className="row-actions">{record.status !== "approved" && <button className="approve-button" disabled={busy === record.id} onClick={() => updateStatus(record, "approved")}><Check size={14} /> Approve</button>}{record.status === "pending" && <button className="reject-button" disabled={busy === record.id} onClick={() => updateStatus(record, "rejected")}>Reject</button>}{record.status === "approved" && <button className="reject-button" disabled={busy === record.id} onClick={() => updateStatus(record, "suspended")}>Suspend</button>}</div></td></tr>)}
        </tbody></table></div>
      )}
    </section>
  </>;
}

type Board = { id: number; name: string };
type Subject = { id: number; name: string; board: string; class_level: number; is_published: boolean };

async function uploadMedia(file: File, kind: "video" | "thumbnail") {
  const extensions: Record<string, string> = {
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/ogg": ".ogg",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };
  const extension = extensions[file.type];
  if (!extension || (kind === "video") !== file.type.startsWith("video/")) {
    throw new Error("Choose a supported video or thumbnail file.");
  }
  const blob = await uploadToBlob(`${crypto.randomUUID()}${extension}`, file, {
    access: "private",
    handleUploadUrl: "/api/admin/blob-upload",
    clientPayload: kind,
    multipart: kind === "video" && file.size > 4_500_000,
  });
  return kind === "video"
    ? `/api/media/${blob.pathname}`
    : `/api/public/thumbnails/${blob.pathname}`;
}

function VideoManagementPanel() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [directUploads, setDirectUploads] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      api<{ subjects: Subject[] }>("/admin/catalog/subjects"),
      api<{ directUploads: boolean }>("/admin/media-config"),
    ])
      .then(([subjectsResult, mediaConfig]) => {
        setSubjects(subjectsResult.subjects);
        setDirectUploads(mediaConfig.directUploads);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load video management."));
  }, []);
  return <>
    <PageTitle
      eyebrow="MEDIA LIBRARY"
      title="Video Management"
      description="Add lessons, assign them to class and subject, replace media, and control publication."
    />
    {error && <ErrorState message={error} />}
    <ContentHierarchy subjects={subjects} directUploads={directUploads} />
    <ManagedVideos subjects={subjects} directUploads={directUploads} />
  </>;
}

function ContentPanel() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showBoard, setShowBoard] = useState(false);
  const [showSubject, setShowSubject] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [catalog, subjectList] = await Promise.all([
      api<{ boards: Board[] }>("/admin/boards"),
      api<{ subjects: Subject[] }>("/admin/catalog/subjects"),
    ]);
    setBoards(catalog.boards);
    setSubjects(subjectList.subjects);
  }, []);
  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);
  async function createBoard(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/admin/boards", { method: "POST", body: JSON.stringify({ name: data.get("name") }) });
      form.reset(); setShowBoard(false); setSuccess("Board created."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create board."); }
    finally { setBusy(false); }
  }
  async function createSubject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/admin/subjects", { method: "POST", body: JSON.stringify({ boardId: data.get("boardId"), classLevel: data.get("classLevel"), name: data.get("name"), description: data.get("description") }) });
      form.reset(); setShowSubject(false); setSuccess("Subject created."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create subject."); }
    finally { setBusy(false); }
  }
  return <>
    <PageTitle eyebrow="CURRICULUM MANAGEMENT" title="Academic content" description="Build the foundation of your learning library with boards and class-wise subjects." action={<button className="button button-primary" onClick={() => setShowSubject(true)}><Plus size={16} /> Add subject</button>} />
    {error && <div className="form-alert error-alert">{error}</div>}
    {success && <div className="form-alert success-alert">{success}</div>}
    <div className="content-workspace">
      <section className="dash-panel boards-panel"><div className="panel-heading"><div><h2>Education boards</h2><p>Organize your curriculum.</p></div><button className="button button-outline button-small" onClick={() => setShowBoard(true)}><Plus size={14} /> Add board</button></div>
        {boards.length ? <div className="board-list">{boards.map((board) => <div className="board-row" key={board.id}><span className="board-icon"><GraduationCap size={18} /></span><span><b>{board.name}</b><small>Education board</small></span><span className="status-pill status-approved">Active</span></div>)}</div> : <EmptyState title="No boards added" message="Add an education board to begin." icon={<GraduationCap />} />}
      </section>
      <section className="dash-panel subjects-panel"><div className="panel-heading"><div><h2>Subjects</h2><p>{subjects.length} learning areas across your boards.</p></div><div className="table-search"><Search size={16} /><span>Class-wise library</span></div></div>
        {subjects.length ? <div className="subject-list">{subjects.map((subject) => <div className="subject-row" key={subject.id}><span className="subject-symbol">{subject.name.slice(0, 1)}</span><div><b>{subject.name}</b><small>{subject.board} · Class {subject.class_level}</small></div><span className={`status-pill ${subject.is_published ? "status-approved" : "status-pending"}`}>{subject.is_published ? "Published" : "Draft"}</span></div>)}</div> : <EmptyState title="Your library starts here" message="Add a board and subject to begin organizing lessons." icon={<BookOpen />} />}
      </section>
    </div>
    {showBoard && <Modal title="Add an education board" onClose={() => setShowBoard(false)}><form className="modal-form" onSubmit={createBoard}><label>Board name<input name="name" required minLength={2} placeholder="e.g. National Curriculum" /></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setShowBoard(false)}>Cancel</button><button className="button button-primary" disabled={busy}>Create board</button></div></form></Modal>}
    {showSubject && <Modal title="Add a subject" onClose={() => setShowSubject(false)}><form className="modal-form" onSubmit={createSubject}><label>Education board<select name="boardId" required defaultValue=""><option value="" disabled>Select a board</option>{boards.map((board) => <option key={board.id} value={board.id}>{board.name}</option>)}</select></label><div className="form-row"><label>Class<select name="classLevel" required defaultValue=""><option value="" disabled>Select class</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>Class {i + 1}</option>)}</select></label><label>Subject name<input name="name" required minLength={2} placeholder="e.g. Mathematics" /></label></div><label>Description<textarea name="description" rows={3} placeholder="A short overview of this subject" /></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setShowSubject(false)}>Cancel</button><button className="button button-primary" disabled={busy}>Create subject</button></div></form></Modal>}
  </>;
}

function ContentHierarchy({ subjects, directUploads }: { subjects: Subject[]; directUploads: boolean }) {
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [chapters, setChapters] = useState<Array<{ id: number; title: string }>>([]);
  const [topics, setTopics] = useState<Array<{ id: number; title: string }>>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [videoForm, setVideoForm] = useState(false);
  const subject = subjects.find((item) => String(item.id) === subjectId);
  const chapter = chapters.find((item) => String(item.id) === chapterId);

  useEffect(() => {
    setChapters([]); setTopics([]); setChapterId("");
    if (!subjectId) return;
    api<{ chapters: Array<{ id: number; title: string }> }>(`/admin/subjects/${subjectId}/chapters`)
      .then((r) => setChapters(r.chapters)).catch((e) => setError(e.message));
  }, [subjectId]);
  useEffect(() => {
    setTopics([]);
    if (!chapterId) return;
    api<{ topics: Array<{ id: number; title: string }> }>(`/admin/chapters/${chapterId}/topics`)
      .then((r) => setTopics(r.topics)).catch((e) => setError(e.message));
  }, [chapterId]);

  async function createChapter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subjectId) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api(`/admin/subjects/${subjectId}/chapters`, { method: "POST", body: JSON.stringify({ title: data.get("title") }) });
      form.reset();
      const result = await api<{ chapters: Array<{ id: number; title: string }> }>(`/admin/subjects/${subjectId}/chapters`);
      setChapters(result.chapters); setSuccess("Chapter added.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add chapter."); }
    finally { setBusy(false); }
  }
  async function createTopic(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chapterId) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api(`/admin/chapters/${chapterId}/topics`, { method: "POST", body: JSON.stringify({ title: data.get("title") }) });
      form.reset();
      const result = await api<{ topics: Array<{ id: number; title: string }> }>(`/admin/chapters/${chapterId}/topics`);
      setTopics(result.topics); setSuccess("Topic added.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add topic."); }
    finally { setBusy(false); }
  }
  async function createVideo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const videoFile = data.get("video");
    if (!(videoFile instanceof File && videoFile.size > 0) && !String(data.get("videoUrl") || "").trim()) {
      setError("Choose a video file or provide a video URL.");
      return;
    }
    setBusy(true); setError(""); setSuccess("");
    try {
      if (directUploads) {
        const videoFile = data.get("video");
        const thumbnailFile = data.get("thumbnail");
        const videoUrl = videoFile instanceof File && videoFile.size
          ? await uploadMedia(videoFile, "video")
          : data.get("videoUrl");
        const thumbnailUrl = thumbnailFile instanceof File && thumbnailFile.size
          ? await uploadMedia(thumbnailFile, "thumbnail")
          : data.get("thumbnailUrl");
        await api("/admin/videos", {
          method: "POST",
          body: JSON.stringify({
            topicId: data.get("topicId"),
            title: data.get("title"),
            description: data.get("description"),
            instructorName: data.get("instructorName"),
            videoUrl,
            thumbnailUrl,
            durationSeconds: data.get("durationSeconds"),
            isPublished: data.has("isPublished"),
          }),
        });
      } else {
        await api("/admin/videos", { method: "POST", body: data });
      }
      form.reset(); setVideoForm(false); setSuccess("Video lesson added.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add lesson."); }
    finally { setBusy(false); }
  }
  return <section className="dash-panel hierarchy-panel">
    <div className="panel-heading"><div><h2>Chapters, topics & lessons</h2><p>Organize content in curriculum order: subject → chapter → topic → video.</p></div><Video size={18} /></div>
    {error && <div className="form-alert error-alert">{error}</div>}{success && <div className="form-alert success-alert">{success}</div>}
    <div className="hierarchy-selectors"><label>Subject<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}><option value="">Select a subject</option>{subjects.map((item) => <option value={item.id} key={item.id}>{item.name} · Class {item.class_level} ({item.board})</option>)}</select></label><label>Chapter<select value={chapterId} onChange={(e) => setChapterId(e.target.value)} disabled={!subjectId}><option value="">Select a chapter</option>{chapters.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label></div>
    {subjectId && <form className="hierarchy-add-form" onSubmit={createChapter}><label>{subject ? `New chapter for ${subject.name}` : "New chapter"}<input name="title" required minLength={2} placeholder="e.g. Number patterns" /></label><button className="button button-outline button-small" disabled={busy}><Plus size={13} /> Add chapter</button></form>}
    {chapterId && <div className="hierarchy-topic-area"><div className="topic-list">{topics.map((item) => <button key={item.id} className="topic-chip" type="button" onClick={() => setVideoForm(true)}>{item.title}<Plus size={12} /></button>)}{!topics.length && <span className="muted">No topics in this chapter yet.</span>}</div><form className="hierarchy-add-form" onSubmit={createTopic}><label>{chapter ? `New topic for ${chapter.title}` : "New topic"}<input name="title" required minLength={2} placeholder="e.g. Multiplying fractions" /></label><button className="button button-outline button-small" disabled={busy}><Plus size={13} /> Add topic</button></form></div>}
    {topics.length > 0 && <button className="text-link hierarchy-video-link" onClick={() => setVideoForm(!videoForm)}><Plus size={13} /> Add lesson to this chapter</button>}
    {videoForm && <form className="hierarchy-video-form" onSubmit={createVideo}><div className="form-row"><label>Topic<select name="topicId" required defaultValue=""><option value="" disabled>Select topic</option>{topics.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label><label>Video title<input name="title" required minLength={2} /></label></div><div className="form-row"><label>Upload video file<input name="video" type="file" accept="video/mp4,video/webm,video/ogg" /></label><label>Or video URL<input name="videoUrl" type="url" placeholder="https://..." /></label></div><div className="form-row"><label>Upload thumbnail<input name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp" /></label><label>Or thumbnail URL<input name="thumbnailUrl" type="url" placeholder="Optional" /></label></div><div className="form-row"><label>Instructor name<input name="instructorName" placeholder="e.g. Ms. Sharma" /></label><label>Duration (seconds)<input name="durationSeconds" type="number" min="0" required defaultValue="0" /></label></div><label>Description<input name="description" placeholder="Optional lesson summary" /></label><label className="checkbox-label"><input type="checkbox" name="isPublished" /> Publish this video now</label><button className="button button-primary button-small" disabled={busy}>Save lesson <ArrowRight size={14} /></button></form>}
  </section>;
}

function ManagedVideos({ subjects, directUploads }: { subjects: Subject[]; directUploads: boolean }) {
  const [videos, setVideos] = useState<Array<{ id: number; title: string; subject: string; class_level: number; board: string; chapter: string; topic: string; is_published: boolean; description: string; duration_seconds: number; instructor_name?: string; video_url?: string; thumbnail_url?: string }>>([]);
  const [topics, setTopics] = useState<Array<{ id: number; title: string }>>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [editing, setEditing] = useState<(typeof videos)[number] | null>(null);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const load = useCallback(() => api<{ videos: typeof videos }>("/admin/videos").then((r) => setVideos(r.videos)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function toggle(video: typeof videos[number]) {
    setBusy(video.id); setError("");
    try {
      await api(`/admin/videos/${video.id}/publish`, { method: "PATCH", body: JSON.stringify({ isPublished: !video.is_published }) });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update lesson."); }
    finally { setBusy(null); }
  }
  async function edit(video: (typeof videos)[number]) {
    try {
      const currentSubject = subjects.find((s) => s.name === video.subject && s.class_level === video.class_level && s.board === video.board);
      if (!currentSubject) throw new Error("The lesson's subject could not be found.");
      const chapters = await api<{ chapters: Array<{ id: number; title: string }> }>(`/admin/subjects/${currentSubject.id}/chapters`);
      const chapter = chapters.chapters.find((item) => item.title === video.chapter);
      if (!chapter) throw new Error("The lesson's chapter could not be found.");
      const topicsResult = await api<{ topics: Array<{ id: number; title: string }> }>(`/admin/chapters/${chapter.id}/topics`);
      setTopics(topicsResult.topics);
      setEditing(video);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load lesson details."); }
  }
  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(editing.id); setError("");
    try {
      const videoFile = data.get("video");
      const thumbnailFile = data.get("thumbnail");
      if (directUploads) {
        const videoUrl = videoFile instanceof File && videoFile.size > 0
          ? await uploadMedia(videoFile, "video")
          : data.get("videoUrl") || undefined;
        const thumbnailUrl = thumbnailFile instanceof File && thumbnailFile.size > 0
          ? await uploadMedia(thumbnailFile, "thumbnail")
          : data.get("thumbnailUrl") || undefined;
        await api(`/admin/videos/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            topicId: data.get("topicId"), title: data.get("title"), description: data.get("description"),
            instructorName: data.get("instructorName") || "",
            videoUrl, thumbnailUrl, durationSeconds: data.get("durationSeconds"),
            isPublished: data.has("isPublished"),
          }),
        });
      } else if ((videoFile instanceof File && videoFile.size > 0) || (thumbnailFile instanceof File && thumbnailFile.size > 0)) {
        await api(`/admin/videos/${editing.id}/upload`, { method: "POST", body: data });
      } else {
        await api(`/admin/videos/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            topicId: data.get("topicId"), title: data.get("title"), description: data.get("description"),
            instructorName: data.get("instructorName") || "",
            videoUrl: data.get("videoUrl") || undefined, thumbnailUrl: data.get("thumbnailUrl") || undefined,
            durationSeconds: data.get("durationSeconds"), isPublished: data.has("isPublished"),
          }),
        });
      }
      setEditing(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update lesson."); }
    finally { setBusy(null); }
  }
  async function remove(video: (typeof videos)[number]) {
    if (!window.confirm(`Permanently delete "${video.title}" and its uploaded media?`)) return;
    setBusy(video.id); setError("");
    try { await api(`/admin/videos/${video.id}`, { method: "DELETE" }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete lesson."); }
    finally { setBusy(null); }
  }
  const filteredVideos = videos.filter((video) =>
    (!subjectFilter || video.subject === subjectFilter)
    && (!classFilter || video.class_level === Number(classFilter))
    && (statusFilter === "all" || (statusFilter === "published" ? video.is_published : !video.is_published))
    && `${video.title} ${video.description} ${video.subject} ${video.board} ${video.topic}`.toLowerCase().includes(search.toLowerCase()),
  );
  const pageSize = 10;
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(filteredVideos.length / pageSize));
  const visibleVideos = filteredVideos.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [search, subjectFilter, classFilter, statusFilter]);
  return <section className="dash-panel data-panel managed-videos-panel">
    <div className="managed-videos-heading"><div><h2>Video lessons</h2><p>{filteredVideos.length} of {videos.length} lessons.</p></div></div>
    {error && <div className="form-alert error-alert">{error}</div>}
    <div className="panel-controls">
      <label className="table-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search videos" /></label>
      <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">All subjects</option>{Array.from(new Set(videos.map((video) => video.subject))).sort().map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select>
      <select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">All classes</option>{Array.from(new Set(videos.map((video) => video.class_level))).sort((a, b) => a - b).map((level) => <option key={level} value={level}>Class {level}</option>)}</select>
      <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All status</option><option value="published">Published</option><option value="draft">Draft</option></select>
    </div>
    {visibleVideos.length ? <div className="table-scroll"><table><thead><tr><th>Lesson</th><th>Subject</th><th>Chapter / topic</th><th>Class</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleVideos.map((video) => <tr key={video.id}><td><b>{video.title}</b></td><td>{video.subject}</td><td>{video.chapter} / {video.topic}</td><td>{video.board} · {video.class_level}</td><td><span className={`status-pill ${video.is_published ? "status-approved" : "status-pending"}`}>{video.is_published ? "Published" : "Draft"}</span></td><td><div className="row-actions"><button className="button button-outline button-small" disabled={busy === video.id} onClick={() => edit(video)}>Edit</button><button className={video.is_published ? "reject-button" : "approve-button"} disabled={busy === video.id} onClick={() => toggle(video)}>{video.is_published ? "Unpublish" : "Publish"}</button><button className="reject-button" disabled={busy === video.id} onClick={() => remove(video)}>Delete</button></div></td></tr>)}</tbody></table></div> : <EmptyState title="No matching videos" message="Try another search or filter." icon={<Video />} />}
    {filteredVideos.length > pageSize && <div className="pagination-row"><button className="button button-outline button-small" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>Previous</button><span>Page {page} of {pageCount}</span><button className="button button-outline button-small" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)}>Next</button></div>}
    {editing && <Modal title="Edit video lesson" onClose={() => setEditing(null)}><form className="modal-form" onSubmit={saveEdit}>
      <label>Topic<select name="topicId" required defaultValue={topics.find((item) => item.title === editing.topic)?.id || ""}>{topics.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>
      <label>Lesson title<input name="title" defaultValue={editing.title} required minLength={2} /></label>
      <label>Instructor name<input name="instructorName" defaultValue={editing.instructor_name || ""} /></label>
      <label>Description<textarea name="description" rows={3} defaultValue={editing.description} /></label>
      <label>Replace uploaded video<input type="file" name="video" accept="video/mp4,video/webm,video/ogg" /></label>
      <label>Or update video URL<input name="videoUrl" type="url" defaultValue={editing.video_url?.startsWith("/api/") ? "" : editing.video_url || ""} /></label>
      <label>Replace uploaded thumbnail<input type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp" /></label>
      <label>Or update thumbnail URL<input name="thumbnailUrl" type="url" defaultValue={editing.thumbnail_url?.startsWith("/api/") ? "" : editing.thumbnail_url || ""} /></label>
      <label>Duration (seconds)<input name="durationSeconds" type="number" min="0" defaultValue={editing.duration_seconds} /></label>
      <label className="checkbox-label"><input type="checkbox" name="isPublished" defaultChecked={editing.is_published} /> Published</label>
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setEditing(null)}>Cancel</button><button className="button button-primary" disabled={busy === editing.id}>Save changes</button></div>
    </form></Modal>}
  </section>;
}

function EnquiriesPanel() {
  const [enquiries, setEnquiries] = useState<Array<{ id: number; name: string; organization: string; email: string; message: string; created_at: string }>>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ enquiries: typeof enquiries }>("/admin/enquiries").then((r) => setEnquiries(r.enquiries)).catch((e) => setError(e.message)); }, []);
  return <>
    <PageTitle eyebrow="COMMUNITY CONNECTIONS" title="School enquiries" description="Partnership and product enquiries submitted from your public site." />
    {error && <ErrorState message={error} />}
    <section className="dash-panel data-panel">
      {enquiries.length ? <div className="enquiry-list">{enquiries.map((item) => <article key={item.id} className="enquiry-item"><div className="enquiry-item-top"><div><b>{item.name}</b><span>{item.organization || "Individual enquiry"}</span></div><small>{new Date(item.created_at).toLocaleDateString()}</small></div><a href={`mailto:${item.email}`}>{item.email}</a><p>{item.message}</p></article>)}</div> : !error && <EmptyState title="No enquiries yet" message="New messages from schools and families will appear here." icon={<CircleHelp />} />}
    </section>
  </>;
}

function TeacherOverview({ user }: { user: User }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Record<string, unknown>>("/teacher/overview").then(setData).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load overview")); }, []);
  if (error) return <ErrorState message={error} />;
  const profile = data?.profile as { subject?: string; board?: string; students?: number; principal_name?: string } | undefined;
  return <>
    <PageTitle eyebrow="TEACHER WORKSPACE" title={`Welcome, ${user.full_name.split(" ")[0]}.`} description="View your subject resources and monitor authorized student learning." />
    <div className="metric-grid student-metrics">
      <MetricCard metric={{ label: "Assigned subject", value: profile?.subject || "—", icon: <BookOpen />, tone: "purple", trend: profile?.board || "Board not set" }} />
      <MetricCard metric={{ label: "School students", value: String(profile?.students ?? 0), icon: <Users />, tone: "blue", trend: "In your school" }} />
      <MetricCard metric={{ label: "School", value: profile?.principal_name || "School account", icon: <GraduationCap />, tone: "green", trend: "Authorized school workspace" }} />
    </div>
  </>;
}

function TeacherVideos() {
  const [videos, setVideos] = useState<Array<CatalogVideo & { instructor_name?: string; chapter?: string }>>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ videos: typeof videos }>("/teacher/videos").then((result) => setVideos(result.videos)).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load videos")); }, []);
  return <><PageTitle eyebrow="YOUR SUBJECT" title="Assigned videos" description="Published lessons available for your subject and board." />{error && <ErrorState message={error} />}{videos.length ? <div className="video-grid dashboard-videos">{videos.map((video, index) => <article className="preview-card" key={video.id}><div className={`preview-image preview-${index % 3}`} style={video.thumbnail_url ? { backgroundImage: `url("${video.thumbnail_url}")` } : undefined}><span className="preview-play"><Play size={15} fill="currentColor" /></span><span className="preview-time">{formatDuration(video.duration_seconds)}</span></div><div className="preview-meta"><span>{video.subject}</span><span>Class {video.class_level}</span></div><h3>{video.title}</h3><p>{video.description}</p></article>)}</div> : !error && <EmptyState title="No assigned videos" message="Published lessons for your assigned subject will appear here." icon={<Video />} />}</>;
}

function TeacherAssessments() {
  const [assessments, setAssessments] = useState<Array<{ id: number; title: string; subject: string; class_level: number; duration_minutes: number; question_count: number; is_published: boolean }>>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ assessments: typeof assessments }>("/teacher/assessments").then((result) => setAssessments(result.assessments)).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load assessments")); }, []);
  return <><PageTitle eyebrow="ASSESSMENT WORKSPACE" title="Assessments" description="Review tests available for your assigned subject." />{error && <ErrorState message={error} />}{assessments.length ? <div className="assessment-grid">{assessments.map((item) => <article className="assessment-card" key={item.id}><span className="assessment-icon"><CircleHelp size={21} /></span><span className="assessment-subject">{item.subject} · Class {item.class_level}</span><h3>{item.title}</h3><div className="assessment-meta"><span><Clock3 size={14} /> {item.duration_minutes} min</span><span>{item.question_count} questions</span></div><span className={`status-pill ${item.is_published ? "status-approved" : "status-pending"}`}>{item.is_published ? "Published" : "Draft"}</span></article>)}</div> : !error && <EmptyState title="No assessments" message="Assessments for your assigned subject will appear here." icon={<CircleHelp />} />}</>;
}

function TeacherPerformance() {
  const [students, setStudents] = useState<Array<{ id: number; full_name: string; class_label: string; attempts: number; average_percentage: number }>>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ students: typeof students }>("/teacher/performance").then((result) => setStudents(result.students)).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load performance")); }, []);
  return <><PageTitle eyebrow="STUDENT LEARNING" title="Student progress" description="Authorized performance reporting for students in your school." />{error && <ErrorState message={error} />}<section className="dash-panel data-panel">{students.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Class</th><th>Attempts</th><th>Average</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><b>{student.full_name}</b></td><td>{student.class_label}</td><td>{student.attempts}</td><td>{student.average_percentage}%</td></tr>)}</tbody></table></div> : !error && <EmptyState title="No student results" message="Completed assessments will appear here." icon={<ArrowUpRight />} />}</section></>;
}

function StudentOverview({ user, onNavigate }: { user: User; onNavigate: (tab: string) => void }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Record<string, unknown>>("/student/overview").then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorState message={error} />;
  const profile = data?.profile as { board?: string; class_level?: number } | undefined;
  return <>
    <PageTitle eyebrow="YOUR LEARNING JOURNEY" title={`Hello, ${user.full_name.split(" ")[0]}.`} description="A fresh day to get curious, explore an idea and see how far you can go." />
    <section className="student-welcome"><div><span className="welcome-eyebrow"><Sparkles size={14} /> YOUR LEARNING SPACE</span><h2>One little lesson<br />can spark <span>big things.</span></h2><p>Keep your momentum going. Your next discovery is waiting.</p><button className="button button-dark" onClick={() => onNavigate("videos")}>Find a lesson <ArrowRight size={16} /></button></div><div className="welcome-doodle"><div className="doodle-circle"><BookOpen size={52} /></div><span>keep<br />growing!</span><i>✦</i></div></section>
    <div className="metric-grid student-metrics">
      <MetricCard metric={{ label: "Your class", value: profile?.class_level ? `Class ${profile.class_level}` : "—", icon: <GraduationCap />, tone: "purple", trend: profile?.board || "Board not set" }} />
      <MetricCard metric={{ label: "Lessons to explore", value: String(data?.availableVideos ?? 0), icon: <Video />, tone: "blue", trend: "Available to your class" }} />
      <MetricCard metric={{ label: "Tests completed", value: String(data?.testAttempts ?? 0), icon: <Check />, tone: "green", trend: "Keep building your confidence" }} />
      <MetricCard metric={{ label: "Subscription", value: (data?.subscription as { status?: string } | null)?.status || "Not active", icon: <Sparkles />, tone: "orange", trend: "Access your learning library" }} />
    </div>
    <section className="dash-panel learning-panel"><div className="panel-heading"><div><h2>Ready for a new idea?</h2><p>Browse curriculum-based lessons picked for you.</p></div><button className="panel-link" onClick={() => onNavigate("videos")}>Explore lessons <ArrowRight size={15} /></button></div><div className="learning-empty"><div className="learning-empty-icon"><Play size={18} fill="currentColor" /></div><div><b>Your next lesson is one click away.</b><span>Explore videos matched to your class and board.</span></div><ChevronRight size={18} /></div></section>
  </>;
}

function SchoolOverview({ user }: { user: User }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Record<string, unknown>>("/school/overview").then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorState message={error} />;
  const profile = data?.profile as { board?: string; student_count?: number; principal_name?: string } | undefined;
  return <>
    <PageTitle eyebrow="YOUR SCHOOL WORKSPACE" title={`Welcome, ${user.full_name.split(" ")[0]}.`} description="Your school's learning partnership, all in one place." />
    <section className="student-welcome school-welcome"><div><span className="welcome-eyebrow"><GraduationCap size={15} /> SCHOOL PARTNER</span><h2>Bring learning<br />to life, <span>together.</span></h2><p>Connect your school community with purposeful digital learning.</p><span className="welcome-small">Board · {profile?.board || "Not provided"}</span></div><div className="welcome-doodle"><div className="doodle-circle"><GraduationCap size={52} /></div><span>learn<br />together!</span><i>✦</i></div></section>
    <div className="metric-grid student-metrics">
      <MetricCard metric={{ label: "Students in your school", value: String(data?.studentCount ?? profile?.student_count ?? 0), icon: <Users />, tone: "blue", trend: "Connected to your school" }} />
      <MetricCard metric={{ label: "Teachers", value: Number(data?.teachers ?? 0), icon: <GraduationCap />, tone: "purple", trend: "School staff directory" }} />
      <MetricCard metric={{ label: "Classes", value: Number(data?.classes ?? 0), icon: <BookOpen />, tone: "green", trend: "School class groups" }} />
      <MetricCard metric={{ label: "Your education board", value: profile?.board || "—", icon: <BookOpen />, tone: "purple", trend: "Curriculum setting" }} />
      <MetricCard metric={{ label: "Subscription", value: ((data?.subscription as { status?: string } | null)?.status || "Not active"), icon: <Sparkles />, tone: "green", trend: "School learning access" }} />
    </div>
    <section className="dash-panel learning-panel"><div className="panel-heading"><div><h2>Your school profile</h2><p>Registration information submitted for platform review.</p></div><span className="status-pill status-approved">Approved</span></div><div className="school-profile-details"><span><small>Principal / administrator</small><b>{profile?.principal_name || user.full_name}</b></span><span><small>Enrolled learners</small><b>{profile?.student_count ?? 0}</b></span></div></section>
  </>;
}

function SchoolLibraryPanel() {
  return <><PageTitle eyebrow="SCHOOL LEARNING" title="Learning library" description="Explore published lessons on the board available to your school." /><StudentVideos role="school" /></>;
}

function StudentVideos({ role = "student" }: { role?: "student" | "school" }) {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<Array<CatalogVideo & { video_url?: string; chapter?: string; topic?: string; last_position_seconds?: number; completed?: boolean }>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ videos: typeof videos }>(`/${role}/videos`).then((r) => setVideos(r.videos)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [role]);
  return <>
    <PageTitle eyebrow="YOUR CLASS LIBRARY" title="Video lessons" description="Find a clear explanation, follow your curiosity and keep learning at your own pace." />
    {error && <div className="subscription-callout"><span className="callout-icon"><ShieldCheck size={20} /></span><div><b>Unlock your learning library</b><p>{error}</p></div><Link to={`/${role}?tab=subscription`} className="text-link">Subscription details <ArrowRight size={14} /></Link></div>}
    {loading ? <div className="screen-loading"><div className="loader" />Loading lessons...</div> : !error && videos.length ? <div className="video-grid dashboard-videos">{videos.map((video, index) => <article className="preview-card" key={video.id}><div className={`preview-image preview-${index % 3}`} style={video.thumbnail_url ? { backgroundImage: `url("${video.thumbnail_url}")` } : undefined}><span className="preview-play"><Play size={15} fill="currentColor" /></span><span className="preview-time">{formatDuration(video.duration_seconds)}</span></div><div className="preview-meta"><span>{video.subject}</span><span>{video.completed ? "Completed" : video.chapter}</span></div><h3>{video.title}</h3><p>{video.description}</p>{video.last_position_seconds ? <div className="progress-track"><span style={{ width: `${Math.min(100, Math.round(video.last_position_seconds / Math.max(1, video.duration_seconds) * 100))}%` }} /></div> : null}{role === "student" ? <button className="button button-primary button-small" onClick={() => navigate(`/student/videos/${video.id}`)}>{video.completed ? "Watch again" : video.last_position_seconds ? "Continue watching" : "Watch video"} <Play size={14} /></button> : video.video_url ? <video className="lesson-player" controls preload="none" src={video.video_url} /> : null}</article>)}</div> : !error && <EmptyState title="Your lesson library is getting ready" message="Published lessons for your class will appear here when available." icon={<Video />} />}
  </>;
}

function VideoPlayerPage() {
  const { videoId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<{ video: CatalogVideo & { video_url: string; instructor_name?: string; chapter?: string; topic?: string; last_position_seconds?: number; completed?: boolean }; related: Array<{ id: number; title: string; thumbnail_url: string | null; duration_seconds: number }> } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!videoId) return;
    setLoading(true);
    api<typeof data>(`/student/videos/${videoId}`)
      .then(setData)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load lesson"))
      .finally(() => setLoading(false));
  }, [videoId]);

  async function saveProgress(position: number, completed: boolean) {
    if (!videoId) return;
    try {
      await api(`/student/videos/${videoId}/progress`, {
        method: "POST",
        body: JSON.stringify({ positionSeconds: Math.floor(position), completed }),
      });
      setData((current) => current ? { ...current, video: { ...current.video, last_position_seconds: Math.floor(position), completed: current.video.completed || completed } } : current);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save lesson progress.");
    }
  }

  if (loading) return <div className="screen-loading"><div className="loader" />Loading lesson...</div>;
  if (error) return <><PageTitle eyebrow="VIDEO LESSON" title="Lesson unavailable" description={error} /><button className="button button-outline" onClick={() => navigate("/student?tab=videos")}>Back to videos</button></>;
  if (!data) return null;

  return <>
    <PageTitle eyebrow={data.video.subject} title={data.video.title} description={data.video.description || `${data.video.chapter || "Lesson"} · ${data.video.topic || "Video"}`} action={<button className="button button-outline" onClick={() => navigate("/student?tab=videos")}>All videos</button>} />
    <section className="video-player-layout">
      <div>
        <video
          ref={videoRef}
          className="lesson-player dedicated-player"
          controls
          autoPlay
          src={data.video.video_url}
          onLoadedMetadata={(event) => {
            if (data.video.last_position_seconds) event.currentTarget.currentTime = data.video.last_position_seconds;
          }}
          onTimeUpdate={(event) => {
            if (event.currentTarget.currentTime % 10 < 0.25) void saveProgress(event.currentTarget.currentTime, false);
          }}
          onEnded={(event) => void saveProgress(event.currentTarget.currentTime, true)}
        />
        <div className="video-player-actions">
          <span><b>{data.video.instructor_name || "Learn Beyond Books instructor"}</b></span>
          <button className="button button-primary button-small" onClick={() => saveProgress(videoRef.current?.currentTime || 0, true)}><Check size={14} /> Mark completed</button>
        </div>
      </div>
      <aside className="dash-panel related-videos">
        <div className="panel-heading"><div><h2>Related lessons</h2><p>Continue in this subject.</p></div></div>
        {data.related.length ? data.related.map((video) => <button className="related-video-row" key={video.id} onClick={() => navigate(`/student/videos/${video.id}`)}><span className="related-thumbnail" style={video.thumbnail_url ? { backgroundImage: `url("${video.thumbnail_url}")` } : undefined}><Play size={13} fill="currentColor" /></span><span><b>{video.title}</b><small>{formatDuration(video.duration_seconds)}</small></span></button>) : <p className="muted">No other lessons in this subject yet.</p>}
      </aside>
    </section>
  </>;
}

type Assessment = { id: number; title: string; duration_minutes: number; subject: string; question_count: number; class_level?: number; board?: string };
function StudentAssessments() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selected, setSelected] = useState<Assessment | null>(null);
  const [assessment, setAssessment] = useState<{ id: number; title: string; durationMinutes: number; sessionId: string; expiresAt: string; savedAnswers?: Record<string, number | number[] | string>; questions: Array<{ id: number; prompt: string; choices: string[]; questionType: "mcq" | "multiple_select" | "true_false" | "short_answer"; marks: number }> } | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | number[] | string>>({});
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ score: number; total_marks: number; percentage: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const submissionStarted = useRef(false);
  const submitAttemptRef = useRef<() => Promise<void>>(async () => undefined);
  const load = useCallback(() => api<{ assessments: Assessment[] }>("/student/assessments").then((r) => setAssessments(r.assessments)).catch((e) => setError(e.message)).finally(() => setLoading(false)), []);
  useEffect(() => { load(); }, [load]);
  async function start(item: Assessment) {
    setSelected(item); setError(""); setResult(null); setAnswers({}); setAssessment(null);
    setTimeLeft(0); submissionStarted.current = false;
    try {
      const response = await api<{ assessment: NonNullable<typeof assessment> }>(`/student/assessments/${item.id}`);
      setAssessment(response.assessment);
      setAnswers(response.assessment.savedAnswers || {});
      setTimeLeft(Math.max(0, Math.ceil((new Date(response.assessment.expiresAt).getTime() - Date.now()) / 1000)));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start this assessment."); }
  }
  async function submitAttempt() {
    if (!selected || submissionStarted.current) return;
    submissionStarted.current = true;
    setBusy(true); setError("");
    let submitted = false;
    try {
      if (!assessment) return;
      const response = await api<{ result: { score: number; total_marks: number }; percentage: number }>(`/student/assessments/${selected.id}/attempts`, { method: "POST", body: JSON.stringify({ sessionId: assessment.sessionId, answers }) });
      setResult({ ...response.result, percentage: response.percentage });
      submitted = true;
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit assessment."); }
    finally { setBusy(false); if (!submitted) submissionStarted.current = false; }
  }
  async function saveAnswer(questionId: number, answer: number | number[] | string) {
    if (!assessment) return;
    setAnswers((current) => ({ ...current, [String(questionId)]: answer }));
    try {
      await api(`/student/assessments/${assessment.id}/answers`, {
        method: "POST",
        body: JSON.stringify({ sessionId: assessment.sessionId, questionId, answer }),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this answer.");
    }
  }
  submitAttemptRef.current = submitAttempt;
  useEffect(() => {
    if (!assessment || result) return;
    const timer = window.setInterval(() => {
      setTimeLeft((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => { void submitAttemptRef.current(); }, 0);
          return 0;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [assessment, result]);
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitAttempt();
  }
  return <>
    <PageTitle eyebrow="PRACTICE MAKES PROGRESS" title={selected ? selected.title : "Assessments"} description={selected ? `Take your time and answer each question. ${assessment?.durationMinutes || selected.duration_minutes} minutes.` : "Check your understanding with short, focused assessments."} action={selected && <button className="button button-outline" onClick={() => { setSelected(null); setAssessment(null); setResult(null); }}>All assessments</button>} />
    {error && <div className="form-alert error-alert">{error}</div>}
    {loading && <div className="screen-loading"><div className="loader" />Loading assessments...</div>}
    {!loading && !selected && (assessments.length ? <div className="assessment-grid">{assessments.map((item) => <article className="assessment-card" key={item.id}><span className="assessment-icon"><CircleHelp size={21} /></span><span className="assessment-subject">{item.subject}</span><h3>{item.title}</h3><div className="assessment-meta"><span><Clock3 size={14} /> {item.duration_minutes} min</span><span>{item.question_count} questions</span></div><button className="button button-primary button-small" onClick={() => start(item)}>Start assessment <ArrowRight size={14} /></button></article>)}</div> : !error && <EmptyState title="No assessments just yet" message="Assessments assigned to your class will appear here." icon={<CircleHelp />} />)}
    {selected && assessment && !result && <><div className={`assessment-timer ${timeLeft < 60 ? "timer-warning" : ""}`}><Clock3 size={15} /> Time remaining <b>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</b></div><form className="assessment-form" onSubmit={submit}>{assessment.questions.map((question, index) => <article className="question-card" key={question.id}><div className="question-number">QUESTION {String(index + 1).padStart(2, "0")} <span>{question.marks} mark{Number(question.marks) === 1 ? "" : "s"}</span></div><h3>{question.prompt}</h3>{question.questionType === "short_answer" ? <textarea rows={4} value={typeof answers[String(question.id)] === "string" ? String(answers[String(question.id)]) : ""} onChange={(event) => void saveAnswer(question.id, event.target.value)} placeholder="Write a short answer" /> : <div className="choice-list">{question.choices.map((choice, choiceIndex) => { const selectedAnswer = answers[String(question.id)]; const selected = question.questionType === "multiple_select" ? Array.isArray(selectedAnswer) && selectedAnswer.includes(choiceIndex) : selectedAnswer === choiceIndex; return <label key={choiceIndex} className={selected ? "choice-option selected" : "choice-option"}><input type={question.questionType === "multiple_select" ? "checkbox" : "radio"} name={`question-${question.id}`} checked={selected} onChange={() => { if (question.questionType === "multiple_select") { const current = Array.isArray(selectedAnswer) ? selectedAnswer : []; const next = current.includes(choiceIndex) ? current.filter((item) => item !== choiceIndex) : [...current, choiceIndex]; void saveAnswer(question.id, next); } else { void saveAnswer(question.id, choiceIndex); } }} /><span className="choice-letter">{String.fromCharCode(65 + choiceIndex)}</span>{choice}</label>; })}</div>}</article>)}<button className="button button-primary" disabled={busy}>{busy ? "Submitting..." : "Submit assessment"} <ArrowRight size={15} /></button></form></>}
    {result && <div className="result-card"><span className="result-check"><Check size={26} /></span><div className="section-kicker">ASSESSMENT COMPLETE</div><h2>{result.percentage}%</h2><p>You scored <b>{result.score}</b> out of <b>{result.total_marks}</b> marks.</p><button className="button button-primary" onClick={() => { setSelected(null); setAssessment(null); setResult(null); }}>Back to assessments <ArrowRight size={15} /></button></div>}
  </>;
}

function StudentResults() {
  const [results, setResults] = useState<Array<{ id: number; title: string; subject: string; score: number; total_marks: number; submitted_at: string }>>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ results: typeof results }>("/student/results").then((r) => setResults(r.results)).catch((e) => setError(e.message)); }, []);
  return <>
    <PageTitle eyebrow="YOUR ACHIEVEMENTS" title="My results" description="Every attempt is another step toward understanding." />
    {error && <ErrorState message={error} />}
    <section className="dash-panel data-panel">
      {results.length ? <div className="table-scroll"><table><thead><tr><th>Assessment</th><th>Subject</th><th>Score</th><th>Percentage</th><th>Date</th></tr></thead><tbody>{results.map((result) => <tr key={result.id}><td><b>{result.title}</b></td><td>{result.subject}</td><td>{result.score} / {result.total_marks}</td><td><span className={`status-pill ${Number(result.score) / Number(result.total_marks) >= 0.6 ? "status-approved" : "status-pending"}`}>{Math.round(Number(result.score) / Number(result.total_marks) * 100)}%</span></td><td>{new Date(result.submitted_at).toLocaleDateString()}</td></tr>)}</tbody></table></div> : !error && <EmptyState title="Your results will appear here" message="Once you've completed an assessment, you'll find your progress here." icon={<Check />} />}
    </section>
  </>;
}

function StudentProgress() {
  const [data, setData] = useState<{
    subjects: Array<{ id: number; name: string; total_videos: number; watched_videos: number; completed_videos: number }>;
    assessments: { attempts: number; average_percentage: number };
  } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<typeof data>("/student/progress").then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorState message={error} />;
  const total = data?.subjects.reduce((sum, item) => sum + item.total_videos, 0) || 0;
  const completed = data?.subjects.reduce((sum, item) => sum + item.completed_videos, 0) || 0;
  const overall = total ? Math.round((completed / total) * 100) : 0;
  return <>
    <PageTitle eyebrow="SMALL STEPS, REAL GROWTH" title="My progress" description="A snapshot of lessons completed and assessment practice across your class." />
    <div className="metric-grid student-metrics">
      <MetricCard metric={{ label: "Lessons completed", value: completed, icon: <Check />, tone: "green", trend: `of ${total} available lessons` }} />
      <MetricCard metric={{ label: "Learning progress", value: `${overall}%`, icon: <ArrowUpRight />, tone: "purple", trend: "Completed lesson share" }} />
      <MetricCard metric={{ label: "Assessments taken", value: data?.assessments.attempts || 0, icon: <CircleHelp />, tone: "blue", trend: "Keep practicing" }} />
      <MetricCard metric={{ label: "Average score", value: `${data?.assessments.average_percentage || 0}%`, icon: <Sparkles />, tone: "orange", trend: "Across your attempts" }} />
    </div>
    <section className="dash-panel progress-panel"><div className="panel-heading"><div><h2>Subject learning</h2><p>Completed videos compared with lessons available.</p></div></div>{data?.subjects.length ? <div className="progress-subject-list">{data.subjects.map((subject) => { const percent = subject.total_videos ? Math.round(subject.completed_videos / subject.total_videos * 100) : 0; return <div className="progress-subject" key={subject.id}><div className="progress-subject-head"><b>{subject.name}</b><span>{subject.completed_videos} of {subject.total_videos} lessons · {percent}%</span></div><div className="progress-track"><span style={{ width: `${percent}%` }} /></div></div>; })}</div> : <EmptyState title="Subject progress will show here" message="Lessons assigned to your selected class will appear here once available." icon={<BookOpen />} />}</section>
  </>;
}

type AssessmentQuestionDraft = {
  prompt: string;
  choices: string[];
  correctChoice: number;
  correctChoices: number[];
  correctAnswerText: string;
  questionType: "mcq" | "multiple_select" | "true_false" | "short_answer";
  marks: number;
};
function AdminAssessments() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assessments, setAssessments] = useState<Array<Assessment & { subject_id: number; is_published: boolean; board: string; class_level: number }>>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: number; subject_id: number; title: string; duration_minutes: number; is_published: boolean } | null>(null);
  const [questions, setQuestions] = useState<AssessmentQuestionDraft[]>([
    { prompt: "", choices: ["", "", "", ""], correctChoice: 0, correctChoices: [], correctAnswerText: "", questionType: "mcq", marks: 1 },
  ]);
  const [showForm, setShowForm] = useState(false);
  const load = useCallback(async () => {
    const [subjectResult, assessmentResult] = await Promise.all([
      api<{ subjects: Subject[] }>("/admin/catalog/subjects"),
      api<{ assessments: Array<Assessment & { subject_id: number; is_published: boolean; board: string; class_level: number }> }>("/admin/assessments"),
    ]);
    setSubjects(subjectResult.subjects);
    setAssessments(assessmentResult.assessments);
  }, []);
  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);
  function updateQuestion(index: number, patch: Partial<AssessmentQuestionDraft>) {
    setQuestions((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  }
  function updateChoice(questionIndex: number, choiceIndex: number, value: string) {
    setQuestions((current) => current.map((item, i) => i === questionIndex
      ? { ...item, choices: item.choices.map((choice, j) => j === choiceIndex ? value : choice) }
      : item));
  }
  async function createAssessment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError(""); setSuccess(""); setBusy(true);
    try {
      await api(editing ? `/admin/assessments/${editing.id}` : "/admin/assessments", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          subjectId: data.get("subjectId"),
          title: data.get("title"),
          durationMinutes: data.get("durationMinutes"),
          isPublished: data.has("isPublished"),
          questions,
        }),
      });
      setQuestions([{ prompt: "", choices: ["", "", "", ""], correctChoice: 0, correctChoices: [], correctAnswerText: "", questionType: "mcq", marks: 1 }]);
      setEditing(null);
      setShowForm(false);
      setSuccess(editing ? "Assessment updated." : "Assessment created.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : `Could not ${editing ? "update" : "create"} assessment.`);
    } finally { setBusy(false); }
  }
  async function editAssessment(item: typeof assessments[number]) {
    setError(""); setSuccess(""); setBusy(true);
    try {
      const result = await api<{
        assessment: { id: number; subject_id: number; title: string; duration_minutes: number; is_published: boolean };
        questions: AssessmentQuestionDraft[];
      }>(`/admin/assessments/${item.id}`);
      setEditing(result.assessment);
      setQuestions(result.questions);
      setShowForm(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load assessment.");
    } finally { setBusy(false); }
  }
  async function deleteAssessment(item: typeof assessments[number]) {
    if (!window.confirm(`Permanently delete "${item.title}" and all of its questions and student attempts?`)) return;
    setError(""); setSuccess(""); setBusy(true);
    try {
      await api(`/admin/assessments/${item.id}`, { method: "DELETE" });
      if (editing?.id === item.id) {
        closeForm();
      }
      setSuccess("Assessment deleted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete assessment.");
    } finally { setBusy(false); }
  }
  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setQuestions([{ prompt: "", choices: ["", "", "", ""], correctChoice: 0, correctChoices: [], correctAnswerText: "", questionType: "mcq", marks: 1 }]);
  }
  return <>
    <PageTitle eyebrow="TESTS & KNOWLEDGE CHECKS" title="Assessments" description="Create class-aligned tests and manage published assessments." action={<button className="button button-primary" onClick={() => { if (showForm) closeForm(); else { setEditing(null); setShowForm(true); } }}><Plus size={15} /> Create assessment</button>} />
    {error && <div className="form-alert error-alert">{error}</div>}{success && <div className="form-alert success-alert">{success}</div>}
    {showForm && <form key={editing?.id ?? "new-assessment"} className="dash-panel assessment-create-form" onSubmit={createAssessment}>
      <div className="panel-heading"><div><h2>{editing ? "Edit assessment" : "Assessment details"}</h2><p>Manage assessment questions and settings.</p></div><button type="button" className="icon-quiet" onClick={closeForm} aria-label="Close assessment form"><X size={18} /></button></div>
      <div className="form-row"><label>Assessment title<input name="title" required minLength={2} placeholder="e.g. Fractions check-in" defaultValue={editing?.title || ""} /></label><label>Subject<select name="subjectId" required defaultValue={editing ? String(editing.subject_id) : ""}><option value="" disabled>Select subject</option>{subjects.map((s) => <option value={s.id} key={s.id}>{s.name} — Class {s.class_level} ({s.board})</option>)}</select></label><label>Duration (minutes)<input name="durationMinutes" type="number" min="1" max="600" required defaultValue={editing?.duration_minutes || 20} /></label></div>
      <div className="question-editor-heading"><b>Questions ({questions.length})</b><button type="button" className="button button-outline button-small" disabled={questions.length >= 100} onClick={() => setQuestions([...questions, { prompt: "", choices: ["", "", "", ""], correctChoice: 0, correctChoices: [], correctAnswerText: "", questionType: "mcq", marks: 1 }])}><Plus size={13} /> Add question</button></div>
      {questions.map((question, index) => <div className="question-editor" key={index}>
        <div className="question-editor-title"><b>Question {index + 1}</b>{questions.length > 1 && <button type="button" className="text-link" onClick={() => setQuestions(questions.filter((_, i) => i !== index))}>Remove</button>}</div>
        <div className="form-row"><label>Question type<select value={question.questionType} onChange={(event) => { const type = event.target.value as AssessmentQuestionDraft["questionType"]; updateQuestion(index, { questionType: type, choices: type === "true_false" ? ["True", "False"] : type === "short_answer" ? [] : ["", "", "", ""], correctChoice: type === "true_false" ? 0 : 0, correctChoices: [] }); }}><option value="mcq">Multiple choice</option><option value="multiple_select">Multiple select</option><option value="true_false">True / False</option><option value="short_answer">Short answer</option></select></label><label>Marks<input type="number" min="0.5" max="100" step="0.5" value={question.marks} onChange={(event) => updateQuestion(index, { marks: Number(event.target.value) })} /></label></div>
        <label>Prompt<textarea required minLength={2} rows={2} value={question.prompt} onChange={(event) => updateQuestion(index, { prompt: event.target.value })} placeholder="Enter the question" /></label>
        {question.questionType !== "short_answer" && <div className="form-row question-choice-grid">{question.choices.map((choice, choiceIndex) => <label key={choiceIndex}>Option {String.fromCharCode(65 + choiceIndex)}<input required value={choice} onChange={(event) => updateChoice(index, choiceIndex, event.target.value)} placeholder={`Answer ${String.fromCharCode(65 + choiceIndex)}`} /></label>)}</div>}
        {question.questionType === "mcq" || question.questionType === "true_false" ? <label>Correct answer<select value={question.correctChoice} onChange={(event) => updateQuestion(index, { correctChoice: Number(event.target.value) })}>{question.choices.map((_, choiceIndex) => <option value={choiceIndex} key={choiceIndex}>{question.choices[choiceIndex] || `Option ${String.fromCharCode(65 + choiceIndex)}`}</option>)}</select></label> : null}
        {question.questionType === "multiple_select" && <label>Correct choices<input value={question.correctChoices.join(",")} onChange={(event) => updateQuestion(index, { correctChoices: event.target.value.split(",").map((value) => Number(value.trim())).filter((value) => Number.isInteger(value) && value >= 0) })} placeholder="Use zero-based options, e.g. 0,2" /></label>}
        {question.questionType === "short_answer" && <label>Accepted answer<input value={question.correctAnswerText} onChange={(event) => updateQuestion(index, { correctAnswerText: event.target.value })} placeholder="Expected short answer" /></label>}
      </div>)}
      <label className="checkbox-label"><input type="checkbox" name="isPublished" defaultChecked={editing?.is_published || false} /> Publish this assessment immediately</label>
      <button className="button button-primary" disabled={busy || subjects.length === 0}>{busy ? "Saving..." : editing ? "Update assessment" : "Save assessment"} <ArrowRight size={14} /></button>
    </form>}
    <section className="dash-panel data-panel">
      {assessments.length ? <div className="table-scroll"><table><thead><tr><th>Assessment</th><th>Subject</th><th>Class</th><th>Questions</th><th>Duration</th><th>Status</th><th>Actions</th></tr></thead><tbody>{assessments.map((item) => <tr key={item.id}><td><b>{item.title}</b></td><td>{item.subject}</td><td>{item.board} · {item.class_level}</td><td>{item.question_count}</td><td>{item.duration_minutes} min</td><td><span className={`status-pill ${item.is_published ? "status-approved" : "status-pending"}`}>{item.is_published ? "Published" : "Draft"}</span></td><td><div className="row-actions"><button className="text-link" disabled={busy} onClick={() => editAssessment(item)}><Pencil size={14} /> Edit</button><button className="reject-button" disabled={busy} onClick={() => deleteAssessment(item)}><Trash2 size={14} /> Delete</button></div></td></tr>)}</tbody></table></div> : <EmptyState title="No assessments created" message="Create a test and assign it to one of your curriculum subjects." icon={<CircleHelp />} />}
    </section>
  </>;
}

type Plan = { id: number; name: string; audience: Role; duration_days: number; price_cents: number; class_limit: number | null };
type Account = { id: string; full_name: string; email: string; role: Role };
function AdminSubscriptions() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [subscriptions, setSubscriptions] = useState<Array<{ id: number; full_name: string; email: string; role: Role; plan_name: string; status: string; expires_at: string }>>([]);
  const [audience, setAudience] = useState<"student" | "school">("student");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [planResult, accountResult, subscriptionResult] = await Promise.all([
      api<{ plans: Plan[] }>("/admin/plans"),
      api<{ accounts: Account[] }>(`/admin/accounts?role=${audience}`),
      api<{ subscriptions: typeof subscriptions }>("/admin/subscriptions"),
    ]);
    setPlans(planResult.plans); setAccounts(accountResult.accounts); setSubscriptions(subscriptionResult.subscriptions);
  }, [audience]);
  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);
  async function createPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/admin/plans", { method: "POST", body: JSON.stringify({
        name: data.get("name"), audience: data.get("audience"), durationDays: data.get("durationDays"),
        priceCents: Math.round(Number(data.get("price")) * 100),
        classLimit: data.get("classLimit") ? Number(data.get("classLimit")) : null,
      }) });
      form.reset(); setSuccess("Subscription plan created."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create plan."); }
    finally { setBusy(false); }
  }
  async function assignSubscription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/admin/subscriptions", { method: "POST", body: JSON.stringify({ userId: data.get("userId"), planId: data.get("planId") }) });
      form.reset(); setSuccess("Subscription activated."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not activate subscription."); }
    finally { setBusy(false); }
  }
  return <>
    <PageTitle eyebrow="PLANS & ACCESS" title="Subscription management" description="Create learning plans and activate access for approved schools and students." />
    {error && <div className="form-alert error-alert">{error}</div>}{success && <div className="form-alert success-alert">{success}</div>}
    <div className="subscription-admin-grid">
      <form className="dash-panel admin-form-panel" onSubmit={createPlan}><div className="panel-heading"><div><h2>Create a plan</h2><p>Set audience, access duration and price.</p></div><Sparkles size={18} /></div><label>Plan name<input name="name" required minLength={2} placeholder="e.g. School annual" /></label><div className="form-row"><label>For<select name="audience" defaultValue="school"><option value="school">School</option><option value="student">Student</option></select></label><label>Duration (days)<input name="durationDays" type="number" min="1" required defaultValue="365" /></label></div><div className="form-row"><label>Price<input name="price" type="number" min="0" step="0.01" required defaultValue="0" /></label><label>Class access <small>(students)</small><select name="classLimit" defaultValue=""><option value="">All / not applicable</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>Class {i + 1}</option>)}</select></label></div><button className="button button-primary button-small" disabled={busy}>Save plan <ArrowRight size={14} /></button></form>
      <form className="dash-panel admin-form-panel" onSubmit={assignSubscription}><div className="panel-heading"><div><h2>Activate access</h2><p>Assign a plan to an approved account.</p></div><ShieldCheck size={18} /></div><label>Account type<select value={audience} onChange={(e) => setAudience(e.target.value as "school" | "student")}><option value="student">Individual student</option><option value="school">School</option></select></label><label>Account<select name="userId" required defaultValue=""><option value="" disabled>Select account</option>{accounts.map((account) => <option value={account.id} key={account.id}>{account.full_name} · {account.email}</option>)}</select></label><label>Plan<select name="planId" required defaultValue=""><option value="" disabled>Select plan</option>{plans.filter((plan) => plan.audience === audience).map((plan) => <option value={plan.id} key={plan.id}>{plan.name} · {plan.duration_days} days</option>)}</select></label><button className="button button-primary button-small" disabled={busy || !accounts.length || !plans.some((plan) => plan.audience === audience)}>Activate subscription <ArrowRight size={14} /></button></form>
    </div>
    <section className="dash-panel data-panel subscription-list-panel"><div className="panel-heading"><div><h2>Recent subscriptions</h2><p>Current access and expiry dates.</p></div></div>{subscriptions.length ? <div className="table-scroll"><table><thead><tr><th>Account</th><th>Type</th><th>Plan</th><th>Status</th><th>Expires</th></tr></thead><tbody>{subscriptions.map((subscription) => <tr key={subscription.id}><td><b>{subscription.full_name}</b><small className="table-secondary">{subscription.email}</small></td><td>{subscription.role}</td><td>{subscription.plan_name}</td><td><span className={`status-pill ${subscription.status === "active" ? "status-approved" : "status-pending"}`}>{subscription.status}</span></td><td>{subscription.expires_at ? new Date(subscription.expires_at).toLocaleDateString() : "—"}</td></tr>)}</tbody></table></div> : <EmptyState title="No subscriptions yet" message="Plans assigned to schools and students will appear here." icon={<Sparkles />} />}</section>
  </>;
}

function AdminAccounts({ user }: { user: User }) {
  const [admins, setAdmins] = useState<Array<{ id: number; full_name: string; email: string; admin_level: string; created_at: string }>>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ admins: typeof admins }>("/admin/admins").then((r) => setAdmins(r.admins)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function createAdmin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/admin/admins", { method: "POST", body: JSON.stringify(Object.fromEntries(data)) });
      form.reset(); setSuccess("Administrator account created."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create administrator."); }
    finally { setBusy(false); }
  }
  return <>
    <PageTitle eyebrow="TEAM ACCESS" title="Admin accounts" description="Review administrator access. New accounts can only be created by the super administrator." />
    {error && <div className="form-alert error-alert">{error}</div>}{success && <div className="form-alert success-alert">{success}</div>}
    {user.admin_level === "super_admin" && <form className="dash-panel admin-form-panel create-admin-form" onSubmit={createAdmin}><div className="panel-heading"><div><h2>Invite an administrator</h2><p>Create a standard administrator with a one-time initial password to share securely.</p></div><ShieldCheck size={18} /></div><div className="form-row"><label>Full name<input name="fullName" minLength={2} required placeholder="Administrator name" /></label><label>Email address<input name="email" type="email" required placeholder="admin@example.com" /></label><label>Initial password<input name="password" type="password" minLength={12} required placeholder="At least 12 characters" /></label></div><button className="button button-primary button-small" disabled={busy}><Plus size={14} /> Create admin account</button></form>}
    {user.admin_level !== "super_admin" && <div className="subscription-callout"><span className="callout-icon"><ShieldCheck size={19} /></span><div><b>Administrator accounts are managed by the super administrator.</b><p>You can review the current admin roster below.</p></div></div>}
    <section className="dash-panel data-panel">{admins.length ? <div className="table-scroll"><table><thead><tr><th>Administrator</th><th>Access level</th><th>Created</th></tr></thead><tbody>{admins.map((admin) => <tr key={admin.id}><td><div className="table-person"><span className="user-avatar table-avatar">{admin.full_name.charAt(0)}</span><span><b>{admin.full_name}</b><small>{admin.email}</small></span></div></td><td><span className={`status-pill ${admin.admin_level === "super_admin" ? "status-approved" : "status-pending"}`}>{admin.admin_level === "super_admin" ? "Super admin" : "Admin"}</span></td><td>{new Date(admin.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No administrators found" message="The administrator roster will appear here." icon={<ShieldCheck />} />}</section>
  </>;
}

function SchoolStudents() {
  const [students, setStudents] = useState<Array<{ id: string; full_name: string; email: string; class_label: string; class_level: number; status: string }>>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ students: typeof students }>("/school/students").then((r) => setStudents(r.students)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function addStudent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError("");
    try {
      await api("/school/students", { method: "POST", body: JSON.stringify(Object.fromEntries(data)) });
      form.reset(); setShowForm(false); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add student."); }
    finally { setBusy(false); }
  }
  async function removeStudent(id: string) {
    if (!window.confirm("Remove this student from your school? Their student login will remain active.")) return;
    try { await api(`/school/students/${id}`, { method: "DELETE" }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not remove student."); }
  }
  return <>
    <PageTitle eyebrow="YOUR LEARNERS" title="Students" description="Manage learner accounts linked to your school's workspace." action={<button className="button button-primary" onClick={() => setShowForm(!showForm)}><Plus size={15} /> Add student</button>} />
    {error && <div className="form-alert error-alert">{error}</div>}
    {showForm && <form className="dash-panel inline-admin-form" onSubmit={addStudent}><div className="form-row"><label>Full name<input name="fullName" required minLength={2} /></label><label>Email<input name="email" type="email" required /></label><label>Temporary password<input name="password" type="password" minLength={8} required /></label></div><div className="form-row"><label>Phone<input name="phone" type="tel" minLength={7} required /></label><label>Class<select name="classLevel" required defaultValue=""><option value="" disabled>Select class</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>Class {i + 1}</option>)}</select></label><label>Class group<input name="classLabel" required placeholder="e.g. Class 7A" /></label></div><button className="button button-primary button-small" disabled={busy}>Add student</button></form>}
    <section className="dash-panel data-panel">{students.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Class group</th><th>Class level</th><th>Status</th><th>Action</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><div className="table-person"><span className="user-avatar table-avatar">{student.full_name.charAt(0)}</span><span><b>{student.full_name}</b><small>{student.email}</small></span></div></td><td>{student.class_label}</td><td>Class {student.class_level}</td><td><span className="status-pill status-approved">{student.status}</span></td><td><button className="reject-button" onClick={() => removeStudent(student.id)}>Remove from school</button></td></tr>)}</tbody></table></div> : <EmptyState title="No students connected" message="Add learners to start building your school community." icon={<Users />} />}</section>
  </>;
}

function SchoolTeachers() {
  const [teachers, setTeachers] = useState<Array<{ id: number; full_name: string; email: string; phone: string; subject: string }>>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ teachers: typeof teachers }>("/school/teachers").then((r) => setTeachers(r.teachers)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function addTeacher(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setError("");
    try { await api("/school/teachers", { method: "POST", body: JSON.stringify(Object.fromEntries(data)) }); form.reset(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not add teacher."); }
    finally { setBusy(false); }
  }
  async function removeTeacher(id: number) {
    if (!window.confirm("Remove this teacher from your school records?")) return;
    try { await api(`/school/teachers/${id}`, { method: "DELETE" }); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Could not remove teacher."); }
  }
  return <><PageTitle eyebrow="SCHOOL STAFF" title="Teachers" description="Create teacher accounts and assign their subject areas." />{error && <div className="form-alert error-alert">{error}</div>}<form className="dash-panel inline-admin-form" onSubmit={addTeacher}><div className="form-row"><label>Teacher name<input name="fullName" required minLength={2} /></label><label>Email<input name="email" type="email" required /></label><label>Phone<input name="phone" /></label><label>Subject<input name="subject" /></label></div><label>Login password<input name="password" type="password" minLength={8} placeholder="Optional; required for teacher sign-in" /></label><button className="button button-primary button-small" disabled={busy}><Plus size={14} /> Add teacher account</button></form><section className="dash-panel data-panel">{teachers.length ? <div className="table-scroll"><table><thead><tr><th>Teacher</th><th>Subject</th><th>Phone</th><th>Action</th></tr></thead><tbody>{teachers.map((teacher) => <tr key={teacher.id}><td><b>{teacher.full_name}</b><small className="table-secondary">{teacher.email}</small></td><td>{teacher.subject || "—"}</td><td>{teacher.phone || "—"}</td><td><button className="reject-button" onClick={() => removeTeacher(teacher.id)}>Remove</button></td></tr>)}</tbody></table></div> : <EmptyState title="No teachers added" message="Add your school's teaching team here." icon={<Users />} />}</section></>;
}

function SchoolClasses() {
  const [classes, setClasses] = useState<Array<{ id: number; name: string; class_level: number }>>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ classes: typeof classes }>("/school/classes").then((r) => setClasses(r.classes)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function addClass(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setError("");
    try { await api("/school/classes", { method: "POST", body: JSON.stringify(Object.fromEntries(data)) }); form.reset(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not add class."); }
    finally { setBusy(false); }
  }
  return <><PageTitle eyebrow="CLASSROOM ORGANIZATION" title="Classes" description="Set up class groups for your school and organize your learners." />{error && <div className="form-alert error-alert">{error}</div>}<form className="dash-panel inline-admin-form" onSubmit={addClass}><div className="form-row"><label>Class name<input name="name" required placeholder="e.g. Grade 7 Blue" /></label><label>Level<select name="classLevel" required defaultValue=""><option value="" disabled>Select level</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>Class {i + 1}</option>)}</select></label></div><button className="button button-primary button-small" disabled={busy}><Plus size={14} /> Add class</button></form><section className="dash-panel school-class-grid">{classes.length ? classes.map((item) => <article className="school-class-card" key={item.id}><span className="board-icon"><BookOpen size={18} /></span><div><b>{item.name}</b><small>Class {item.class_level}</small></div></article>) : <EmptyState title="No classes created" message="Create class groups to organize your school." icon={<BookOpen />} />}</section></>;
}

function SchoolAssessments() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ assessments: Assessment[] }>("/school/assessments").then((r) => setAssessments(r.assessments)).catch((e) => setError(e.message)); }, []);
  return <><PageTitle eyebrow="LEARNING CHECKPOINTS" title="Assessments" description="Published tests available to your school under its active plan." />{error && <div className="subscription-callout"><span className="callout-icon"><ShieldCheck size={20} /></span><div><b>School learning access</b><p>{error}</p></div></div>}{assessments.length ? <div className="assessment-grid">{assessments.map((a) => <article className="assessment-card" key={a.id}><span className="assessment-icon"><CircleHelp size={20} /></span><span className="assessment-subject">{a.subject} · Class {a.class_level}</span><h3>{a.title}</h3><div className="assessment-meta"><span><Clock3 size={14} /> {a.duration_minutes} min</span><span>{a.question_count} questions</span></div></article>)}</div> : !error && <EmptyState title="No assessments available" message="Published assessments included in your plan will appear here." icon={<CircleHelp />} />}</>;
}

function SchoolPerformance() {
  const [students, setStudents] = useState<Array<{ id: string; full_name: string; class_label: string; attempts: number; average_percentage: number }>>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ students: typeof students }>("/school/performance").then((r) => setStudents(r.students)).catch((e) => setError(e.message)); }, []);
  return <><PageTitle eyebrow="LEARNING INSIGHTS" title="Student performance" description="Assessment activity and average scores for learners linked to your school." />{error && <ErrorState message={error} />}<section className="dash-panel data-panel">{students.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Class group</th><th>Attempts</th><th>Average score</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><b>{student.full_name}</b></td><td>{student.class_label}</td><td>{student.attempts}</td><td>{student.average_percentage}%</td></tr>)}</tbody></table></div> : !error && <EmptyState title="No learner performance yet" message="Student assessment progress will appear once tests are completed." icon={<ArrowUpRight />} />}</section></>;
}

function SubscriptionPage({ role }: { role: "student" | "school" }) {
  const [subscription, setSubscription] = useState<{ plan_name: string; status: string; starts_at: string; expires_at: string; price_cents: number } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<{ subscription: typeof subscription }>(`/${role}/subscription`).then((r) => setSubscription(r.subscription)).catch((e) => setError(e.message)); }, [role]);
  return <><PageTitle eyebrow="YOUR LEARNING ACCESS" title={role === "school" ? "School subscription" : "My subscription"} description="View the current plan and access period connected to your account." />{error && <ErrorState message={error} />}{subscription ? <section className="dash-panel subscription-detail"><span className="subscription-symbol"><Sparkles size={24} /></span><div className="section-kicker">CURRENT PLAN</div><h2>{subscription.plan_name}</h2><span className={`status-pill ${subscription.status === "active" ? "status-approved" : "status-pending"}`}>{subscription.status}</span><div className="subscription-dates"><span><small>Started</small><b>{subscription.starts_at ? new Date(subscription.starts_at).toLocaleDateString() : "—"}</b></span><span><small>Expires</small><b>{subscription.expires_at ? new Date(subscription.expires_at).toLocaleDateString() : "—"}</b></span><span><small>Plan amount</small><b>{(subscription.price_cents / 100).toFixed(2)}</b></span></div><p>For plan renewals, please contact your administrator.</p></section> : !error && <EmptyState title="No active plan yet" message="Once your administrator assigns a learning plan, its details will appear here." icon={<Sparkles />} />}</>;
}

function ProfilePage({ user }: { user: User }) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const result = await api<{ message: string }>("/auth/change-password", { method: "POST", body: JSON.stringify(Object.fromEntries(data)) });
      setSuccess(result.message); form.reset();
      window.setTimeout(() => navigate(loginPath("student"), { replace: true }), 1200);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update password."); }
    finally { setBusy(false); }
  }
  return <><PageTitle eyebrow="YOUR ACCOUNT" title="My profile" description="Review your account information and keep your sign-in secure." />{error && <div className="form-alert error-alert">{error}</div>}{success && <div className="form-alert success-alert">{success}</div>}<section className="dash-panel profile-detail"><span className="user-avatar profile-large">{user.full_name.charAt(0)}</span><div><h2>{user.full_name}</h2><p>{user.email}</p><span className="status-pill status-approved">{user.status}</span></div></section><form className="dash-panel admin-form-panel password-form" onSubmit={changePassword}><div className="panel-heading"><div><h2>Change password</h2><p>Use a unique password with at least 12 characters.</p></div><ShieldCheck size={18} /></div><label>Current password<input name="currentPassword" type="password" required minLength={8} /></label><label>New password<input name="newPassword" type="password" required minLength={12} /></label><button className="button button-primary button-small" disabled={busy}>{busy ? "Updating..." : "Update password"} <ArrowRight size={14} /></button></form></>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-heading"><div className="modal-heading"><h2 id="modal-heading">{title}</h2><button className="icon-quiet" onClick={onClose} aria-label="Close"><X size={19} /></button></div>{children}</section></div>;
}

function EmptyState({ title, message, icon }: { title: string; message: string; icon: React.ReactNode }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><b>{title}</b><p>{message}</p></div>;
}

function ErrorState({ message }: { message: string }) {
  return <div className="form-alert error-alert">{message} <button className="text-link" onClick={() => window.location.reload()}>Try again</button></div>;
}

function formatDuration(seconds: number) {
  if (!seconds) return "Video";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/videos" element={<ExploreVideosPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/login/:role" element={<AuthPage />} />
    <Route path="/register/:role" element={<AuthPage />} />
    <Route path="/student/videos/:videoId" element={<ProtectedRoute role="student"><DashboardPage /></ProtectedRoute>} />
    <Route path="/:role" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
