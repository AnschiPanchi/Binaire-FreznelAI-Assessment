/**
 * Base class for periodic data collectors.
 * Enforces a consistent polling contract and caches the last successful snapshot.
 */
export class BasePoller {
  constructor() {
    this.lastSnapshot = null;
    this.errorCount = 0;
  }

  async collect() {
    throw new Error('collect() must be implemented by subclass');
  }

  getLastSnapshot() {
    return this.lastSnapshot;
  }

  getErrorCount() {
    return this.errorCount;
  }

  async safeCollect(fn, fallback) {
    try {
      const data = await fn();
      this.lastSnapshot = data;
      return data;
    } catch {
      this.errorCount++;
      return this.lastSnapshot ?? fallback;
    }
  }
}
