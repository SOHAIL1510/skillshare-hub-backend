const { port } = require("./config/env");
const { connect, mongoose } = require("./db");
const app = require("./app");

async function start() {
  try {
    await connect();
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  }

  const server = app.listen(port, () => console.log(`Server running on port ${port}`));

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close();
    await mongoose.connection.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start();
