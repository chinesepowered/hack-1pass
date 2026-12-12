import { EventEmitter } from "node:events";

export type BusEventType = "state" | "run" | "activity" | "elf" | "sleigh";

export interface BusEvent {
  id: number;
  type: BusEventType;
  at: string;
  data: unknown;
}

/** In-process pub/sub that feeds the dashboard and elf portal over Server-Sent Events. */
export class EventBus {
  private emitter = new EventEmitter();
  private seq = 0;

  constructor() {
    this.emitter.setMaxListeners(200);
  }

  publish(type: BusEventType, data: unknown): BusEvent {
    const ev: BusEvent = { id: ++this.seq, type, at: new Date().toISOString(), data };
    this.emitter.emit("event", ev);
    return ev;
  }

  subscribe(fn: (ev: BusEvent) => void): () => void {
    this.emitter.on("event", fn);
    return () => this.emitter.off("event", fn);
  }
}
