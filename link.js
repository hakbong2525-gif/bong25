// 게임 화면과 폰 조종기를 잇는 연결. 같은 방 번호끼리 이어지고, 끊기면 저절로 다시 잇는다.
// 쓰는 법은 WebSocket과 같다 (onopen, onmessage, readyState, send). onopen은 다시 이어질 때마다 불린다.
// opt.release: 끊긴 순간 게임에 넣어 줄 '손 뗌' 신호들 (누르던 버튼이 눌린 채로 남지 않게)
// opt.hint: 끊긴 동안 안내를 띄울 글자 칸 (폰 조종기)
function roomLink(roomId, opt) {
  opt = opt || {};
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/?room=' + roomId;
  const link = { readyState: 0, onopen: null, onmessage: null };
  const hintText = opt.hint ? opt.hint.textContent : '';
  const missed = new Map();   // 끊긴 동안 손을 뗀 신호는 다시 이어지면 보낸다
  let ws = null, timer = 0, wasOpen = false;
  function open() {
    clearTimeout(timer); timer = 0;
    const s = ws = new WebSocket(url);
    s.onopen = () => {
      if (s !== ws) return;
      link.readyState = 1; wasOpen = true;
      if (opt.hint) opt.hint.textContent = hintText;
      for (const m of missed.values()) s.send(m);
      missed.clear();
      if (link.onopen) link.onopen();
    };
    s.onmessage = (e) => { if (s === ws && link.onmessage) link.onmessage(e); };
    s.onclose = () => {
      if (s !== ws) return;
      link.readyState = 3;
      if (opt.hint) opt.hint.textContent = '연결이 끊겼어요. 다시 연결하는 중…';
      if (wasOpen && link.onmessage) for (const m of opt.release || []) link.onmessage({ data: JSON.stringify(m) });
      wasOpen = false;
      timer = setTimeout(open, 1500);
    };
  }
  link.send = (text) => {
    if (link.readyState === 1) { ws.send(text); return; }
    const type = JSON.parse(text).type;
    if (/move|angle|-up$/i.test(type)) missed.set(type, text);
  };
  // 폰 화면을 껐다 켜거나 와이파이가 돌아오면 기다리지 않고 바로 다시 잇는다
  const now = () => { if (timer && !document.hidden) open(); };
  document.addEventListener('visibilitychange', now);
  addEventListener('online', now);
  open();
  return link;
}
