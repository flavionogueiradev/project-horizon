import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AiError, forgetUnavailableModels, reviewAnswer, runAi, runAiJson } from './orchestrator.ts';

const MODELS = [
  'meta/llama-3.3-70b-instruct',
  'meta/llama-3.1-8b-instruct',
  'qwen/qwen2.5-coder-32b-instruct',
  'deepseek-ai/deepseek-r1',
  'nvidia/nv-embedqa-e5-v5',
];

interface ChatBody {
  max_tokens: number;
  model: string;
  messages: { role: string; content: string }[];
}

function sse(parts: string[]): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) {
        const event = `data: ${JSON.stringify({ choices: [{ delta: { content: part } }] })}\n\n`;
        // corta o evento no meio para simular pacotes de rede quebrados
        const mid = Math.floor(event.length / 2);
        controller.enqueue(enc.encode(event.slice(0, mid)));
        controller.enqueue(enc.encode(event.slice(mid)));
      }
      controller.enqueue(enc.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream; charset=utf-8' } });
}

function jsonError(status: number, erro: string): Response {
  return new Response(JSON.stringify({ erro }), { status, headers: { 'content-type': 'application/json' } });
}

function mockServer(handler: (body: ChatBody, call: number, signal?: AbortSignal) => Response | Promise<Response>): ChatBody[] {
  const calls: ChatBody[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/ia/modelos') {
        return new Response(JSON.stringify({ modelos: MODELS, cache: false }), {
          headers: { 'content-type': 'application/json' },
        });
      }
      const body = JSON.parse(String(init?.body)) as ChatBody;
      calls.push(body);
      return handler(body, calls.length, init?.signal ?? undefined);
    }),
  );
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  forgetUnavailableModels();
});

describe('runAi', () => {
  it('faz streaming e nunca mostra o pensamento do modelo', async () => {
    mockServer(() => sse(['<think>vou calcular', ' com calma</think>', 'O laço repete ', 'enquanto a condição for verdadeira.']));
    const seen: string[] = [];
    const { text, model } = await runAi({
      role: 'rapido',
      messages: [{ role: 'user', content: 'o que é laço?' }],
      onText: (t) => seen.push(t),
    });
    expect(model).toBe('meta/llama-3.3-70b-instruct');
    expect(text).toBe('O laço repete enquanto a condição for verdadeira.');
    expect(seen.some((t) => t.includes('calcular'))).toBe(false);
  });

  it('cai para o próximo modelo quando um falha', async () => {
    const calls = mockServer((body) =>
      body.model === 'meta/llama-3.3-70b-instruct'
        ? jsonError(404, 'Modelo não disponível na sua conta NVIDIA.')
        : sse(['Resposta do reserva, em português.']),
    );
    const { text, model } = await runAi({ role: 'rapido', messages: [{ role: 'user', content: 'oi' }] });
    expect(calls).toHaveLength(2);
    expect(model).not.toBe('meta/llama-3.3-70b-instruct');
    expect(calls[1].model).toBe(model);
    expect(text).toContain('reserva');
  });

  it('modelo fora da conta (404) não é tentado de novo na pergunta seguinte', async () => {
    const calls = mockServer((body) =>
      body.model === 'meta/llama-3.3-70b-instruct' ? jsonError(404, 'Modelo não disponível.') : sse(['Resposta em português.']),
    );
    await runAi({ role: 'rapido', messages: [{ role: 'user', content: 'um' }] });
    await runAi({ role: 'rapido', messages: [{ role: 'user', content: 'dois' }] });
    expect(calls.filter((c) => c.model === 'meta/llama-3.3-70b-instruct')).toHaveLength(1);
  });

  it('dá folga de tokens para o modelo pensar antes de responder', async () => {
    const calls = mockServer(() => sse(['ok']));
    await runAi({ role: 'rapido', maxTokens: 20, messages: [{ role: 'user', content: 'responda ok' }] });
    expect(calls[0].max_tokens).toBeGreaterThan(4000);
  });

  it('troca de modelo quando o primeiro fica na fila sem mandar nada', async () => {
    vi.useFakeTimers();
    const calls = mockServer((_, call, signal) =>
      call === 1
        ? new Promise<Response>((_resolve, reject) => {
            signal?.addEventListener('abort', () => reject(new DOMException('cancelado', 'AbortError')));
          })
        : sse(['Resposta do segundo modelo.']),
    );
    const pending = runAi({ role: 'rapido', messages: [{ role: 'user', content: 'oi' }] });
    await vi.advanceTimersByTimeAsync(21_000);
    const { text } = await pending;
    expect(calls).toHaveLength(2);
    expect(text).toContain('segundo modelo');
  });

  it('cancelar não dispara outro modelo', async () => {
    const ctrl = new AbortController();
    const calls = mockServer(
      (_, __, signal) =>
        new Promise<Response>((_resolve, reject) => {
          signal?.addEventListener('abort', () => reject(new DOMException('cancelado', 'AbortError')));
        }),
    );
    const pending = runAi({ role: 'rapido', signal: ctrl.signal, messages: [{ role: 'user', content: 'oi' }] });
    await Promise.resolve();
    setTimeout(() => ctrl.abort(), 5);
    await expect(pending).rejects.toThrow();
    expect(calls).toHaveLength(1);
  });

  it('chave recusada para na hora (não gasta outros modelos)', async () => {
    const calls = mockServer(() => jsonError(401, 'A NVIDIA recusou a chave.'));
    const err = await runAi({ role: 'rapido', messages: [{ role: 'user', content: 'oi' }] }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AiError);
    expect((err as AiError).kind).toBe('chave');
    expect(calls).toHaveLength(1);
  });

  it('pede reescrita quando a resposta vem em inglês', async () => {
    const calls = mockServer((_, call) =>
      call === 1
        ? sse(['The loop repeats the block while the condition is true, and this is how you can use it in the code for the test.'])
        : sse(['O laço repete o bloco enquanto a condição for verdadeira.']),
    );
    const { text } = await runAi({ role: 'rapido', messages: [{ role: 'user', content: 'o que é laço?' }] });
    expect(calls).toHaveLength(2);
    expect(calls[1].messages.at(-1)?.content).toContain('português do Brasil');
    expect(text).toContain('laço');
  });
});

describe('runAiJson', () => {
  it('pede correção quando o JSON vem quebrado e valida com zod', async () => {
    const calls = mockServer((_, call) =>
      call === 1 ? sse(['Claro! Aqui vai a nota: dois de três.']) : sse(['```json\n{"nota": 2, "acertos": ["laço"], "faltou": [], "erros": []}\n```']),
    );
    const schema = z.object({ nota: z.number(), acertos: z.array(z.string()), faltou: z.array(z.string()).default([]) });
    const { data } = await runAiJson({ role: 'rapido', schema, messages: [{ role: 'user', content: 'avalie' }] });
    expect(data).toEqual({ nota: 2, acertos: ['laço'], faltou: [] });
    expect(calls).toHaveLength(2);
    expect(calls[1].model).toBe(calls[0].model);
  });

  it('troca de modelo quando o mesmo erra o formato duas vezes', async () => {
    const calls = mockServer((_, call) => (call <= 2 ? sse(['não sei fazer JSON']) : sse(['{"nota": 1}'])));
    const { data } = await runAiJson({
      role: 'rapido',
      schema: z.object({ nota: z.number() }),
      messages: [{ role: 'user', content: 'avalie' }],
    });
    expect(data).toEqual({ nota: 1 });
    expect(calls[2].model).not.toBe(calls[0].model);
  });
});

describe('reviewAnswer', () => {
  const base = { pergunta: 'Quanto é 5 / 2 em C?', resposta: '5 / 2 dá 2.', material: '', modeloQueRespondeu: 'meta/llama-3.3-70b-instruct' };
  const aprovou = '{"ok": true, "problemas": []}';
  const reprovou = '{"ok": false, "problemas": ["Diz X, mas o certo é Y."]}';

  it('aprova com um revisor só, diferente de quem respondeu', async () => {
    const calls = mockServer(() => sse([aprovou]));
    expect(await reviewAnswer(base)).toEqual({ status: 'ok', problemas: [], texto: base.resposta });
    expect(calls).toHaveLength(1);
    expect(calls[0].model).not.toBe(base.modeloQueRespondeu);
  });

  it('um acusa e o outro não: vira dúvida e o texto não muda', async () => {
    const calls = mockServer((_, call) => sse([call === 1 ? reprovou : aprovou]));
    expect(await reviewAnswer(base)).toEqual({ status: 'duvida', problemas: ['Diz X, mas o certo é Y.'], texto: base.resposta });
    expect(new Set([base.modeloQueRespondeu, ...calls.map((c) => c.model)]).size).toBe(3);
  });

  it('dois acusam: a resposta é reescrita', async () => {
    const etapas: string[] = [];
    mockServer((_, call) => sse([call <= 2 ? reprovou : 'A resposta certa, em português, é esta.']));
    const r = await reviewAnswer({ ...base, onEtapa: (e) => etapas.push(e) });
    expect(r).toMatchObject({ status: 'corrigida', texto: 'A resposta certa, em português, é esta.' });
    expect(etapas).toEqual(['confirmando', 'corrigindo']);
  });

  it('reprovar sem dizer o erro conta como aprovado', async () => {
    mockServer(() => sse(['{"ok": false, "problemas": []}']));
    expect((await reviewAnswer(base)).status).toBe('ok');
  });

  it('confirmação que demora demais vira dúvida em vez de prender o aluno', async () => {
    vi.useFakeTimers();
    mockServer((_body, n, signal) => {
      if (n === 1) return sse(['{"ok": false, "problemas": ["Diz X, mas o certo é Y."]}']);
      return new Promise<Response>((_, reject) => {
        signal?.addEventListener('abort', () => reject(new DOMException('cancelado', 'AbortError')));
      });
    });
    const pending = reviewAnswer(base);
    await vi.advanceTimersByTimeAsync(40_000);
    expect(await pending).toEqual({ status: 'duvida', problemas: ['Diz X, mas o certo é Y.'], texto: base.resposta });
  });

  it('primeiro revisor travado passa a vez para outro modelo', async () => {
    vi.useFakeTimers();
    const calls = mockServer((_body, n, signal) => {
      if (n > 1) return sse(['{"ok": true, "problemas": []}']);
      // abre a resposta, manda um pedaço e trava (modelo pensando sem parar)
      return new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"reasoning_content":"hmm"}}]}\n\n'));
            signal?.addEventListener('abort', () => controller.error(new DOMException('cancelado', 'AbortError')));
          },
        }),
        { headers: { 'content-type': 'text/event-stream' } },
      );
    });
    const pending = reviewAnswer(base);
    await vi.advanceTimersByTimeAsync(30_000);
    expect((await pending).status).toBe('ok');
    expect(calls).toHaveLength(2);
    expect(calls[1].model).not.toBe(calls[0].model);
  });

  it('pista: o revisor e a correção sabem que é pista', async () => {
    const calls = mockServer((_body, n) => sse([n <= 2 ? '{"ok": false, "problemas": ["A linha citada não é a do erro."]}' : 'Olhe a linha 6.']));
    const r = await reviewAnswer({ ...base, pista: true });
    expect(r).toMatchObject({ status: 'corrigida', texto: 'Olhe a linha 6.' });
    expect(calls[0].messages[0].content).toContain('A RESPOSTA é uma PISTA');
    expect(calls[2].messages[0].content).toContain('PROIBIDO: mostrar o código corrigido');
  });

  it('palavra escrita errada é corrigida sem reescrever a resposta', async () => {
    const calls = mockServer(() => sse(['{"ok": true, "problemas": [], "ortografia": [{"de": "discarta", "para": "descarta"}]}']));
    const r = await reviewAnswer({ ...base, resposta: 'O C discarta a fração.' });
    expect(r).toEqual({ status: 'ok', problemas: [], texto: 'O C descarta a fração.' });
    expect(calls).toHaveLength(1);
  });
});
