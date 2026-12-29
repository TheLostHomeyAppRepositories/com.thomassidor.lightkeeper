import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { CATALOG_COALESCE_MS, LightsListRefresher, lightsText } from '../../lib/devices/lights-list';
import { FakeTimers } from '../support/fake-timers';
import { settle } from '../support/deferred';

/**
 * The app-level half of the "Lights" row in Settings: one pass per burst of
 * device events, and nothing left armed after teardown. What a device does with
 * the pass is in `device-transactions.test.ts` and `devices.test.ts`.
 */

function rig() {
  const timers = new FakeTimers();
  const logs: string[] = [];
  const lists = new LightsListRefresher({ log: (...args) => { logs.push(args.join(' ')); }, timers });
  return { timers, logs, lists };
}

describe('LightsListRefresher', () => {
  test('a burst of events is one pass', async () => {
    const { timers, lists } = rig();
    let passes = 0;
    lists.watch(async () => { passes += 1; });
    for (let i = 0; i < 20; i += 1) lists.noteCatalogChange();
    timers.advance(CATALOG_COALESCE_MS);
    await settle(3);
    assert.equal(passes, 1);

    lists.noteCatalogChange();
    timers.advance(CATALOG_COALESCE_MS);
    await settle(3);
    assert.equal(passes, 2, 'and the next burst is another');
  });

  test('one device failing does not cost the next one its list', async () => {
    const { timers, logs, lists } = rig();
    let reached = false;
    lists.watch(async () => { throw new Error('gone'); });
    lists.watch(async () => { reached = true; });
    lists.noteCatalogChange();
    timers.advance(CATALOG_COALESCE_MS);
    await settle(3);
    assert.equal(reached, true);
    assert.match(logs.join('\n'), /gone/);
  });

  test('a device that leaves during a pass is not refreshed by it', async () => {
    const { timers, lists } = rig();
    let second = 0;
    let leave = () => { /* set below */ };
    lists.watch(async () => { leave(); });
    leave = lists.watch(async () => { second += 1; });
    lists.noteCatalogChange();
    timers.advance(CATALOG_COALESCE_MS);
    await settle(3);
    assert.equal(second, 0);
  });

  test('nothing is armed with no device, and stop() cancels what is', async () => {
    const { timers, lists } = rig();
    lists.noteCatalogChange();
    assert.equal(timers.pending, 0);

    let passes = 0;
    lists.watch(async () => { passes += 1; });
    lists.noteCatalogChange();
    assert.equal(timers.pending, 1);
    lists.stop();
    assert.equal(timers.pending, 0);
    lists.noteCatalogChange();
    timers.advance(CATALOG_COALESCE_MS);
    await settle(3);
    assert.equal(passes, 0);
  });
});

test('the names are sorted, so the order lamps were picked in is not a change', () => {
  assert.equal(lightsText(['Sofa', 'Desk'], ', '), lightsText(['Desk', 'Sofa'], ', '));
  assert.equal(lightsText(['Sofa', 'Desk'], '، '), 'Desk، Sofa');
});
