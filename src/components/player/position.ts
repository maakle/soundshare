export type Position = ReturnType<typeof createPosition>;

/** A number that can be read, set and subscribed to outside React. */
export function createPosition() {
  let ms = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => ms,
    set: (next: number) => {
      ms = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
