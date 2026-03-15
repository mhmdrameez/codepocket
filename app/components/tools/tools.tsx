'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

/* ================================================================
   Helpers
   ================================================================ */

function useCopyToast() {
    const [toast, setToast] = useState<string | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const copy = useCallback((text: string, label = 'Copied!') => {
        navigator.clipboard.writeText(text).then(() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            setToast(label);
            timerRef.current = setTimeout(() => setToast(null), 2100);
        });
    }, []);

    return { toast, copy };
}

/* ================================================================
   Syntax highlighting helper
   ================================================================ */

type JsonNode = string | number | boolean | null | JsonNode[] | { [k: string]: JsonNode };

function JsonNodeView({
    value,
    indent = 0,
    searchTerm,
}: {
    value: JsonNode;
    indent: number;
    searchTerm: string;
}) {
    const [collapsed, setCollapsed] = useState<boolean>(false);
    const pad = '  '.repeat(indent);
    const padInner = '  '.repeat(indent + 1);

    const highlight = (text: string) => {
        if (!searchTerm) return text;
        const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const parts = text.split(regex);
        return parts.map((p, i) =>
            regex.test(p) ? `<mark class="json-highlight">${p}</mark>` : p
        ).join('');
    };

    if (value === null) return <span className="json-null">null</span>;
    if (typeof value === 'boolean') return <span className="json-boolean">{String(value)}</span>;
    if (typeof value === 'number') return <span className="json-number">{value}</span>;
    if (typeof value === 'string') {
        const disp = `"${value}"`;
        return (
            <span
                className="json-string"
                dangerouslySetInnerHTML={{ __html: highlight(disp) }}
            />
        );
    }

    if (Array.isArray(value)) {
        if (value.length === 0) return <span className="json-brace">{'[]'}</span>;
        return (
            <>
                <button className="json-collapse-btn" onClick={() => setCollapsed(c => !c)}>
                    {collapsed ? '▶' : '▼'}
                </button>
                <span className="json-brace">{'['}</span>
                {collapsed ? (
                    <span className="text-muted"> {value.length} items </span>
                ) : (
                    <>
                        {'\n'}
                        {value.map((item, i) => (
                            <span key={i}>
                                {padInner}
                                <JsonNodeView value={item} indent={indent + 1} searchTerm={searchTerm} />
                                {i < value.length - 1 ? ',' : ''}
                                {'\n'}
                            </span>
                        ))}
                        {pad}
                    </>
                )}
                <span className="json-brace">{']'}</span>
            </>
        );
    }

    // object
    const keys = Object.keys(value as Record<string, JsonNode>);
    if (keys.length === 0) return <span className="json-brace">{'{}'}</span>;
    return (
        <>
            <button className="json-collapse-btn" onClick={() => setCollapsed(c => !c)}>
                {collapsed ? '▶' : '▼'}
            </button>
            <span className="json-brace">{'{'}</span>
            {collapsed ? (
                <span className="text-muted"> {keys.length} keys </span>
            ) : (
                <>
                    {'\n'}
                    {keys.map((key, i) => (
                        <span key={key}>
                            {padInner}
                            <span
                                className="json-key"
                                dangerouslySetInnerHTML={{ __html: highlight(`"${key}"`) }}
                            />
                            <span className="json-brace">{': '}</span>
                            <JsonNodeView
                                value={(value as Record<string, JsonNode>)[key]}
                                indent={indent + 1}
                                searchTerm={searchTerm}
                            />
                            {i < keys.length - 1 ? ',' : ''}
                            {'\n'}
                        </span>
                    ))}
                    {pad}
                </>
            )}
            <span className="json-brace">{'}'}</span>
        </>
    );
}

/* ================================================================
   JSON Tool
   ================================================================ */

export function JsonTool() {
    const [input, setInput] = useState(
        '{\n  "name": "CodePocket",\n  "version": "1.0",\n  "tools": ["JSON", "Regex", "Color", "FakeAPI"],\n  "private": true\n}'
    );
    const [parsed, setParsed] = useState<JsonNode | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const { toast, copy } = useCopyToast();

    useEffect(() => {
        if (!input.trim()) { setParsed(null); setError(null); return; }
        try {
            const p = JSON.parse(input);
            setParsed(p);
            setError(null);
        } catch (e: unknown) {
            setParsed(null);
            setError((e as Error).message);
        }
    }, [input]);

    const formatted = parsed !== null ? JSON.stringify(parsed, null, 2) : '';

    return (
        <>
            {toast && (
                <div className="toast">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                    {toast}
                </div>
            )}
            <div className="tool-header">
                <div className="tool-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                </div>
                <div>
                    <div className="tool-title">JSON Tool</div>
                    <div className="tool-subtitle">Format, validate & explore JSON</div>
                </div>
            </div>

            <div className="tool-grid">
                {/* Input */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">Input</span>
                        <div className="flex gap-2">
                            <button className="btn" onClick={() => setInput('')}>Clear</button>
                            <button
                                className="btn btn-primary"
                                onClick={() => { if (parsed !== null) setInput(formatted); }}
                                disabled={!parsed}
                            >Format</button>
                        </div>
                    </div>
                    <div className="panel-body">
                        <textarea
                            rows={10}
                            placeholder='Paste JSON here...'
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            spellCheck={false}
                        />
                        {error && (
                            <div className="error-bar">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                                {error}
                            </div>
                        )}
                        {parsed !== null && !error && (
                            <div className="success-bar">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                                Valid JSON
                            </div>
                        )}
                    </div>
                </div>

                {/* Output */}
                {parsed !== null && (
                    <div className="panel">
                        <div className="panel-header">
                            <span className="panel-title">Formatted Output</span>
                            <button className="btn" onClick={() => copy(formatted, 'JSON Copied!')}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                Copy
                            </button>
                        </div>
                        <div className="panel-body">
                            <div className="json-search-bar">
                                <input
                                    type="text"
                                    placeholder="Search keys or values..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    style={{ resize: 'none' }}
                                />
                                {search && (
                                    <button className="btn" onClick={() => setSearch('')}>✕</button>
                                )}
                            </div>
                            <div className="json-viewer">
                                <JsonNodeView value={parsed} indent={0} searchTerm={search} />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

/* ================================================================
   Regex Playground
   ================================================================ */

interface RegexMatch {
    index: number;
    length: number;
    groups: (string | undefined)[];
    full: string;
}

export function RegexPlayground() {
    const [pattern, setPattern] = useState('[A-Z][a-z]+');
    const [text, setText] = useState(
        'Hello World from CodePocket — the Developer Toolkit.\nType your Regex pattern above and see matches in Real time!'
    );
    const [flags, setFlags] = useState({ g: true, i: false, m: false });
    const { toast, copy } = useCopyToast();

    const matches = useCallback((): RegexMatch[] => {
        if (!pattern) return [];
        try {
            const f = Object.entries(flags).filter(([, v]) => v).map(([k]) => k).join('');
            const re = new RegExp(pattern, f);
            const res: RegexMatch[] = [];
            if (flags.g) {
                let m;
                while ((m = re.exec(text)) !== null) {
                    res.push({ index: m.index, length: m[0].length, full: m[0], groups: Array.from(m).slice(1) });
                    if (!flags.g) break;
                }
            } else {
                const m = re.exec(text);
                if (m) res.push({ index: m.index, length: m[0].length, full: m[0], groups: Array.from(m).slice(1) });
            }
            return res;
        } catch { return []; }
    }, [pattern, text, flags]);

    const isValid = useCallback(() => {
        try { new RegExp(pattern); return true; } catch { return false; }
    }, [pattern]);

    const highlighted = useCallback(() => {
        if (!pattern || !isValid()) return text;
        try {
            const f = Object.entries(flags).filter(([, v]) => v).map(([k]) => k).join('');
            const re = new RegExp(pattern, f);
            return text.replace(re, m => `<mark class="regex-match">${m.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</mark>`);
        } catch { return text; }
    }, [pattern, text, flags, isValid]);

    const matchList = matches();
    const flagKeys = Object.keys(flags) as (keyof typeof flags)[];

    return (
        <>
            {toast && (
                <div className="toast">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                    {toast}
                </div>
            )}
            <div className="tool-header">
                <div className="tool-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                </div>
                <div>
                    <div className="tool-title">Regex Playground</div>
                    <div className="tool-subtitle">Live pattern testing with match groups</div>
                </div>
            </div>

            <div className="tool-grid">
                {/* Pattern */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">Pattern</span>
                        <div className="flex gap-2 items-center">
                            {!isValid() && pattern && (
                                <span className="badge badge-error">Invalid</span>
                            )}
                            {isValid() && pattern && (
                                <span className="badge badge-success">{matchList.length} match{matchList.length !== 1 ? 'es' : ''}</span>
                            )}
                        </div>
                    </div>
                    <div className="panel-body">
                        <div className="regex-input-row">
                            <span className="regex-slash">/</span>
                            <input
                                type="text"
                                className="regex-input"
                                value={pattern}
                                onChange={e => setPattern(e.target.value)}
                                placeholder="Enter regex pattern..."
                                spellCheck={false}
                                style={{ borderRadius: 0, borderLeft: 'none', borderRight: 'none', height: 36 }}
                            />
                            <span className="regex-slash" style={{ minWidth: 60 }}>
                                /{Object.entries(flags).filter(([, v]) => v).map(([k]) => k).join('')}
                            </span>
                        </div>
                        <div className="toggle-group mt-2">
                            {flagKeys.map(f => (
                                <button
                                    key={f}
                                    className={`toggle-chip${flags[f] ? ' checked' : ''}`}
                                    onClick={() => setFlags(prev => ({ ...prev, [f]: !prev[f] }))}
                                >
                                    {f}
                                    <span style={{ opacity: 0.6, fontSize: 10 }}>
                                        {f === 'g' ? 'global' : f === 'i' ? 'case insensitive' : 'multiline'}
                                    </span>
                                </button>
                            ))}
                            <button className="btn" onClick={() => copy(`/${pattern}/${Object.entries(flags).filter(([, v]) => v).map(([k]) => k).join('')}`, 'Pattern Copied!')}>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                Copy pattern
                            </button>
                        </div>
                    </div>
                </div>

                {/* Test string */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">Test String</span>
                    </div>
                    <div className="panel-body">
                        <textarea
                            rows={5}
                            value={text}
                            onChange={e => setText(e.target.value)}
                            placeholder="Enter text to test against..."
                            spellCheck={false}
                        />
                    </div>
                </div>

                {/* Highlighted output */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">Match Visualization</span>
                    </div>
                    <div className="panel-body">
                        <div
                            className="regex-text-display"
                            dangerouslySetInnerHTML={{ __html: highlighted().replace(/\n/g, '<br/>') }}
                        />
                    </div>
                </div>

                {/* Match groups */}
                {matchList.length > 0 && (
                    <div className="panel">
                        <div className="panel-header">
                            <span className="panel-title">Match Details</span>
                            <span className="badge badge-accent">{matchList.length} match{matchList.length !== 1 ? 'es' : ''}</span>
                        </div>
                        <div style={{ overflow: 'auto', maxHeight: 260 }}>
                            <table className="match-groups-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Match</th>
                                        <th>Index</th>
                                        <th>Groups</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {matchList.slice(0, 50).map((m, i) => (
                                        <tr key={i}>
                                            <td>{i + 1}</td>
                                            <td style={{ color: 'var(--warning)' }}>"{m.full}"</td>
                                            <td style={{ color: 'var(--text-muted)' }}>{m.index}</td>
                                            <td>
                                                {m.groups.length > 0
                                                    ? m.groups.map((g, gi) => (
                                                        <span key={gi} style={{ marginRight: 6, color: 'var(--text-accent)' }}>
                                                            ${gi + 1}: {g ?? '—'}
                                                        </span>
                                                    ))
                                                    : <span className="text-muted">—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

/* ================================================================
   Color Toolkit
   ================================================================ */

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const clean = hex.replace('#', '');
    if (clean.length !== 6 && clean.length !== 3) return null;
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const r = parseInt(full.substring(0, 2), 16);
    const g = parseInt(full.substring(2, 4), 16);
    const b = parseInt(full.substring(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return { r, g, b };
}

function rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
    h /= 360; s /= 100; l /= 100;
    let r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
        const hue2rgb = (p: number, q: number, t: number) => {
            if (t < 0) t += 1; if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }
    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export function ColorToolkit() {
    const [hex, setHex] = useState('#007acc');
    const [pickerHex, setPickerHex] = useState('#007acc');
    const { toast, copy } = useCopyToast();

    const rgb = hexToRgb(hex) ?? { r: 0, g: 122, b: 204 };
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

    const updateFromHex = (value: string) => {
        const clean = value.startsWith('#') ? value : '#' + value;
        setHex(clean);
        if (hexToRgb(clean)) setPickerHex(clean);
    };

    const updateFromRgb = (r: number, g: number, b: number) => {
        const h = rgbToHex(r, g, b);
        setHex(h);
        setPickerHex(h);
    };

    const updateFromHsl = (h: number, s: number, l: number) => {
        const rgb2 = hslToRgb(h, s, l);
        updateFromRgb(rgb2.r, rgb2.g, rgb2.b);
    };

    const tryEyeDropper = async () => {
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const dropper = new (window as any).EyeDropper();
            const { sRGBHex } = await dropper.open();
            updateFromHex(sRGBHex);
        } catch {
            // not supported or cancelled
        }
    };

    const isValidHex = !!hexToRgb(hex);
    const displayColor = isValidHex ? hex : '#007acc';

    return (
        <>
            {toast && (
                <div className="toast">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                    {toast}
                </div>
            )}
            <div className="tool-header">
                <div className="tool-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="13.5" cy="6.5" r=".5" /><circle cx="17.5" cy="10.5" r=".5" /><circle cx="8.5" cy="7.5" r=".5" /><circle cx="6.5" cy="12.5" r=".5" /><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" /></svg>
                </div>
                <div>
                    <div className="tool-title">Color Toolkit</div>
                    <div className="tool-subtitle">Hex / RGB / HSL converter with picker & eyedropper</div>
                </div>
            </div>

            <div className="tool-grid tool-grid-2">
                {/* Left col */}
                <div className="tool-grid" style={{ gap: 12 }}>
                    {/* Color preview + picker */}
                    <div className="panel">
                        <div className="panel-header">
                            <span className="panel-title">Color Preview</span>
                            <div className="flex gap-2">
                                {'EyeDropper' in window && (
                                    <button className="btn" onClick={tryEyeDropper} title="Eye Dropper">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 13.5V18a1 1 0 0 0 1 1h4.5" /><path d="M11.2 19.8L19 12l1.5 1.5-7.8 7.8a2 2 0 0 1-2.83 0l-.67-.67a2 2 0 0 1 0-2.83z" /><path d="M5.5 11.5s-1-1-1-2.5a4 4 0 0 1 4-4c1.5 0 2.5 1 2.5 1l5.5 5.5-5.5 5.5z" /></svg>
                                        Pick
                                    </button>
                                )}
                                <input
                                    type="color"
                                    value={pickerHex}
                                    onChange={e => { setPickerHex(e.target.value); updateFromHex(e.target.value); }}
                                    title="Open color picker"
                                />
                            </div>
                        </div>
                        <div className="panel-body">
                            <div className="color-swatch" style={{ backgroundColor: displayColor }} />
                        </div>
                    </div>

                    {/* Hex input */}
                    <div className="panel">
                        <div className="panel-header"><span className="panel-title">Hex</span></div>
                        <div className="panel-body">
                            <div className="color-value-row" onClick={() => copy(hex, 'HEX copied!')}>
                                <div className="color-dot" style={{ background: displayColor }} />
                                <input
                                    type="text"
                                    value={hex}
                                    onChange={e => updateFromHex(e.target.value)}
                                    onClick={e => e.stopPropagation()}
                                    placeholder="#000000"
                                    maxLength={7}
                                    spellCheck={false}
                                />
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--text-muted)' }}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                            </div>
                            {!isValidHex && hex && (
                                <div className="error-bar" style={{ marginTop: 6 }}>Invalid hex color</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right col */}
                <div className="tool-grid" style={{ gap: 12 }}>
                    {/* RGB */}
                    <div className="panel">
                        <div className="panel-header">
                            <span className="panel-title">RGB</span>
                            <button className="btn" onClick={() => copy(`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`, 'RGB copied!')}>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                Copy
                            </button>
                        </div>
                        <div className="panel-body">
                            {(['r', 'g', 'b'] as const).map(ch => (
                                <div key={ch} style={{ marginBottom: 10 }}>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="label" style={{ margin: 0 }}>{ch.toUpperCase()}</span>
                                        <span className="text-mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{rgb[ch]}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={255}
                                        value={rgb[ch]}
                                        onChange={e => updateFromRgb(
                                            ch === 'r' ? +e.target.value : rgb.r,
                                            ch === 'g' ? +e.target.value : rgb.g,
                                            ch === 'b' ? +e.target.value : rgb.b,
                                        )}
                                    />
                                </div>
                            ))}
                            <div className="color-value-row" onClick={() => copy(`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`, 'RGB Copied!')}>
                                <span className="color-value-label">RGB</span>
                                <span className="color-value-text">{`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`}</span>
                            </div>
                        </div>
                    </div>

                    {/* HSL */}
                    <div className="panel">
                        <div className="panel-header">
                            <span className="panel-title">HSL</span>
                            <button className="btn" onClick={() => copy(`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`, 'HSL copied!')}>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                Copy
                            </button>
                        </div>
                        <div className="panel-body">
                            {([['h', 360, 'Hue'], ['s', 100, 'Sat'], ['l', 100, 'Light']] as const).map(([ch, max, label]) => (
                                <div key={ch} style={{ marginBottom: 10 }}>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="label" style={{ margin: 0 }}>{label}</span>
                                        <span className="text-mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{hsl[ch]}{ch !== 'h' ? '%' : '°'}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={max}
                                        value={hsl[ch]}
                                        onChange={e => updateFromHsl(
                                            ch === 'h' ? +e.target.value : hsl.h,
                                            ch === 's' ? +e.target.value : hsl.s,
                                            ch === 'l' ? +e.target.value : hsl.l,
                                        )}
                                    />
                                </div>
                            ))}
                            <div className="color-value-row" onClick={() => copy(`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`, 'HSL Copied!')}>
                                <span className="color-value-label">HSL</span>
                                <span className="color-value-text">{`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

/* ================================================================
   Fake JSON API Generator
   ================================================================ */

const FIRST_NAMES = ['Alex', 'Jordan', 'Sam', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn', 'Blake', 'Drew', 'Reese', 'Charlie', 'Finley', 'Harper'];
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Moore', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White'];
const DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'example.com', 'test.io', 'dev.io', 'mail.net'];
const JOBS = ['Engineer', 'Designer', 'Manager', 'Analyst', 'Developer', 'Writer', 'Consultant', 'Architect', 'Lead', 'Specialist'];
const CITIES = ['New York', 'London', 'Tokyo', 'Paris', 'Sydney', 'Toronto', 'Berlin', 'Dubai', 'Singapore', 'Mumbai'];
const STATUS = ['active', 'inactive', 'pending', 'suspended'];

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randDate() {
    const start = new Date(2020, 0, 1).getTime();
    const end = Date.now();
    return new Date(start + Math.random() * (end - start)).toISOString().split('T')[0];
}

type FieldKey = 'id' | 'name' | 'email' | 'age' | 'phone' | 'city' | 'job' | 'status' | 'createdAt' | 'score';

const FIELDS: Record<FieldKey, { label: string; gen: (i: number) => unknown }> = {
    id: { label: 'ID', gen: i => i + 1 },
    name: { label: 'Name', gen: () => `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}` },
    email: { label: 'Email', gen: () => `${rand(FIRST_NAMES).toLowerCase()}${randInt(1, 99)}@${rand(DOMAINS)}` },
    age: { label: 'Age', gen: () => randInt(18, 65) },
    phone: { label: 'Phone', gen: () => `+1-${randInt(200, 999)}-${randInt(100, 999)}-${randInt(1000, 9999)}` },
    city: { label: 'City', gen: () => rand(CITIES) },
    job: { label: 'Job', gen: () => `Senior ${rand(JOBS)}` },
    status: { label: 'Status', gen: () => rand(STATUS) },
    createdAt: { label: 'CreatedAt', gen: () => randDate() },
    score: { label: 'Score', gen: () => parseFloat((Math.random() * 100).toFixed(2)) },
};

export function FakeApiGenerator() {
    const [selectedFields, setSelectedFields] = useState<Set<FieldKey>>(
        new Set(['id', 'name', 'email', 'age', 'status'])
    );
    const [count, setCount] = useState(5);
    const [resourceName, setResourceName] = useState('users');
    const [generated, setGenerated] = useState<Record<string, unknown>[]>([]);
    const { toast, copy } = useCopyToast();

    const generate = useCallback(() => {
        const items = Array.from({ length: count }, (_, i) => {
            const obj: Record<string, unknown> = {};
            (Array.from(selectedFields) as FieldKey[]).forEach(f => {
                obj[f] = FIELDS[f].gen(i);
            });
            return obj;
        });
        setGenerated(items);
    }, [count, selectedFields]);

    useEffect(() => { generate(); }, [generate]);

    const jsonStr = JSON.stringify({ [resourceName]: generated }, null, 2);

    const curlStr = `curl -X GET https://api.example.com/${resourceName} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN"`;

    const fetchStr = `const res = await fetch('https://api.example.com/${resourceName}', {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN'
  }
});
const data = await res.json();
console.log(data);`;

    const toggleField = (f: FieldKey) => {
        setSelectedFields(prev => {
            const next = new Set(prev);
            if (next.has(f)) { if (next.size > 1) next.delete(f); }
            else next.add(f);
            return next;
        });
    };

    return (
        <>
            {toast && (
                <div className="toast">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                    {toast}
                </div>
            )}
            <div className="tool-header">
                <div className="tool-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></svg>
                </div>
                <div>
                    <div className="tool-title">Fake JSON API Generator</div>
                    <div className="tool-subtitle">Generate mock REST API data instantly</div>
                </div>
            </div>

            <div className="tool-grid">
                {/* Config */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">Configuration</span>
                        <button className="btn btn-primary" onClick={generate}>Regenerate</button>
                    </div>
                    <div className="panel-body">
                        <div className="tool-grid-2 tool-grid" style={{ gap: 12 }}>
                            <div>
                                <label className="label">Resource name</label>
                                <input
                                    type="text"
                                    value={resourceName}
                                    onChange={e => setResourceName(e.target.value || 'items')}
                                    placeholder="users"
                                />
                            </div>
                            <div>
                                <label className="label">Count (1–50)</label>
                                <input
                                    type="number"
                                    min={1}
                                    max={50}
                                    value={count}
                                    onChange={e => setCount(Math.max(1, Math.min(50, +e.target.value)))}
                                />
                            </div>
                        </div>
                        <div style={{ marginTop: 12 }}>
                            <label className="label">Fields</label>
                            <div className="field-selector">
                                {(Object.keys(FIELDS) as FieldKey[]).map(f => (
                                    <button
                                        key={f}
                                        className={`toggle-chip${selectedFields.has(f) ? ' checked' : ''}`}
                                        onClick={() => toggleField(f)}
                                    >
                                        {FIELDS[f].label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* JSON Output */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">JSON Output</span>
                        <div className="flex gap-2">
                            <span className="badge badge-accent">{generated.length} records</span>
                            <button className="btn" onClick={() => copy(jsonStr, 'JSON Copied!')}>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                Copy JSON
                            </button>
                        </div>
                    </div>
                    <div className="panel-body">
                        <pre className="output-code">{jsonStr}</pre>
                    </div>
                </div>

                {/* Code snippets */}
                <div className="panel">
                    <div className="panel-header">
                        <span className="panel-title">Code Snippets</span>
                    </div>
                    <div className="panel-body">
                        <div style={{ marginBottom: 12 }}>
                            <div className="flex items-center justify-between mb-2">
                                <span className="label" style={{ margin: 0 }}>cURL Request</span>
                                <button className="btn" onClick={() => copy(curlStr, 'cURL Copied!')}>
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                    Copy
                                </button>
                            </div>
                            <pre className="output-code" style={{ fontSize: 11 }}>{curlStr}</pre>
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="label" style={{ margin: 0 }}>Fetch (JavaScript)</span>
                                <button className="btn" onClick={() => copy(fetchStr, 'Fetch Copied!')}>
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                    Copy
                                </button>
                            </div>
                            <pre className="output-code" style={{ fontSize: 11 }}>{fetchStr}</pre>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
