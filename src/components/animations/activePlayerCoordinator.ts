/**
 * Lightweight zero-React-overhead coordinator ensuring at most ONE
 * `TrainingAnimationPlayer` runs an active animation loop anywhere in the app.
 */

type Listener = (activeId: string | null) => void;

let currentActivePlayerId: string | null = null;
const listeners = new Set<Listener>();

export function claimActivePlayer(id: string): void {
  if (currentActivePlayerId === id) return;
  currentActivePlayerId = id;
  for (const fn of listeners) {
    fn(currentActivePlayerId);
  }
}

export function releaseActivePlayer(id: string): void {
  if (currentActivePlayerId !== id) return;
  currentActivePlayerId = null;
  for (const fn of listeners) {
    fn(null);
  }
}

export function getActivePlayerId(): string | null {
  return currentActivePlayerId;
}

export function subscribeActivePlayer(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
