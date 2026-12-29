import type { Weapon, WeaponAttackResult } from "../../calculator/calculator.ts";
import type { AttackScenario, BatchRequest, BatchResponse } from "../../calculator/weaponBatch.ts";
import { recordWork } from "../performanceMetrics.ts";

type Request = {
  id: number;
  timeout: number;
  success(results: WeaponAttackResult[]): void;
  failure(error: Error): void;
};

/** One worker per active dataset. Only indices and stats cross the boundary after initialization. */
export class WeaponBatchClient {
  private worker?: Worker;
  private current?: Request;
  private nextId = 0;
  private failed = false;
  private indices?: Map<Weapon, number>;
  constructor(private readonly weapons: readonly Weapon[]) {}

  private post(message: BatchRequest) {
    this.worker?.postMessage(message);
  }
  private take() {
    const request = this.current;
    if (request) window.clearTimeout(request.timeout);
    this.current = undefined;
    return request;
  }
  private fail(error: Error) {
    const request = this.take();
    this.worker?.terminate();
    this.worker = undefined;
    this.failed = true;
    request?.failure(error);
  }
  private ensureWorker() {
    if (this.worker) return;
    const worker = new Worker(new URL("./weaponAttack.worker.ts", import.meta.url), {
      type: "module",
    });
    this.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<BatchResponse>) => {
      if (this.worker !== worker || this.current?.id !== data.id) return;
      if (!data.ok) {
        this.fail(new Error(data.message));
        return;
      }
      const request = this.take();
      recordWork("worker weapon AR compute", data.computeMs);
      request?.success(data.results);
    };
    worker.onerror = (event) => {
      if (this.worker === worker) this.fail(new Error(event.message || "Weapon worker failed"));
    };
    worker.onmessageerror = () => {
      if (this.worker === worker) this.fail(new Error("Weapon worker message failed"));
    };
    this.post({ kind: "init", weapons: this.weapons });
  }
  start(
    weapons: readonly Weapon[],
    scenario: AttackScenario,
    success: Request["success"],
    failure: Request["failure"],
  ) {
    this.cancel();
    const id = ++this.nextId;
    if (this.failed) {
      failure(new Error("Weapon worker unavailable for this dataset"));
      return () => undefined;
    }
    const timeout = window.setTimeout(() => this.fail(new Error("Weapon worker timed out")), 30000);
    const start = performance.now();
    this.current = {
      id,
      timeout,
      success: (results) => {
        recordWork("worker weapon AR elapsed", performance.now() - start);
        success(results);
      },
      failure,
    };
    try {
      this.ensureWorker();
      this.indices ??= new Map(this.weapons.map((weapon, index) => [weapon, index]));
      const indices = weapons.map((weapon) => {
        const index = this.indices?.get(weapon);
        if (index === undefined) throw new Error("Weapon missing from worker dataset");
        return index;
      });
      this.post({ kind: "calculate", id, indices, scenario });
    } catch (error) {
      this.fail(error instanceof Error ? error : new Error(String(error)));
    }
    return () => {
      if (this.current?.id === id) this.cancel();
    };
  }
  cancel() {
    const request = this.take();
    if (request) {
      try {
        this.post({ kind: "cancel", id: request.id });
      } catch {
        this.worker?.terminate();
        this.worker = undefined;
      }
    }
  }
  dispose() {
    this.cancel();
    this.worker?.terminate();
    this.worker = undefined;
    this.indices = undefined;
    this.failed = false;
  }
}
