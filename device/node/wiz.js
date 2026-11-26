'use strict';

// WiZ bulbs speak compact JSON over UDP 38899. Color updates are one-way:
// waiting for an ACK caps the rate and adds latency, and a dropped datagram is
// covered by the engine resending the current color.

const dgram = require('node:dgram');
const { whiteLedParams, clamp, clamp8 } = require('./color');

const DEFAULT_PORT = 38899;
const BROADCAST = '255.255.255.255';

function buildMessage(method, params = {}, id = 1) {
  return JSON.stringify({ id, method, params });
}

function parseMessage(text) {
  try {
    const message = JSON.parse(String(text));
    if (!message || typeof message !== 'object') return null;
    return message;
  } catch {
    return null;
  }
}

class UdpTransport {
  constructor({ port = DEFAULT_PORT } = {}) {
    this.port = port;
    this.socket = null;
  }

  open() {
    if (this.socket) return this.socket;
    const socket = dgram.createSocket('udp4');
    socket.on('error', () => {});
    socket.bind(() => {
      try {
        socket.setBroadcast(true);
      } catch {
        // Some Windows configurations refuse broadcast; discovery then needs
        // an explicit IP list, which the device supports.
      }
    });
    this.socket = socket;
    return socket;
  }

  send(text, ip) {
    return new Promise((resolve) => {
      let socket;
      try {
        socket = this.open();
      } catch {
        resolve(false);
        return;
      }
      try {
        socket.send(Buffer.from(text), this.port, ip, (error) => resolve(!error));
      } catch {
        resolve(false);
      }
    });
  }

  // Unicast request: send one message and wait for the first parseable reply
  // from that address. Discovery does the opposite (one broadcast, collect for
  // a window); probing needs one answer and a short timeout so a dead bulb
  // costs one timeout, not the whole scan.
  request(text, ip, { timeout = 600 } = {}) {
    return new Promise((resolve) => {
      let socket;
      try {
        socket = this.open();
      } catch {
        resolve(null);
        return;
      }
      let settled = false;
      let timer = null;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        socket.removeListener('message', onMessage);
        resolve(value);
      };
      const onMessage = (data, info) => {
        if (info.address !== ip) return;
        const message = parseMessage(data.toString('utf8'));
        if (message) finish(message);
      };
      socket.on('message', onMessage);
      timer = setTimeout(() => finish(null), timeout);
      try {
        socket.send(Buffer.from(text), this.port, ip, (error) => {
          if (error) finish(null);
        });
      } catch {
        finish(null);
      }
    });
  }

  close() {
    if (!this.socket) return;
    try {
      this.socket.close();
    } catch {
      // Already closed.
    }
    this.socket = null;
  }
}

// Broadcast getPilot a few times and collect the answers. Wi-Fi power saving
// loses replies often enough that one probe is unreliable, so the loop stops
// only after a quiet period without new bulbs.
function discover({
  timeout = 2200,
  quiet = 700,
  probes = 3,
  probeInterval = 350,
  port = DEFAULT_PORT,
  broadcast = BROADCAST,
  socketFactory = dgram.createSocket,
} = {}) {
  return new Promise((resolve) => {
    const socket = socketFactory('udp4');
    const found = new Map();
    let deadline = null;
    let probeTimer = null;
    let closed = false;

    const finish = () => {
      if (closed) return;
      closed = true;
      if (deadline) clearTimeout(deadline);
      if (probeTimer) clearInterval(probeTimer);
      try {
        socket.close();
      } catch {
        // Already closed.
      }
      resolve([...found.values()]);
    };

    socket.on('error', finish);
    socket.on('message', (data, info) => {
      const message = parseMessage(data.toString('utf8'));
      if (!message || message.method !== 'getPilot' || !message.result) return;
      found.set(info.address, { ip: info.address, ...message.result });
      if (deadline) {
        clearTimeout(deadline);
        deadline = setTimeout(finish, quiet);
      }
    });

    socket.bind(() => {
      try {
        socket.setBroadcast(true);
      } catch {
        // Handled by the timeout: an empty result is a valid answer.
      }
      const probe = () => {
        try {
          socket.send(Buffer.from(buildMessage('getPilot', {})), port, broadcast);
        } catch {
          // A failed probe is retried by the interval.
        }
      };
      probe();
      let left = Math.max(0, probes - 1);
      if (left > 0) {
        probeTimer = setInterval(() => {
          probe();
          left -= 1;
          if (left <= 0) clearInterval(probeTimer);
        }, probeInterval);
      }
      deadline = setTimeout(finish, timeout);
    });
  });
}

function ipValue(ip) {
  return String(ip)
    .split('.')
    .reduce((total, part) => total * 256 + (Number(part) || 0), 0);
}

// Discovery order is the order datagrams arrive, which changes between scans.
// Sorting by address keeps bulb 1 always the same bulb.
function sortByIp(bulbs) {
  return [...bulbs].sort((first, second) => ipValue(first.ip) - ipValue(second.ip));
}

class WizClient {
  constructor({
    transport,
    whiteLeds = false,
    dryRun = false,
    now = () => Date.now(),
    refresh = 2000,
  } = {}) {
    this.transport = transport;
    this.whiteLeds = Boolean(whiteLeds);
    this.dryRun = Boolean(dryRun);
    this.now = now;
    this.refresh = Math.max(0, refresh);
    this._seq = 0;
    this._last = new Map();
    this._lastAt = new Map();
    this.packets = 0;
    this.bytes = 0;
  }

  message(method, params = {}) {
    this._seq = (this._seq + 1) & 0xffff;
    return buildMessage(method, params, this._seq || 1);
  }

  async send(ip, method, params = {}) {
    const text = this.message(method, params);
    if (this.dryRun) {
      this.packets += 1;
      this.bytes += Buffer.byteLength(text);
      return true;
    }
    const sent = await this.transport.send(text, ip);
    if (sent) {
      this.packets += 1;
      this.bytes += Buffer.byteLength(text);
    }
    return sent;
  }

  async setColor(ip, rgb, dimming) {
    const color = Array.from(rgb, clamp8);
    const level = Math.round(clamp(dimming, 0, 100));
    const key = `${color.join(',')},${level}`;
    const now = this.now();
    if (this._last.get(ip) === key && now - (this._lastAt.get(ip) ?? 0) < this.refresh) {
      return false;
    }
    const params = {
      r: color[0],
      g: color[1],
      b: color[2],
      dimming: level,
      state: true,
    };
    const sent = await this.send(ip, 'setPilot', this.whiteLeds ? whiteLedParams(params) : params);
    if (sent) {
      this._last.set(ip, key);
      this._lastAt.set(ip, now);
    }
    return sent;
  }

  async setPower(ip, on) {
    this.forget(ip);
    return this.send(ip, 'setState', { state: Boolean(on) });
  }

  forget(ip) {
    this._last.delete(ip);
    this._lastAt.delete(ip);
  }
}

module.exports = {
  DEFAULT_PORT,
  BROADCAST,
  buildMessage,
  parseMessage,
  discover,
  sortByIp,
  UdpTransport,
  WizClient,
};
