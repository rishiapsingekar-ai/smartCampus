import mongoose from 'mongoose';

let cachedSupportsTx = null;

/**
 * Checks whether the connected MongoDB deployment supports multi-document
 * transactions (replica set or mongos). Standalone instances do not.
 */
export const supportsTransactions = async () => {
  if (cachedSupportsTx !== null) return cachedSupportsTx;
  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    cachedSupportsTx = Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    cachedSupportsTx = false;
  }
  return cachedSupportsTx;
};

/**
 * Executes `work(session)` inside a MongoDB transaction when supported.
 * On standalone MongoDB (e.g. local dev without a replica set), executes
 * `work(null)` and runs `onFallbackError()` if provided to compensate.
 */
export const runWithTransaction = async (work, onFallbackError = null) => {
  const canUseTx = await supportsTransactions();

  if (canUseTx) {
    const session = await mongoose.startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }

  try {
    return await work(null);
  } catch (err) {
    if (onFallbackError) {
      await onFallbackError(err).catch(() => {});
    }
    throw err;
  }
};
