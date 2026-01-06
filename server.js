const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const { Server } = require("socket.io");

require("dotenv").config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const Message = require("./models/Messages");

// MongoDB
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/chatapp")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

// Static files
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// File upload
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

app.post("/upload", upload.single("image"), (req, res) => {
  res.json({ filename: req.file.filename });
});

const users = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join", (username) => {
    users[socket.id] = username;
    io.emit("users", Object.values(users));
  });

  socket.on("typing", () => {
    socket.broadcast.emit("typing", users[socket.id]);
  });

  socket.on("chat-message", async (data) => {
    const msg = {
      user: users[socket.id],
      text: data.text,
      image: data.image
    };

    await Message.create(msg);

    // 🔥 THIS IS THE FIX — broadcast to ALL users
    io.emit("chat-message", msg);
  });

  socket.on("disconnect", () => {
    delete users[socket.id];
    io.emit("users", Object.values(users));
  });
});

server.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
