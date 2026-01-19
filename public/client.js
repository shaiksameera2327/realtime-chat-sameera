const socket = io();

let username = "";
while (!username) username = prompt("Enter your name");
socket.emit("join", username);

const messages = document.getElementById("messages");
const input = document.getElementById("messageInput");
const preview = document.getElementById("preview");
const sendBtn = document.getElementById("sendBtn");
const recordBtn = document.getElementById("recordBtn");
const cameraBtn = document.getElementById("cameraBtn");
const emojiBtn = document.getElementById("emojiBtn");
const emojiPicker = document.getElementById("emojiPicker");
const onlineUsers = document.getElementById("onlineUsers");

let imageFile = null;
let audioFile = null;
let cameraStream = null;

/* ---------- EMOJI ---------- */
emojiBtn.onclick = () => {
  emojiPicker.classList.toggle("hidden");
};

emojiPicker.querySelectorAll("span").forEach(e => {
  e.onclick = () => input.value += e.innerText;
});

/* ---------- SEND ---------- */
sendBtn.onclick = sendMessage;
input.addEventListener("keydown", e => {
  if (e.key === "Enter") sendMessage();
});

async function sendMessage() {
  const text = input.value.trim();
  if (!text && !imageFile && !audioFile) return;

  let file = imageFile || audioFile;
  let filename = "";

  if (file) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/upload", { method: "POST", body: fd });
    filename = (await res.json()).filename;
  }

  socket.emit("chat-message", { text, file: filename });
  input.value = "";
  preview.innerHTML = "";
  imageFile = audioFile = null;
}

/* ---------- CAMERA ---------- */
cameraBtn.onclick = async () => {
  if (cameraStream) return;

  cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
  preview.innerHTML = `
    <div class="camera-box">
      <span class="camera-close">✖</span>
      <video autoplay></video>
      <p style="text-align:center">Press ENTER to capture</p>
    </div>
  `;

  const video = preview.querySelector("video");
  video.srcObject = cameraStream;

  preview.querySelector(".camera-close").onclick = closeCamera;

  document.onkeydown = e => {
    if (e.key === "Enter" && cameraStream) captureImage(video);
  };
};

function captureImage(video) {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  canvas.toBlob(blob => {
    imageFile = new File([blob], "photo.png", { type: "image/png" });
    preview.innerHTML = `<img src="${URL.createObjectURL(blob)}">`;
    closeCamera();
  });
}

function closeCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  preview.innerHTML = "";
}

/* ---------- AUDIO ---------- */
recordBtn.onclick = async () => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  let chunks = [];
  let sec = 0;

  preview.innerHTML = `🎤 Recording: <b id="sec">0</b>s`;
  const timer = setInterval(() => {
    sec++;
    document.getElementById("sec").innerText = sec;
  }, 1000);

  recorder.ondataavailable = e => chunks.push(e.data);
  recorder.onstop = () => {
    clearInterval(timer);
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(chunks, { type: "audio/webm" });
    audioFile = new File([blob], "voice.webm");

    preview.innerHTML = `
      <div class="audio-preview">
        <audio controls src="${URL.createObjectURL(blob)}"></audio>
        <button onclick="sendMessage()">Send</button>
        <button onclick="preview.innerHTML='';audioFile=null">Delete</button>
      </div>
    `;
  };

  recorder.start();
  recordBtn.onclick = () => recorder.stop();
};

/* ---------- RECEIVE ---------- */
socket.on("chat-message", ({ user, text, file }) => {
  const div = document.createElement("div");
  div.className = "message " + (user === username ? "me" : "other");
  div.innerHTML = `<b>${user}</b><br>${text || ""}`;

  if (file) {
    div.innerHTML += file.endsWith(".webm")
      ? `<audio controls src="/uploads/${file}"></audio>`
      : `<img src="/uploads/${file}" style="width:100%">`;
  }

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
});

/* ---------- SYSTEM ---------- */
socket.on("system", msg => {
  const div = document.createElement("div");
  div.className = "system";
  div.innerText = msg;
  messages.appendChild(div);
});

/* ---------- ONLINE ---------- */
socket.on("user-list", users => {
  onlineUsers.innerText = "Online: " + users.join(", ");
});
