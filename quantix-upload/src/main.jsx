import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { motion, AnimatePresence, MotionConfig, useReducedMotion, animate } from 'framer-motion';
import countries from 'i18n-iso-countries';
import en from 'i18n-iso-countries/langs/en.json';

countries.registerLocale(en);

const currencyDetails = { NGN: ['🇳🇬', '₦'], USD: ['🇺🇸', '$'], GBP: ['🇬🇧', '£'], EUR: ['🇪🇺', '€'], JPY: ['🇯🇵', '¥'], CAD: ['🇨🇦', 'C$'], ZAR: ['🇿🇦', 'R'], AUD: ['🇦🇺', 'A$'], INR: ['🇮🇳', '₹'], CHF: ['🇨🇭', 'CHF'] };

const maxStocks = 6;

async function fetchAPI(path, signal) {
  const response = await fetch(path, { signal });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }

  return data;
}

function Logo() {
  return (
    <svg className="brand-logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#211c16" />
      <path
        d="M9 29 L18 20 L24 24 L31 11 M23 11 H31 V19"
        fill="none"
        stroke="#e9c28b"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.1 },
  transition: { duration: 0.5 }
};

function Counter({ value }) {
  const [display, setDisplay] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { setDisplay(value); return; }
    const animation = animate(0, value, {
      duration: 1.2,
      onUpdate: v => setDisplay(Math.round(v))
    });
    return () => animation.stop();
  }, [value, reduced]);
  return <span>{display.toLocaleString()}</span>;
}

function Globe() {
  const canvas = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = canvas.current, ctx = el.getContext('2d');
    if (!ctx) return;
    let frame, start;
    const dots = [];
    // Stylized continental silhouettes, not a geographic data source.
    const regions = [[-105, 45, 45, 23], [-60, -15, 19, 36], [15, 49, 30, 17], [20, 5, 24, 34], [90, 40, 60, 26], [135, -25, 22, 13], [48, -19, 5, 9]];
    for (let lat = -80; lat <= 80; lat += 4) for (let lon = -180; lon < 180; lon += 4 / Math.max(.35, Math.cos(lat * Math.PI / 180))) {
      const land = regions.some(([x, y, a, b]) => ((lon - x) / a) ** 2 + ((lat - y) / b) ** 2 < 1 + .12 * Math.sin(lon * .4 + lat * .3));
      dots.push([lon * Math.PI / 180, lat * Math.PI / 180, land]);
    }
    function draw(now) {
      if (start === undefined) start = now;
      const angle = (reduced ? 0 : (now - start) * .00019) + pointer.current.x * .6;
      const tilt = .18 + pointer.current.y * .22;
      ctx.clearRect(0, 0, 640, 640);
      const r = 238, c = 320;
      const glow = ctx.createRadialGradient(c, c, 150, c, c, 310); glow.addColorStop(0, '#d9a85a18'); glow.addColorStop(.75, '#d9a85a09'); glow.addColorStop(1, '#d9a85a00'); ctx.fillStyle = glow; ctx.fillRect(0, 0, 640, 640);
      ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.strokeStyle = '#e9c28b55'; ctx.lineWidth = 1.5; ctx.stroke();
      function project(lon, lat) { const x = Math.cos(lat) * Math.sin(lon + angle), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon + angle); return [c + r * x, c - r * (y * Math.cos(tilt) - z * Math.sin(tilt)), y * Math.sin(tilt) + z * Math.cos(tilt)]; }
      for (const [lon, lat, land] of dots) { const [x, y, z] = project(lon, lat); if (z < 0) continue; ctx.globalAlpha = (.15 + .85 * z) * (land ? 1 : .24); ctx.fillStyle = land ? '#f2cb86' : '#b58c55'; ctx.beginPath(); ctx.arc(x, y, land ? 1.65 : .85, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      for (const [lon, lat] of [[-74, 40], [0, 51], [3, 6], [139, 35], [103, 1]]) { const [x, y, z] = project(lon * Math.PI / 180, lat * Math.PI / 180); if (z < .08) continue; const pulse = reduced ? 0 : (now - start) % 1800 / 1800; ctx.strokeStyle = `rgba(255,213,142,${.7 * (1 - pulse)})`; ctx.beginPath(); ctx.arc(x, y, 5 + pulse * 15, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#ffe4b1'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
      if (!reduced) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw); return () => cancelAnimationFrame(frame);
  }, [reduced]);
  return <div className="globe-stage" onPointerMove={e => { if (reduced) return; const b = e.currentTarget.getBoundingClientRect(); pointer.current = { x: (e.clientX - b.left) / b.width - .5, y: (e.clientY - b.top) / b.height - .5 }; }} onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; }}>
    <div className="orbit orbit-one" /><div className="orbit orbit-two" />
    <canvas ref={canvas} width="640" height="640" aria-hidden="true" />
    <div className="float-card float-top"><span className="float-kicker">GLOBAL REACH</span><strong>Beyond borders.</strong><span className="float-detail">Explore international markets</span></div>
    <div className="float-card float-bottom"><span className="float-kicker">QUANTIX ENGINE</span><svg viewBox="0 0 130 35" aria-hidden="true"><path d="M0 30 L15 23 27 27 43 12 56 19 72 8 85 15 105 4 130 1" fill="none" stroke="#e9c28b" strokeWidth="2" /></svg><span className="float-detail">Analytics in development</span></div>
    <span className="globe-caption">STYLIZED GLOBAL MARKET NETWORK</span>
  </div>;
}

function Hero() {
  const reduced = useReducedMotion();
  function move(e) { if (reduced) return; const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - b.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - b.top}px`); }
  return <motion.section className="hero cinematic" onPointerMove={move} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .7 }}>
    <div className="hero-grid" aria-hidden="true" />
    <div className="hero-copy">
      <motion.div className="hero-eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><span className="status-dot" /> QUANTITATIVE INVESTMENT INTELLIGENCE</motion.div>
      <h1>{['See beyond', 'the market.'].map((line, i) => <span className="headline-mask" key={line}><motion.span initial={{ y: reduced ? 0 : '105%' }} animate={{ y: 0 }} transition={{ duration: .85, delay: reduced ? 0 : .12 + i * .15, ease: [.22, 1, .36, 1] }}>{line}</motion.span></span>)}</h1>
      <motion.div initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : .5 }}><p>Explore global markets. Build your portfolio. Discover a more quantitative approach to investing.</p><motion.a whileHover={reduced ? {} : { scale: 1.035 }} whileTap={reduced ? {} : { scale: .97 }} className="hero-cta" href="#portfolio-builder">Explore markets <span aria-hidden="true">↗</span></motion.a><div className="hero-footnote">GLOBAL EQUITIES <span /> PORTFOLIO INTELLIGENCE</div></motion.div>
    </div><Globe />
  </motion.section>;
}

async function authPost(path, body={}) {
 const response=await fetch('/api/auth/'+path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)});
 const data=await response.json();if(!response.ok)throw Error(data.message||'Authentication failed.');return data.user;
}
function AccountDialog({mode,setMode,user,setUser}) {
 const dialog=useRef(null);const [name,setName]=useState('');const [pending,setPending]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{if(mode&&!dialog.current.open)dialog.current.showModal();},[mode]);
 async function signIn(credential){setPending(true);setError('');try{const next=await authPost('google',{credential});setUser(next);if(next.name)dialog.current.close();}catch(e){setError(e.message);}finally{setPending(false);}}
 async function save(e){e.preventDefault();setPending(true);setError('');try{setUser(await authPost('profile',{name}));dialog.current.close();}catch(e){setError(e.message);}finally{setPending(false);}}
 return <dialog ref={dialog} className="auth-dialog" aria-labelledby="account-title" onCancel={e=>{if(pending)e.preventDefault();}} onClose={()=>{setMode(null);setError('');setName('');}}>
 <div className="auth-top"><div className="auth-brand"><Logo /> Quantix</div><button autoFocus type="button" className="auth-close" aria-label="Close" disabled={pending} onClick={()=>dialog.current.close()}>×</button></div>
 <AnimatePresence mode="wait"><motion.div className="auth-content" key={user?'name':'welcome'} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}>
 {user ? <><h2 id="account-title">What should we <em>call you?</em></h2><p>Make your Quantix experience personal.</p><form className="auth-form" onSubmit={save}><label>Preferred name<input autoComplete="given-name" maxLength={60} required value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your name" /></label><button className="auth-next" disabled={pending||!name.trim()}>Get started →</button></form></> : <><h2 id="account-title">Welcome to <em>Quantix.</em></h2><p>A smarter approach to building your portfolio.</p><div className="google-button-wrap">{!pending&&<GoogleLogin onSuccess={r=>signIn(r.credential)} onError={()=>setError('Google sign-in failed. Please try again.')} text="continue_with" shape="pill" size="large" />}</div><small>No passwords required.</small></>}
 {pending&&<p role="status">Please wait…</p>}{error&&<p className="error" role="alert">{error}</p>}</motion.div></AnimatePresence><div className="auth-footer">Invest beyond borders</div></dialog>;
}

function flag(country) {
  const aliases = {
    'South Korea': 'KR',
    'Russia': 'RU',
    'Taiwan': 'TW',
    'Turkey': 'TR',
    'Vietnam': 'VN',
    'United States': 'US',
    'United Kingdom': 'GB'
  };

  const code =
    aliases[country] ||
    countries.getAlpha2Code(country, 'en');

  if (!code) return '🌐';

  return String.fromCodePoint(
    ...[...code].map(c => 127397 + c.charCodeAt(0))
  );
}
function AssetPicker({ markets, selectedIds, onSelect, onClose }) {
  const dialog = useRef(null);
  const [country, setCountry] = useState('');
  const [countryQuery, setCountryQuery] = useState('');
  const [query, setQuery] = useState('');
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { dialog.current.showModal(); }, []);
  useEffect(() => {
    if (!country) return;
    const controller = new AbortController();
    setLoading(true); setError(''); setStocks([]);
    const timer = setTimeout(async () => {
      try { const result = await fetchAPI('/api/stocks?' + new URLSearchParams({ country, q: query, limit: '50' }), controller.signal); if (!controller.signal.aborted) setStocks(result.stocks); }
      catch (e) { if (!controller.signal.aborted) setError(e.message); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [country, query]);
  return <dialog ref={dialog} className="asset-picker" onCancel={e => { e.preventDefault(); onClose(); }} aria-labelledby="picker-title">
    <div className="dialog-row"><h2 id="picker-title">Explore assets</h2><button type="button" className="secondary" onClick={onClose}>Close</button></div>
    <p className="note">Choose a market, then search its listed companies.</p>
    <label>Find a market<input autoFocus type="search" value={countryQuery} onChange={e => setCountryQuery(e.target.value)} placeholder="Search countries…" /></label>
    <div className="market-chips">{markets.filter(m => m.country.toLowerCase().includes(countryQuery.toLowerCase())).map(m => <button type="button" key={m.country} aria-pressed={country === m.country} onClick={() => { if (country === m.country && !query) return; setCountry(m.country); setQuery(''); setStocks([]); setLoading(true); }}>{flag(m.country)} {m.country}</button>)}</div>
    <label>Find a company<input type="search" disabled={!country} value={query} onChange={e => setQuery(e.target.value)} placeholder="Company or ticker…" /></label>
    <div className="picker-results" aria-live="polite">{!country ? <p className="note">Select a market to begin.</p> : loading ? <p>Searching assets…</p> : error ? <p className="error">{error}</p> : !stocks.length ? <p>No matching assets.</p> : stocks.map(stock => <button type="button" className="picker-stock" key={stock.id} disabled={selectedIds.includes(stock.id)} onClick={() => onSelect(stock)}><span className="asset-mark">{stock.symbol.slice(0, 2)}</span><span><strong>{stock.symbol}</strong><small>{stock.name} · {stock.exchange}</small></span><span>{selectedIds.includes(stock.id) ? 'Added' : '+'}</span></button>)}</div>
  </dialog>;
}

function StockQuote({ stock }) {
  const [quote, setQuote] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setQuote(null); setFailed(false);
    fetchAPI('/api/quote?' + new URLSearchParams({id:stock.id}), controller.signal)
      .then(data => { if (!controller.signal.aborted) setQuote(data); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [stock.id]);
  if (failed) return <small>Price unavailable</small>;
  if (!quote) return <small>Loading price…</small>;
  let price = `${quote.currency || ''} ${quote.price.toLocaleString('en', {minimumFractionDigits:2, maximumFractionDigits:6})}`;
  try { if (quote.currency) price = new Intl.NumberFormat('en', {style:'currency', currency:quote.currency, currencyDisplay:'symbol', maximumFractionDigits:6}).format(quote.price); } catch {}
  const change = quote.changePercent;
  return <div style={{marginTop:4, fontVariantNumeric:'tabular-nums'}}>
    <strong>{price}</strong>{change != null && <small style={{color:change > 0 ? '#237447' : change < 0 ? '#a83232' : 'inherit'}}> {change > 0 ? '+' : ''}{change.toFixed(2)}%</small>}
    <small style={{display:'block'}}>Latest available{quote.asOf ? ` · ${String(quote.asOf).replace('T', ' ')}` : ' · Date unavailable'}{Date.now() - quote.fetchedAt > 300000 ? ' · Cached' : ''}</small>
  </div>;
}

function BacktestResults({data, money}) {
  const values=data.history.flatMap(d=>[d.optimized,d.benchmark]);
  const low=Math.min(...values), high=Math.max(...values), span=high-low||1;
  const x=i=>72+i*620/Math.max(1,data.history.length-1);
  const y=v=>20+(high-v)*190/span;
  const points=key=>data.history.map((d,i)=>`${x(i)},${y(d[key])}`).join(' ');
  const pct=v=>`${v.toFixed(2)}%`;
  return <section className="panel backtest-results">
    <h2>Historical performance</h2><p className="note">{data.objective} · {data.strategy} · {data.testing_observations} test returns</p>
    <div className="bt-periods"><div><small>Training period</small><p>{data.training_start} to {data.training_end}</p></div><div><small>Testing period</small><p>{data.testing_start} to {data.testing_end}</p></div></div>
    <div className="bt-summary">{[['Optimized portfolio',data.optimized],['Equal weight benchmark',data.benchmark]].map(([label,m])=><div key={label}><small>{label}</small><strong>{money(m.final_value)}</strong><span className={m.total_return<0?'bt-negative':'bt-positive'}>{pct(m.total_return)}</span></div>)}</div>
    <div className="bt-legend"><span>● Optimized</span><span>● Equal weight</span></div>
    <svg className="bt-chart" viewBox="0 0 710 245" role="img" aria-label="Historical portfolio value compared with equal weight benchmark">
      {[0,.25,.5,.75,1].map(t=>{const v=high-t*span;return <g key={t}><line x1="72" x2="692" y1={y(v)} y2={y(v)} stroke="#ded6c9"/><text x="65" y={y(v)+4} textAnchor="end" fontSize="11" fill="currentColor">{new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(v)}</text></g>})}
      <polyline points={points('optimized')} fill="none" stroke="#9b743e" strokeWidth="2.5"/><polyline points={points('benchmark')} fill="none" stroke="#668579" strokeWidth="2.5"/>
      <text x="72" y="235" fontSize="11" fill="currentColor">{data.testing_start}</text><text x="692" y="235" textAnchor="end" fontSize="11" fill="currentColor">{data.testing_end}</text>
    </svg>
    <p>Excess return: <strong className={data.excess_return<0?'bt-negative':'bt-positive'}>{data.excess_return.toFixed(2)} percentage points</strong></p>
    <h3>Performance comparison</h3><div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Metric</th><th>Optimized</th><th>Equal weight</th></tr></thead><tbody>{[['Total return','total_return',pct],['Annual volatility','annual_volatility',pct],['Maximum drawdown','max_drawdown',pct],['Sharpe ratio','sharpe_ratio',v=>v.toFixed(4)],['Profit or loss','profit',money]].map(([label,key,format])=><tr key={key}><td>{label}</td><td>{format(data.optimized[key])}</td><td>{format(data.benchmark[key])}</td></tr>)}</tbody></table></div>
    <h3>Training allocation</h3><div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Asset</th><th>Weight</th><th>Amount</th></tr></thead><tbody>{data.allocation.map(a=><tr key={a.symbol}><td>{a.symbol.split(':').reverse().join(' · ')}</td><td>{pct(a.weight)}</td><td>{money(a.amount)}</td></tr>)}</tbody></table></div>
    <p className="note">Historical holdout simulation, not a forecast. Assumes fractional shares, entry at the final training close, no fees or rebalancing, and a zero risk-free rate. Corporate-action adjustments are unverified.</p>
  </section>;
}

function SimulationResults({data,money}) {
  const [day,setDay]=useState(data.horizon);
  const history=data.history, selected=history[Math.min(day,history.length-1)];
  const low=Math.min(...history.map(d=>d.p5)),high=Math.max(...history.map(d=>d.p95)),span=high-low||1;
  const x=i=>72+i*620/Math.max(1,history.length-1), y=v=>20+(high-v)*190/span;
  const line=k=>history.map((d,i)=>`${x(i)},${y(d[k])}`).join(' ');
  const band=(a,b)=>line(a)+' '+history.map((d,i)=>`${x(i)},${y(d[b])}`).reverse().join(' ');
  return <section className="panel backtest-results"><h2>Projected portfolio performance</h2><p className="note">{data.simulations.toLocaleString()} simulations · {data.horizon} trading days · {data.strategy}</p><p className="note">Historical inputs: {data.start_date} to {data.end_date} · {data.observations} observations</p>
  <div className="bt-summary">{[['Expected final value',money(data.expected_final_value)],['Median final value',money(data.median_final_value)],['Probability of profit',data.probability_of_profit.toFixed(2)+'%'],['Probability of loss',data.probability_of_loss.toFixed(2)+'%']].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
  <div className="mc-probability" aria-label="Simulated outcome probabilities"><span style={{width:data.probability_of_profit+'%'}}/><span style={{width:data.probability_of_loss+'%'}}/></div>
  <p className="note">Median · 25th–75th percentile · 5th–95th percentile</p>
  <svg className="bt-chart" viewBox="0 0 710 245" role="img" aria-label="Simulated portfolio percentile bands">
  {[0,.25,.5,.75,1].map(t=>{const v=high-t*span;return <g key={t}><line x1="72" x2="692" y1={y(v)} y2={y(v)} stroke="#ded6c9"/><text x="65" y={y(v)+4} textAnchor="end" fontSize="11" fill="currentColor">{new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(v)}</text></g>})}
  <polygon points={band('p95','p5')} fill="#b49a60" opacity=".18"/><polygon points={band('p75','p25')} fill="#b49a60" opacity=".35"/><polyline points={line('median')} fill="none" stroke="#9b743e" strokeWidth="2.5"/><line x1={x(day)} x2={x(day)} y1="20" y2="210" stroke="currentColor" strokeDasharray="4 4"/><text x="72" y="235" fontSize="11">Day 0</text><text x="692" y="235" textAnchor="end" fontSize="11">Day {data.horizon}</text></svg>
  <label className="mc-control">Inspect trading day {day}<input type="range" min="0" max={data.horizon} value={day} onChange={e=>setDay(Number(e.target.value))}/></label>
  <div className="bt-summary">{[['5th percentile',selected.p5],['Median',selected.median],['95th percentile',selected.p95]].map(([label,v])=><div key={label}><small>{label}</small><strong>{money(v)}</strong></div>)}</div>
  <h3>Downside risk at horizon</h3><div className="bt-summary"><div><small>95% Value at Risk (loss)</small><strong>{money(data.value_at_risk_95)}</strong></div><div><small>95% Expected Shortfall (loss)</small><strong>{money(data.expected_shortfall_95)}</strong></div></div>
  <p className="note">VaR is the 95th percentile of simulated losses; Expected Shortfall is the average loss in the worst 5% of outcomes. Negative loss values indicate gains.</p>
  <h3>Starting allocation</h3><div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Asset</th><th>Weight</th><th>Amount</th></tr></thead><tbody>{data.allocation.map(a=><tr key={a.symbol}><td>{a.symbol.split(':').reverse().join(' · ')}</td><td>{a.weight.toFixed(2)}%</td><td>{money(a.amount)}</td></tr>)}</tbody></table></div>
  <p className="note">Model-based estimates, not forecasts. Assumes correlated normally distributed log returns, stable historical parameters, fractional shares, no fees or rebalancing. Corporate-action adjustments are unverified. Results vary between runs.</p></section>;
}

function RiskResults({data,money}) {
  const fmt=(v,suffix='')=>v==null?'N/A':Number(v).toFixed(2)+suffix;
  const [shocks,setShocks]=useState({});
  const loss=data.capital*data.assets.reduce((sum,a)=>sum+a.weight/100*(shocks[a.symbol]||0)/100,0);
  return <section className="panel backtest-results"><h2>Portfolio risk profile</h2><p className="note">{data.objective} · {data.start_date} to {data.end_date} · {data.observations} observations</p>
  <div className="bt-summary">{[['Annual return',fmt(data.annual_return,'%')],['Annual volatility',fmt(data.annual_volatility,'%')],['Downside deviation',fmt(data.downside_deviation,'%')],['Maximum drawdown',fmt(data.max_drawdown,'%')],['Sortino ratio',fmt(data.sortino_ratio)],['Calmar ratio',fmt(data.calmar_ratio)],['Diversification ratio',fmt(data.diversification_ratio)],['Effective assets',fmt(data.effective_assets)],['Concentration index',data.concentration_index]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
  <h3>Daily downside risk</h3><div className="bt-summary"><div><small>95% historical VaR (loss)</small><strong>{money(data.daily_var_95)}</strong></div><div><small>95% historical expected shortfall (loss)</small><strong>{money(data.daily_cvar_95)}</strong></div></div><p className="note">One-day estimates from historical returns. Negative losses indicate gains.</p>
  <h3>Risk contribution by asset</h3><div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Asset</th><th>Weight</th><th>Annual volatility</th><th>Risk contribution</th></tr></thead><tbody>{data.assets.map(a=><tr key={a.symbol}><td>{a.symbol.split(':').reverse().join(' · ')}</td><td>{fmt(a.weight,'%')}</td><td>{fmt(a.annual_volatility,'%')}</td><td>{fmt(a.risk_contribution,'%')}</td></tr>)}</tbody></table></div><p className="note">Risk contribution measures each asset's share of portfolio variance. Negative contributions can offset risk.</p>
  <h3>Stress testing</h3><div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Scenario</th><th>Return</th><th>Loss</th><th>Remaining value</th></tr></thead><tbody>{data.stress_tests.map(a=><tr key={a.scenario}><td>{a.scenario}</td><td>{fmt(a.portfolio_return,'%')}</td><td>{money(a.loss)}</td><td>{money(a.remaining_value)}</td></tr>)}</tbody></table></div>
  <h3>Custom stress test</h3>{data.assets.map(a=><label key={a.symbol} className="mc-control">{a.symbol.split(':').reverse().join(' · ')} decline: {shocks[a.symbol]||0}%<input type="range" min="0" max="100" step="5" value={shocks[a.symbol]||0} onChange={e=>setShocks(old=>({...old,[a.symbol]:Number(e.target.value)}))}/></label>)}<div className="bt-summary"><div><small>Estimated loss</small><strong>{money(loss)}</strong></div><div><small>Remaining capital</small><strong>{money(data.capital-loss)}</strong></div></div>
  <p className="note">Historical estimates assume constant weights through daily rebalancing, 252 trading days per year, zero risk-free rate and no fees. Stress tests assume instantaneous price declines, not forecasts. Corporate-action adjustments are unverified.</p></section>;
}

function PortfolioAssistant({stocks,capital,currency,objective,analysis,backtest,simulation,risk}) {
  const [question,setQuestion]=useState('');
  const [answer,setAnswer]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef(null);
  const [runs,setRuns]=useState([]);
  const [runId,setRunId]=useState('');
  const [runsError,setRunsError]=useState('');
  useEffect(()=>{const controller=new AbortController();fetchAPI('/api/backtest-runs',controller.signal).then(d=>{if(!controller.signal.aborted)setRuns(d.runs);}).catch(e=>{if(!controller.signal.aborted)setRunsError(e.message);});return()=>controller.abort();},[]);
  const chosen=runs.find(r=>r.id===runId);
  useEffect(()=>{request.current?.abort();setAnswer('');setError('');setBusy(false);return ()=>request.current?.abort();},[stocks,capital,currency,objective,analysis,backtest,simulation,risk,runId]);
  const compact=data=>{if(!data)return null;const {history,covariance,...summary}=data;return summary;};
  async function ask(e){
    e.preventDefault();if(busy||!question.trim())return;
    const controller=new AbortController();request.current?.abort();request.current=controller;
    setBusy(true);setError('');setAnswer('');
    try{const response=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({question,context:chosen?{stocks:chosen.stocks,capital:chosen.capital,currency:chosen.currency,objective:chosen.objective,backtest:chosen.backtest}: {stocks:stocks.map(({symbol,country})=>({symbol,country})),capital:Number(capital),currency,objective,optimization:compact(analysis),backtest:compact(backtest),simulation:compact(simulation),risk:compact(risk)}})});const data=await response.json();if(!response.ok)throw Error(data.message||'Assistant unavailable.');if(!controller.signal.aborted)setAnswer(data.answer);}
    catch(e){if(!controller.signal.aborted)setError(e.message);}finally{if(!controller.signal.aborted)setBusy(false);}
  }
  return <section className="panel ai-panel"><h2>Understand your portfolio</h2><p>Ask Quantix to explain your results in plain English.</p><div className="ai-context"><label htmlFor="ai-run">Analysis selection</label><select id="ai-run" value={runId} onChange={e=>setRunId(e.target.value)}><option value="">Current portfolio and analyses</option>{runs.map(r=><option key={r.id} value={r.id}>{r.stocks.map(s=>s.symbol).join(', ')} · {r.currency} {Number(r.capital).toLocaleString()} · {r.objective} · {r.backtest.testing_start} to {r.backtest.testing_end} · {new Date(r.created_at).toLocaleString()}</option>)}</select>{runsError&&<p role="alert">{runsError}</p>}<strong>{(chosen?.stocks||stocks).map(s=>s.symbol).join(', ')||'No portfolio selected'}</strong><p className="note">Available analysis: {(chosen?'Selected historical backtest':[analysis&&'Optimization',backtest&&'Backtesting',simulation&&'Monte Carlo',risk&&'Risk analysis'].filter(Boolean).join(' · '))||'None yet. Run an analysis for portfolio-specific explanations.'}</p></div><div className="ai-prompts">{['Explain my portfolio allocation','What are my biggest risks?','Explain my simulation results','Why did my backtest perform this way?'].map(q=><button type="button" className="secondary" key={q} disabled={busy} onClick={()=>setQuestion(q)}>{q}</button>)}</div><form onSubmit={ask} className="ai-form"><label htmlFor="ai-question">Your question</label><textarea id="ai-question" value={question} maxLength={2000} rows={4} onChange={e=>setQuestion(e.target.value)} placeholder="What does my Sharpe ratio mean?"/><p className="note">Your question and selected portfolio analysis are sent to Google Gemini when you submit. Account details are not included.</p><button disabled={busy||!question.trim()}>{busy?'Analyzing…':'Ask Quantix'}</button></form>{error&&<p role="alert" className="bt-negative">{error}</p>}{answer&&<div className="ai-answer" aria-live="polite"><h3>Quantix explanation</h3><p>{answer}</p></div>}<p className="note">AI explanations may contain errors. Verify against the original analytics. Not a financial advisor.</p></section>;
}

function App() {
  const [markets, setMarkets] = useState([]);
  const [marketsLoading, setMarketsLoading] = useState(true);
  const [marketsError, setMarketsError] = useState('');
  const [retry, setRetry] = useState(0);

  const [selectedStocks, setSelectedStocks] = useState([]);
  const [picker, setPicker] = useState(false);
  const [capital, setCapital] = useState('1000000');
  const [currency, setCurrency] = useState('NGN');
  const [objective, setObjective] = useState('Balanced');
  const [showResults, setShowResults] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analysisError, setAnalysisError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const analysisRequest = useRef(null);
  const [risk,setRisk]=useState(null);
  const [riskError,setRiskError]=useState('');
  const [riskLoading,setRiskLoading]=useState(false);
  const riskRequest=useRef(null);
  useEffect(()=>{riskRequest.current?.abort();setRisk(null);setRiskError('');setRiskLoading(false);return ()=>riskRequest.current?.abort();},[selectedStocks,capital,currency,objective]);
  async function runRisk(){
    if(!canCompare||!dashboard||riskLoading)return;
    const controller=new AbortController();riskRequest.current?.abort();riskRequest.current=controller;
    setRiskLoading(true);setRiskError('');setRisk(null);
    try{const response=await fetch('/api/risk',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({stocks:selectedStocks.map(({symbol,country})=>({symbol,country})),capital:Number(capital),currency,objective})});const data=await response.json();if(!response.ok)throw new Error(data.message||'Risk failed.');if(!Array.isArray(data.assets)||!Array.isArray(data.stress_tests))throw new Error('Invalid risk response.');if(!controller.signal.aborted)setRisk(data);}
    catch(error){if(!controller.signal.aborted)setRiskError(error.message);}
    finally{if(!controller.signal.aborted)setRiskLoading(false);}
  }
  const [simulation,setSimulation]=useState(null);
  const [simulationError,setSimulationError]=useState('');
  const [simulating,setSimulating]=useState(false);
  const [horizon,setHorizon]=useState(252);
  const [simulationCount,setSimulationCount]=useState(10000);
  const simulationRequest=useRef(null);
  useEffect(()=>{simulationRequest.current?.abort();setSimulation(null);setSimulationError('');setSimulating(false);return ()=>simulationRequest.current?.abort();},[selectedStocks,capital,currency,objective,horizon,simulationCount]);
  async function runSimulation(){
    if(!canCompare||!dashboard||simulating)return;
    const controller=new AbortController();simulationRequest.current?.abort();simulationRequest.current=controller;
    setSimulating(true);setSimulationError('');setSimulation(null);
    try{const response=await fetch('/api/simulate',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({stocks:selectedStocks.map(({symbol,country})=>({symbol,country})),capital:Number(capital),currency,objective,horizon,simulations:simulationCount})});const data=await response.json();if(!response.ok)throw new Error(data.message||'Simulation failed.');if(!Array.isArray(data.history)||data.history.length!==horizon+1)throw new Error('Invalid simulation response.');if(!controller.signal.aborted)setSimulation(data);}
    catch(error){if(!controller.signal.aborted)setSimulationError(error.message);}
    finally{if(!controller.signal.aborted)setSimulating(false);}
  }
  const backtestRequest = useRef(null);
  const [backtest,setBacktest]=useState(null);
  const [backtestError,setBacktestError]=useState('');
  const [backtesting,setBacktesting]=useState(false);
  useEffect(()=>{backtestRequest.current?.abort();setBacktest(null);setBacktestError('');setBacktesting(false);return ()=>backtestRequest.current?.abort();},[selectedStocks,capital,currency,objective]);
  async function runBacktest(){
    if(!canCompare||!dashboard||backtesting)return;
    const controller=new AbortController();backtestRequest.current?.abort();backtestRequest.current=controller;
    setBacktesting(true);setBacktestError('');setBacktest(null);
    try{const response=await fetch('/api/backtest',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({stocks:selectedStocks.map(({symbol,country})=>({symbol,country})),capital:Number(capital),currency,objective})});const data=await response.json();if(!response.ok)throw new Error(data.message||'Backtesting failed.');if(!controller.signal.aborted)setBacktest(data);}
    catch(error){if(!controller.signal.aborted)setBacktestError(error.message);}
    finally{if(!controller.signal.aborted)setBacktesting(false);}
  }
  const [accountMode, setAccountMode] = useState(null);
  const [user,setUser]=useState(null);
  const [dashboardTab,setDashboardTab]=useState("Overview");
  const dashboard = Boolean(user?.name);
  const [saved,setSaved]=useState([]);
  const [savedName,setSavedName]=useState('');
  const [savedId,setSavedId]=useState(null);
  const [savedError,setSavedError]=useState('');
  const [savedBusy,setSavedBusy]=useState(false);
  const [savedNotice,setSavedNotice]=useState('');
  const savedSession=useRef(null);
  useEffect(()=>{savedSession.current=user?.sub;setSaved([]);setSavedId(null);setSavedName('');setSavedError('');setSavedNotice('');setSavedBusy(false);},[user?.sub]);
  useEffect(()=>{if(!dashboard||dashboardTab!=='Saved portfolios')return;const controller=new AbortController();setSavedBusy(true);setSavedError('');fetchAPI('/api/portfolios',controller.signal).then(d=>{if(!controller.signal.aborted)setSaved(d.portfolios);}).catch(e=>{if(!controller.signal.aborted)setSavedError(e.message);}).finally(()=>{if(!controller.signal.aborted)setSavedBusy(false);});return()=>{controller.abort();setSavedBusy(false);};},[dashboard,dashboardTab,user?.sub]);
  async function savePortfolio(copy=false){
    if(savedBusy||!canCompare||!savedName.trim())return;
    const owner=user?.sub;setSavedBusy(true);setSavedError('');setSavedNotice('');
    try{const id=copy?null:savedId;const response=await fetch('/api/portfolios'+(id?'/'+id:''),{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:savedName,stocks:selectedStocks,capital:Number(capital),currency,objective})});const data=await response.json();if(!response.ok)throw Error(data.message||'Unable to save.');if(savedSession.current!==owner)return;setSavedId(data.id);setSavedNotice('Portfolio saved.');}
    catch(e){if(savedSession.current===owner)setSavedError(e.message);}finally{if(savedSession.current===owner)setSavedBusy(false);}
  }
  function openSaved(p){setSelectedStocks(p.stocks);setCapital(String(p.capital));setCurrency(p.currency);setObjective(p.objective);setSavedId(p.id);setSavedName(p.name);setSavedNotice('');setSavedError('');setDashboardTab('Portfolio Studio');}
  async function deleteSaved(p){if(savedBusy||!window.confirm('Delete '+p.name+'?'))return;const owner=user?.sub;setSavedBusy(true);setSavedError('');try{const r=await fetch('/api/portfolios/'+p.id,{method:'DELETE'});const d=await r.json();if(!r.ok)throw Error(d.message);if(savedSession.current!==owner)return;setSaved(v=>v.filter(x=>x.id!==p.id));if(savedId===p.id){setSavedId(null);setSavedName('');}}catch(e){if(savedSession.current===owner)setSavedError(e.message);}finally{if(savedSession.current===owner)setSavedBusy(false);}}
  const workspaceDrawer = useRef(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  function closeWorkspace() { workspaceDrawer.current?.close(); }
  function openWorkspace() { const drawer = workspaceDrawer.current; if (drawer && !drawer.open) { drawer.showModal(); setWorkspaceOpen(true); } }
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px)');
    const resize = () => { if (!media.matches) closeWorkspace(); };
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, []);
  const tabs = [["Overview","▦"],["Portfolio Studio","◈"],["Saved portfolios","▤"],["Markets","◎"],["Optimization","↗"],["Backtesting","◷"],["Monte Carlo","∿"],["Risk analysis","◇"],["AI assistant","✧"]];
  const [authLoading,setAuthLoading]=useState(true);
  const [authError,setAuthError]=useState('');
  useEffect(()=>{fetchAPI('/api/auth/me').then(data=>setUser(data.user)).catch(()=>setAuthError('Could not restore session.')).finally(()=>setAuthLoading(false));},[]);
  async function logout(){try{await authPost('logout');closeWorkspace();setUser(null);setAuthError('');setDashboardTab('Overview');setSelectedStocks([]);setCapital('1000000');setCurrency('NGN');setObjective('Balanced');setShowResults(false);setPicker(false);}catch(e){setAuthError(e.message);}}
  const selectedIds = selectedStocks.map(stock => stock.id);
  const canCompare = selectedStocks.length >= 2 && Number.isFinite(Number(capital)) && Number(capital) >= 0.01;
  const palette = ['#e9c28b', '#b4c6a0', '#a6b8d4', '#d6a5a0', '#bba8d5', '#e2d6a0'];
  const money = value => new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  useEffect(() => { analysisRequest.current?.abort(); setShowResults(false); setAnalysis(null); setAnalysisError(''); setAnalyzing(false); return () => analysisRequest.current?.abort(); }, [selectedStocks, capital, currency, objective, user?.sub]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMarkets() {
      setMarketsLoading(true);
      setMarketsError('');

      try {
        const result = await fetchAPI(
          '/api/markets',
          controller.signal
        );

        if (!controller.signal.aborted) {
          setMarkets(result.markets);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setMarketsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setMarketsLoading(false);
        }
      }
    }

    loadMarkets();

    return () => controller.abort();
  }, [retry]);

  async function compare(event) {
    event.preventDefault();
    if (!canCompare || analyzing) return;
    if (!dashboard) { setAccountMode('login'); return; }
    const controller = new AbortController();
    analysisRequest.current?.abort(); analysisRequest.current = controller;
    setAnalyzing(true); setAnalysisError(''); setAnalysis(null); setShowResults(false);
    try {
      const response = await fetch('/api/optimize', {method:'POST', headers:{'Content-Type':'application/json'}, signal:controller.signal, body:JSON.stringify({stocks:selectedStocks.map(({symbol,country})=>({symbol,country})),capital:Number(capital),currency,objective})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Optimization failed.');
      if (!controller.signal.aborted) { setAnalysis(data); setShowResults(true); }
    } catch (error) { if (!controller.signal.aborted) setAnalysisError(error.message); }
    finally { if (!controller.signal.aborted) setAnalyzing(false); }
  }

  const totalStocks = markets.reduce(
    (total, market) => total + market.stockCount,
    0
  );

  return (
    <>
      <header>
        <div className="wrap header-row">
          <div className="brand">
            {dashboard && <button type="button" className="workspace-toggle" aria-label="Open workspace menu" aria-expanded={workspaceOpen} aria-controls="workspace-drawer" onClick={openWorkspace}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>}
            <Logo />
            Quantix
          </div>

          <nav className="actions" aria-label="Account">
            {authLoading ? <small>Loading account…</small> : user ? <><details className="profile-menu"><summary>{user.picture&&<img src={user.picture} alt="" referrerPolicy="no-referrer"/>}<span>{user.name||'Complete setup'}</span> ▾</summary><div className="profile-dropdown"><small>{user.email}</small>{!user.name&&<button onClick={()=>setAccountMode('signup')}>Complete setup</button>}<button className="secondary" onClick={logout}>Log out</button></div></details></> : <>
            <button
              className="secondary"
              onClick={() => setAccountMode('login')}
            >
              Log in
            </button>

            <button
              onClick={() => setAccountMode('signup')}
            >
              Sign up
            </button>
            </>} {authError&&<small role="alert">{authError}</small>}
          </nav>
        </div>
      </header>

      <main className={dashboard ? "wrap dashboard-shell" : "wrap"}>
        {dashboard && <aside className="dashboard-sidebar"><div className="dash-label">Workspace</div><nav aria-label="Dashboard">{tabs.map(([label,mark])=><button key={label} type="button" aria-current={dashboardTab===label?'page':undefined} onClick={()=>setDashboardTab(label)}><span aria-hidden="true">{mark}</span>{label}</button>)}</nav><div className="dash-sidebar-footer"><span className="dash-label">Supported markets</span><p>🇺🇸 United States</p><p>🇳🇬 Nigeria</p></div></aside>}
        {dashboard && <dialog ref={workspaceDrawer} id="workspace-drawer" className="dashboard-sidebar workspace-drawer" aria-labelledby="workspace-title" onClose={()=>setWorkspaceOpen(false)} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeWorkspace();}}}><div className="workspace-drawer-top"><div id="workspace-title" className="dash-label">Workspace</div><button type="button" className="workspace-close" aria-label="Close workspace menu" onClick={closeWorkspace}>×</button></div><nav aria-label="Dashboard">{tabs.map(([label,mark])=><button key={label} type="button" aria-current={dashboardTab===label?'page':undefined} onClick={()=>{setDashboardTab(label);closeWorkspace();}}><span aria-hidden="true">{mark}</span>{label}</button>)}</nav><div className="dash-sidebar-footer"><span className="dash-label">Supported markets</span><p>🇺🇸 United States</p><p>🇳🇬 Nigeria</p></div></dialog>}
        <div className="dashboard-content">
        {authLoading ? <p className="note">Restoring your session…</p> : !dashboard ? <><Hero />
        <div className="market-ribbon" aria-label="Global market regions"><div className="ribbon-track">{[0, 1].map(copy => <div className="ribbon-group" key={copy} aria-hidden={copy === 1}>{['AMERICAS', 'EUROPE', 'AFRICA', 'ASIA', 'OCEANIA'].map(region => <span key={region}><i /> {region}</span>)}</div>)}</div></div></> : <motion.div className="dash-heading" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}><h1>{dashboardTab === "Overview" ? `Welcome, ${user.name}` : dashboardTab}</h1></motion.div>}

        {!authLoading && (!dashboard || ["Overview","Markets"].includes(dashboardTab)) && <motion.section className="market-stats" {...reveal}>
          <div className="stat-card">
            <small>Available markets</small>
            <strong>
              {marketsLoading || marketsError
                ? '—'
                : <Counter value={markets.length} />}
            </strong>
          </div>

          <div className="stat-card">
            <small>Listed securities</small>
            <strong>
              {marketsLoading || marketsError
                ? '—'
                : <Counter value={totalStocks} />}
            </strong>
          </div>

          <div className="stat-card">
            <small>Stocks per portfolio</small>
            <strong><Counter value={maxStocks} /></strong>
          </div>
        </motion.section>}
        {dashboard && dashboardTab === "Overview" && <section className="dash-overview"><div className="dash-feature"><h2>Build your next portfolio.</h2><p>Compare assets across the US and Nigeria and define your investment objective.</p><button onClick={()=>setDashboardTab('Portfolio Studio')}>Open Portfolio Studio →</button></div><div className="dash-feature dash-light"><h2>Saved portfolios</h2><p>Save and revisit your investment configurations.</p><button className="secondary" onClick={()=>setDashboardTab('Saved portfolios')}>View portfolios →</button></div></section>}
        {dashboard && dashboardTab === "Markets" && <section className="panel dash-market-list"><h2>Supported markets</h2>{markets.map(m=><div key={m.country}><strong>{flag(m.country)} {m.country}</strong><span>{m.stockCount.toLocaleString()} securities</span></div>)}{marketsError && <button onClick={()=>setRetry(v=>v+1)}>Retry market data</button>}<button onClick={()=>setDashboardTab('Portfolio Studio')}>Explore assets in Portfolio Studio →</button></section>}
        {dashboard && !['Overview','Markets','Portfolio Studio','Backtesting','Monte Carlo','Risk analysis','Saved portfolios','AI assistant'].includes(dashboardTab) && <section className="panel dash-placeholder"><p>{{'Saved portfolios':'Save and revisit your portfolio configurations.','Optimization':'Calculate asset allocations based on risk and expected returns.','Backtesting':'Evaluate strategies using historical market data.','Risk analysis':'Understand portfolio volatility and downside exposure.','AI assistant':'Explore and interpret portfolio analytics.'}[dashboardTab]}</p><p className="note">This feature is not connected yet.</p><button className="secondary" onClick={()=>setDashboardTab('Portfolio Studio')}>Open Portfolio Studio →</button></section>}
        {dashboard && dashboardTab==='AI assistant' && <PortfolioAssistant key={user?.sub} stocks={selectedStocks} capital={capital} currency={currency} objective={objective} analysis={analysis} backtest={backtest} simulation={simulation} risk={risk}/>}
        {dashboard && dashboardTab==='Saved portfolios' && <section className="panel saved-panel"><h2>Saved portfolios</h2><p>Reopen a portfolio and run fresh analysis.</p><button onClick={()=>{setSavedId(null);setSavedName('');setSavedNotice('');setSavedError('');setSelectedStocks([]);setCapital('1000000');setCurrency('NGN');setObjective('Balanced');setDashboardTab('Portfolio Studio');}}>New portfolio</button>{savedBusy&&<p role="status">Loading or updating portfolios…</p>}{savedError&&<p role="alert" className="error">{savedError}</p>}{!savedBusy&&!saved.length&&<p className="note">No saved portfolios yet.</p>}<div className="saved-list">{saved.map(p=><article className="saved-item" key={p.id}><div><h3>{p.name}</h3><p>{p.stocks.map(s=>s.symbol).join(', ')}</p><p className="note">{new Intl.NumberFormat('en',{style:'currency',currency:p.currency}).format(p.capital)} · {p.objective}</p><small>Updated {new Date(p.updated_at).toLocaleDateString()}</small></div><div className="bt-actions"><button disabled={savedBusy} onClick={()=>openSaved(p)}>Open / edit</button><button disabled={savedBusy} className="secondary" onClick={()=>deleteSaved(p)}>Delete</button></div></article>)}</div></section>}
        {dashboard && dashboardTab==='Risk analysis' && <><section className="panel bt-config"><h2>Analyze portfolio risk</h2><p>Understand downside exposure and which assets contribute most to risk.</p><p>{selectedStocks.map(s=>s.symbol).join(', ')||'No assets selected'}</p><p className="note">{money(Number(capital)||0)} · {objective}</p><div className="bt-actions"><button className="secondary" onClick={()=>setDashboardTab('Portfolio Studio')}>Edit portfolio</button><button disabled={!canCompare||riskLoading} onClick={runRisk}>{riskLoading?'Analyzing…':'Run risk analysis'}</button></div>{!canCompare&&<p className="note">Select at least two assets and enter positive capital.</p>}{riskError&&<p role="alert" className="bt-negative">{riskError}</p>}</section>{risk&&<RiskResults data={risk} money={money}/>}</>}
        {dashboard && dashboardTab==='Monte Carlo' && <><section className="panel bt-config"><h2>Simulate your portfolio</h2><p>Explore possible future outcomes using correlated historical returns.</p><p>{selectedStocks.map(s=>s.symbol).join(', ')||'No assets selected'}</p><p className="note">{money(Number(capital)||0)} · {objective}</p><div className="mc-settings"><label className="mc-control">Time horizon<select value={horizon} onChange={e=>setHorizon(Number(e.target.value))}>{[[21,'1 month'],[63,'3 months'],[126,'6 months'],[252,'1 year'],[504,'2 years'],[756,'3 years']].map(([v,l])=><option key={v} value={v}>{l} ({v} trading days)</option>)}</select></label><label className="mc-control">Simulations<select value={simulationCount} onChange={e=>setSimulationCount(Number(e.target.value))}>{[1000,5000,10000,20000].map(v=><option key={v} value={v}>{v.toLocaleString()}</option>)}</select></label></div><div className="bt-actions"><button className="secondary" onClick={()=>setDashboardTab('Portfolio Studio')}>Edit portfolio</button><button disabled={!canCompare||simulating} onClick={runSimulation}>{simulating?'Simulating…':'Run simulation'}</button></div>{!canCompare&&<p className="note">Select at least two assets and enter a positive capital amount.</p>}{simulationError&&<p role="alert" className="bt-negative">{simulationError}</p>}{simulating&&<p role="status">Fetching historical data and simulating outcomes…</p>}</section>{simulation&&<SimulationResults data={simulation} money={money}/>}</>}
        {dashboard && dashboardTab==='Backtesting' && <><section className="panel bt-config"><h2>Test your portfolio</h2><p>Compare your optimized allocation with an equal weight benchmark using unseen historical prices.</p><p>{selectedStocks.map(s=>s.symbol).join(', ') || 'No assets selected'}</p><p className="note">{money(Number(capital)||0)} · {objective} · 80/20 chronological split</p><div className="bt-actions"><button className="secondary" onClick={()=>setDashboardTab('Portfolio Studio')}>Edit portfolio</button><button disabled={!canCompare||backtesting} onClick={runBacktest}>{backtesting?'Running backtest…':'Run backtest'}</button></div>{!canCompare&&<p className="note">Select at least two assets and enter a positive capital amount in Portfolio Studio.</p>}{backtestError&&<p role="alert" className="bt-negative">{backtestError}</p>}{backtesting&&<p role="status">Fetching historical data and evaluating performance…</p>}</section>{backtest&&<BacktestResults data={backtest} money={money}/>}</>}
        {!authLoading && (!dashboard || dashboardTab === 'Portfolio Studio') && <><motion.section id="portfolio-builder" className="panel studio" {...reveal}>
          <div className="studio-heading"><div><h2>{dashboard ? "Build your portfolio" : "Portfolio Studio"}</h2><p>Choose assets from the US and Nigeria.</p></div></div>
          {marketsLoading ? <div className="loading-state"><div className="spinner" /><p>Loading stock markets…</p></div> : marketsError ? <div className="loading-state"><p className="error">{marketsError}</p><button type="button" className="secondary" onClick={() => setRetry(v => v + 1)}>Try again</button></div> :
            <form className="studio-layout" onSubmit={compare}>
              <div className="studio-controls">
                <div className="studio-block"><div className="studio-kicker">Investment capital</div><div className="capital-row"><label>Amount<span className="capital-input"><span aria-hidden="true" className="capital-symbol">{currencyDetails[currency][1]}</span><input type="text" inputMode="decimal" required value={capital.split(".").map((part, i) => i === 0 ? part.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : part).join(".")} onChange={e => { const raw = e.target.value.replace(/,/g, ""); if (/^\d*(?:\.\d{0,2})?$/.test(raw)) setCapital(raw); }} /></span></label><label>Currency<select value={currency} onChange={e => setCurrency(e.target.value)}>{Object.entries(currencyDetails).map(([c, details]) => <option key={c} value={c}>{details[0]} {c}</option>)}</select></label></div></div>
                <div className="studio-block"><div className="studio-line"><div className="studio-kicker">Select assets</div><small>{selectedStocks.length} of {maxStocks}</small></div>
                  <div className="asset-list"><AnimatePresence initial={false}>{selectedStocks.map((stock, i) => <motion.div layout key={stock.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="studio-asset"><span className="asset-mark" style={{ color: palette[i] }}>{stock.symbol.slice(0, 2)}</span><div><strong>{stock.symbol}</strong><small>{stock.name}</small><small>{flag(stock.country)} {stock.country} · {stock.exchange}</small><StockQuote stock={stock} /></div><button type="button" aria-label={'Remove ' + stock.symbol} onClick={() => setSelectedStocks(v => v.filter(s => s.id !== stock.id))}>×</button></motion.div>)}</AnimatePresence></div>
                  <button className="add-asset" type="button" disabled={selectedStocks.length >= maxStocks} onClick={() => setPicker(true)}><span>＋</span> Explore & add assets <span>↗</span></button>
                </div>
                <div className="studio-block"><div className="studio-kicker">Investment objective</div><div className="objective-grid">{[['Low risk', 'Preserve capital'], ['Balanced', 'Balance risk & return'], ['Growth', 'Seek higher returns']].map(([name, desc]) => <button type="button" key={name} aria-pressed={objective === name} onClick={() => setObjective(name)}><strong>{name}</strong><small>{desc}</small></button>)}</div></div>
              </div>
              <aside className="studio-preview"><div className="studio-kicker">Portfolio composition</div><div className="allocation-ring" style={{ background: selectedStocks.length ? 'conic-gradient(' + selectedStocks.map((_, i) => `${palette[i]} ${i / selectedStocks.length * 100}% ${(i + 1) / selectedStocks.length * 100}%`).join(',') + ')' : '#e7dccb' }}><div><strong>{selectedStocks.length}</strong><small>Assets</small></div></div><div className="studio-kicker">{money(Math.max(0, Number(capital) || 0))}</div><p>Initial allocation (not optimized)</p><div className="allocation-list">{selectedStocks.map((stock, i) => <div key={stock.id}><span><i style={{ background: palette[i] }} />{stock.symbol}</span><span>{(100 / selectedStocks.length).toFixed(1)}%</span></div>)}</div><div className="studio-line"><small>Setup progress</small><small>{selectedStocks.length} of 6</small></div><div className="progress-track"><motion.div className="progress-fill" animate={{ width: `${selectedStocks.length / 6 * 100}%` }} /></div><button className="studio-submit" disabled={!canCompare || analyzing}>{analyzing ? "Analyzing…" : "Optimize portfolio"} <span>→</span></button><small className="studio-disclaimer">{canCompare ? 'Historical analysis may take a moment.' : 'Select at least two assets and enter a positive amount.'}</small></aside>
            </form>}
          {dashboard&&<div className="saved-editor"><h3>{savedId?'Update saved portfolio':'Save portfolio'}</h3><label>Portfolio name<input value={savedName} maxLength={80} placeholder="e.g. Nigerian growth portfolio" onChange={e=>{setSavedName(e.target.value);setSavedNotice('');}} /></label><div className="bt-actions"><button type="button" disabled={!canCompare||!savedName.trim()||savedBusy} onClick={()=>savePortfolio()}>{savedId?'Update portfolio':'Save portfolio'}</button>{savedId&&<button type="button" className="secondary" disabled={!canCompare||!savedName.trim()||savedBusy} onClick={()=>savePortfolio(true)}>Save as new</button>}<button type="button" className="secondary" disabled={savedBusy} onClick={()=>setDashboardTab('Saved portfolios')}>View saved</button></div>{savedNotice&&<p role="status">{savedNotice}</p>}{savedError&&<p role="alert" className="error">{savedError}</p>}</div>}
          {analysisError && <p role="alert" className="error">{analysisError}</p>}
        </motion.section>
        {picker && <AssetPicker markets={markets} selectedIds={selectedIds} onClose={() => setPicker(false)} onSelect={stock => { setSelectedStocks(v => v.length < maxStocks && !v.some(s => s.id === stock.id) ? [...v, stock] : v); setPicker(false); }} />}

        <AnimatePresence>{showResults && analysis && (
          <motion.section className="panel optimization-results" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
            <h2>Optimized portfolio</h2>
            <p className="note">{analysis.objective} · {analysis.observations} price observations · {analysis.start_date} to {analysis.end_date}</p>
            <div className="optimization-metrics">
              {[['Expected annual return',analysis.expected_return+'%'],['Annual volatility',analysis.annual_volatility+'%'],['Sharpe ratio',analysis.sharpe_ratio]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}
            </div>
            <h3>Capital allocation</h3>
            <div className="optimization-bar">{analysis.allocation.map((a,i)=><div key={a.symbol} style={{width:a.weight+'%',background:palette[i]}} title={a.symbol+' '+a.weight+'%'}/>)}</div>
            <div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Asset</th><th>Weight</th><th>Amount</th></tr></thead><tbody>{analysis.allocation.map(a=><tr key={a.symbol}><td>{a.symbol.split(':').reverse().join(' · ')}</td><td>{a.weight.toFixed(2)}%</td><td>{money(a.amount)}</td></tr>)}</tbody></table></div>
            <button type="button" className="secondary" onClick={()=>setDashboardTab("Backtesting")}>Backtest this portfolio</button>
            <button type="button" className="secondary" onClick={()=>setDashboardTab("Monte Carlo")}>Simulate this portfolio</button>
            <button type="button" className="secondary" onClick={()=>setDashboardTab("Risk analysis")}>Analyze portfolio risk</button><h3>Correlation matrix</h3>
            <div className="portfolio-table-wrap"><table className="portfolio-table"><thead><tr><th>Asset</th>{analysis.allocation.map(a=><th key={a.symbol}>{a.symbol.split(':').pop()}</th>)}</tr></thead><tbody>{analysis.allocation.map(a=><tr key={a.symbol}><th>{a.symbol.split(':').pop()}</th>{analysis.allocation.map(b=><td key={b.symbol}>{analysis.correlation[a.symbol]?.[b.symbol]?.toFixed(2) ?? 'N/A'}</td>)}</tr>)}</tbody></table></div>
            <p className="note">Historical price-based estimates, not guaranteed returns. Assumes fractional allocations, no fees and a zero risk-free rate. Corporate-action adjustments are not verified.</p>
          </motion.section>
        )}</AnimatePresence></>}
        </div>
      </main>

      <AccountDialog
        mode={accountMode}
        setMode={setAccountMode}
        user={user} setUser={setUser}
      />
    </>
  );
}

createRoot(document.getElementById('root')).render(<GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}><MotionConfig reducedMotion="user"><App /></MotionConfig></GoogleOAuthProvider>);