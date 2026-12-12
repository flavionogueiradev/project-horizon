import { describe, expect, it } from 'vitest';
import glossary from '../content/glossary.json';
import { pickEnglishVoice, toSpeakableText } from './speech.ts';

describe('pronúncia em inglês', () => {
  it('prefere voz instalada no PC e em inglês americano, e aceita não ter nenhuma', () => {
    const online = { lang: 'en-US', localService: false };
    const local = { lang: 'en-US', localService: true };
    const britanica = { lang: 'en-GB', localService: true };
    expect(pickEnglishVoice([online, britanica, local])).toBe(local);
    expect(pickEnglishVoice([online, britanica])).toBe(britanica);
    expect(pickEnglishVoice([{ lang: 'pt-BR', localService: true }])).toBeNull();
  });

  it('limpa todos os termos do glossário sem deixar texto vazio', () => {
    expect(toSpeakableText('Counter / Stepper')).toBe('Counter, Stepper');
    for (const t of glossary.terms) {
      expect(toSpeakableText(t.en).length, t.id).toBeGreaterThan(1);
      expect(toSpeakableText(t.en), t.id).not.toMatch(/[()[\]{}"↔]/);
    }
  });
});
