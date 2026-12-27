/**
 * Small read-through TTL cache used for the catalogue (Resource A = Lab Equipment).
 * Keys are namespaced ("equipment:list:<query>", "equipment:item:<id>") so writes can
 * invalidate a whole namespace. In production this is swapped for Redis with the same API.
 */
export class TTLCache {
  constructor({ ttlSeconds = 60, maxEntries = 500 } = {}) {
    this.ttlMs = ttlSeconds * 1000;
    this.maxEntries = maxEntries;
    this.store = new Map();
    this.stats = { hits: 0, misses: 0, invalidations: 0 };
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) { this.stats.misses++; return undefined; }
    if (entry.expiresAt < Date.now()) { this.store.delete(key); this.stats.misses++; return undefined; }
    this.stats.hits++;
    return entry.value;
  }

  set(key, value) {
    if (this.store.size >= this.maxEntries) this.store.delete(this.store.keys().next().value); // evict oldest
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  async wrap(key, loader) {
    const cached = this.get(key);
    if (cached !== undefined) return { value: cached, hit: true };
    const value = await loader();
    this.set(key, value);
    return { value, hit: false };
  }

  invalidatePrefix(prefix) {
    for (const key of this.store.keys()) if (key.startsWith(prefix)) this.store.delete(key);
    this.stats.invalidations++;
  }

  snapshot() {
    return { ...this.stats, entries: this.store.size, ttlSeconds: this.ttlMs / 1000, keys: [...this.store.keys()] };
  }
}
