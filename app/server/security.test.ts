import { describe, expect, it } from 'vitest';
import { looksLikeNvidiaKey } from './ai-proxy.ts';
import { checkLocalRequest, hostnameFromHostHeader } from './security.ts';

const base = {
  method: 'POST',
  remoteAddress: '127.0.0.1',
  headers: { host: 'localhost:5173', 'x-horizon': '1', origin: 'http://localhost:5173', 'sec-fetch-site': 'same-origin' },
};

describe('checkLocalRequest', () => {
  it('aceita pedido do próprio app', () => {
    expect(checkLocalRequest(base).ok).toBe(true);
  });

  it('recusa conexão que não vem do loopback', () => {
    expect(checkLocalRequest({ ...base, remoteAddress: '192.168.0.10' }).ok).toBe(false);
  });

  it('recusa Host diferente de localhost (DNS rebinding)', () => {
    expect(checkLocalRequest({ ...base, headers: { ...base.headers, host: 'evil.com:5173', origin: 'http://evil.com:5173' } }).ok).toBe(false);
  });

  it('exige o cabeçalho x-horizon', () => {
    const headers: Record<string, string> = { ...base.headers };
    delete headers['x-horizon'];
    expect(checkLocalRequest({ ...base, headers }).ok).toBe(false);
  });

  it('recusa origem de outro site ou de outra porta', () => {
    expect(checkLocalRequest({ ...base, headers: { ...base.headers, origin: 'https://site-malicioso.com' } }).ok).toBe(false);
    expect(checkLocalRequest({ ...base, headers: { ...base.headers, origin: 'http://localhost:3000' } }).ok).toBe(false);
  });

  it('recusa Sec-Fetch-Site cross-site e preflight OPTIONS', () => {
    expect(checkLocalRequest({ ...base, headers: { ...base.headers, 'sec-fetch-site': 'cross-site' } }).ok).toBe(false);
    expect(checkLocalRequest({ ...base, method: 'OPTIONS' }).ok).toBe(false);
  });

  it('aceita IPv6 de loopback', () => {
    expect(
      checkLocalRequest({ ...base, remoteAddress: '::1', headers: { ...base.headers, host: '[::1]:5173', origin: 'http://[::1]:5173' } }).ok,
    ).toBe(true);
  });
});

describe('hostnameFromHostHeader', () => {
  it('extrai o host com e sem porta', () => {
    expect(hostnameFromHostHeader('localhost:5173')).toBe('localhost');
    expect(hostnameFromHostHeader('127.0.0.1')).toBe('127.0.0.1');
    expect(hostnameFromHostHeader('[::1]:5173')).toBe('[::1]');
    expect(hostnameFromHostHeader(undefined)).toBeNull();
  });
});

describe('looksLikeNvidiaKey', () => {
  it('reconhece o formato nvapi-', () => {
    expect(looksLikeNvidiaKey('nvapi-' + 'a'.repeat(40))).toBe(true);
    expect(looksLikeNvidiaKey('sk-123')).toBe(false);
  });
});
