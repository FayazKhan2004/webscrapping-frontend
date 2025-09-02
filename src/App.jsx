import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:3001',
  withCredentials: true,
});

const SiteCard = ({ site, onDelete, isAuthed }) => {
  const rawStatus = (site.original_status || site.status || '').toLowerCase();
  // Fallback legacy + new path (photos directory with possible timestamped name not predictable; rely on provided screenshot_url)
  const aliasFallback = site.id ? `http://localhost:3001/photos/site-${site.id}.png` : null;
  const imageSrc = site.screenshot || site.screenshot_url || aliasFallback;
  function prettyStatus() {
    if (!rawStatus) return 'N/A';
  if (rawStatus === 'ok') return 'OK';
  if (rawStatus.startsWith('http_')) return rawStatus.replace('http_','HTTP ');
  if (rawStatus === 'ssl_expiring_soon') return 'SSL Expiring Soon';
  if (rawStatus === 'ssl_expired') return 'SSL Expired';
  if (rawStatus === 'ssl_missing') return 'SSL Missing';
  if (rawStatus === 'bot_protection_blocked') return 'Bot Blocked';
  if (rawStatus === 'anomaly_suspected') return 'Anomaly Suspected';
    if (rawStatus === 'pending') return 'Pending';
    if (rawStatus === 'processing') return 'Processing';
    // Normalize new SSL statuses
    if (rawStatus.startsWith('ssl certificate')) return rawStatus.replace(/\bssl\b/g,'SSL').replace(/\bcertificate\b/g,'Cert').replace(/\b\w/g,c=>c.toUpperCase());
    if (rawStatus.startsWith('http ')) return site.status; // keep original case for HTTP codes
    if (rawStatus.includes('bot protection')) return 'Bot Protection';
    if (rawStatus === 'redirect loop') return 'Redirect Loop';
    if (rawStatus === 'redirect error') return 'Redirect Error';
    if (rawStatus === 'screenshot error') return 'Screenshot Error';
    if (rawStatus === 'dns error') return 'DNS Error';
    if (rawStatus === 'connection refused') return 'Connection Refused';
    if (rawStatus === 'timeout error' || rawStatus === 'timeout') return 'Timeout Error';
    if (rawStatus.startsWith('suspicious content:')) return 'Suspicious';
    return rawStatus.replace(/\b\w/g,c=>c.toUpperCase());
  }
  const getStatusColor = () => {
  if (rawStatus === 'ok') return 'bg-green-100 text-green-800';
  if (['ssl_expired','ssl_error','ssl_untrusted','ssl_mismatch'].includes(rawStatus)) return 'bg-red-100 text-red-700';
  if (rawStatus === 'ssl_missing') return 'bg-red-100 text-red-700';
  if (rawStatus === 'ssl_expiring_soon') return 'bg-blue-100 text-blue-700';
  if (rawStatus.startsWith('http ') || rawStatus==='http_error' || rawStatus==='connection_refused' || rawStatus==='timeout' || rawStatus==='timeout error') return 'bg-orange-100 text-orange-700';
  if ([ 'malware_overlay','gambling_overlay' ].includes(rawStatus)) return 'bg-yellow-100 text-yellow-700';
  if (rawStatus === 'bot_protection_blocked') return 'bg-yellow-100 text-yellow-700';
  if (rawStatus === 'anomaly_suspected') return 'bg-yellow-100 text-yellow-700';
    if (rawStatus === 'processing' || rawStatus === 'pending') return 'bg-fuchsia-100 text-fuchsia-800';
    if (rawStatus.startsWith('ssl certificate')) return 'bg-amber-100 text-amber-700';
    if (rawStatus.startsWith('http ')) {
      if (/http 2\d\d/.test(rawStatus)) return 'bg-green-100 text-green-700';
      return 'bg-red-100 text-red-700';
    }
    if (rawStatus.includes('bot protection')) return 'bg-indigo-100 text-indigo-700';
    if (rawStatus.startsWith('suspicious content:')) return 'bg-amber-100 text-amber-700';
    if (['dns error','unreachable','redirect loop','redirect error','screenshot error','connection refused','timeout error','timeout'].includes(rawStatus)) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-600';
  };

  const renderImageArea = () => {
    const statusLower=(site.status||'').toLowerCase();
    const isProcessing=['processing','pending'].includes(statusLower);
    // Display screenshot if available; on error fallback to error panel
    if(imageSrc){
      return (
        <img
          src={`${imageSrc}${imageSrc===aliasFallback?`?t=${Date.now()}`:''}`}
          alt={`Screenshot of ${site.url || 'site'}`}
          className="w-full h-full object-cover object-top"
          onError={(e)=>{ e.currentTarget.onerror=null; if(site.error_details){ e.currentTarget.style.display='none'; const holder=document.createElement('div'); holder.className='flex flex-col items-center justify-center h-full text-red-500 bg-red-50 p-4 text-center'; holder.innerHTML='<div class="text-sm font-semibold">'+prettyStatus()+'</div><div class="mt-2 text-xs text-red-400 break-all max-h-32 overflow-auto">'+(site.error_details||'Screenshot failed')+'</div>'; e.currentTarget.parentNode.appendChild(holder); }}}
        />
      );
    }
    const isErrorStatus = statusLower==='error' || (rawStatus && rawStatus!=='ok' && !isProcessing);
    if(isErrorStatus){
      return (
        <div className="flex flex-col items-center justify-center h-full text-red-500 bg-red-50 p-4 text-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-sm font-semibold">{prettyStatus()}</span>
          <p className="mt-2 text-xs text-red-400 break-all max-h-32 overflow-auto" title={site.error_details || prettyStatus()}>{site.error_details || prettyStatus()}</p>
        </div>
      );
    }
    return <div className="flex items-center justify-center h-full text-gray-400">Screenshot Pending...</div>;
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
      <div className="relative h-52 bg-gray-200">
        {isAuthed && (
          <button
            onClick={() => onDelete(site.id)}
            title="Delete URL"
            aria-label="Delete URL"
            className="absolute top-2 right-2 z-20 w-8 h-8 rounded-full flex items-center justify-center bg-red-500/10 hover:bg-red-500/20 text-red-600 hover:text-red-700 backdrop-blur-sm border border-red-400/30 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-red-400/50"
          >
            <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d="M3 3 L11 11 M11 3 L3 11" />
            </svg>
          </button>
        )}
        {renderImageArea()}
      </div>
      <div className="p-5 flex-grow flex flex-col">
  <h3 className="font-bold text-gray-800 text-lg truncate">{site.url || 'Unknown URL'}</h3>
        <div className="mt-auto pt-4 space-y-2">
          <div className="flex flex-wrap gap-2 items-center">
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusColor()}`} title={site.error_details || prettyStatus()}>
              {prettyStatus().substring(0, 32)}
            </span>
            {typeof site.redirect_chain === 'number' && site.redirect_chain > 0 && (
              <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700" title={`Redirected ${site.redirect_chain} time(s)`}>
                ↪ {site.redirect_chain}
              </span>
            )}
          </div>
          {site.error_details && site.status && site.status.toLowerCase() !== 'ok' && !['processing','pending'].includes((site.status||'').toLowerCase()) && (
            <div className="text-[11px] leading-snug text-red-500/80" title={site.error_details}>{site.error_details}</div>
          )}
          <div className="text-[10px] tracking-wide text-gray-400">Last: {site.last_checked_at ? new Date(site.last_checked_at).toLocaleString('en-IN') : 'Never'}</div>
        </div>
      </div>
    </div>
  );
};

function App() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [filter, setFilter] = useState('all');
  const isAuthed = !!adminEmail;

  const pollingTimeoutRef = useRef(null);

  const showMessage = (text, duration = 5000) => {
    setMessage(text);
    setTimeout(() => {
      setMessage('');
    }, duration);
  };

  const fetchData = useCallback(async () => {
    if (!isAuthed) return;
    try {
      const response = await apiClient.get('/api/urls');
      setSites(response.data);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      showMessage(`Error fetching data: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  }, [isAuthed]);

  useEffect(() => {
    // try to restore session
    apiClient.get('/api/admin/me')
      .then(r => setAdminEmail(r.data.email))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Live updates via SSE
  useEffect(()=>{
    if(!isAuthed) return; // only after auth
    const es = new EventSource('http://localhost:3001/api/stream');
    es.addEventListener('update', (e)=>{
      try {
        const data = JSON.parse(e.data);
        setSites(prev=>{
          const exists = prev.some(s=>s.id===data.id);
          if(!exists) return [ { ...data }, ...prev ];
          return prev.map(s=> s.id===data.id ? { ...s, ...data } : s);
        });
  } catch{ /* ignore malformed event */ }
    });
    es.onerror=()=>{ /* let browser auto-retry */ };
    return ()=>{ es.close(); };
  },[isAuthed]);

  useEffect(() => {
    if (pollingTimeoutRef.current) {
      clearTimeout(pollingTimeoutRef.current);
    }
  const isAnySiteProcessing = sites.some(site => ['processing','pending'].includes((site.status||'').toLowerCase()));
    if (isAnySiteProcessing) {
      pollingTimeoutRef.current = setTimeout(() => {
        console.log("Polling for updates...");
        fetchData();
      }, 5000);
    }
    return () => {
      if (pollingTimeoutRef.current) {
        clearTimeout(pollingTimeoutRef.current);
      }
    };
  }, [sites, fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthed) return showMessage('Please login first');
    if (!file && !url) return showMessage('Provide a URL or file');
    try {
      if (url) {
        const trimmed = url.trim();
        // optimistic add
        const optimistic = { id: `temp-${Date.now()}`, url: trimmed.replace(/^https?:\/\//,'').replace(/\/$/,'').toLowerCase(), status: 'Processing', screenshot_url: null, error_details: null, last_checked_at: null };
        setSites(prev => [optimistic, ...prev]);
        const { data } = await apiClient.post('/api/urls', { url: trimmed });
        // replace optimistic with actual row
  setSites(prev => prev.map(s => (s.id === optimistic.id || s.url === data.url) ? data : s));
      } else if (file) {
        // Client-side quick parse to create optimistic placeholders immediately
        const text = await file.text();
        const rawLines = text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
        const urlsLocal = [...new Set(rawLines.map(u=>u.replace(/^https?:\/\//,'').replace(/\/$/,'').toLowerCase()).filter(Boolean))];
        if(urlsLocal.length){
          const placeholders = urlsLocal.map((u,i)=>({ id:`temp-bulk-${Date.now()}-${i}`, url:u, status:'Processing', screenshot_url:null, error_details:null, last_checked_at:null }));
          setSites(prev=>{
            const existing=new Set(prev.map(p=>p.url));
            const toAdd=placeholders.filter(p=>!existing.has(p.url));
            return [...toAdd, ...prev];
          });
        }
        const fd = new FormData();
        fd.append('file', file);
        const { data } = await apiClient.post('/api/import-bulk', fd);
        if (data.items && Array.isArray(data.items)) {
          // prepend new items (avoid duplicates)
          setSites(prev => {
            const existingUrls = new Set(prev.map(p => p.url));
            const fresh = data.items.filter(it => !existingUrls.has(it.url));
            // Replace any placeholders for these urls
            const replaced = prev.map(p=>{
              const match = data.items.find(it=>it.url===p.url);
              return match ? match : p;
            });
            return [...fresh.filter(f=>!existingUrls.has(f.url)), ...replaced];
          });
        }
        showMessage(`Imported ${data.added}${data.fallback ? ' (fallback mode)' : ''}`);
        // Begin short polling to update statuses transitioning from Processing
        let polls=0; const maxPolls=6; // ~30s
        const pollFn=async()=>{
          polls++; await fetchData(); if(polls<maxPolls && sites.some(s=>['processing','pending','Processing'].includes((s.status||'').toLowerCase()))) setTimeout(pollFn,5000);
        };
        setTimeout(pollFn,4000);
      }
      setUrl(''); setFile(null); const fileInput=document.getElementById('file'); if(fileInput) fileInput.value='';
      // schedule refresh to get processed results
      setTimeout(fetchData, 3000);
      setTimeout(fetchData, 8000);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      showMessage(`Submission failed: ${errorMsg}`);
    }
  };

  const handleAuth = async (mode) => {
    try {
      const endpoint = mode === 'signup' ? '/api/admin/signup' : '/api/admin/login';
      const { data } = await apiClient.post(endpoint, { email, password });
      setAdminEmail(data.email);
      showMessage(`${mode === 'signup' ? 'Signed up' : 'Logged in'} as ${data.email}`, 4000);
      setPassword('');
      fetchData();
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message;
      showMessage(`Auth failed: ${errorMsg}`);
    }
  };

  const handleLogout = async () => {
    try { await apiClient.post('/api/admin/logout'); } catch { /* ignore */ }
    setAdminEmail('');
    showMessage('Logged out');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this URL?')) return;
    try {
      const numericId = typeof id === 'string' && /^\d+$/.test(id) ? parseInt(id,10) : id;
      const { data } = await apiClient.delete(`/api/urls/${numericId}`);
      setSites(prev => prev.filter(s => s.id !== id && s.id !== numericId));
      showMessage(data?.message || 'Deleted');
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message;
      showMessage(`Delete failed: ${errorMsg}`);
      fetchData();
    }
  };

  const handleExport = async () => {
    try {
  const { data } = await apiClient.get('/api/export', { responseType: 'blob' });
      const blob = new Blob([data], { type: 'text/csv' });
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = urlObj;
      a.download = 'urls_export.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(urlObj);
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message;
      showMessage(`Export failed: ${errorMsg}`);
    }
  };

  const handleRunAll = async () => {
    try {
      showMessage('Starting full re-check...');
      await apiClient.post('/api/run-all');
      fetchData();
  } catch {
      showMessage('Failed to start full run');
    }
  };


  const filteredSites = sites.filter(s => {
    const st = (s.status||'').toLowerCase();
    if (filter === 'all') return true;
    if (filter === 'ok') return st === 'ok';
    if (filter === 'processing') return ['processing','pending'].includes(st);
    if (filter === 'problem') return st && st !== 'ok' && !['processing','pending'].includes(st);
    return true;
  });

  const total = sites.length;
  const okCount = sites.filter(s => (s.status||'').toLowerCase() === 'ok').length;
  const problemCount = sites.filter(s => { const st=(s.status||'').toLowerCase(); return st && st !== 'ok' && !['processing','pending','cancelled'].includes(st); }).length;
  const processingCount = sites.filter(s => ['processing','pending'].includes((s.status||'').toLowerCase())).length;

  return (
    <div className="bg-pink-50 min-h-screen font-sans">
      <nav className="bg-white/70 backdrop-blur shadow-sm border-b border-pink-100">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-600 to-pink-600">Monitor Websites</div>
          {isAuthed && (
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-600 hidden sm:inline truncate max-w-[160px]" title={adminEmail}>{adminEmail}</span>
              <button onClick={handleLogout} className="px-4 py-2 bg-fuchsia-500 text-white text-xs font-semibold rounded-lg shadow hover:bg-fuchsia-600 transition">Logout</button>
            </div>
          )}
        </div>
      </nav>
      <div className="container mx-auto px-4 py-10">
        {isAuthed && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
            <div className="bg-white/70 border border-pink-100 rounded-xl p-4 text-center shadow"><div className="text-xs uppercase text-gray-400">Total</div><div className="text-2xl font-bold text-gray-700">{total}</div></div>
            <div className="bg-white/70 border border-pink-100 rounded-xl p-4 text-center shadow"><div className="text-xs uppercase text-gray-400">OK</div><div className="text-2xl font-bold text-green-600">{okCount}</div></div>
            <div className="bg-white/70 border border-pink-100 rounded-xl p-4 text-center shadow"><div className="text-xs uppercase text-gray-400">Problems</div><div className="text-2xl font-bold text-red-600">{problemCount}</div></div>
            <div className="bg-white/70 border border-pink-100 rounded-xl p-4 text-center shadow"><div className="text-xs uppercase text-gray-400">Processing</div><div className="text-2xl font-bold text-fuchsia-600">{processingCount}</div></div>
          </div>
        )}
  {/* Removed export + filter buttons block per new layout */}
        {!isAuthed && (
          <div className="max-w-md mx-auto bg-white/80 border border-pink-100 shadow-lg p-8 rounded-2xl">
            <h2 className="text-2xl font-bold text-gray-700 mb-6 text-center">Admin Login</h2>
            <div className="space-y-4 mb-4">
              <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 border rounded-lg text-sm focus:ring-pink-500 focus:border-pink-500" />
              <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-3 border rounded-lg text-sm focus:ring-pink-500 focus:border-pink-500" />
              <div className="flex gap-3">
                <button type="button" onClick={() => handleAuth('login')} className="flex-1 bg-fuchsia-500 text-white text-sm font-semibold px-4 py-3 rounded-lg hover:bg-fuchsia-600 transition">Login</button>
                <button type="button" onClick={() => handleAuth('signup')} className="flex-1 bg-pink-500 text-white text-sm font-semibold px-4 py-3 rounded-lg hover:bg-pink-600 transition">Sign Up</button>
              </div>
            </div>
            {message && <p className="text-center mt-4 text-sm text-pink-700 font-semibold">{message}</p>}
          </div>
        )}
        {isAuthed && (
        <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg mb-8 max-w-2xl mx-auto border border-pink-100">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <button type="button" onClick={handleExport} className="bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow hover:bg-emerald-600 transition">Export URLs</button>
            <button type="button" onClick={handleRunAll} className="bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow hover:shadow-lg transition">Run All</button>
          </div>
          <form onSubmit={handleSubmit}>
            <h2 className="text-2xl font-bold text-gray-700 mb-5">Add New URLs</h2>
            <div className="mb-4">
              <label htmlFor="url" className="block text-sm font-medium text-gray-600 mb-1">Add a single URL</label>
              <input
                type="text"
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="example.com"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-pink-500 focus:border-pink-500 transition"
              />
            </div>
            <div className="text-center my-3 font-semibold text-gray-400 text-xs">OR</div>
            <div className="mb-4">
              <label htmlFor="file" className="block text-sm font-medium text-gray-600 mb-1">Upload a CSV file</label>
              <input
                type="file"
                id="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files[0])}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-pink-100 file:text-pink-700 hover:file:bg-pink-200 transition cursor-pointer"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white font-bold py-3 px-4 rounded-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              Submit & Run Checks
            </button>
      {message && <p className="text-center mt-4 text-sm text-pink-700 font-semibold">{message}</p>}
          </form>
        </div>
    )}

        {isAuthed && (
          <div className="max-w-2xl mx-auto mb-12">
            <div className="bg-white/80 border border-pink-100 rounded-2xl p-4 shadow flex flex-wrap gap-3 items-center">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500 mr-1">Filter</span>
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition border ${filter==='all' ? 'bg-sky-500 border-sky-500 text-white shadow' : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'}`}
              >All</button>
              <button
                onClick={() => setFilter('ok')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition border ${filter==='ok' ? 'bg-green-500 border-green-500 text-white shadow' : 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100'}`}
              >OK</button>
              <button
                onClick={() => setFilter('processing')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition border ${filter==='processing' ? 'bg-fuchsia-500 border-fuchsia-500 text-white shadow' : 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700 hover:bg-fuchsia-100'}`}
              >Processing</button>
              <button
                onClick={() => setFilter('problem')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition border ${filter==='problem' ? 'bg-red-500 border-red-500 text-white shadow' : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'}`}
              >Problems</button>
            </div>
          </div>
        )}

        {isAuthed && (
          loading ? (
            <p className="text-center text-pink-500">Loading URLs...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {filteredSites.map(site => <SiteCard key={site.id} site={site} onDelete={handleDelete} isAuthed={isAuthed} />)}
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default App;
