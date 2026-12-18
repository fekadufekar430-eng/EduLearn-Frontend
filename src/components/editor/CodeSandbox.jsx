import { useCallback, useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  RotateCcw,
  Terminal,
  Eye,
  Columns2,
  Trash2,
  AlertCircle,
} from 'lucide-react';

function escapeClosingTag(str, tag) {
  return String(str || '').replace(new RegExp(`</${tag}`, 'gi'), `<\\/${tag}`);
}

function buildSandboxedDocument({ html, css, js, channelId, runId }) {
  const safeCss = escapeClosingTag(css, 'style');
  const safeJs = escapeClosingTag(js, 'script');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
  </style>
  <style>${safeCss}</style>
</head>
<body>
  ${html || ''}
  <script>
    (function() {
      const channelId = ${JSON.stringify(channelId)};
      const runId = ${JSON.stringify(runId)};

      function formatValue(val) {
        if (val === undefined) return 'undefined';
        if (val === null) return 'null';
        if (typeof val === 'string') return val;
        if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') {
          return String(val);
        }
        if (typeof val === 'symbol') return val.toString();
        if (typeof val === 'function') {
          return '[Function: ' + (val.name || 'anonymous') + ']';
        }
        if (val instanceof Error) {
          return (val.name || 'Error') + ': ' + (val.message || '');
        }
        if (typeof Element !== 'undefined' && val instanceof Element) {
          const tag = val.tagName.toLowerCase();
          const id = val.id ? '#' + val.id : '';
          const cls = val.className && typeof val.className === 'string'
            ? '.' + val.className.trim().split(/\\s+/).join('.')
            : '';
          return '<' + tag + id + cls + '>';
        }
        if (val instanceof Map) {
          return 'Map(' + val.size + ') ' + formatValue(Array.from(val.entries()));
        }
        if (val instanceof Set) {
          return 'Set(' + val.size + ') ' + formatValue(Array.from(val.values()));
        }
        try {
          const seen = new WeakSet();
          return JSON.stringify(
            val,
            function(_key, value) {
              if (typeof value === 'bigint') return value.toString() + 'n';
              if (typeof value === 'undefined') return 'undefined';
              if (typeof value === 'function') return '[Function]';
              if (value && typeof value === 'object') {
                if (seen.has(value)) return '[Circular]';
                seen.add(value);
              }
              return value;
            },
            2
          );
        } catch (_err) {
          return String(val);
        }
      }

      function send(type, args) {
        const text = args.map(formatValue).join(' ');
        parent.postMessage(
          {
            source: 'edulearn-sandbox',
            channelId,
            runId,
            type,
            text,
            time: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          },
          '*'
        );
      }

      const origLog = console.log;
      const origInfo = console.info;
      const origWarn = console.warn;
      const origErr = console.error;
      const origClear = console.clear;

      console.log = function() {
        const args = Array.prototype.slice.call(arguments);
        send('log', args);
        origLog.apply(console, args);
      };
      console.info = function() {
        const args = Array.prototype.slice.call(arguments);
        send('info', args);
        origInfo.apply(console, args);
      };
      console.warn = function() {
        const args = Array.prototype.slice.call(arguments);
        send('warn', args);
        origWarn.apply(console, args);
      };
      console.error = function() {
        const args = Array.prototype.slice.call(arguments);
        send('error', args);
        origErr.apply(console, args);
      };
      console.clear = function() {
        parent.postMessage(
          { source: 'edulearn-sandbox', channelId, runId, type: 'clear' },
          '*'
        );
        if (origClear) origClear.call(console);
      };

      window.addEventListener('error', function(event) {
        const msg = event.error
          ? formatValue(event.error)
          : (event.message || 'Runtime error');
        const loc = event.lineno ? ' (line ' + event.lineno + ')' : '';
        send('error', [msg + loc]);
      });

      window.addEventListener('unhandledrejection', function(event) {
        send('error', ['Unhandled Promise Rejection: ' + formatValue(event.reason)]);
      });
    })();
  </script>
  <script>
${safeJs}
  </script>
</body>
</html>`;
}

export default function CodeSandbox({
  initialHtml = '',
  initialCss = '',
  initialJs = '',
  height = '420px',
  defaultTab,
  onCodeChange,
  extraActions,
}) {
  const computedDefaultTab =
    defaultTab || (!initialHtml.trim() && initialJs.trim() ? 'js' : 'html');

  const [activeTab, setActiveTab] = useState(computedDefaultTab);
  const [outputView, setOutputView] = useState('split'); // 'split' | 'preview' | 'console'
  const [html, setHtml] = useState(initialHtml);
  const [css, setCss] = useState(initialCss);
  const [js, setJs] = useState(initialJs);
  const [logs, setLogs] = useState([]);
  const [runCount, setRunCount] = useState(1);
  const [srcDoc, setSrcDoc] = useState('');

  const channelIdRef = useRef(`sandbox-${Math.random().toString(36).slice(2, 9)}`);
  const activeRunIdRef = useRef(1);
  const codeRef = useRef({ html: initialHtml, css: initialCss, js: initialJs });

  const executeCode = useCallback((nextHtml, nextCss, nextJs) => {
    const nextRunId = activeRunIdRef.current + 1;
    activeRunIdRef.current = nextRunId;
    setLogs([]);
    setRunCount(nextRunId);
    setSrcDoc(
      buildSandboxedDocument({
        html: nextHtml,
        css: nextCss,
        js: nextJs,
        channelId: channelIdRef.current,
        runId: nextRunId,
      })
    );
  }, []);

  // Sync editor when starter code or selected template changes
  useEffect(() => {
    setHtml(initialHtml);
    setCss(initialCss);
    setJs(initialJs);
    codeRef.current = { html: initialHtml, css: initialCss, js: initialJs };
    if (defaultTab) {
      setActiveTab(defaultTab);
    } else if (!initialHtml.trim() && initialJs.trim()) {
      setActiveTab('js');
    } else {
      setActiveTab('html');
    }
    executeCode(initialHtml, initialCss, initialJs);
  }, [initialHtml, initialCss, initialJs, defaultTab, executeCode]);

  // Listen for console messages from the sandboxed iframe
  useEffect(() => {
    const handleMessage = (event) => {
      const data = event.data;
      if (
        !data ||
        data.source !== 'edulearn-sandbox' ||
        data.channelId !== channelIdRef.current ||
        data.runId !== activeRunIdRef.current
      ) {
        return;
      }

      if (data.type === 'clear') {
        setLogs([]);
        return;
      }

      setLogs((prev) => [
        ...prev.slice(-199),
        {
          id: `${data.runId}-${prev.length}-${Math.random().toString(36).slice(2, 6)}`,
          type: data.type,
          text: data.text,
          time: data.time,
        },
      ]);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleRun = useCallback(() => {
    const latest = codeRef.current;
    executeCode(latest.html, latest.css, latest.js);
  }, [executeCode]);

  const handleReset = useCallback(() => {
    setHtml(initialHtml);
    setCss(initialCss);
    setJs(initialJs);
    codeRef.current = { html: initialHtml, css: initialCss, js: initialJs };
    onCodeChange?.({ html: initialHtml, css: initialCss, js: initialJs });
    executeCode(initialHtml, initialCss, initialJs);
  }, [initialHtml, initialCss, initialJs, onCodeChange, executeCode]);

  const handleEditorChange = (value = '') => {
    const next = { ...codeRef.current };
    if (activeTab === 'html') {
      setHtml(value);
      next.html = value;
    } else if (activeTab === 'css') {
      setCss(value);
      next.css = value;
    } else {
      setJs(value);
      next.js = value;
    }
    codeRef.current = next;
    onCodeChange?.(next);
  };

  const handleEditorMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      handleRun();
    });
  };

  const currentValue = activeTab === 'html' ? html : activeTab === 'css' ? css : js;
  const currentLang = activeTab === 'js' ? 'javascript' : activeTab;
  const errorCount = logs.filter((l) => l.type === 'error').length;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-navy-900 px-3 py-2 text-white">
        <div className="flex items-center gap-1">
          {[
            { id: 'html', label: 'HTML', dot: 'bg-orange-400' },
            { id: 'css', label: 'CSS', dot: 'bg-sky-400' },
            { id: 'js', label: 'JS', dot: 'bg-amber-400' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-slate-800 text-white ring-1 ring-white/10'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-[11px] text-slate-400 md:inline">Ctrl+Enter to run</span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-brand-700 cursor-pointer"
          >
            <Play className="h-3 w-3 fill-white" /> Run
          </button>
          {extraActions}
        </div>
      </div>

      {/* Editor & Output Grid */}
      <div className="grid divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Monaco Editor */}
        <div className="bg-[#1e1e1e]" style={{ height }}>
          <Editor
            height="100%"
            language={currentLang}
            theme="vs-dark"
            value={currentValue}
            onChange={handleEditorChange}
            onMount={handleEditorMount}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: 'on',
              padding: { top: 12, bottom: 12 },
            }}
          />
        </div>

        {/* Output Pane (Preview + Always-Mounted Iframe + Live Console) */}
        <div className="flex flex-col bg-white" style={{ height }}>
          {/* Output View Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <div className="flex items-center gap-1">
              {[
                { id: 'split', label: 'Split', icon: Columns2 },
                { id: 'preview', label: 'Preview', icon: Eye },
                { id: 'console', label: 'Console', icon: Terminal },
              ].map((mode) => {
                const Icon = mode.icon;
                const active = outputView === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setOutputView(mode.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'border border-slate-200 bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{mode.label}</span>
                    {mode.id === 'console' && logs.length > 0 && (
                      <span
                        className={`rounded px-1 text-[10px] font-semibold tabular-nums ${
                          errorCount > 0
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {logs.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => setLogs([])}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            )}
          </div>

          {/* Preview + Console Body */}
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Always mounted so JavaScript executes even when viewing Console tab only */}
            <iframe
              key={runCount}
              title="EduLearn Live Preview"
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className={`w-full bg-white ${
                outputView === 'console'
                  ? 'hidden'
                  : outputView === 'split'
                    ? 'min-h-0 flex-1 border-b border-slate-200'
                    : 'h-full flex-1'
              }`}
            />

            {/* Console Output Panel */}
            {outputView !== 'preview' && (
              <div
                className={`flex flex-col bg-navy-950 font-mono text-xs text-slate-200 ${
                  outputView === 'split' ? 'h-40 shrink-0' : 'min-h-0 flex-1'
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/10 px-3 py-1 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-sans font-medium">
                    <Terminal className="h-3 w-3" /> Console
                    {errorCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-red-400">
                        <AlertCircle className="h-3 w-3" /> {errorCount} error
                        {errorCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums">{logs.length} line(s)</span>
                </div>

                <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
                  {logs.length === 0 ? (
                    <p className="text-slate-500">
                      No output yet. Write JavaScript with console.log() and click Run.
                    </p>
                  ) : (
                    logs.map((entry) => (
                      <div
                        key={entry.id}
                        className={`flex items-start gap-2 rounded px-2 py-1 whitespace-pre-wrap break-all ${
                          entry.type === 'error'
                            ? 'bg-red-500/15 text-red-300'
                            : entry.type === 'warn'
                              ? 'bg-amber-500/15 text-amber-300'
                              : entry.type === 'info'
                                ? 'bg-sky-500/10 text-sky-300'
                                : 'text-emerald-300'
                        }`}
                      >
                        <span className="shrink-0 select-none text-[10px] text-slate-500 tabular-nums">
                          {entry.time}
                        </span>
                        <span className="flex-1">{entry.text}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}