'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { JsonTool, RegexPlayground, ColorToolkit, FakeApiGenerator } from './components/tools/tools';

type ToolId = 'json' | 'regex' | 'color' | 'fake';

interface Tool {
  id: ToolId;
  label: string;
  subtitle: string;
  shortcut: string;
  icon: React.ReactNode;
  component: React.ReactNode;
}

/* ── Icons ────────────────────────────────────── */

function IconJson() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}
function IconRegex() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function IconColor() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  );
}
function IconApi() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function IconPocket() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
      <path d="M4 3h16a2 2 0 0 1 2 2v6a10 10 0 0 1-10 10A10 10 0 0 1 2 11V5a2 2 0 0 1 2-2z" />
      <polyline points="8 10 12 14 16 10" />
    </svg>
  );
}

/* ── Command Palette ──────────────────────────── */

interface CmdItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: () => void;
}

function CommandPalette({
  open, onClose, tools, onSelect,
}: {
  open: boolean;
  onClose: () => void;
  tools: Tool[];
  onSelect: (id: ToolId) => void;
}) {
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQuery(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  const items: CmdItem[] = tools.map(t => ({
    id: t.id, label: t.label, icon: t.icon,
    action: () => { onSelect(t.id); onClose(); },
  }));

  const filtered = query
    ? items.filter(i => i.label.toLowerCase().includes(query.toLowerCase()))
    : items;

  useEffect(() => { setSel(0); }, [query]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
    if (e.key === 'Enter') { filtered[sel]?.action(); }
    if (e.key === 'Escape') onClose();
  };

  if (!open) return null;

  return (
    <div className="cmd-overlay" onClick={onClose}>
      <div className="cmd-box" onClick={e => e.stopPropagation()}>
        <div className="cmd-input-wrap">
          <span className="cmd-search-icon"><IconSearch /></span>
          <input
            ref={inputRef}
            className="cmd-input"
            type="text"
            placeholder="Search tools..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKey}
          />
          <kbd style={{ fontSize: 10, padding: '2px 5px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 3, color: 'var(--text-muted)', fontFamily: 'var(--font-ui)' }}>Esc</kbd>
        </div>
        <div className="cmd-list">
          {filtered.length === 0 && (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>No results</div>
          )}
          {filtered.length > 0 && (
            <>
              <div className="cmd-section-label">Tools</div>
              {filtered.map((item, i) => (
                <div
                  key={item.id}
                  className={`cmd-item${i === sel ? ' selected' : ''}`}
                  onClick={item.action}
                  onMouseEnter={() => setSel(i)}
                >
                  <span className="cmd-item-icon">{item.icon}</span>
                  <span className="cmd-item-label">{item.label}</span>
                </div>
              ))}
            </>
          )}
        </div>
        <div className="cmd-footer">
          <span><kbd>↑↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}



/* ── Welcome Screen ───────────────────────────── */

function WelcomeScreen({ tools, onSelect }: { tools: Tool[]; onSelect: (id: ToolId) => void }) {
  return (
    <div className="welcome">
      <div className="welcome-logo">
        <IconPocket />
      </div>
      <div>
        <div className="welcome-title">CodePocket</div>
        <div className="welcome-sub">Your pocket toolkit for developers. Fast, private, and fully offline.</div>
      </div>
      <div className="welcome-grid">
        {tools.map(t => (
          <button
            key={t.id}
            className="welcome-card"
            onClick={() => onSelect(t.id)}
          >
            <div className="welcome-card-icon">{t.icon}</div>
            <div>
              <div className="welcome-card-title">{t.label}</div>
              <div className="welcome-card-desc">{t.subtitle}</div>
            </div>
          </button>
        ))}
      </div>
      <div className="text-muted text-xs" style={{ marginTop: 8 }}>
        Press{' '}
        <kbd style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 3, padding: '1px 5px', fontSize: 10, fontFamily: 'var(--font-ui)' }}>Ctrl</kbd>
        {' '}+{' '}
        <kbd style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 3, padding: '1px 5px', fontSize: 10, fontFamily: 'var(--font-ui)' }}>K</kbd>
        {' '}to open the command palette
      </div>
    </div>
  );
}

/* ── Main Page ────────────────────────────────── */

export default function Page() {
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);

  const tools: Tool[] = [
    { id: 'json', label: 'JSON Tool', subtitle: 'Format, validate & explore JSON', shortcut: '1', icon: <IconJson />, component: <JsonTool /> },
    { id: 'regex', label: 'Regex Playground', subtitle: 'Live regex matching with groups', shortcut: '2', icon: <IconRegex />, component: <RegexPlayground /> },
    { id: 'color', label: 'Color Toolkit', subtitle: 'Hex / RGB / HSL converter', shortcut: '3', icon: <IconColor />, component: <ColorToolkit /> },
    { id: 'fake', label: 'Fake API Generator', subtitle: 'Generate mock REST API data', shortcut: '4', icon: <IconApi />, component: <FakeApiGenerator /> },
  ];

  /* Restore last tool */
  useEffect(() => {
    try {
      const last = localStorage.getItem('codepocket:lastTool') as ToolId | null;
      if (last && tools.find(t => t.id === last)) setActiveTool(last);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Persist tool */
  useEffect(() => {
    if (activeTool) {
      try { localStorage.setItem('codepocket:lastTool', activeTool); } catch { /* ignore */ }
    }
  }, [activeTool]);

  /* Keyboard shortcuts */
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setCmdOpen(p => !p); return; }
    if ((e.ctrlKey || e.metaKey) && ['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      setActiveTool(tools[parseInt(e.key) - 1]?.id ?? null);
    }
    if (e.key === 'Escape' && !cmdOpen) setActiveTool(null);
  }, [cmdOpen, tools]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  /* Safe lookup — never undefined during render */
  const activeTool_ = tools.find(t => t.id === activeTool) ?? null;

  return (
    <div className="app-shell">
      {/* ── Sidebar (desktop) ── */}
      <aside className="sidebar">
        <div className="sidebar-logo" onClick={() => setActiveTool(null)} style={{ cursor: 'pointer' }}>
          <IconPocket />
        </div>
        <div className="sidebar-divider" />

        {tools.map(t => (
          <button
            key={t.id}
            className={`sidebar-btn${activeTool === t.id ? ' active' : ''}`}
            onClick={() => setActiveTool(t.id === activeTool ? null : t.id)}
            aria-label={t.label}
          >
            {t.icon}
            <span className="sidebar-tooltip">{t.label}</span>
          </button>
        ))}

        <div style={{ flex: 1 }} />
        <div className="sidebar-divider" />

        <button
          className="sidebar-btn"
          onClick={() => setCmdOpen(true)}
          aria-label="Command Palette (Ctrl+K)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <polyline points="4 17 10 11 4 5" /><line x1="12" y1="19" x2="20" y2="19" />
          </svg>
          <span className="sidebar-tooltip">Command Palette (Ctrl+K)</span>
        </button>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">
        {/* Title bar */}
        <div className="title-bar">
          <div className="title-bar-left">
            {/* Mobile back button */}
            {activeTool_ && (
              <button
                className="mobile-back-btn"
                onClick={() => setActiveTool(null)}
                aria-label="Back to home"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
            )}
            <span className="title-bar-brand" onClick={() => setActiveTool(null)} style={{ cursor: 'pointer' }}>CodePocket</span>
            {activeTool_ && (
              <>
                <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>›</span>
                <span className="title-bar-tool">{activeTool_.label}</span>
              </>
            )}
          </div>
          <button className="title-bar-cmd" onClick={() => setCmdOpen(true)}>
            <IconSearch />
            <span className="title-bar-cmd-text">Search tools...</span>
            <kbd>Ctrl</kbd>+<kbd>K</kbd>
          </button>
        </div>

        {/* Tool area */}
        <div className="tool-container">
          {!activeTool_ && (
            <WelcomeScreen tools={tools} onSelect={id => setActiveTool(id)} />
          )}
          {activeTool_ && activeTool_.component}
        </div>

        {/* Status bar */}
        <div className="status-bar">
          <div className="status-bar-items">
            <span className="status-bar-item">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 3h16a2 2 0 0 1 2 2v6a10 10 0 0 1-10 10A10 10 0 0 1 2 11V5a2 2 0 0 1 2-2z" /></svg>
              CodePocket v1.0
            </span>
            <span className="status-bar-item hide-mobile">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
              No tracking · Local-only
            </span>
          </div>
          <div className="status-bar-items">
            {activeTool_ && <span className="status-bar-item hide-mobile">{activeTool_.label}</span>}
            <span className="status-bar-item hide-mobile">Ctrl+K</span>
          </div>
        </div>
      </div>



      {/* ── Command Palette ── */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        tools={tools}
        onSelect={id => setActiveTool(id)}
      />
    </div>
  );
}
