import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import type { State } from "./types.js";

/**
 * Tiny JSON-file store. It only ever holds metadata: names, emails, grants, run history,
 * 1Password item IDs and the audit chain. Passwords never touch it.
 */
export class Store {
  state: State;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly file: string | null,
    private readonly initial: () => State,
  ) {
    this.state = this.load();
  }

  private load(): State {
    if (this.file && existsSync(this.file)) {
      const parsed = JSON.parse(readFileSync(this.file, "utf8")) as State;
      if (parsed.version === 1) return parsed;
    }
    return this.initial();
  }

  reset(): void {
    this.state = this.initial();
    this.save();
  }

  /** Debounced atomic write (write temp file, then rename). */
  save(): void {
    if (!this.file) return;
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, 50);
  }

  flush(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.state, null, 2));
    renameSync(tmp, this.file);
  }
}
