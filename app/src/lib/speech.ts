import { useCallback, useEffect, useState } from 'react';

/** Voz em inglês para ouvir a pronúncia. Prefere a voz instalada no PC (não manda o texto para fora). */
export function pickEnglishVoice<T extends { lang: string; localService: boolean }>(
  voices: readonly T[],
): T | null {
  const english = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const score = (v: T) => (v.localService ? 2 : 0) + (/^en[-_]us/i.test(v.lang) ? 1 : 0);
  return [...english].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** "Counter / Stepper" vira pausa; símbolos que a voz leria em voz alta somem. */
export function toSpeakableText(term: string): string {
  return term
    .replace(/\s*[/↔]\s*/g, ', ')
    .replace(/[()[\]{}"“”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Devolve a função que fala um termo, ou null quando o PC não tem voz em inglês. */
export function useSpeakEnglish(): ((text: string) => void) | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    const synth = typeof window === 'undefined' ? undefined : window.speechSynthesis;
    if (!synth) return;
    const update = () => setVoice(pickEnglishVoice(synth.getVoices()));
    update();
    synth.addEventListener?.('voiceschanged', update);
    return () => {
      synth.removeEventListener?.('voiceschanged', update);
      synth.cancel();
    };
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!voice) return;
      window.speechSynthesis.cancel();
      const fala = new SpeechSynthesisUtterance(toSpeakableText(text));
      fala.voice = voice;
      fala.lang = voice.lang;
      fala.rate = 0.9;
      window.speechSynthesis.speak(fala);
    },
    [voice],
  );

  return voice ? speak : null;
}
