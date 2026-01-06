const socket = io(); // MUST be same server

const username = prompt("Enter your name");
socket.emit("join", username);

const messages = document.getElementById("messages");
const typingDiv = document.getElementById("typing");
const messageInput = document.getElementById("messageInput");
const imageInput = document.getElementById("imageInput");
const sendBtn = document.getElementById("sendBtn");

messageInput.addEventListener("input", () => {
  socket.emit("typing");
});

sendBtn.addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});

async function sendMessage() { 
  const text = messageInput.value.trim();
  const image = imageInput.files[0];

  if (!text && !image) return;

  let imageName = "";

  if (image) {
    const formData = new FormData();
    formData.append("image", image);

    const res = await fetch("/upload", {
      method: "POST",
      body: formData
    });

    const data = await res.json();
    imageName = data.filename;
  }

  socket.emit("chat-message", { text, image: imageName });

  messageInput.value = "";
  imageInput.value = "";
}

socket.on("chat-message", (msg) => {
  const div = document.createElement("div");
  div.className = "message " + (msg.user === username ? "me" : "other");

  div.innerHTML = `<strong>${msg.user}</strong><br>`;
  if (msg.text) div.innerHTML += msg.text;
  if (msg.image) div.innerHTML += `<br><img src="/uploads/${msg.image}">`;

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
});

socket.on("typing", (user) => {
  typingDiv.innerText = `${user} is typing...`;
  setTimeout(() => typingDiv.innerText = "", 1000);
});
