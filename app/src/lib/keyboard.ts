export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export interface ShortcutIgnoreOptions {
  allowAlt?: boolean;
  blockSpaceEnterOnInteractive?: boolean;
}

export function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  const htmlEl = el as HTMLElement;
  return htmlEl.isContentEditable || htmlEl.getAttribute('contenteditable') === 'true';
}

export function isInteractiveElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') {
    return true;
  }
  const role = el.getAttribute('role');
  return (
    role === 'button' ||
    role === 'tab' ||
    role === 'radio' ||
    role === 'checkbox' ||
    role === 'menuitem'
  );
}

export function hasOpenModalInDom(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector('[data-modal-open="true"], [role="dialog"][aria-modal="true"]'),
  );
}

export function shouldIgnorePageShortcut(
  event: KeyboardEvent,
  options?: ShortcutIgnoreOptions,
): boolean {
  if (event.defaultPrevented) return true;
  if (event.ctrlKey || event.metaKey) return true;
  if (event.altKey && !options?.allowAlt) return true;
  if (hasOpenModalInDom()) return true;

  const active = typeof document !== 'undefined' ? document.activeElement : null;
  const rawTarget = event.target as { tagName?: unknown } | null;
  const target =
    rawTarget && typeof rawTarget.tagName === 'string'
      ? (rawTarget as unknown as Element)
      : null;

  if (isEditableElement(active) || isEditableElement(target)) {
    return true;
  }

  const blockInteractive = options?.blockSpaceEnterOnInteractive ?? true;
  if (blockInteractive && (event.key === ' ' || event.key === 'Enter')) {
    if (isInteractiveElement(active) || isInteractiveElement(target)) {
      return true;
    }
  }

  return false;
}
