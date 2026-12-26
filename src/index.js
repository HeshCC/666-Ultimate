import 'dotenv/config';
import WebSocket from 'ws';

const TOKEN = process.env.BOT_TOKEN;
const GATEWAY = 'wss://gateway.tebhos.com/?v=1&encoding=json';

if (!TOKEN) {
  console.error('BOT_TOKEN eksik!');
  process.exit(1);
}

let reconnectDelay = 3000;
let heartbeatTimer;
let lastSequence = null;
let reconnectTimer;

function connect() {
  console.log('666 ULTIMATE Gateway bağlantısı başlatılıyor...');

  const ws = new WebSocket(GATEWAY, {
    headers: {
      Authorization: `Bot ${TOKEN}`
    }
  });

  let acknowledged = true;

  function send(op, d) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ op, d }));
    }
  }

  function heartbeat() {
    send(1, lastSequence);
    acknowledged = false;
  }

  ws.on('open', () => {
    console.log('Gateway WebSocket bağlantısı açıldı.');
  });

  ws.on('message', (raw) => {
    try {
      const packet = JSON.parse(raw.toString());

      if (packet.s !== undefined && packet.s !== null) {
        lastSequence = packet.s;
      }

      if (packet.op === 10) {
        clearInterval(heartbeatTimer);

        heartbeat();
        heartbeatTimer = setInterval(() => {
          if (!acknowledged) {
            console.log('Heartbeat yanıtı alınamadı.');
            ws.terminate();
            return;
          }

          heartbeat();
        }, packet.d.heartbeat_interval);

        send(2, {
          token: TOKEN,
          properties: {
            os: 'Linux',
            browser: '666-ULTIMATE',
            device: '666-ULTIMATE'
          }
        });
      }

      if (packet.op === 1) {
        heartbeat();
      }

      if (packet.op === 11) {
        acknowledged = true;
      }

      if (packet.op === 0 && packet.t === 'READY') {
        reconnectDelay = 3000;
        console.log('666 ULTIMATE başarıyla çevrimiçi!');
      }

      if (packet.op === 7 || packet.op === 9) {
        ws.terminate();
      }

    } catch (error) {
      console.error('Gateway veri hatası:', error.message);
    }
  });

  ws.on('error', (error) => {
    console.error('Gateway hatası:', error.message);
  });

  ws.on('close', () => {
    clearInterval(heartbeatTimer);

    console.log(`${reconnectDelay / 1000} saniye sonra yeniden bağlanılacak...`);

    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
      reconnectDelay = Math.min(reconnectDelay * 2, 60000);
      connect();
    }, reconnectDelay);
  });
}

connect();
