/**
 * Serializes asynchronous writes per key: each write waits for the previous
 * write on the same key to settle before running, and different keys run
 * independently.
 *
 * The board repository uses one queue keyed by board id so read-modify-write
 * cycles (patches) on the same board never interleave and always build on the
 * latest saved row, while writes on different boards stay concurrent.
 */
export default function createWriteQueue() {
  const tails = new Map<string, Promise<void>>();

  return function enqueue<T>(key: string, write: () => Promise<T>): Promise<T> {
    const previous = tails.get(key) ?? Promise.resolve();
    const result = previous.then(write);
    const tail = result.then(
      () => undefined,
      () => undefined,
    );
    tails.set(key, tail);
    void tail.then(() => {
      if (tails.get(key) === tail) tails.delete(key);
    });
    return result;
  };
}
