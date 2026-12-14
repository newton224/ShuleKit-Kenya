"use client";

import { useMemo, useState } from "react";

type Resource = {
  id: number;
  title: string;
  kind: string;
  grade: string;
  subject: string;
  term: string;
  price: number;
  description: string;
  tag: string;
};

const resources: Resource[] = [
  { id: 1, title: "Grade 6 Mathematics Revision Pack", kind: "Revision papers", grade: "Grade 6", subject: "Mathematics", term: "All terms", price: 100, description: "Practice questions designed around CBC learning outcomes.", tag: "Popular" },
  { id: 2, title: "Grade 5 CRE Schemes of Work", kind: "Schemes of work", grade: "Grade 5", subject: "CRE", term: "Term 1", price: 150, description: "A structured term plan with strands and learning experiences.", tag: "Teacher pick" },
  { id: 3, title: "Grade 3 Environmental Activities Worksheets", kind: "Worksheets", grade: "Grade 3", subject: "Environmental Activities", term: "Term 2", price: 50, description: "Learner-friendly activities for classroom practice.", tag: "New" },
  { id: 4, title: "Grade 6 Agriculture Assessment", kind: "Exams + marking schemes", grade: "Grade 6", subject: "Agriculture", term: "Term 3", price: 100, description: "Assessment questions with a matching marking guide.", tag: "Assessment" },
  { id: 5, title: "Grade 4 Kiswahili Lesson Plans", kind: "Lesson plans", grade: "Grade 4", subject: "Kiswahili", term: "Term 1", price: 50, description: "Ready-to-adapt lesson plans for classroom delivery.", tag: "CBC" },
  { id: 6, title: "Junior School Integrated Science Notes", kind: "Notes", grade: "Grade 7", subject: "Integrated Science", term: "All terms", price: 120, description: "Concise notes to support teaching, revision and learning.", tag: "Junior school" }
];

const grades = ["All grades", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7"];
const kinds = ["All resources", "Lesson plans", "Schemes of work", "Revision papers", "Exams + marking schemes", "Notes", "Worksheets"];

export default function Home() {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("All grades");
  const [kind, setKind] = useState("All resources");
  const [menuOpen, setMenuOpen] = useState(false);

  const filtered = useMemo(() => resources.filter((item) => {
    const text = `${item.title} ${item.subject} ${item.grade} ${item.description}`.toLowerCase();
    return text.includes(query.toLowerCase()) &&
      (grade === "All grades" || item.grade === grade) &&
      (kind === "All resources" || item.kind === kind);
  }), [query, grade, kind]);

  return (
    <main>
      <div className="announcement">Made for Kenya’s CBC classroom <span>•</span> Practical resources, in one place</div>
      <header className="site-header">
        <a className="brand" href="#" aria-label="ShuleKit Kenya home"><span className="brand-mark">S</span><span>ShuleKit<span className="brand-kenya"> Kenya</span></span></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">☰</button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#resources" onClick={() => setMenuOpen(false)}>Browse resources</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#contribute" onClick={() => setMenuOpen(false)}>Contribute</a>
          <a className="nav-cta" href="mailto:hello@shulekit.co.ke">Get in touch</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR CBC RESOURCE HUB</div>
          <h1>Teach better.<br /><span>Learn smarter.</span></h1>
          <p className="hero-description">Discover useful CBC lesson plans, schemes of work, notes, worksheets and assessments made for the Kenyan classroom.</p>
          <div className="hero-actions"><a className="button button-primary" href="#resources">Explore resources <span>→</span></a><a className="text-link" href="#how-it-works">See how it works</a></div>
          <div className="hero-proof"><span className="proof-icon">✓</span> Resources for teachers, parents and learners</div>
        </div>
        <div className="hero-art" aria-label="ShuleKit resource categories">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="floating-card card-top"><span className="mini-icon orange">✎</span><span><b>Lesson plans</b><small>Ready for your classroom</small></span></div>
          <div className="book-stack"><div className="book book-blue"><span> CBC</span><b>LEARN</b></div><div className="book book-orange"><span>TEACH</span><b>WITH PURPOSE</b></div><div className="book book-white"><span>SHULEKIT</span><b>KENYA</b></div></div>
          <div className="floating-card card-bottom"><span className="mini-icon green">✓</span><span><b>Made for CBC</b><small>Practical learning support</small></span></div>
          <div className="art-sparkle sparkle-one">✳</div><div className="art-sparkle sparkle-two">✦</div>
        </div>
      </section>

      <section className="trust-strip"><div><b>All CBC levels</b><span>From early years to senior school</span></div><div><b>Useful formats</b><span>Plans, notes, papers and more</span></div><div><b>Kenya-focused</b><span>Built around local classrooms</span></div></section>

      <section className="resources-section" id="resources">
        <div className="section-heading"><div><div className="eyebrow">THE RESOURCE LIBRARY</div><h2>Find what you need.</h2><p>Explore learning materials by grade, subject or resource type.</p></div><span className="resource-count">{filtered.length} resources shown</span></div>
        <div className="filters">
          <label className="search-box"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search resources, subjects..." /></label>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="Filter by grade">{grades.map((g) => <option key={g}>{g}</option>)}</select>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter by resource type">{kinds.map((k) => <option key={k}>{k}</option>)}</select>
        </div>
        <div className="resource-grid">
          {filtered.map((item) => <article className="resource-card" key={item.id}>
            <div className={`resource-visual visual-${item.id % 4}`}><span className="resource-tag">{item.tag}</span><span className="visual-symbol">{["✎","▤","✦","✓"][item.id % 4]}</span><span className="visual-grade">{item.grade}</span></div>
            <div className="resource-info"><div className="resource-meta">{item.kind} <span>•</span> {item.term}</div><h3>{item.title}</h3><p>{item.description}</p><div className="resource-footer"><strong>KSh {item.price}</strong><button onClick={() => alert("Online checkout is coming soon. This is a demo listing; no payment has been taken.")}>View resource <span>→</span></button></div></div>
          </article>)}
          {filtered.length === 0 && <div className="empty-state"><span>⌕</span><h3>No matching resources</h3><p>Try another search or change your filters.</p><button onClick={() => { setQuery(""); setGrade("All grades"); setKind("All resources"); }}>Clear filters</button></div>}
        </div>
        <p className="demo-note">Sample listings for the initial website preview. Prices and content are illustrative.</p>
      </section>

      <section className="how-section" id="how-it-works"><div className="eyebrow">SIMPLE BY DESIGN</div><h2>Good resources. Less searching.</h2><div className="steps"><div><span>01</span><h3>Find your resource</h3><p>Search by grade, subject, term or resource type.</p></div><div><span>02</span><h3>Choose what fits</h3><p>Review the resource details before making a choice.</p></div><div><span>03</span><h3>Access your material</h3><p>Secure payment and downloads will be added in the next phase.</p></div></div></section>

      <section className="contribute-section" id="contribute"><div><div className="eyebrow">FOR EDUCATORS</div><h2>Have a resource worth sharing?</h2><p>We’re building a space where educators can share original, quality CBC materials with the teaching community.</p></div><a className="button button-light" href="mailto:hello@shulekit.co.ke?subject=ShuleKit%20resource%20contribution">Talk to us <span>→</span></a></section>
      <footer><a className="brand footer-brand" href="#"><span className="brand-mark">S</span><span>ShuleKit<span className="brand-kenya"> Kenya</span></span></a><p>Supporting Kenya’s CBC journey, one resource at a time.</p><span>© {new Date().getFullYear()} ShuleKit Kenya</span></footer>
    </main>
  );
}
