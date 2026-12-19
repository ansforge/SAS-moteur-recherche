import { customRef } from 'vue';

/**
 * Basic implementation of a First-in-first-out (FIFO) queue applied to Vue.
 * Refuses undefined values.
 */
class Queue {
  #data;

  #track;

  #trigger;

  constructor(track, trigger) {
    this.#data = [];
    this.#track = track;
    this.#trigger = trigger;
  }

  push(element) {
    if (element === undefined) {
      throw new TypeError('Queue does not accept undefined values');
    }
    this.#data.push(element);
    this.#trigger();
  }

  pop() {
    this.#track();
    const data = this.#data.shift();
    if (data !== undefined) {
      this.#trigger();
    }
    return data;
  }

  get size() {
    this.#track();
    return this.#data.length;
  }
}

export function useQueue() {
  return customRef((track, trigger) => {
    const queue = new Queue(track, trigger);
    return {
      get() {
        return queue;
      },
      set() {
        throw new TypeError('Queue is read-only');
      },
    };
  });
}
