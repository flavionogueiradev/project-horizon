import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Monitor, Play, RotateCcw, Smartphone, Trash2 } from 'lucide-react';
import { Button, buttonClasses } from '../../components/ui/index.ts';
import { BLANK_WEB_DOC, WEB_TEMPLATES, type WebDoc } from '../../content/lab/web-templates.ts';
import { explainJsError } from '../../engines/js-error-translate.ts';
import { CodeEditor } from './CodeEditor.tsx';
import { loadJson, loadText, removeKey, saveJson, saveText } from './lab-storage.ts';

type Pane = 'html' | 'css' | 'js';

interface ConsoleEntry {
  id: number;
  nivel: 'log' | 'info' | 'warn' | 'error';
  texto: string;
  linhaJs?: number;
  explicacao?: string | null;
}

const TEMPLATE_KEY = 'web:template';
const BLANK_ID = 'em-branco';
/** Cada modelo guarda o próprio rascunho: trocar de modelo não apaga nada. */
const docKey = (templateId: string) => `web:doc:${templateId}`;
const RUNNING_KEY = 'web:executando';
const MAX_CONSOLE = 200;

/** Script injetado antes do código do aluno: leva console e erros para o painel do Lab. */
function bridgeScript(token: string, targetOrigin: string): string {
  return `(function () {
  var T = ${JSON.stringify(token)}, O = ${JSON.stringify(targetOrigin)};
  function send(m) { m.__horizon = T; try { parent.postMessage(m, O); } catch (e) {} }
  function fmt(v) {
    try {
      if (typeof v === "string") return v;
      if (v === undefined) return "undefined";
      if (typeof v === "function") return "função " + (v.name || "anônima") + "()";
      if (v instanceof Error) return v.name + ": " + v.message;
      if (typeof Element !== "undefined" && v instanceof Element) {
        return "<" + v.tagName.toLowerCase() + (v.id ? "#" + v.id : "") + ">";
      }
      var s = JSON.stringify(v);
      return s === undefined ? String(v) : s;
    } catch (e) { return String(v); }
  }
  ["log", "info", "warn", "error"].forEach(function (nivel) {
    var original = console[nivel];
    console[nivel] = function () {
      var partes = [];
      for (var i = 0; i < arguments.length; i++) partes.push(fmt(arguments[i]));
      send({ tipo: "console", nivel: nivel, texto: partes.join(" ") });
      if (original) original.apply(console, arguments);
    };
  });
  window.addEventListener("error", function (e) {
    send({ tipo: "erro", texto: e.message || "Erro no script", linha: e.lineno || 0 });
  });
  window.addEventListener("unhandledrejection", function (e) {
    send({ tipo: "erro", texto: "Promise rejeitada: " + fmt(e.reason), linha: 0 });
  });
  window.addEventListener("load", function () { setTimeout(function () { send({ tipo: "pronto" }); }, 0); });
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (a && (a.getAttribute("href") || "").charAt(0) !== "#") {
      e.preventDefault();
      send({ tipo: "console", nivel: "info", texto: "Link clicado: " + a.getAttribute("href") + " (no Lab a página não sai daqui)" });
    }
  });
  document.addEventListener("submit", function (e) {
    if (e.defaultPrevented) return;
    e.preventDefault();
    var pares = [];
    try { new FormData(e.target).forEach(function (v, k) { pares.push(k + "=" + v); }); } catch (err) {}
    send({ tipo: "console", nivel: "info", texto: "Formulário enviado com: " + (pares.join(", ") || "(nenhum campo tem name)") });
  });
})();`;
}

function buildSrcdoc(doc: WebDoc, token: string): { html: string; jsStartLine: number } {
  const origin = window.location.origin.startsWith('http') ? window.location.origin : '*';
  const css = doc.css.replace(/<\/style/gi, '<\\/style');
  const js = doc.js.replace(/<\/script/gi, '<\\/script');
  const head = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>${bridgeScript(token, origin)}</script>
<style>
${css}
</style>
</head>
<body>
${doc.html}
<script>
`;
  return { html: `${head}${js}\n</script>\n</body>\n</html>`, jsStartLine: head.split('\n').length };
}

function isKnownTemplate(id: string | null): id is string {
  return id === BLANK_ID || WEB_TEMPLATES.some((t) => t.id === id);
}

function templateDoc(id: string): WebDoc {
  return WEB_TEMPLATES.find((t) => t.id === id)?.doc ?? BLANK_WEB_DOC;
}

function loadDoc(id: string): WebDoc {
  const saved = loadJson<WebDoc | null>(docKey(id), null);
  if (saved && typeof saved.html === 'string' && typeof saved.css === 'string' && typeof saved.js === 'string') {
    return saved;
  }
  return templateDoc(id);
}

export function WebLab() {
  const [params, setParams] = useSearchParams();
  const [templateId, setTemplateId] = useState<string>(() => {
    const fromUrl = params.get('modelo');
    if (isKnownTemplate(fromUrl)) return fromUrl;
    const saved = loadText(TEMPLATE_KEY);
    return isKnownTemplate(saved) ? saved : WEB_TEMPLATES[0].id;
  });
  const [doc, setDoc] = useState<WebDoc>(() => loadDoc(templateId));
  const [pane, setPane] = useState<Pane>('html');
  // Lido na renderização (e não num efeito) para o StrictMode não gerar falso alarme.
  const [initialCrash] = useState(() => loadText(RUNNING_KEY) !== null);
  const [autoRun, setAutoRun] = useState(!initialCrash);
  const [crashed, setCrashed] = useState(initialCrash);
  const [mobile, setMobile] = useState(false);
  const [run, setRun] = useState<{ id: number; token: string; html: string; jsStartLine: number } | null>(null);
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const runRef = useRef(run);
  runRef.current = run;
  const entryId = useRef(0);
  const lastRunSource = useRef<string | null>(null);
  const jsLineCount = doc.js.split('\n').length;

  const template = WEB_TEMPLATES.find((t) => t.id === templateId);

  const execute = useCallback((current: WebDoc) => {
    const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const built = buildSrcdoc(current, token);
    lastRunSource.current = JSON.stringify(current);
    saveText(RUNNING_KEY, String(Date.now()));
    setEntries([]);
    setRun((prev) => ({ id: (prev?.id ?? 0) + 1, token, html: built.html, jsStartLine: built.jsStartLine }));
  }, []);

  // Proteção contra laço infinito: se a última execução nunca avisou "pronto", a página travou.
  useEffect(() => {
    if (initialCrash) {
      removeKey(RUNNING_KEY);
    } else {
      execute(loadDoc(templateId));
    }
    // Saída normal da tela não é travamento: limpa a marca.
    return () => removeKey(RUNNING_KEY);
    // Só na montagem: trocas de modelo executam por applyTemplate.
  }, [execute, initialCrash]);

  useEffect(() => {
    const timer = window.setTimeout(() => saveJson(docKey(templateId), doc), 400);
    return () => window.clearTimeout(timer);
  }, [doc, templateId]);

  useEffect(() => {
    if (!autoRun || JSON.stringify(doc) === lastRunSource.current) return;
    const timer = window.setTimeout(() => execute(doc), 700);
    return () => window.clearTimeout(timer);
  }, [doc, autoRun, execute]);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      const current = runRef.current;
      if (!current || e.source !== iframeRef.current?.contentWindow) return;
      const data = e.data as { __horizon?: string; tipo?: string; nivel?: string; texto?: string; linha?: number };
      if (!data || data.__horizon !== current.token) return;
      if (data.tipo === 'pronto') {
        removeKey(RUNNING_KEY);
        setCrashed(false);
        return;
      }
      const texto = String(data.texto ?? '').slice(0, 2000);
      let entry: ConsoleEntry;
      if (data.tipo === 'erro') {
        const rel = typeof data.linha === 'number' ? data.linha - current.jsStartLine + 1 : 0;
        entry = {
          id: ++entryId.current,
          nivel: 'error',
          texto,
          linhaJs: rel >= 1 && rel <= jsLineCount ? rel : undefined,
          explicacao: explainJsError(texto),
        };
        removeKey(RUNNING_KEY);
      } else {
        const nivel = data.nivel === 'info' || data.nivel === 'warn' || data.nivel === 'error' ? data.nivel : 'log';
        entry = { id: ++entryId.current, nivel, texto };
      }
      setEntries((prev) => [...prev, entry].slice(-MAX_CONSOLE));
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [jsLineCount]);

  function switchTemplate(id: string) {
    saveJson(docKey(templateId), doc); // garante o rascunho atual antes de trocar
    const next = loadDoc(id);
    setTemplateId(id);
    saveText(TEMPLATE_KEY, id);
    setDoc(next);
    execute(next);
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.set('aba', 'web');
        p.set('modelo', id);
        return p;
      },
      { replace: true },
    );
  }

  function resetTemplate() {
    const next = templateDoc(templateId);
    setDoc(next);
    saveJson(docKey(templateId), next);
    execute(next);
  }

  const paneLabels: Record<Pane, string> = useMemo(
    () => ({ html: 'HTML (body)', css: 'CSS', js: 'JavaScript' }),
    [],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="web-modelo" className="sr-only">
          Modelo
        </label>
        <select
          id="web-modelo"
          value={templateId}
          onChange={(e) => {
            if (e.target.value) switchTemplate(e.target.value);
          }}
          className="h-9 min-w-0 max-w-full flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2 text-sm text-[var(--text-primary)] sm:flex-none"
        >
          {WEB_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.titulo} ({t.licaoRef})
            </option>
          ))}
          <option value={BLANK_ID}>Página em branco (rascunho livre)</option>
        </select>
        <Button variant="primary" size="sm" leftIcon={<Play className="h-4 w-4" />} onClick={() => execute(doc)}>
          Rodar
        </Button>
        <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <input type="checkbox" checked={autoRun} onChange={(e) => setAutoRun(e.target.checked)} />
          Atualizar sozinho
        </label>
        <Button
          size="xs"
          variant={confirmReset ? 'danger' : 'ghost'}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          onClick={() => {
            if (!confirmReset) {
              setConfirmReset(true);
              return;
            }
            setConfirmReset(false);
            resetTemplate();
          }}
        >
          {confirmReset ? 'Confirmar: voltar ao modelo' : 'Voltar ao modelo'}
        </Button>
      </div>

      {template ? (
        <p className="prose-66ch text-sm leading-relaxed text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Missão:</strong> {template.objetivo}{' '}
          <Link to={`/licao/${template.licaoRef}`} className="text-[var(--sem-blue-text)] hover:underline">
            (lição {template.licaoRef})
          </Link>
        </p>
      ) : null}

      {crashed ? (
        <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-4 py-3 text-sm text-[var(--text-primary)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sem-amber-text)]" />
          <p>
            A última execução não terminou — provável laço infinito (um while que nunca fica falso). Desliguei o
            &quot;Atualizar sozinho&quot;: corrija o JavaScript e clique em Rodar.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div role="tablist" aria-label="Arquivo em edição" className="inline-flex gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {(['html', 'css', 'js'] as Pane[]).map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={pane === p}
                onClick={() => setPane(p)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  pane === p ? 'bg-[var(--sem-blue-solid)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {paneLabels[p]}
              </button>
            ))}
          </div>
          <CodeEditor
            key={pane}
            value={doc[pane]}
            onChange={(v) => setDoc((d) => ({ ...d, [pane]: v }))}
            language={pane}
            ariaLabel={`Editor de ${paneLabels[pane]}`}
            onRun={() => execute(doc)}
            minLines={14}
            maxLines={24}
          />
          <p className="text-2xs text-[var(--text-muted)]">
            O Lab monta o &lt;!DOCTYPE html&gt;, o &lt;head&gt; e liga seu CSS e JS. No HTML, escreva só o conteúdo do
            &lt;body&gt;.
          </p>
        </div>

        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="eyebrow text-[var(--text-muted)]">Prévia</div>
            <div className="inline-flex gap-1">
              <button
                type="button"
                onClick={() => setMobile(false)}
                aria-pressed={!mobile}
                className={buttonClasses({ variant: mobile ? 'ghost' : 'secondary', size: 'xs' })}
              >
                <Monitor className="h-3.5 w-3.5" /> Larga
              </button>
              <button
                type="button"
                onClick={() => setMobile(true)}
                aria-pressed={mobile}
                className={buttonClasses({ variant: mobile ? 'secondary' : 'ghost', size: 'xs' })}
              >
                <Smartphone className="h-3.5 w-3.5" /> Celular
              </button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2">
            {run ? (
              <iframe
                key={run.id}
                ref={iframeRef}
                title="Prévia da página"
                sandbox="allow-scripts allow-modals"
                srcDoc={run.html}
                className="mx-auto block h-[380px] rounded bg-white"
                style={{ width: mobile ? 375 : '100%' }}
              />
            ) : (
              <div className="flex h-[380px] items-center justify-center text-sm text-[var(--text-muted)]">
                Clique em Rodar para ver a página.
              </div>
            )}
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1.5">
              <span className="eyebrow text-[var(--text-muted)]">Console ({entries.length})</span>
              <button
                type="button"
                onClick={() => setEntries([])}
                className="inline-flex items-center gap-1 text-2xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Trash2 className="h-3 w-3" /> Limpar
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto px-3 py-2 font-mono text-xs" aria-live="polite">
              {entries.length === 0 ? (
                <p className="font-sans text-[var(--text-muted)]">
                  Nada no console ainda. Use console.log(...) no JavaScript para espiar valores.
                </p>
              ) : (
                entries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`border-b border-[var(--border-subtle)] py-1 last:border-b-0 ${
                      entry.nivel === 'error'
                        ? 'text-[var(--sem-coral-text)]'
                        : entry.nivel === 'warn'
                          ? 'text-[var(--sem-amber-text)]'
                          : entry.nivel === 'info'
                            ? 'text-[var(--sem-blue-text)]'
                            : 'text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="whitespace-pre-wrap break-words">
                      {entry.nivel === 'error' ? '✖ ' : '› '}
                      {entry.texto}
                      {entry.linhaJs ? <span className="text-[var(--text-muted)]"> (JS, linha {entry.linhaJs})</span> : null}
                    </div>
                    {entry.explicacao ? (
                      <div className="mt-0.5 font-sans text-[var(--text-primary)]">{entry.explicacao}</div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
