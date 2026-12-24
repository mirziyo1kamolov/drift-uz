import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  CarTuningConfig,
  ClientToServerMessage,
  LeaderboardEntry,
  MapId,
  NetCarTransform,
  NetChatMessage,
  NetPlayerInfo,
  RoomSummary,
  ServerToClientMessage,
  TimeOfDayId,
  WeatherId,
} from './src/game/multiplayerTypes.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const VALID_MAPS = new Set<MapId>(['uzbekistan', 'tashkent', 'namangan', 'samarkand', 'arena', 'mountains', 'highway']);
const VALID_WEATHER = new Set<WeatherId>(['clear', 'rain']);
const VALID_TIMES = new Set<TimeOfDayId>(['day', 'sunrise', 'sunset', 'night']);
const MAX_SPEED_KMH = 440;
const MAX_COORD = 2600;
const SNAPSHOT_INTERVAL_MS = 50; // 20 Hz authoritative broadcast

interface ConnectedClient {
  id: string;
  reconnectToken: string;
  ws: WebSocket;
  roomId: string | null;
  lastStateAt: number;
  lastChatAt: number;
  info: NetPlayerInfo;
  rateCounter: number;
  rateResetAt: number;
}

interface RoomState {
  id: string;
  name: string;
  mapId: MapId;
  weather: WeatherId;
  timeOfDay: TimeOfDayId;
  isPrivate: boolean;
  inviteCode: string;
  maxPlayers: number;
  hostName: string;
  hostId: string;
  createdAt: number;
  clients: Map<string, ConnectedClient>;
  chat: NetChatMessage[];
  reconnectMap: Map<string, { playerId: string; info: NetPlayerInfo; expiresAt: number }>;
}

const rooms = new Map<string, RoomState>();
const inviteIndex = new Map<string, string>();
const leaderboards: LeaderboardEntry[] = [];

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'UZ-';
  for (let i = 0; i < 4; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return inviteIndex.has(code) ? makeInviteCode() : code;
}

function toRoomSummary(room: RoomState): RoomSummary {
  return {
    id: room.id,
    name: room.name,
    mapId: room.mapId,
    weather: room.weather,
    timeOfDay: room.timeOfDay,
    isPrivate: room.isPrivate,
    inviteCode: room.inviteCode,
    playerCount: room.clients.size,
    maxPlayers: room.maxPlayers,
    hostName: room.hostName,
    createdAt: room.createdAt,
  };
}

function sanitizeTransform(raw: Partial<NetCarTransform> | undefined, prev?: NetCarTransform): NetCarTransform {
  const x = clamp(Number(raw?.x ?? prev?.x ?? 0), -MAX_COORD, MAX_COORD);
  const y = clamp(Number(raw?.y ?? prev?.y ?? 0), -20, 80);
  const z = clamp(Number(raw?.z ?? prev?.z ?? 0), -MAX_COORD, MAX_COORD);

  // Authoritative anti-teleport validation
  let safeX = x;
  let safeZ = z;
  if (prev && raw?.ts && prev.ts) {
    const dt = Math.max(0.016, Math.min(1.5, (Date.now() - prev.ts) / 1000));
    const dx = x - prev.x;
    const dz = z - prev.z;
    const dist = Math.hypot(dx, dz);
    const maxDist = (MAX_SPEED_KMH / 3.6) * dt * 1.65 + 4;
    if (dist > maxDist && dist < 80) {
      const ratio = maxDist / dist;
      safeX = prev.x + dx * ratio;
      safeZ = prev.z + dz * ratio;
    }
  }

  return {
    x: safeX,
    y,
    z: safeZ,
    yaw: Number.isFinite(raw?.yaw) ? Number(raw?.yaw) : prev?.yaw ?? 0,
    vx: clamp(Number(raw?.vx ?? 0), -130, 130),
    vz: clamp(Number(raw?.vz ?? 0), -130, 130),
    steerAngle: clamp(Number(raw?.steerAngle ?? 0), -0.9, 0.9),
    wheelSpin: Number.isFinite(raw?.wheelSpin) ? Number(raw?.wheelSpin) : 0,
    pitch: clamp(Number(raw?.pitch ?? 0), -0.35, 0.35),
    roll: clamp(Number(raw?.roll ?? 0), -0.35, 0.35),
    speedKmh: clamp(Number(raw?.speedKmh ?? 0), -120, MAX_SPEED_KMH),
    driftAngle: clamp(Number(raw?.driftAngle ?? 0), -120, 120),
    drifting: Boolean(raw?.drifting),
    headlightsOn: raw?.headlightsOn !== undefined ? Boolean(raw.headlightsOn) : true,
    brakeOn: Boolean(raw?.brakeOn),
    handbrakeOn: Boolean(raw?.handbrakeOn),
    rpm: clamp(Number(raw?.rpm ?? 900), 600, 9500),
    gear: Math.round(clamp(Number(raw?.gear ?? 1), -1, 8)),
    ts: Date.now(),
  };
}

function sendJson(ws: WebSocket, payload: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: RoomState, payload: ServerToClientMessage, excludeId?: string): void {
  const serialized = JSON.stringify(payload);
  for (const client of room.clients.values()) {
    if (excludeId && client.id === excludeId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

function leaveCurrentRoom(client: ConnectedClient, keepReconnectToken = true): void {
  if (!client.roomId) return;
  const room = rooms.get(client.roomId);
  if (!room) {
    client.roomId = null;
    return;
  }

  room.clients.delete(client.id);
  if (keepReconnectToken) {
    room.reconnectMap.set(client.reconnectToken, {
      playerId: client.id,
      info: { ...client.info },
      expiresAt: Date.now() + 90_000,
    });
  }

  broadcastRoom(room, { type: 'player:left', playerId: client.id });
  const sysMsg: NetChatMessage = {
    id: crypto.randomUUID(),
    senderId: 'system',
    senderName: 'SERVER',
    text: `${client.info.name} left the room.`,
    ts: Date.now(),
    system: true,
  };
  room.chat.push(sysMsg);
  if (room.chat.length > 60) room.chat.shift();
  broadcastRoom(room, { type: 'chat:message', message: sysMsg });

  if (room.hostId === client.id && room.clients.size > 0) {
    const nextHost = room.clients.values().next().value as ConnectedClient;
    room.hostId = nextHost.id;
    room.hostName = nextHost.info.name;
  }

  if (room.clients.size === 0 && room.reconnectMap.size === 0) {
    inviteIndex.delete(room.inviteCode);
    rooms.delete(room.id);
  }
  client.roomId = null;
}

function joinRoomInternal(
  client: ConnectedClient,
  room: RoomState,
  playerName: string,
  avatarColor: string,
  carId: string,
  tuning: CarTuningConfig,
  reconnectToken?: string
): void {
  if (client.roomId && client.roomId !== room.id) {
    leaveCurrentRoom(client, false);
  }

  if (room.clients.size >= room.maxPlayers && !room.clients.has(client.id)) {
    sendJson(client.ws, { type: 'room:error', message: 'Xona to\'lgan (Room is full).' });
    return;
  }

  let preservedScore = 0;
  if (reconnectToken && room.reconnectMap.has(reconnectToken)) {
    const entry = room.reconnectMap.get(reconnectToken)!;
    if (entry.expiresAt > Date.now()) {
      preservedScore = entry.info.score;
      client.id = entry.playerId;
      client.reconnectToken = reconnectToken;
    }
    room.reconnectMap.delete(reconnectToken);
  }

  const spawnIdx = room.clients.size;
  const spawnOffsetX = ((spawnIdx % 4) - 1.5) * 4.5;
  const spawnOffsetZ = Math.floor(spawnIdx / 4) * 7.5;

  client.info = {
    id: client.id,
    name: sanitizeText(playerName, 20) || 'DriftDriver',
    avatarColor: sanitizeText(avatarColor, 16) || '#1D8CF8',
    carId: sanitizeText(carId, 32) || 'malibu-2-xl',
    tuning,
    score: preservedScore,
    pingMs: 0,
    transform: {
      x: spawnOffsetX,
      y: 0,
      z: spawnOffsetZ,
      yaw: 0,
      vx: 0,
      vz: 0,
      steerAngle: 0,
      wheelSpin: 0,
      pitch: 0,
      roll: 0,
      speedKmh: 0,
      driftAngle: 0,
      drifting: false,
      headlightsOn: true,
      brakeOn: false,
      handbrakeOn: false,
      rpm: 850,
      gear: 1,
      ts: Date.now(),
    },
  };

  room.clients.set(client.id, client);
  client.roomId = room.id;

  const playersList = Array.from(room.clients.values()).map((c) => c.info);
  sendJson(client.ws, {
    type: 'room:joined',
    selfId: client.id,
    reconnectToken: client.reconnectToken,
    room: toRoomSummary(room),
    players: playersList,
    chat: room.chat.slice(-40),
  });

  broadcastRoom(room, { type: 'player:joined', player: client.info }, client.id);

  const sysMsg: NetChatMessage = {
    id: crypto.randomUUID(),
    senderId: 'system',
    senderName: 'SERVER',
    text: `${client.info.name} joined (${client.info.carId}).`,
    ts: Date.now(),
    system: true,
  };
  room.chat.push(sysMsg);
  if (room.chat.length > 60) room.chat.shift();
  broadcastRoom(room, { type: 'chat:message', message: sysMsg });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    let totalPlayers = 0;
    for (const r of rooms.values()) totalPlayers += r.clients.size;
    res.json({
      ok: true,
      rooms: rooms.size,
      playersOnline: totalPlayers,
      serverTs: Date.now(),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    const publicRooms = Array.from(rooms.values())
      .filter((r) => !r.isPrivate)
      .map(toRoomSummary)
      .sort((a, b) => b.playerCount - a.playerCount || b.createdAt - a.createdAt);
    res.json({ rooms: publicRooms });
  });

  app.get('/api/leaderboards', (req, res) => {
    const mapFilter = typeof req.query.mapId === 'string' ? req.query.mapId : undefined;
    const filtered = mapFilter
      ? leaderboards.filter((e) => e.mapId === mapFilter)
      : leaderboards;
    res.json({
      entries: [...filtered].sort((a, b) => b.score - a.score).slice(0, 50),
    });
  });

  app.post('/api/leaderboards', (req, res) => {
    const playerName = sanitizeText(req.body?.playerName, 20);
    const carId = sanitizeText(req.body?.carId, 32);
    const mapId = sanitizeText(req.body?.mapId, 24) as MapId;
    const mode = sanitizeText(req.body?.mode, 24);
    const score = Math.round(clamp(Number(req.body?.score ?? 0), 0, 10_000_000));
    const bestCombo = Math.round(clamp(Number(req.body?.bestCombo ?? 1), 1, 20));

    if (!playerName || !VALID_MAPS.has(mapId) || score < 100) {
      res.status(400).json({ error: 'Invalid leaderboard payload.' });
      return;
    }

    const entry: LeaderboardEntry = {
      id: crypto.randomUUID(),
      playerName,
      carId: carId || 'malibu-2-xl',
      mapId,
      mode: mode || 'drift',
      score,
      bestCombo,
      ts: Date.now(),
    };
    leaderboards.push(entry);
    leaderboards.sort((a, b) => b.score - a.score);
    if (leaderboards.length > 200) leaderboards.length = 200;

    res.status(201).json({ entry });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

  wss.on('connection', (ws) => {
    const client: ConnectedClient = {
      id: crypto.randomUUID().slice(0, 12),
      reconnectToken: crypto.randomBytes(16).toString('hex'),
      ws,
      roomId: null,
      lastStateAt: 0,
      lastChatAt: 0,
      rateCounter: 0,
      rateResetAt: Date.now() + 1000,
      info: {
        id: '',
        name: 'Driver',
        avatarColor: '#1D8CF8',
        carId: 'malibu-2-xl',
        tuning: {} as CarTuningConfig,
        score: 0,
        pingMs: 0,
        transform: {
          x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, steerAngle: 0, wheelSpin: 0,
          pitch: 0, roll: 0, speedKmh: 0, driftAngle: 0, drifting: false,
          headlightsOn: true, brakeOn: false, handbrakeOn: false, rpm: 850, gear: 1, ts: Date.now(),
        },
      },
    };

    ws.on('message', (raw) => {
      const now = Date.now();
      if (now > client.rateResetAt) {
        client.rateCounter = 0;
        client.rateResetAt = now + 1000;
      }
      client.rateCounter += 1;
      if (client.rateCounter > 90) return; // rate limit per second

      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientToServerMessage;
      } catch {
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'ping': {
          sendJson(ws, { type: 'pong', clientTs: Number(msg.clientTs) || now, serverTs: now });
          break;
        }
        case 'room:create': {
          const mapId = VALID_MAPS.has(msg.mapId) ? msg.mapId : 'tashkent';
          const weather = VALID_WEATHER.has(msg.weather) ? msg.weather : 'clear';
          const timeOfDay = VALID_TIMES.has(msg.timeOfDay) ? msg.timeOfDay : 'night';
          const maxPlayers = Math.round(clamp(Number(msg.maxPlayers ?? 12), 2, 24));
          const roomName = sanitizeText(msg.name, 32) || `${mapId.toUpperCase()} Drift`;
          const inviteCode = makeInviteCode();
          const roomId = crypto.randomUUID().slice(0, 10);

          const room: RoomState = {
            id: roomId,
            name: roomName,
            mapId,
            weather,
            timeOfDay,
            isPrivate: Boolean(msg.isPrivate),
            inviteCode,
            maxPlayers,
            hostName: sanitizeText(msg.playerName, 20) || 'Host',
            hostId: client.id,
            createdAt: now,
            clients: new Map(),
            chat: [],
            reconnectMap: new Map(),
          };
          rooms.set(roomId, room);
          inviteIndex.set(inviteCode, roomId);
          joinRoomInternal(client, room, msg.playerName, msg.avatarColor, msg.carId, msg.tuning);
          break;
        }
        case 'room:join': {
          let targetRoom: RoomState | undefined;
          if (msg.inviteCode) {
            const code = sanitizeText(msg.inviteCode, 12).toUpperCase();
            const roomId = inviteIndex.get(code);
            if (roomId) targetRoom = rooms.get(roomId);
          } else if (msg.roomId) {
            targetRoom = rooms.get(sanitizeText(msg.roomId, 32));
          }
          if (!targetRoom) {
            sendJson(ws, { type: 'room:error', message: 'Xona topilmadi (Room not found).' });
            return;
          }
          joinRoomInternal(
            client,
            targetRoom,
            msg.playerName,
            msg.avatarColor,
            msg.carId,
            msg.tuning,
            msg.reconnectToken
          );
          break;
        }
        case 'room:leave': {
          leaveCurrentRoom(client, false);
          break;
        }
        case 'player:state': {
          if (!client.roomId) return;
          if (now - client.lastStateAt < 25) return;
          client.lastStateAt = now;
          client.info.transform = sanitizeTransform(msg.transform, client.info.transform);
          if (Number.isFinite(msg.score)) {
            client.info.score = Math.max(client.info.score, Math.min(10_000_000, Math.round(msg.score)));
          }
          break;
        }
        case 'player:appearance': {
          if (!client.roomId) return;
          const room = rooms.get(client.roomId);
          if (!room) return;
          client.info.carId = sanitizeText(msg.carId, 32) || client.info.carId;
          if (msg.tuning && typeof msg.tuning === 'object') {
            client.info.tuning = msg.tuning;
          }
          broadcastRoom(
            room,
            {
              type: 'player:appearance',
              playerId: client.id,
              carId: client.info.carId,
              tuning: client.info.tuning,
            },
            client.id
          );
          break;
        }
        case 'chat:send': {
          if (!client.roomId) return;
          if (now - client.lastChatAt < 350) return;
          const text = sanitizeText(msg.text, 180);
          if (!text) return;
          const room = rooms.get(client.roomId);
          if (!room) return;
          client.lastChatAt = now;
          const chatMsg: NetChatMessage = {
            id: crypto.randomUUID(),
            senderId: client.id,
            senderName: client.info.name,
            text,
            ts: now,
          };
          room.chat.push(chatMsg);
          if (room.chat.length > 60) room.chat.shift();
          broadcastRoom(room, { type: 'chat:message', message: chatMsg });
          break;
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client, true);
    });
    ws.on('error', () => {
      leaveCurrentRoom(client, true);
    });
  });

  // Authoritative 20 Hz snapshot loop + expired reconnect cleanup
  setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      for (const [token, entry] of room.reconnectMap.entries()) {
        if (entry.expiresAt <= now) {
          room.reconnectMap.delete(token);
        }
      }
      if (room.clients.size === 0) {
        if (room.reconnectMap.size === 0) {
          inviteIndex.delete(room.inviteCode);
          rooms.delete(room.id);
        }
        continue;
      }

      const players = Array.from(room.clients.values()).map((c) => ({
        id: c.id,
        transform: c.info.transform,
        score: c.info.score,
      }));
      broadcastRoom(room, { type: 'world:snapshot', serverTs: now, players });
    }
  }, SNAPSHOT_INTERVAL_MS);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`DRIFT UZ server listening on http://0.0.0.0:${PORT} (WebSocket at /ws)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DRIFT UZ server:', err);
  process.exit(1);
});
