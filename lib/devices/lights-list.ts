import { fireAndForget } from '../support/async';
import { withDefaults, type Timers } from '../support/timers';
import { messageOf } from '../support/homey-errors';

/**
 * The read-only "Lights" row in every Lightkeeper device's Settings.
 *
 * Which lamps a device drives used to be readable in one place only: Repair, by
 * walking its screens. The row is a `label` setting, Homey's own read-only type
 * (platform §18), and it is a VIEW of the plan's target exactly as the control
 * and Transition settings are a view of theirs: `DeviceLifecycle` writes it on
 * init and after every apply.
 *
 * What the others do not need is this file's other half. A mode changes only
 * when somebody changes it; a list of lamp NAMES also goes stale when a lamp is
 * renamed, deleted, or, for a target that is a whole room, moved in or out.
 */
export const LIGHTS_SETTING = 'lights';

/** The names as one line. Sorted, so an unchanged set never reads as a change. */
export function lightsText(names: readonly string[], separator: string): string {
  return [...names].sort((a, b) => a.localeCompare(b)).join(separator);
}

/** The same 500 ms the runtime registries coalesce over, for the same reason. */
export const CATALOG_COALESCE_MS = 500;

/**
 * Tells every device that lamps or rooms changed, once per burst of events.
 *
 * App-level, like the registries it is notified beside, because
 * `DeviceCatalog.watch()` takes one consumer. Not hung off
 * `RuntimeRegistry.refreshAll()`: that reaches runtimes, which know nothing of
 * the device they belong to, and return early on a rename.
 *
 * It cannot feed itself. Writing a setting emits `device.update` for our own
 * device, which lands back here, but a device writes only a list that DIFFERS
 * from the one it shows, so the second pass writes nothing.
 */
export class LightsListRefresher {
  private readonly listeners = new Set<() => Promise<void>>();
  private readonly timers: Timers;
  private timer: unknown = null;
  private stopped = false;

  constructor(private readonly deps: { log: (...args: unknown[]) => void; timers?: Partial<Timers> }) {
    this.timers = withDefaults(deps.timers);
  }

  /** Returns the unwatch. A device calls it before anything else on its way out. */
  watch(refresh: () => Promise<void>): () => void {
    this.listeners.add(refresh);
    return () => { this.listeners.delete(refresh); };
  }

  noteCatalogChange(): void {
    if (this.stopped || this.timer !== null || this.listeners.size === 0) return;
    this.timer = this.timers.setTimeout(() => {
      this.timer = null;
      fireAndForget(this.refreshAll(), this.deps.log, 'Lights list refresh');
    }, CATALOG_COALESCE_MS);
    (this.timer as { unref?: () => void } | null)?.unref?.();
  }

  private async refreshAll(): Promise<void> {
    for (const refresh of [...this.listeners]) {
      // Left while this pass was running: its device is gone or going.
      if (this.stopped || !this.listeners.has(refresh)) continue;
      try {
        await refresh();
      } catch (error) {
        this.deps.log('Could not refresh a list of lights:', messageOf(error));
      }
    }
  }

  /** Synchronous on purpose: nothing behind an `await` in `onUninit` is certain to run (platform §17). */
  stop(): void {
    this.stopped = true;
    this.listeners.clear();
    if (this.timer !== null) this.timers.clearTimeout(this.timer);
    this.timer = null;
  }
}
