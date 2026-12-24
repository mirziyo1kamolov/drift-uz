import type {
  CarTuningConfig,
  ClientToServerMessage,
  MapId,
  NetCarTransform,
  NetPlayerInfo,
  RoomSummary,
  ServerToClientMessage,
  TimeOfDayId,
  WeatherId,
} from './multiplayerTypes';

export interface MultiplayerCallbacks {
  onStatus: (status: 'disconnected' | 'connecting' | 'connected') => void;
  onJoined: (data: {
    selfId: string;
    reconnectToken: string;
    room: RoomSummary;
    players: NetPlayerInfo[];
    chat: Array<{ id: string; senderId: string; senderName: string; text: string; ts: number; system?: boolean }>;
  }) => void;
  onError: (message: string) => void;
  onPlayerJoined: (player: NetPlayerInfo) => void;
  onPlayerLeft: (playerId: string) => void;
  onPlayerAppearance: (playerId: string, carId: string, tuning: CarTuningConfig) => void;
  onSnapshot: (serverTs: number, players: Array<{ id: string; transform: NetCarTransform; score: number }>) => void;
  onChat: (message: { id: string; senderId: string; senderName: string; text: string; ts: number; system?: boolean }) => void;
  onPing: (pingMs: number) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private cb: MultiplayerCallbacks;
  private reconnectToken: string | null = null;
  private lastRoomId: string | null = null;
  private lastJoinPayload: Omit<Extract<ClientToServerMessage, { type: 'room:join' }>, 'type'> | null = null;
  private intentionalClose = false;
  private pingInterval = 0;
  private reconnectTimer = 0;

  constructor(cb: MultiplayerCallbacks) {
    this.cb = cb;
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  private ensureSocket(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    this.intentionalClose = false;
    this.cb.onStatus('connecting');

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      const onOpen = () => {
        ws.removeEventListener('open', onOpen);
        ws.removeEventListener('error', onErr);
        this.cb.onStatus('connected');
        window.clearInterval(this.pingInterval);
        this.pingInterval = window.setInterval(() => {
          this.send({ type: 'ping', clientTs: Date.now() });
        }, 4000);
        resolve(ws);
      };

      const onErr = () => {
        ws.removeEventListener('open', onOpen);
        ws.removeEventListener('error', onErr);
        this.cb.onStatus('disconnected');
        reject(new Error('WebSocket connection failed'));
      };

      ws.addEventListener('open', onOpen);
      ws.addEventListener('error', onErr);

      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
          this.handleMessage(msg);
        } catch {
          // ignore malformed payload
        }
      });

      ws.addEventListener('close', () => {
        window.clearInterval(this.pingInterval);
        this.cb.onStatus('disconnected');
        if (!this.intentionalClose && this.lastRoomId && this.lastJoinPayload) {
          window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => {
            void this.attemptReconnect();
          }, 2200);
        }
      });
    });
  }

  private async attemptReconnect(): Promise<void> {
    if (!this.lastRoomId || !this.lastJoinPayload) return;
    try {
      await this.ensureSocket();
      this.send({
        type: 'room:join',
        ...this.lastJoinPayload,
        roomId: this.lastRoomId,
        reconnectToken: this.reconnectToken ?? undefined,
      });
    } catch {
      this.cb.onError('Qayta ulanish amalga oshmadi.');
    }
  }

  private handleMessage(msg: ServerToClientMessage): void {
    switch (msg.type) {
      case 'room:joined':
        this.reconnectToken = msg.reconnectToken;
        this.lastRoomId = msg.room.id;
        this.cb.onJoined(msg);
        break;
      case 'room:error':
        this.cb.onError(msg.message);
        break;
      case 'player:joined':
        this.cb.onPlayerJoined(msg.player);
        break;
      case 'player:left':
        this.cb.onPlayerLeft(msg.playerId);
        break;
      case 'player:appearance':
        this.cb.onPlayerAppearance(msg.playerId, msg.carId, msg.tuning);
        break;
      case 'world:snapshot':
        this.cb.onSnapshot(msg.serverTs, msg.players);
        break;
      case 'chat:message':
        this.cb.onChat(msg.message);
        break;
      case 'pong':
        this.cb.onPing(Math.max(1, Date.now() - msg.clientTs));
        break;
    }
  }

  private send(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  async createRoom(params: {
    name: string;
    mapId: MapId;
    weather: WeatherId;
    timeOfDay: TimeOfDayId;
    isPrivate: boolean;
    maxPlayers: number;
    playerName: string;
    avatarColor: string;
    carId: string;
    tuning: CarTuningConfig;
  }): Promise<void> {
    this.lastJoinPayload = {
      playerName: params.playerName,
      avatarColor: params.avatarColor,
      carId: params.carId,
      tuning: params.tuning,
    };
    await this.ensureSocket();
    this.send({ type: 'room:create', ...params });
  }

  async joinRoom(params: {
    roomId?: string;
    inviteCode?: string;
    playerName: string;
    avatarColor: string;
    carId: string;
    tuning: CarTuningConfig;
  }): Promise<void> {
    this.lastJoinPayload = {
      playerName: params.playerName,
      avatarColor: params.avatarColor,
      carId: params.carId,
      tuning: params.tuning,
    };
    await this.ensureSocket();
    this.send({ type: 'room:join', ...params });
  }

  sendState(transform: NetCarTransform, score: number): void {
    this.send({ type: 'player:state', transform, score });
  }

  sendAppearance(carId: string, tuning: CarTuningConfig): void {
    if (this.lastJoinPayload) {
      this.lastJoinPayload.carId = carId;
      this.lastJoinPayload.tuning = tuning;
    }
    this.send({ type: 'player:appearance', carId, tuning });
  }

  sendChat(text: string): void {
    this.send({ type: 'chat:send', text });
  }

  leaveRoom(): void {
    this.lastRoomId = null;
    this.reconnectToken = null;
    this.lastJoinPayload = null;
    this.send({ type: 'room:leave' });
  }

  disconnect(): void {
    this.intentionalClose = true;
    window.clearInterval(this.pingInterval);
    window.clearTimeout(this.reconnectTimer);
    this.lastRoomId = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.cb.onStatus('disconnected');
  }
}

export async function fetchPublicRooms(): Promise<RoomSummary[]> {
  try {
    const res = await fetch('/api/rooms');
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: RoomSummary[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}
