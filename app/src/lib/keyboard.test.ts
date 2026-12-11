import { describe, expect, it } from 'vitest';
import {
  isEditableElement,
  isInteractiveElement,
  normalizeSearchText,
  shouldIgnorePageShortcut,
} from './keyboard.ts';

describe('keyboard & search utils', () => {
  it('normaliza acentos e diacríticos na busca', () => {
    expect(normalizeSearchText('Lógica Aplicada')).toBe('logica aplicada');
    expect(normalizeSearchText('Aritmética em C: Cédulas')).toBe('aritmetica em c: cedulas');
    expect(normalizeSearchText('Equivalências & De Morgan')).toBe('equivalencias & de morgan');
  });

  it('bloqueia atalhos quando defaultPrevented ou modificadores Ctrl/Meta/Alt estão ativos', () => {
    const base = {
      defaultPrevented: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      key: ' ',
      target: null,
    } as unknown as KeyboardEvent;

    expect(shouldIgnorePageShortcut(base)).toBe(false);
    expect(shouldIgnorePageShortcut({ ...base, defaultPrevented: true } as KeyboardEvent)).toBe(true);
    expect(shouldIgnorePageShortcut({ ...base, ctrlKey: true } as KeyboardEvent)).toBe(true);
    expect(shouldIgnorePageShortcut({ ...base, metaKey: true } as KeyboardEvent)).toBe(true);
    expect(shouldIgnorePageShortcut({ ...base, altKey: true } as KeyboardEvent)).toBe(true);
    expect(
      shouldIgnorePageShortcut({ ...base, altKey: true, key: 't' } as KeyboardEvent, {
        allowAlt: true,
      }),
    ).toBe(false);
  });

  it('identifica elementos editáveis e interativos pelo tagName/atributos', () => {
    const fakeInput = {
      tagName: 'INPUT',
      isContentEditable: false,
      getAttribute: () => null,
    } as unknown as Element;
    const fakeEditable = {
      tagName: 'DIV',
      isContentEditable: true,
      getAttribute: () => 'true',
    } as unknown as Element;
    const fakeButton = {
      tagName: 'BUTTON',
      getAttribute: () => null,
    } as unknown as Element;
    const fakeTab = {
      tagName: 'DIV',
      getAttribute: (name: string) => (name === 'role' ? 'tab' : null),
    } as unknown as Element;
    const fakeRadio = {
      tagName: 'DIV',
      getAttribute: (name: string) => (name === 'role' ? 'radio' : null),
    } as unknown as Element;
    const fakeCheckbox = {
      tagName: 'DIV',
      getAttribute: (name: string) => (name === 'role' ? 'checkbox' : null),
    } as unknown as Element;
    const fakeMenuitem = {
      tagName: 'DIV',
      getAttribute: (name: string) => (name === 'role' ? 'menuitem' : null),
    } as unknown as Element;

    expect(isEditableElement(fakeInput)).toBe(true);
    expect(isEditableElement(fakeEditable)).toBe(true);
    expect(isInteractiveElement(fakeButton)).toBe(true);
    expect(isInteractiveElement(fakeTab)).toBe(true);
    expect(isInteractiveElement(fakeRadio)).toBe(true);
    expect(isInteractiveElement(fakeCheckbox)).toBe(true);
    expect(isInteractiveElement(fakeMenuitem)).toBe(true);

    const spaceOnButton = {
      defaultPrevented: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      key: ' ',
      target: fakeButton,
    } as unknown as KeyboardEvent;
    expect(shouldIgnorePageShortcut(spaceOnButton)).toBe(true);
    expect(
      shouldIgnorePageShortcut(spaceOnButton, { blockSpaceEnterOnInteractive: false }),
    ).toBe(false);
  });
});
