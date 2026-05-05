// Node 18 does not expose `File` or `globalThis.crypto` as globals (both added in Node 20).
// testcontainers/undici needs `File`; @nestjs/typeorm needs `crypto.randomUUID()`.

import { webcrypto } from 'node:crypto';

if (typeof global.crypto === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (global as any).crypto = webcrypto;
}

if (typeof global.File === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (global as any).File = class File extends Blob {
    name: string;
    lastModified: number;
    constructor(chunks: BlobPart[], name: string, options?: FilePropertyBag) {
      super(chunks, options);
      this.name = name;
      this.lastModified = options?.lastModified ?? Date.now();
    }
  };
}
