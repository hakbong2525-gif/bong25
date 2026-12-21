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
  const url = `${proto}://${req.get('host')}/pad.html`;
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
  console.log(`서버 시작: 포트 ${PORT}`);
});
