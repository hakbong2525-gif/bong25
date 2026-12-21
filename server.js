const express = require('express');
const http = require('http');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static('public'));

// 내 컴퓨터의 와이파이 주소 찾기
function getIP() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list) {
      if (n.family === 'IPv4' && !n.internal) return n.address;
    }
  }
  return 'localhost';
}
const PORT = 3000;
const IP = getIP();

// 게임 화면에 보여줄 QR 이미지
app.get('/qr', async (req, res) => {
  const url = `http://${IP}:${PORT}/pad.html`;
  res.type('png');
  res.send(await QRCode.toBuffer(url, { width: 300 }));
});

// 폰에서 온 신호를 게임 화면으로 전달
wss.on('connection', (ws) => {
  ws.on('message', (msg) => {
    for (const client of wss.clients) {
      if (client !== ws && client.readyState === 1) client.send(msg.toString());
    }
  });
});

server.listen(PORT, () => {
  console.log(`게임 화면: http://localhost:${PORT}/game.html`);
  console.log(`폰 조종기: http://${IP}:${PORT}/pad.html`);
});