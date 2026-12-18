const mongoose = require("mongoose");
const { mongoUri } = require("./config/env");

// Connect once and reuse the connection (also across warm serverless invocations).
let connection = null;

function connect() {
  if (!connection) {
    connection = mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 }).catch((err) => {
      connection = null;
      throw err;
    });
  }
  return connection;
}

module.exports = { connect, mongoose };
