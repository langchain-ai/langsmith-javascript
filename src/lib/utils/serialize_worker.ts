/**
 * Off-thread serialization using Node worker_threads.
 *
 * Falls back silently to synchronous serialize() when:
 *   - worker_threads is unavailable (browsers, Deno, Bun without compat,
 *     Cloudflare Workers, Vercel Edge, React Native)
 *   - the worker cannot be constructed (bundler/runtime constraints)
 *   - DataCloneError is thrown for a payload containing non-cloneable
 *     values (functions, class instances with non-cloneable state, etc.)
 *   - the worker crashes or throws
 *
 * Protocol:
 *   main -> worker: { id, op, payload }
 *     op = "serialize" -> worker returns bytes as a transferable ArrayBuffer
 *   worker -> main: { id, bytes?: ArrayBuffer, error?: string }
 *
 * Payloads are passed through applyToJSON() first, see there.
 *
 * The worker source is inlined as a string so the library bundles cleanly
 * under webpack/esbuild/ncc without requiring a separate asset file.
 */

import {
  Worker as WorkerCtor,
  WORKER_THREADS_AVAILABLE,
  type WorkerLike,
} from "./worker_threads.js";

// The worker script: a self-contained mirror of the hot path of
// src/utils/fast-safe-stringify/index.ts#serialize(). We deliberately
// don't import the TS module -- the worker runs as a standalone script.
const WORKER_SOURCE = /* js */ `
const { parentPort } = require("worker_threads");

const CIRCULAR_REPLACE_NODE = { result: "[Circular]" };

function serializeWellKnownTypes(val) {
  if (val && typeof val === "object") {
    if (val instanceof Map) return Object.fromEntries(val);
    if (val instanceof Set) return Array.from(val);
    if (val instanceof Date) return val.toISOString();
    if (val instanceof RegExp) return val.toString();
    if (val instanceof Error) return { name: val.name, message: val.message };
  } else if (typeof val === "bigint") {
    return val.toString();
  }
  return val;
}

function defaultReplacer(_key, val) {
  return serializeWellKnownTypes(val);
}

// Decirculate in-place: replace circular refs with { result: "[Circular]" }
// then restore after stringify. Mirrors fast-safe-stringify's decirc().
const restoreStack = [];
function decirc(val, k, stack, parent) {
  if (typeof val === "object" && val !== null) {
    for (let i = 0; i < stack.length; i++) {
      if (stack[i] === val) {
        const orig = parent[k];
        parent[k] = CIRCULAR_REPLACE_NODE;
        restoreStack.push([parent, k, orig]);
        return;
      }
    }
    stack.push(val);
    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) decirc(val[i], i, stack, val);
    } else {
      const normalized = serializeWellKnownTypes(val);
      // Only recurse into normalized if it's still an object (arrays/objects),
      // else it was replaced with a primitive (e.g. Date -> string).
      if (normalized === val) {
        const keys = Object.keys(val);
        for (let i = 0; i < keys.length; i++) decirc(val[keys[i]], keys[i], stack, val);
      }
    }
    stack.pop();
  }
}

function serialize(obj) {
  try {
    return JSON.stringify(obj, defaultReplacer);
  } catch (e) {
    if (!String(e && e.message).includes("Converting circular structure to JSON")) {
      return "[Unserializable]";
    }
    decirc(obj, "", [], { "": obj });
    try {
      return JSON.stringify(obj, defaultReplacer);
    } catch (_) {
      return "[unable to serialize, circular reference is too complex to analyze]";
    } finally {
      while (restoreStack.length) {
        const [p, k, v] = restoreStack.pop();
        p[k] = v;
      }
    }
  }
}

parentPort.on("message", (msg) => {
  const { id, op, payload } = msg;
  try {
    if (op === "serialize") {
      const str = serialize(payload);
      const buf = Buffer.from(str, "utf8");
      // Slice into its own ArrayBuffer so we can transfer without dragging
      // unrelated bytes from any shared pool buffer.
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      parentPort.postMessage({ id, bytes: ab, length: buf.byteLength }, [ab]);
    } else if (op === "ping") {
      parentPort.postMessage({ id });
    } else {
      parentPort.postMessage({ id, error: "unknown op: " + op });
    }
  } catch (e) {
    parentPort.postMessage({ id, error: String((e && e.message) || e) });
  }
});
`;

type Pending = {
  resolve: (bytes: Uint8Array<ArrayBuffer>) => void;
  reject: (err: Error) => void;
};

/**
 * True for values that are always left to the structured clone, whatever
 * `toJSON()` they carry: Dates are stringified as ISO timestamps by both
 * paths, and binary data is never expanded into a numeric JSON array on the
 * main thread.
 */
function isLeftToClone(val: object): boolean {
  return (
    val instanceof Date ||
    val instanceof RegExp ||
    val instanceof ArrayBuffer ||
    ArrayBuffer.isView(val)
  );
}

/**
 * True for values the structured clone carries as they are, which a copy of
 * their own properties would not: Errors and boxed primitives. They are left
 * to the clone unless they define a `toJSON()` to run first.
 */
function survivesClone(val: object): boolean {
  return (
    val instanceof Error ||
    val instanceof Number ||
    val instanceof String ||
    val instanceof Boolean
  );
}

/**
 * Cheap, short-circuiting walk that returns true if any object in the payload
 * graph defines a `toJSON()` method that the main thread would have to run.
 *
 * Mirrors the traversal in `hasLargeString`: iterative, cycle-safe and
 * allocation-free apart from the `seen` set.
 */
export function hasToJSON(value: unknown): boolean {
  if (value === null || typeof value !== "object") return false;
  const stack: unknown[] = [value];
  const seen = new Set<object>();
  while (stack.length > 0) {
    const cur = stack.pop();
    if (cur === null || typeof cur !== "object") continue;
    const obj = cur as { toJSON?: unknown };
    if (seen.has(obj)) continue;
    seen.add(obj);
    if (isLeftToClone(obj)) continue;
    if (typeof obj.toJSON === "function") return true;
    if (survivesClone(obj)) continue;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) stack.push(obj[i]);
      continue;
    }
    if (obj instanceof Map) {
      for (const [, v] of obj) stack.push(v);
      continue;
    }
    if (obj instanceof Set) {
      for (const v of obj) stack.push(v);
      continue;
    }
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      stack.push((obj as Record<string, unknown>)[keys[i]]);
    }
  }
  return false;
}

type Copies = {
  /** Copies of objects reached as ordinary values. */
  plain: Map<object, unknown>;
  /** Raw copies of `toJSON()` results that define `toJSON()` themselves. */
  raw: Map<object, unknown>;
};

/**
 * Deep-copy `value`, replacing every object that defines `toJSON()` with the
 * value that method returns -- the same substitution `JSON.stringify` makes
 * before our replacer sees a value.
 *
 * `key` is the property name the value was reached through, which is what
 * `JSON.stringify` passes to `toJSON()`. Anything already visited is reused, so
 * shared references and cycles survive the copy unchanged.
 */
function cloneWithToJSON(
  value: unknown,
  key: string,
  copies: Copies,
  isToJSONResult = false,
): unknown {
  if (value === null || typeof value !== "object") {
    // postMessage cannot clone these. Stop here so the caller serializes
    // inline without finishing a copy it would throw away.
    if (typeof value === "function" || typeof value === "symbol") {
      throw new Error("Payload holds a value the worker cannot receive.");
    }
    return value;
  }
  const obj = value as Record<string, unknown> & { toJSON?: unknown };
  if (isLeftToClone(obj)) return obj;
  // JSON.stringify does not call toJSON() again on what toJSON() returned,
  // only on that value's children.
  const definesToJSON = typeof obj.toJSON === "function";
  if (!isToJSONResult && definesToJSON) {
    const projected = (obj.toJSON as (key: string) => unknown).call(obj, key);
    return cloneWithToJSON(projected, key, copies, true);
  }
  if (survivesClone(obj)) return obj;
  // A toJSON() result that defines toJSON() itself is copied raw here, but
  // must still be projected when reached as an ordinary value: the two
  // copies are kept apart.
  const seen = definesToJSON ? copies.raw : copies.plain;
  const cached = seen.get(obj);
  if (cached !== undefined) return cached;
  if (Array.isArray(obj)) {
    const out: unknown[] = new Array(obj.length);
    seen.set(obj, out);
    for (let i = 0; i < obj.length; i++) {
      out[i] = cloneWithToJSON(obj[i], String(i), copies);
    }
    return out;
  }
  if (obj instanceof Map) {
    const out = new Map<unknown, unknown>();
    seen.set(obj, out);
    for (const [k, v] of obj) {
      out.set(k, cloneWithToJSON(v, String(k), copies));
    }
    return out;
  }
  if (obj instanceof Set) {
    // An array, like the serializer makes of a Set: members whose toJSON()
    // results are equal must not collapse into one.
    const out: unknown[] = [];
    seen.set(obj, out);
    for (const v of obj) {
      out.push(cloneWithToJSON(v, String(out.length), copies));
    }
    return out;
  }
  const out: Record<string, unknown> = {};
  seen.set(obj, out);
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const copy = cloneWithToJSON(obj[keys[i]], keys[i], copies);
    if (keys[i] === "__proto__") {
      // Assigning this key would set the prototype instead of a property.
      Object.defineProperty(out, keys[i], {
        value: copy,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    } else {
      out[keys[i]] = copy;
    }
  }
  return out;
}

/**
 * Apply `toJSON()` to a payload before it crosses a thread boundary.
 *
 * `postMessage` uses the structured clone algorithm, which copies own
 * enumerable properties and drops prototypes -- so a `toJSON()` defined on a
 * class (LangChain's `BaseMessage`, Decimal, Moment, Mongoose documents, ...)
 * is silently lost on the worker path while the inline path honours it through
 * `JSON.stringify`. That made the uploaded shape depend on the payload size.
 *
 * Returns the payload unchanged when nothing in the graph defines `toJSON()`,
 * so plain JSON payloads are handed to the worker without being copied.
 */
export function applyToJSON(value: unknown): unknown {
  if (!hasToJSON(value)) return value;
  return cloneWithToJSON(value, "", { plain: new Map(), raw: new Map() });
}

export class SerializeWorker {
  private worker: WorkerLike | null = null;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private disabled = false;
  private startPromise: Promise<boolean> | null = null;

  /**
   * Try to construct the worker. Returns false if the runtime can't support
   * it -- in that case callers must fall back to synchronous serialization.
   * Kept async so callers don't have to branch on runtime -- the promise
   * resolves synchronously on the microtask queue when the worker module
   * is available, which is the common Node CJS/ESM path.
   */
  private async ensureStarted(): Promise<boolean> {
    if (this.disabled) return false;
    if (this.worker !== null) return true;
    if (this.startPromise !== null) return this.startPromise;
    this.startPromise = this._start();
    try {
      return await this.startPromise;
    } finally {
      this.startPromise = null;
    }
  }

  private async _start(): Promise<boolean> {
    // In browser / edge builds the `worker_threads` module is swapped with
    // a stub that reports unavailability via the package.json `browser`
    // field. Bail out before touching any Node-only surface.
    if (!WORKER_THREADS_AVAILABLE || WorkerCtor === null) {
      this.disabled = true;
      return false;
    }
    try {
      const worker = new WorkerCtor(WORKER_SOURCE, { eval: true });
      worker.on(
        "message",
        (msg: {
          id: number;
          bytes?: ArrayBuffer;
          length?: number;
          error?: string;
        }) => {
          const p = this.pending.get(msg.id);
          if (!p) return;
          this.pending.delete(msg.id);
          if (this.pending.size === 0) {
            worker.unref();
          }
          if (msg.error) {
            p.reject(new Error(msg.error));
          } else if (msg.bytes && typeof msg.length === "number") {
            p.resolve(
              new Uint8Array(
                msg.bytes,
                0,
                msg.length,
              ) as Uint8Array<ArrayBuffer>,
            );
          } else {
            p.reject(new Error("worker returned malformed message"));
          }
        },
      );
      worker.on("error", (err: Error) => {
        // Reject all pending and disable; caller will fall back.
        for (const [, p] of this.pending) p.reject(err);
        this.pending.clear();
        this.disabled = true;
        this.worker = null;
      });
      worker.on("exit", (code: number) => {
        // Reject all pending requests regardless of exit code. Even a clean
        // exit (code 0) with in-flight requests means those promises would
        // otherwise hang forever.
        for (const [, p] of this.pending) {
          p.reject(new Error(`worker exited with code ${code}`));
        }
        this.pending.clear();
        this.worker = null;
      });
      // Don't let the worker keep the process alive.
      worker.unref();
      this.worker = worker;
      return true;
    } catch {
      this.disabled = true;
      return false;
    }
  }

  /**
   * Serialize a payload off-thread. Rejects with DataCloneError (or similar)
   * if the payload contains non-cloneable values -- callers must catch and
   * fall back to synchronous serialize().
   *
   * Resolves with null if the worker subsystem is unavailable entirely,
   * so the caller can fall back without paying try/catch overhead.
   */
  async serialize(payload: unknown): Promise<Uint8Array<ArrayBuffer> | null> {
    const ok = await this.ensureStarted();
    if (!ok) return null;
    const snapshot = applyToJSON(payload);
    const id = this.nextId++;
    return new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
      const worker = this.worker;
      if (worker === null) {
        reject(new Error("worker unavailable"));
        return;
      }
      this.pending.set(id, { resolve, reject });
      // Keep the process alive while serialization is in flight (#106).
      if (this.pending.size === 1) {
        worker.ref();
      }
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (worker as any).postMessage({
          id,
          op: "serialize",
          payload: snapshot,
        });
      } catch (e) {
        // postMessage throws synchronously for DataCloneError, unclonable
        // values, detached buffers, etc.
        this.pending.delete(id);
        if (this.pending.size === 0) {
          worker.unref();
        }
        reject(e as Error);
      }
    });
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.worker as any).terminate();
      this.worker = null;
    }
    for (const [, p] of this.pending) {
      p.reject(new Error("worker terminated"));
    }
    this.pending.clear();
  }
}

let sharedWorker: SerializeWorker | null = null;

/**
 * Process-wide shared worker. One worker serves all Client instances to
 * avoid spawning multiple threads per process.
 */
export function getSharedSerializeWorker(): SerializeWorker {
  if (sharedWorker === null) sharedWorker = new SerializeWorker();
  return sharedWorker;
}

/**
 * Minimum string length (in UTF-16 code units) that justifies the overhead
 * of dispatching serialization to a worker thread.
 *
 * Rationale: V8's postMessage / structuredClone fast-paths large strings
 * across isolates by refcounting their underlying storage rather than
 * copying the bytes. This makes worker offload a big win for payloads
 * dominated by a handful of multi-hundred-KB strings (the classic case is
 * base64-encoded images or audio in LLM messages), but a net loss for
 * payloads whose bulk is structural -- thousands of keys, deep nesting,
 * many small strings -- because every object node must still be walked
 * and cloned.
 *
 * 64KB sits comfortably above typical "chunk of agent state" or "long
 * prompt" values (a few KB) and below typical base64 media payloads
 * (hundreds of KB to several MB).
 */
const LARGE_STRING_THRESHOLD = 64 * 1024;

/**
 * Maximum number of nodes to inspect before giving up and assuming the
 * payload is not worth offloading. Prevents the check itself from becoming
 * expensive on pathologically structural payloads (many thousands of small
 * keys / array elements).
 *
 * When the budget is exhausted without finding a large string we return
 * false (do not offload). This is the conservative choice: such payloads
 * are structural by nature and worker offload empirically regresses them.
 */
const NODE_BUDGET = 2048;

/**
 * Cheap, short-circuiting walk that returns true iff the payload contains
 * at least one string of length >= threshold anywhere in its graph.
 *
 * - Terminates immediately on the first qualifying string.
 * - Caps total nodes visited at `nodeBudget` so cost is bounded for huge
 *   structural payloads.
 * - Avoids allocation in the common path: uses an array as a stack and a
 *   Set only for cycle detection.
 * - Uses `string.length` (UTF-16 units), not UTF-8 byte length, because
 *   that's what V8's string-sharing fast path keys on and because it's
 *   an O(1) property access. For ASCII content this is identical to the
 *   UTF-8 byte count; for non-ASCII text the two differ by at most 4x,
 *   well within the safety margin of the threshold.
 */
export function hasLargeString(
  value: unknown,
  threshold: number = LARGE_STRING_THRESHOLD,
  nodeBudget: number = NODE_BUDGET,
): boolean {
  if (value === null || typeof value !== "object") {
    return typeof value === "string" && value.length >= threshold;
  }
  const stack: unknown[] = [value];
  const seen = new Set<object>();
  let visited = 0;
  while (stack.length > 0) {
    if (visited++ >= nodeBudget) return false;
    const cur = stack.pop();
    if (cur === null || cur === undefined) continue;
    const t = typeof cur;
    if (t === "string") {
      if ((cur as string).length >= threshold) return true;
      continue;
    }
    if (t !== "object") continue;
    const obj = cur as object;
    if (seen.has(obj)) continue;
    seen.add(obj);
    // Skip well-known opaque types -- none of their enumerable own
    // properties produce large strings in practice, and ArrayBuffer views
    // would inflate the node budget if iterated element by element.
    if (
      obj instanceof Date ||
      obj instanceof RegExp ||
      obj instanceof Error ||
      obj instanceof ArrayBuffer ||
      ArrayBuffer.isView(obj)
    ) {
      continue;
    }
    if (Array.isArray(obj)) {
      // Iterate in reverse so the first element is popped first (stable
      // left-to-right discovery order, harmless but nice for predictable
      // short-circuits in tests).
      for (let i = obj.length - 1; i >= 0; i--) stack.push(obj[i]);
      continue;
    }
    if (obj instanceof Map) {
      for (const [, v] of obj) stack.push(v);
      continue;
    }
    if (obj instanceof Set) {
      for (const v of obj) stack.push(v);
      continue;
    }
    // Push keys in reverse so they pop in declared order. Combined with
    // the similar reverse-push for arrays above, this makes discovery
    // order a stable depth-first walk in source order -- which matters
    // for predictable short-circuit behavior under a node budget.
    const keys = Object.keys(obj);
    for (let i = keys.length - 1; i >= 0; i--) {
      stack.push((obj as Record<string, unknown>)[keys[i]]);
    }
  }
  return false;
}
