const express = require("express");
const http = require("http");
const cors = require("cors");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

dotenv.config({ override: true });
connectDB();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true,
  },
});
app.set("io", io);

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use("/uploads", express.static("uploads"));

app.use("/api/auth", require("./routes/auth"));
const cropRoutes = require("./routes/crops");
app.use("/api/crops", cropRoutes);
app.use("/api/mandi", cropRoutes);
app.use("/api/orders", require("./routes/orders"));
app.use("/api/shipments", require("./routes/shipments"));
app.use("/api/trace", require("./routes/trace"));

app.get("/health", async (req, res) => {
  try {
    return res.status(200).json({ status: "ok", timestamp: new Date() });
  } catch (error) {
    return res.status(500).json({ message: "Health check failed", error: error.message });
  }
});

io.on("connection", (socket) => {
  socket.on("registerUser", async (userId) => {
    if (userId) {
      socket.join(String(userId));
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
