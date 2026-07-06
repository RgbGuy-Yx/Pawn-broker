// ---------------------------------------------------------------------------
// db.ts — MongoDB connection singleton for Next.js.
//
// In development, Next.js hot-reloads modules which would create multiple
// connections.  We cache the connection promise on the Node.js `global`
// object so only one connection is ever established per process.
// ---------------------------------------------------------------------------

import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable in .env.local"
  );
}

/**
 * Augment the NodeJS global type so TypeScript recognises our cache key.
 */
declare global {
  // eslint-disable-next-line no-var
  var _mongoosePromise: Promise<typeof mongoose> | undefined;
}

/**
 * Connect to MongoDB, reusing an existing connection if available.
 *
 * @returns A resolved Mongoose instance.
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (global._mongoosePromise) {
    return global._mongoosePromise;
  }

  global._mongoosePromise = mongoose.connect(MONGODB_URI as string, {
    bufferCommands: false,
  });

  return global._mongoosePromise;
}
