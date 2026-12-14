import test from 'node:test';
import assert from 'node:assert/strict';
import { createGardenSessionClock } from '../3d-lab/garden-session-clock.mjs';

function setup(options = {}) {
  let time = 0;
  const listeners = new Set();
  const page = {
    hidden: false,
    addEventListener(type, fn) { if (type === 'visibilitychange') listeners.add(fn); },
    removeEventListener(type, fn) { if (type === 'visibilitychange') listeners.delete(fn); },
  };
  const clock = createGardenSessionClock({ page, now: () => time, ...options });
  return {
    clock, listeners,
    advance(ms) { time += ms; },
    hide(value) {
      page.hidden = value;
      for (const fn of listeners) fn();
    },
  };
}

test('fractional frame intervals accumulate across save reads', () => {
  const { clock, advance } = setup({ initialMs: 700 });
  for (let i = 0; i < 100; i++) {
    advance(8.25);
    clock.elapsedMs();
  }
  assert.equal(clock.elapsedMs(), 1525);
});

test('returning to a paused menu keeps the clock paused', () => {
  const { clock, advance, hide } = setup();
  advance(12);
  clock.setPaused(true);
  hide(true);
  advance(5000);
  hide(false);
  advance(800);
  clock.setPaused(false);
  advance(10);
  assert.equal(clock.elapsedMs(), 22);
});

test('unpausing a hidden page waits for visibility', () => {
  const { clock, advance, hide } = setup({ paused: true });
  hide(true);
  clock.setPaused(false);
  advance(900);
  hide(false);
  advance(25);
  assert.equal(clock.elapsedMs(), 25);
});

test('teardown freezes time and releases the listener', () => {
  const { clock, advance, listeners } = setup();
  advance(123);
  assert.equal(clock.dispose(), 123);
  advance(500);
  assert.equal(clock.dispose(), 123);
  assert.equal(listeners.size, 0);
});

test('invalid saved time is rejected', () => {
  for (const initialMs of [-1, NaN, Infinity, '0']) {
    assert.throws(() => setup({ initialMs }), RangeError);
  }
});
