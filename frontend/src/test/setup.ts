// Node 25+ define globalThis.localStorage como um getter que retorna undefined.
// Em jsdom, window === globalThis, então window.localStorage também está undefined.
// Criamos um Storage em memória e o atribuímos a ambos para que o Zustand o capture corretamente.

class MemoryStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  clear(): void {
    this.store.clear()
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value))
  }
}

const storage = new MemoryStorage()

Object.defineProperty(globalThis, 'localStorage', {
  value: storage,
  writable: true,
  configurable: true,
})

Object.defineProperty(globalThis, 'sessionStorage', {
  value: new MemoryStorage(), // Storage separado para sessionStorage
  writable: true,
  configurable: true,
})

// Em jsdom, window é o mesmo objeto que globalThis, mas garantimos a atribuição
// caso o ambiente mude (ex.: happy-dom ou Node puro com stub parcial).
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', {
    value: storage,
    writable: true,
    configurable: true,
  })
  Object.defineProperty(window, 'sessionStorage', {
    value: globalThis.sessionStorage,
    writable: true,
    configurable: true,
  })
}