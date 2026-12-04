/**
 * Fixed-capacity circular buffer for O(1) time-series metric storage.
 * Avoids array reallocation and shift() overhead on every polling tick.
 */
export class RingBuffer {
  constructor(capacity) {
    if (capacity <= 0) {
      throw new Error('RingBuffer capacity must be greater than 0');
    }
    this.capacity = capacity;
    this.buffer = new Array(capacity);
    this.head = 0;
    this.count = 0;
  }

  push(item) {
    this.buffer[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) {
      this.count++;
    }
  }

  get length() {
    return this.count;
  }

  get maxCapacity() {
    return this.capacity;
  }

  latest() {
    if (this.count === 0) return undefined;
    const idx = (this.head - 1 + this.capacity) % this.capacity;
    return this.buffer[idx];
  }

  toArray() {
    const result = [];
    const start = (this.head - this.count + this.capacity) % this.capacity;
    for (let i = 0; i < this.count; i++) {
      const val = this.buffer[(start + i) % this.capacity];
      if (val !== undefined) {
        result.push(val);
      }
    }
    return result;
  }

  toPaddedArray(n, fillValue) {
    const data = this.toArray();
    if (data.length >= n) {
      return data.slice(data.length - n);
    }
    const padding = new Array(n - data.length).fill(fillValue);
    return [...padding, ...data];
  }

  clear() {
    this.buffer = new Array(this.capacity);
    this.head = 0;
    this.count = 0;
  }
}
