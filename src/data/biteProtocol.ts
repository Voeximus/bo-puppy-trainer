import type { BiteProtocolStep } from '../types/models.ts';

export const BITE_PROTOCOL_STEPS: BiteProtocolStep[] = [
  {
    step: 1,
    headline: 'Keep house leash on at all times',
    detail: 'Whenever BoBo is out of the crate, a lightweight drag leash stays clipped to his flat collar so you never need to grab him with your hands.',
  },
  {
    step: 2,
    headline: 'Say "No" once — calm, neutral',
    detail: 'The exact instant teeth touch skin or clothing, deliver one flat, low-emotion "No". Avoid yelling, yelping, or repeating it.',
  },
  {
    step: 3,
    headline: 'Hold leash 1 ft from collar with steady pressure away',
    detail: 'Guide BoBo calmly away from your body using steady tension on the leash — NEVER push, poke, or pry him off with your hands.',
    criticalRule: 'Hands off — leash creates neutral space.',
  },
  {
    step: 4,
    headline: 'Release tension the instant he relaxes',
    detail: 'The split-second BoBo stops pulling forward, drops his weight, or softens his body, go immediately slack on the leash.',
  },
  {
    step: 5,
    headline: 'Wait 2 seconds of calm → "Yes" + active toy',
    detail: 'Count "one-thousand-one, one-thousand-two" of quiet neutrality, then mark "Yes" and immediately offer an active toy (NOT food).',
    criticalRule: 'Toy only — never feed kibble right after biting.',
  },
  {
    step: 6,
    headline: 'Repeat if he re-engages — or crate if overtired',
    detail: 'Stay patient and repeat Steps 2–5 if BoBo tries again. If he keeps lunging or cannot settle, stop the session immediately and put him in the crate for a nap.',
    criticalRule: 'Persistent lunging = overtired puppy.',
  },
];
