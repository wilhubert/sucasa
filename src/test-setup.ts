// Test setup: vitest's jsdom instance doesn't expose localStorage (jsdom 31
// under vitest 2), so fall back to a small in-memory Storage polyfill.

class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length(): number {
    return this.store.size;
  }
  clear(): void {
    this.store.clear();
  }
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  key(index: number): string | null {
    return [...this.store.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

if (typeof globalThis.localStorage === 'undefined' || globalThis.localStorage === null) {
  const memory = new MemoryStorage() as unknown as Storage;
  (globalThis as Record<string, unknown>).localStorage = memory;
  try {
    (window as unknown as Record<string, unknown>).localStorage = memory;
  } catch {
    // window not available (node environment) — global is enough
  }
}
