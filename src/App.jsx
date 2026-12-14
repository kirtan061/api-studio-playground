import React, { useMemo, useState } from 'react';
import {
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  Clock,
  Braces,
  ExternalLink,
  FolderOpen,
  X,
  KeyRound,
} from 'lucide-react';

const COLLECTIONS = [
  {
    folder: 'GitHub REST API',
    items: [
      {
        id: 'gh-user',
        name: 'Get User Profile',
        method: 'GET',
        url: 'https://api.github.com/users/{{ghUser}}',
        headers: [{ key: 'Accept', value: 'application/vnd.github+json' }],
        body: '',
      },
      {
        id: 'gh-repos',
        name: 'List User Repos',
        method: 'GET',
        url: 'https://api.github.com/users/{{ghUser}}/repos?sort=updated&per_page=5',
        headers: [{ key: 'Accept', value: 'application/vnd.github+json' }],
        body: '',
      },
    ],
  },
  {
    folder: 'Public Endpoints',
    items: [
      {
        id: 'uk-postcode',
        name: 'Lookup UK Postcode',
        method: 'GET',
        url: 'https://api.postcodes.io/postcodes/{{postcode}}',
        headers: [{ key: 'Accept', value: 'application/json' }],
        body: '',
      },
      {
        id: 'create-post',
        name: 'Create Resource',
        method: 'POST',
        url: 'https://jsonplaceholder.typicode.com/posts',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
        body: JSON.stringify(
          { title: 'API Studio Request', userId: 1, env: 'production' },
          null,
          2,
        ),
      },
    ],
  },
];

const METHOD_BADGE = {
  GET: 'text-emerald-400',
  POST: 'text-amber-400',
  PUT: 'text-sky-400',
  PATCH: 'text-purple-400',
  DELETE: 'text-rose-400',
};

function createTabFromItem(item) {
  return {
    tabId: `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: item.name,
    method: item.method,
    url: item.url,
    headers: item.headers.map((h) => ({ ...h })),
    body: item.body || '',
    bearerToken: '',
    response: null,
  };
}

export function App() {
  const [tabs, setTabs] = useState([createTabFromItem(COLLECTIONS[0].items[0])]);
  const [activeTabId, setActiveTabId] = useState(tabs[0].tabId);
  const [envVars, setEnvVars] = useState({ ghUser: 'kirtan061', postcode: 'SW1A1AA' });
  const [reqSection, setReqSection] = useState('headers');
  const [resSection, setResSection] = useState('body');
  const [codeLang, setCodeLang] = useState('curl');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeTab = tabs.find((t) => t.tabId === activeTabId) || tabs[0];

  const updateActiveTab = (updater) => {
    setTabs((prev) =>
      prev.map((t) => (t.tabId === activeTab.tabId ? { ...t, ...updater(t) } : t)),
    );
  };

  const resolveEnv = (raw) =>
    raw.replace(/\{\{(\w+)\}\}/g, (_, key) => envVars[key] ?? `{{${key}}}`);

  const resolvedUrl = resolveEnv(activeTab.url);

  const jsonValidation = useMemo(() => {
    if (!activeTab.body.trim()) return { valid: true, msg: 'Empty' };
    try {
      JSON.parse(activeTab.body);
      return { valid: true, msg: 'Valid JSON' };
    } catch (err) {
      return { valid: false, msg: err.message };
    }
  }, [activeTab.body]);

  const codeSnippet = useMemo(() => {
    const allHeaders = [
      ...activeTab.headers.filter((h) => h.key.trim()),
      ...(activeTab.bearerToken.trim()
        ? [{ key: 'Authorization', value: `Bearer ${activeTab.bearerToken.trim()}` }]
        : []),
    ];

    if (codeLang === 'fetch') {
      const headerObj = Object.fromEntries(allHeaders.map((h) => [h.key, h.value]));
      const opts = {
        method: activeTab.method,
        ...(allHeaders.length ? { headers: headerObj } : {}),
        ...(activeTab.method !== 'GET' && activeTab.body.trim()
          ? { body: activeTab.body }
          : {}),
      };
      return `const res = await fetch("${resolvedUrl}", ${JSON.stringify(opts, null, 2)});\nconst data = await res.json();`;
    }

    const hFlags = allHeaders.map((h) => `  -H "${h.key}: ${h.value}"`).join(' \\\n');
    const dFlag =
      activeTab.method !== 'GET' && activeTab.body.trim()
        ? ` \\\n  -d '${activeTab.body.replace(/'/g, "\\'")}'`
        : '';
    return `curl -X ${activeTab.method} "${resolvedUrl}"${hFlags ? ` \\\n${hFlags}` : ''}${dFlag}`;
  }, [activeTab, resolvedUrl, codeLang]);

  const openPresetInTab = (item) => {
    const newTab = createTabFromItem(item);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.tabId);
    setReqSection(item.method === 'GET' ? 'headers' : 'body');
  };

  const closeTab = (id) => {
    if (tabs.length === 1) return;
    const remaining = tabs.filter((t) => t.tabId !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[remaining.length - 1].tabId);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!resolvedUrl.trim()) return;
    setLoading(true);
    const started = performance.now();

    try {
      const headerMap = {};
      activeTab.headers.forEach((h) => {
        if (h.key.trim()) headerMap[h.key.trim()] = resolveEnv(h.value);
      });
      if (activeTab.bearerToken.trim()) {
        headerMap.Authorization = `Bearer ${activeTab.bearerToken.trim()}`;
      }

      const opts = { method: activeTab.method, headers: headerMap };
      if (activeTab.method !== 'GET' && activeTab.method !== 'HEAD' && activeTab.body.trim()) {
        opts.body = activeTab.body;
      }

      const res = await fetch(resolvedUrl, opts);
      const elapsedMs = Math.round(performance.now() - started);
      const text = await res.text();
      const sizeKb = (new Blob([text]).size / 1024).toFixed(2);

      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // plain text
      }

      const resHeaders = [];
      res.headers.forEach((v, k) => resHeaders.push({ key: k, value: v }));

      updateActiveTab(() => ({
        response: {
          ok: res.ok,
          status: res.status,
          statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
          elapsedMs,
          sizeKb,
          body: formatted,
          headers: resHeaders,
        },
      }));
    } catch (err) {
      updateActiveTab(() => ({
        response: {
          ok: false,
          status: 0,
          statusText: 'Request Failed',
          elapsedMs: Math.round(performance.now() - started),
          sizeKb: '0.00',
          body: JSON.stringify({ error: err.message }, null, 2),
          headers: [],
        },
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 font-sans flex flex-col">
      {/* Compact Workbench Header */}
      <header className="border-b border-zinc-800 bg-[#111114]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-orange-500 font-mono text-xs font-bold text-zinc-950">
              AS
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">
              API Studio
            </span>
            <span className="hidden sm:inline rounded bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              v2.1 Workbench
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 text-xs text-zinc-400">
              <span className="font-mono text-[11px] text-zinc-500">ENV:</span>
              <input
                aria-label="ghUser variable"
                value={envVars.ghUser}
                onChange={(e) => setEnvVars((p) => ({ ...p, ghUser: e.target.value }))}
                className="w-24 rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-[11px] text-orange-300 focus:border-orange-500 focus:outline-none"
                title="ghUser environment variable"
              />
            </div>

            <a
              href="https://github.com/kirtan061/api-studio-playground"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              Source
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Split IDE */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Collections Sidebar */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-[#0E0E11] p-3 space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Collections
            </span>
            <button
              type="button"
              onClick={() =>
                openPresetInTab({
                  id: 'blank',
                  name: 'Untitled Request',
                  method: 'GET',
                  url: 'https://api.github.com/users/kirtan061',
                  headers: [{ key: 'Accept', value: 'application/json' }],
                  body: '',
                })
              }
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-orange-400 hover:bg-zinc-800"
            >
              <Plus className="h-3 w-3" />
              New
            </button>
          </div>

          {COLLECTIONS.map((group) => (
            <div key={group.folder} className="space-y-1">
              <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-zinc-400">
                <FolderOpen className="h-3.5 w-3.5 text-zinc-500" />
                {group.folder}
              </div>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openPresetInTab(item)}
                  className="w-full flex items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-zinc-300 hover:bg-zinc-800/80 transition-colors"
                >
                  <span className={`w-10 shrink-0 font-mono text-[10px] font-bold ${METHOD_BADGE[item.method]}`}>
                    {item.method}
                  </span>
                  <span className="truncate">{item.name}</span>
                </button>
              ))}
            </div>
          ))}
        </aside>

        {/* Request + Response Pane */}
        <main className="lg:col-span-9 flex flex-col bg-[#09090B]">
          {/* Multi-tab strip */}
          <div className="flex items-center overflow-x-auto border-b border-zinc-800 bg-[#111114] px-2">
            {tabs.map((tab) => {
              const isActive = tab.tabId === activeTab.tabId;
              return (
                <div
                  key={tab.tabId}
                  className={`group flex items-center gap-2 border-r border-zinc-800 px-3 py-2 text-xs cursor-pointer ${
                    isActive
                      ? 'bg-[#09090B] text-white border-t-2 border-t-orange-500'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                  onClick={() => setActiveTabId(tab.tabId)}
                >
                  <span className={`font-mono text-[10px] font-bold ${METHOD_BADGE[tab.method]}`}>
                    {tab.method}
                  </span>
                  <span className="max-w-[140px] truncate">{tab.name}</span>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Close ${tab.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        closeTab(tab.tabId);
                      }}
                      className="rounded p-0.5 text-zinc-600 hover:bg-zinc-800 hover:text-zinc-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-4 space-y-4">
            {/* URL Bar */}
            <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
              <select
                aria-label="HTTP Method"
                value={activeTab.method}
                onChange={(e) => updateActiveTab(() => ({ method: e.target.value }))}
                className="rounded-md border border-zinc-800 bg-[#111114] px-3 py-2 font-mono text-xs font-bold text-orange-400 focus:border-orange-500 focus:outline-none"
              >
                {Object.keys(METHOD_BADGE).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={activeTab.url}
                onChange={(e) => updateActiveTab(() => ({ url: e.target.value }))}
                placeholder="https://api.github.com/users/{{ghUser}}"
                className="flex-1 rounded-md border border-zinc-800 bg-[#111114] px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-orange-500 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-orange-400 disabled:opacity-60 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                {loading ? 'Sending...' : 'Send'}
              </button>
            </form>

            {resolvedUrl !== activeTab.url && (
              <p className="font-mono text-[11px] text-zinc-500 truncate">
                Resolved: <span className="text-zinc-300">{resolvedUrl}</span>
              </p>
            )}

            {/* Request Sub-tabs */}
            <div className="rounded-md border border-zinc-800 bg-[#111114] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-3 py-2">
                <div className="flex gap-1">
                  {[
                    { id: 'headers', label: `Headers (${activeTab.headers.length})` },
                    { id: 'auth', label: 'Auth' },
                    { id: 'body', label: 'Body' },
                    { id: 'code', label: 'Codegen' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setReqSection(t.id)}
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        reqSection === t.id
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {reqSection === 'body' && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-mono ${
                        jsonValidation.valid ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {jsonValidation.msg}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          updateActiveTab((t) => ({
                            body: JSON.stringify(JSON.parse(t.body), null, 2),
                          }));
                        } catch {
                          // ignore invalid JSON
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2 py-0.5 text-[11px] text-zinc-300 hover:border-zinc-500"
                    >
                      <Braces className="h-3 w-3" />
                      Format
                    </button>
                  </div>
                )}

                {reqSection === 'code' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCodeLang('curl')}
                      className={`rounded px-2 py-0.5 text-[11px] font-mono ${
                        codeLang === 'curl' ? 'bg-zinc-800 text-orange-300' : 'text-zinc-500'
                      }`}
                    >
                      cURL
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeLang('fetch')}
                      className={`rounded px-2 py-0.5 text-[11px] font-mono ${
                        codeLang === 'fetch' ? 'bg-zinc-800 text-orange-300' : 'text-zinc-500'
                      }`}
                    >
                      fetch()
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(codeSnippet)}
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white"
                    >
                      {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      Copy
                    </button>
                  </div>
                )}
              </div>

              <div className="p-3">
                {reqSection === 'headers' && (
                  <div className="space-y-2">
                    {activeTab.headers.map((h, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={h.key}
                          placeholder="Key"
                          onChange={(e) =>
                            updateActiveTab((t) => ({
                              headers: t.headers.map((item, i) =>
                                i === idx ? { ...item, key: e.target.value } : item,
                              ),
                            }))
                          }
                          className="w-1/3 rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-orange-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={h.value}
                          placeholder="Value"
                          onChange={(e) =>
                            updateActiveTab((t) => ({
                              headers: t.headers.map((item, i) =>
                                i === idx ? { ...item, value: e.target.value } : item,
                              ),
                            }))
                          }
                          className="flex-1 rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-orange-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveTab((t) => ({
                              headers: t.headers.filter((_, i) => i !== idx),
                            }))
                          }
                          className="px-2 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveTab((t) => ({
                          headers: [...t.headers, { key: '', value: '' }],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-orange-400 hover:text-orange-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Header
                    </button>
                  </div>
                )}

                {reqSection === 'auth' && (
                  <div className="flex items-center gap-3">
                    <KeyRound className="h-4 w-4 text-zinc-500 shrink-0" />
                    <input
                      type="password"
                      value={activeTab.bearerToken}
                      onChange={(e) => updateActiveTab(() => ({ bearerToken: e.target.value }))}
                      placeholder="Optional Bearer Token (auto-attaches Authorization header)"
                      className="flex-1 rounded border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                )}

                {reqSection === 'body' && (
                  <textarea
                    rows={6}
                    value={activeTab.body}
                    onChange={(e) => updateActiveTab(() => ({ body: e.target.value }))}
                    placeholder='{"key": "value"}'
                    className="w-full rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 focus:border-orange-500 focus:outline-none"
                  />
                )}

                {reqSection === 'code' && (
                  <pre className="overflow-x-auto rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
                    {codeSnippet}
                  </pre>
                )}
              </div>
            </div>

            {/* Response Pane */}
            <div className="rounded-md border border-zinc-800 bg-[#111114] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-3 py-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setResSection('body')}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      resSection === 'body' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                    }`}
                  >
                    Response
                  </button>
                  <button
                    type="button"
                    onClick={() => setResSection('headers')}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      resSection === 'headers' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                    }`}
                  >
                    Headers ({activeTab.response?.headers?.length || 0})
                  </button>
                </div>

                {activeTab.response && (
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className={activeTab.response.ok ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {activeTab.response.status} {activeTab.response.statusText}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-400">
                      <Clock className="h-3 w-3" />
                      {activeTab.response.elapsedMs}ms
                    </span>
                    <span className="text-zinc-400">{activeTab.response.sizeKb} KB</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeTab.response.body)}
                      className="text-zinc-300 hover:text-white inline-flex items-center gap-1"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                )}
              </div>

              <div className="p-3">
                {!activeTab.response ? (
                  <div className="py-12 text-center text-xs text-zinc-500">
                    Hit <strong className="text-zinc-300">Send</strong> to inspect live HTTP response headers and formatted JSON.
                  </div>
                ) : resSection === 'body' ? (
                  <pre className="max-h-[400px] overflow-auto rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-5 text-zinc-200">
                    {activeTab.response.body}
                  </pre>
                ) : (
                  <div className="max-h-[320px] overflow-auto space-y-1 font-mono text-xs">
                    {activeTab.response.headers.map((h) => (
                      <div key={h.key} className="flex gap-4 border-b border-zinc-800/60 py-1">
                        <span className="w-48 shrink-0 text-zinc-400">{h.key}</span>
                        <span className="text-zinc-200 break-all">{h.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
