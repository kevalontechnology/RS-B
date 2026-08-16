const mongoose = require('mongoose');

/**
 * Executes a callback within a MongoDB session transaction if connected to a Replica Set or Sharded cluster.
 * If running on a standalone MongoDB instance (e.g. single node local Mongo or MongoMemoryServer without replica set),
 * executes the callback directly without transaction session wrapper.
 */
const runTransaction = async (callback) => {
  let isReplicaSetOrSharded = false;

  try {
    if (mongoose.connection && mongoose.connection.client) {
      const topo = mongoose.connection.topology;
      const type = topo && topo.description ? topo.description.type : '';
      if (
        mongoose.connection.replicaSet ||
        type === 'ReplicaSetWithPrimary' ||
        type === 'Sharded'
      ) {
        isReplicaSetOrSharded = true;
      }
    }
  } catch (err) {
    isReplicaSetOrSharded = false;
  }

  if (!isReplicaSetOrSharded) {
    return await callback(null);
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const result = await callback(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    try {
      await session.abortTransaction();
    } catch (abortError) {
      // Ignore abort errors
    }
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = { runTransaction };
