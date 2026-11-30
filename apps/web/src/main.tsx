import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  return (
    <main className="shell">
      <div className="badge"><span /> TEAM WORKSPACE · 4 CONTRIBUTORS</div>
      <h1>HCL <em>HACKATHON</em></h1>
      <p className="lead">Your shared space to turn a bold idea into a working product.</p>
      <section className="card">
        <div className="card-top"><div><span className="eyebrow">BUILD TOGETHER</span><h2>Ship something great.</h2></div><div className="orbit">✳</div></div>
        <p>Start by choosing a problem worth solving. Split the work across the UI, API, data, and polish—then bring it together one pull request at a time.</p>
        <div className="steps"><div><b>01</b><span>Pick a problem</span></div><div><b>02</b><span>Build in branches</span></div><div><b>03</b><span>Demo the solution</span></div></div>
      </section>
      <footer><span>IDEAS IN. IMPACT OUT.</span><span>WEB + API STARTER</span></footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
