const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// 파일이 폴더 없이 올라가 있으니 이 폴더 자체를 내준다
app.use(express.static(__dirname));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'game.html')));

const PORT = process.env.PORT || 3000;

// 게임 화면에 보여줄 QR 이미지 (접속한 주소 기준으로 만든다)
app.get('/qr', async (req, res) => {
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const room = String(req.query.room || '').replace(/[^A-Z0-9]/gi, '').slice(0, 8);
  const url = `${proto}://${req.get('host')}/pad.html?room=${room}`;
  res.type('png');
  res.send(await QRCode.toBuffer(url, { width: 300 }));
});

// 폰에서 온 신호를 게임 화면으로 전달 (같은 방 번호끼리만)
wss.on('connection', (ws, req) => {
  ws.room = (new URL(req.url, 'http://x').searchParams.get('room') || '').toUpperCase();
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (msg) => {
    if (!ws.room) return;
    for (const client of wss.clients) {
      if (client !== ws && client.room === ws.room && client.readyState === 1) client.send(msg.toString());
    }
  });
});

// 끊긴 연결을 정리하고, 가만히 있어도 연결이 끊기지 않게 주기적으로 신호를 보낸다
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, () => {
  console.log(`서버 시작: 포트 ${PORT}`);
});
