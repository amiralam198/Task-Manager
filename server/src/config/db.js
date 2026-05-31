const mongoose = require("mongoose");

const uri = process.env.MONGODB_URI;

let cached = global.__taskManagerMongoose;

if (!cached) {
  cached = global.__taskManagerMongoose = {
    conn: null,
    promise: null
  };
}

function isMongoConfigured() {
  return Boolean(uri);
}

function databaseMode() {
  return isMongoConfigured() ? "mongodb" : "memory";
}

async function connectDb() {
  if (!isMongoConfigured()) {
    return false;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

async function shouldUseMongo() {
  if (!isMongoConfigured()) {
    return false;
  }

  await connectDb();
  return true;
}

module.exports = {
  connectDb,
  databaseMode,
  isMongoConfigured,
  shouldUseMongo
};
