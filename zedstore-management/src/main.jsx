import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('ZED STORE render failed:', error, info); }
  render() {
    if (this.state.error) return <main style={{minHeight:'100vh',padding:24,display:'grid',placeContent:'center',background:'#08111f',color:'#f8fafc',fontFamily:'Arial,sans-serif'}}>
      <section style={{width:'min(560px,90vw)',padding:24,border:'1px solid #334155',borderRadius:16,background:'#111c2d'}}>
        <h2>ZED STORE açılış xətası</h2><p>Tətbiqdə xəta baş verdi. Xəta məlumatı:</p>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',color:'#fca5a5',fontSize:13}}>{String(this.state.error?.message || this.state.error)}</pre>
        <button onClick={()=>window.location.reload()} style={{padding:'12px 18px',border:0,borderRadius:10,background:'#1677ff',color:'#fff',fontWeight:700}}>Yenidən yoxla</button>
      </section></main>;
    return this.props.children;
  }
}
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(error => console.error('ZED STORE service worker registration failed:', error)));
}
const rootElement=document.getElementById('root');
if(rootElement) createRoot(rootElement).render(<React.StrictMode><AppErrorBoundary><App /></AppErrorBoundary></React.StrictMode>);
