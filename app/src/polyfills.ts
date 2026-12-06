// Buffer polyfill — must load before any Solana imports (kit gotcha:
// setting globalThis.Buffer inside main.tsx is NOT enough because ESM
// imports are hoisted; main.tsx imports this file first, then dynamically
// imports the app).
import { Buffer } from "buffer";

(globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
