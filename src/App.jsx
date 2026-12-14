import React, { useMemo, useState } from 'react';
import {
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  Clock,
  Braces,
  Zap,
  Code2,
  History,
} from 'lucide-react';

const PRESETS = [
  {
    id: 'gh-user',
    name: 'GitHub User (@kirtan061)',
    method: 'GET',
    url: 'https://api.github.com/users/kirtan061',
    headers: [{ key: 'Accept', value: 'application/vnd.github+json' }],
    body: '',
  },
  {
    id: 'gh-repos',
    name: 'GitHub Repositories',
    method: 'GET',
    url: 'https://api.github.com/users/kirtan061/repos?sort=updated&per_page=5',
    headers: [{ key: 'Accept', value: 'application/vnd.github+json' }],
    body: '',
  },
  {
    id: 'uk-postcode',
    name: 'UK Postcode Lookup',
    method: 'GET',
    url: 'https://api.postcodes.io/postcodes/SW1A1AA',
    headers: [{ key: 'Accept', value: 'application/json' }],
    body: '',
  },
  {
    id: 'create-post',
    name: 'Create JSON Resource (POST)',
    method: 'POST',
    url: 'https://jsonplaceholder.typicode.com/posts',
    headers: [{ key: 'Content-Type', value: 'application/json' }],
    body: JSON.stringify(
      {
        title: 'API Studio Test Payload',
        author: 'kirtan061',
        environment: 'production',
      },
      null,
      2,
    ),
  },
];

const METHOD_COLORS = {
  GET: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40',
  POST: 'text-amber-300 bg-amber-500/15 border-amber-500/40',
  PUT: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/40',
  PATCH: 'text-violet-300 bg-violet-500/15 border-violet-500/40',
  DELETE: 'text-rose-300 bg-rose-500/15 border-rose-500/40',
};

export function App() {
  const [method, setMethod] = useState(PRESETS[0].method);
  const [url, setUrl] = useState(PRESETS[0].url);
  const [headers, setHeaders] = useState(PRESETS[0].headers);
  const [body, setBody] = useState(PRESETS[0].body);
  const [reqTab, setReqTab] = useState('headers');
  const [resTab, setResTab] = useState('body');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('apistudio_history_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const curlSnippet = useMemo(() => {
    const headerFlags = headers
      .filter((h) => h.key.trim())
      .map((h) => `-H "${h.key.trim()}: ${h.value}"`)
      .join(' \\\n  ');
    const bodyFlag =
      method !== 'GET' && body.trim() ? ` \\\n  -d '${body.replace(/'/g, "\\'")}'` : '';
    return `curl -X ${method} "${url}"${headerFlags ? ` \\\n  ${headerFlags}` : ''}${bodyFlag}`;
  }, [method, url, headers, body]);

  const applyPreset = (preset) => {
    setMethod(preset.method);
    setUrl(preset.url);
    setHeaders(preset.headers);
    setBody(preset.body);
    setReqTab(preset.method === 'GET' ? 'headers' : 'body');
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(body);
      setBody(JSON.stringify(parsed, null, 2));
    } catch {
      // keep raw text if invalid JSON
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    const startedAt = performance.now();

    try {
      const headerMap = {};
      headers.forEach((h) => {
        if (h.key.trim()) headerMap[h.key.trim()] = h.value;
      });

      const options = { method, headers: headerMap };
      if (method !== 'GET' && method !== 'HEAD' && body.trim()) {
        options.body = body;
      }

      const res = await fetch(url.trim(), options);
      const elapsedMs = Math.round(performance.now() - startedAt);
      const rawText = await res.text();
      const sizeKb = (new Blob([rawText]).size / 1024).toFixed(2);

      let formattedBody = rawText;
      try {
        formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // non-JSON response
      }

      const resHeaders = [];
      res.headers.forEach((v, k) => resHeaders.push({ key: k, value: v }));

      setResponse({
        ok: res.ok,
        status: res.status,
        statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
        elapsedMs,
        sizeKb,
        body: formattedBody,
        headers: resHeaders,
      });

      const entry = { id: Date.now(), method, url: url.trim(), status: res.status };
      const nextHistory = [entry, ...history.filter((h) => h.url !== entry.url || h.method !== entry.method)].slice(0, 6);
      setHistory(nextHistory);
      try {
        localStorage.setItem('apistudio_history_v1', JSON.stringify(nextHistory));
      } catch {
        // ignore
      }
    } catch (err) {
      setResponse({
        ok: false,
        status: 0,
        statusText: 'Network / CORS Error',
        elapsedMs: Math.round(performance.now() - startedAt),
        sizeKb: '0.00',
        body: JSON.stringify({ error: err.message }, null, 2),
        headers: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070712] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#0B0B1B]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 border border-violet-400/40">
              <Zap className="h-5 w-5 text-violet-300" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                API Studio <span className="text-violet-400">Playground</span>
              </h1>
              <p className="text-xs text-slate-400">
                Zero-Install Browser REST Client, JSON Inspector &amp; cURL Generator
              </p>
            </div>
          </div>

          <a
            href="https://github.com/kirtan061/api-studio-playground"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-400 transition-colors"
          >
            <Code2 className="h-4 w-4" />
            GitHub Repo
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sidebar: Presets & History */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-[#0C0C1D] p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Live Public Presets
              </h2>
              <div className="space-y-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="w-full rounded-xl border border-slate-800 bg-[#070712] p-2.5 text-left hover:border-violet-500/50 transition-colors"
                  >
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold border ${
                        METHOD_COLORS[p.method]
                      }`}
                    >
                      {p.method}
                    </span>
                    <p className="mt-1.5 text-xs font-semibold text-slate-200 truncate">
                      {p.name}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {history.length > 0 && (
              <div className="rounded-2xl border border-slate-800 bg-[#0C0C1D] p-4">
                <h2 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  <History className="h-3.5 w-3.5" />
                  Recent Requests
                </h2>
                <div className="space-y-2">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setMethod(h.method);
                        setUrl(h.url);
                      }}
                      className="w-full rounded-xl border border-slate-800/80 bg-[#070712] px-2.5 py-2 text-left hover:border-slate-700"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="font-bold text-violet-300">{h.method}</span>
                        <span className={h.status < 400 ? 'text-emerald-400' : 'text-rose-400'}>
                          {h.status}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-400">{h.url}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Right Main Workspace */}
          <div className="lg:col-span-9 space-y-5">
            {/* Request Bar */}
            <form
              onSubmit={handleSend}
              className="flex flex-col sm:flex-row gap-2.5 rounded-2xl border border-slate-800 bg-[#0C0C1D] p-2.5"
            >
              <select
                aria-label="HTTP Method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="rounded-xl border border-slate-800 bg-[#070712] px-3 py-2.5 font-mono text-xs font-bold text-violet-300 focus:border-violet-400 focus:outline-none"
              >
                {Object.keys(METHOD_COLORS).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.github.com/users/kirtan061"
                className="flex-1 rounded-xl border border-slate-800 bg-[#070712] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
              />

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-400 disabled:opacity-60 transition-colors"
              >
                <Send className="h-4 w-4" />
                {loading ? 'Sending...' : 'Send'}
              </button>
            </form>

            {/* Request Config Tabs */}
            <section className="rounded-2xl border border-slate-800 bg-[#0C0C1D] overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
                <div className="flex gap-2">
                  {[
                    { id: 'headers', label: `Headers (${headers.length})` },
                    { id: 'body', label: 'JSON Body' },
                    { id: 'curl', label: 'cURL Export' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setReqTab(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        reqTab === t.id
                          ? 'bg-violet-500/20 text-violet-200 border border-violet-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {reqTab === 'body' && (
                  <button
                    type="button"
                    onClick={handleFormatJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-violet-400"
                  >
                    <Braces className="h-3.5 w-3.5 text-violet-300" />
                    Prettify JSON
                  </button>
                )}

                {reqTab === 'curl' && (
                  <button
                    type="button"
                    onClick={() => handleCopy(curlSnippet)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-violet-400"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy cURL
                  </button>
                )}
              </div>

              <div className="p-4">
                {reqTab === 'headers' && (
                  <div className="space-y-2.5">
                    {headers.map((h, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Header Key"
                          value={h.key}
                          onChange={(e) =>
                            setHeaders((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, key: e.target.value } : item)),
                            )
                          }
                          className="w-1/3 rounded-lg border border-slate-800 bg-[#070712] px-3 py-2 font-mono text-xs text-white focus:border-violet-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Value"
                          value={h.value}
                          onChange={(e) =>
                            setHeaders((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item)),
                            )
                          }
                          className="flex-1 rounded-lg border border-slate-800 bg-[#070712] px-3 py-2 font-mono text-xs text-white focus:border-violet-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setHeaders((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg px-2 text-slate-500 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setHeaders((prev) => [...prev, { key: '', value: '' }])}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-violet-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Header
                    </button>
                  </div>
                )}

                {reqTab === 'body' && (
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={6}
                    placeholder='{"key": "value"}'
                    className="w-full rounded-xl border border-slate-800 bg-[#070712] p-3 font-mono text-xs text-emerald-200 focus:border-violet-400 focus:outline-none"
                  />
                )}

                {reqTab === 'curl' && (
                  <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070712] p-3 font-mono text-xs text-cyan-200">
                    {curlSnippet}
                  </pre>
                )}
              </div>
            </section>

            {/* Response Panel */}
            <section className="rounded-2xl border border-slate-800 bg-[#0C0C1D] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setResTab('body')}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      resTab === 'body' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    Response Body
                  </button>
                  <button
                    type="button"
                    onClick={() => setResTab('headers')}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      resTab === 'headers' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    Headers ({response?.headers?.length || 0})
                  </button>
                </div>

                {response && (
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        response.ok
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
                      }`}
                    >
                      {response.status} {response.statusText}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      {response.elapsedMs} ms
                    </span>
                    <span className="text-slate-400">{response.sizeKb} KB</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(response.body)}
                      className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                  </div>
                )}
              </div>

              <div className="p-4">
                {!response ? (
                  <p className="py-10 text-center text-xs text-slate-500">
                    Click <strong>Send</strong> to test any public REST API endpoint and inspect its live JSON payload.
                  </p>
                ) : resTab === 'body' ? (
                  <pre className="max-h-[400px] overflow-auto rounded-xl border border-slate-800 bg-[#070712] p-4 font-mono text-xs leading-relaxed text-emerald-200">
                    {response.body}
                  </pre>
                ) : (
                  <div className="max-h-[340px] overflow-auto space-y-1.5 font-mono text-xs">
                    {response.headers.map((h) => (
                      <div key={h.key} className="flex gap-3 border-b border-slate-800/60 py-1.5">
                        <span className="w-48 shrink-0 font-bold text-violet-300">{h.key}</span>
                        <span className="text-slate-300 break-all">{h.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
