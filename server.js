const express = require("express");
const http = require("http");
const socketIO = require("socket.io");
const multer = require("multer");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

/* ---------- USERS ---------- */
const users = {};
const MAX_USERS = 5;

/* ---------- FILE UPLOAD ---------- */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

app.post("/upload", upload.single("file"), (req, res) => {
  res.json({ filename: req.file.filename });
});

/* ---------- SOCKET ---------- */
io.on("connection", socket => {

  socket.on("join", username => {
    if (Object.keys(users).length >= MAX_USERS) {
      socket.emit("room-full");
      socket.disconnect();
      return;
    }

    socket.username = username;
    users[socket.id] = username;

    io.emit("system", `${username} joined the chat`);
    io.emit("user-list", Object.values(users));
  });

  socket.on("chat-message", data => {
    io.emit("chat-message", {
      user: socket.username,
      ...data
    });
  });

  socket.on("typing", () => {
    socket.broadcast.emit("typing", socket.username);
  });

  socket.on("disconnect", () => {
    const name = users[socket.id];
    delete users[socket.id];
    if (name) {
      io.emit("system", `${name} left the chat`);
      io.emit("user-list", Object.values(users));
    }
  });
});

server.listen(3000, () =>
  console.log("✅ Server running at http://localhost:3000")
);
