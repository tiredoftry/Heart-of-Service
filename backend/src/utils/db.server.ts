import { PrismaClient } from '@prisma/client';

let db: PrismaClient;

declare global {
  var __db: PrismaClient | undefined;
}

// Fix: Replaced `global` with `globalThis` to resolve "Cannot find name 'global'" error. `globalThis` is the standard way to access the global object across different JS environments.
if (!globalThis.__db) {
  globalThis.__db = new PrismaClient();
}

db = globalThis.__db;

export { db };