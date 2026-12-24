import { useEffect, useState } from 'react';
import { Copy, RefreshCw, Send, Users } from 'lucide-react';
import { useTranslations } from '../game/i18n';
import { MAP_LIST } from '../game/maps';
import { fetchPublicRooms } from '../game/multiplayerClient';
import type { MapId, RoomSummary } from '../game/multiplayerTypes';
import { useGameStore } from '../store/gameStore';

interface MultiplayerModalProps {
  onCreateRoom: (name: string, mapId: MapId, isPrivate: boolean) => void;
  onJoinRoom: (opts: { roomId?: string; inviteCode?: string }) => void;
  onLeaveRoom: () => void;
  onSendChat: (text: string) => void;
  onPlayClick: () => void;
}

export function MultiplayerModal({
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSendChat,
  onPlayClick,
}: MultiplayerModalProps) {
  const {
    language,
    selectedMapId,
    mpStatus,
    mpRoom,
    mpPlayers,
    mpChat,
    mpError,
    mpPingMs,
    setScreen,
    setMode,
    setMap,
  } = useGameStore();
  const t = useTranslations(language);

  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [roomName, setRoomName] = useState('Toshkent Night Drift');
  const [roomMap, setRoomMap] = useState<MapId>(selectedMapId);
  const [isPrivate, setIsPrivate] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);

  const refresh = async () => {
    const list = await fetchPublicRooms();
    setRooms(list);
  };

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(id);
  }, []);

  const copyCode = () => {
    if (!mpRoom) return;
    void navigator.clipboard?.writeText(mpRoom.inviteCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#07090D]/92 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-[920px] bg-[#0D1118] border border-white/12 rounded-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                onPlayClick();
                setScreen('menu');
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              ← {t.back}
            </button>
            <h2 className="font-display text-lg font-bold text-white">{t.onlineMode}</h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className={mpStatus === 'connected' ? 'text-[#22C55E]' : mpStatus === 'connecting' ? 'text-[#F59E0B]' : 'text-slate-400'}>
              {mpStatus === 'connected' ? t.connected : mpStatus === 'connecting' ? t.connecting : t.disconnected}
            </span>
            {mpStatus === 'connected' && mpPingMs > 0 && <span className="text-slate-400">{mpPingMs} ms</span>}
          </div>
        </div>

        {mpError && (
          <div className="px-5 py-2 bg-[#EF4444]/15 border-b border-[#EF4444]/40 text-xs text-[#FCA5A5]">
            {mpError}
          </div>
        )}

        {!mpRoom ? (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">
            {/* Left: Create or Join by Code */}
            <div className="p-5 flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-semibold text-white">{t.createRoom}</h3>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  maxLength={32}
                  placeholder={t.roomName}
                  className="px-3 py-2 text-sm bg-[#141A24] border border-white/12 text-white rounded-sm outline-none focus:border-[#1D8CF8]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={roomMap}
                    onChange={(e) => setRoomMap(e.target.value as MapId)}
                    className="px-3 py-2 text-xs bg-[#141A24] border border-white/12 text-white rounded-sm outline-none"
                  >
                    {MAP_LIST.map((m) => (
                      <option key={m.id} value={m.id}>
                        {language === 'ru' ? m.nameRu : language === 'en' ? m.nameEn : m.nameUz}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setIsPrivate((v) => !v)}
                    className={`px-3 py-2 text-xs font-medium rounded-sm border cursor-pointer ${
                      isPrivate ? 'bg-[#1D8CF8]/20 border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-300'
                    }`}
                  >
                    {t.privateRoom}: {isPrivate ? 'Ha' : "Yo'q"}
                  </button>
                </div>
                <button
                  onClick={() => {
                    onPlayClick();
                    onCreateRoom(roomName, roomMap, isPrivate);
                  }}
                  className="px-4 py-2.5 text-sm font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer"
                >
                  {t.createRoom}
                </button>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                <h3 className="font-display text-sm font-semibold text-white">{t.joinByCode}</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                    placeholder="UZ-XXXX"
                    maxLength={8}
                    className="flex-1 px-3 py-2 text-sm font-mono bg-[#141A24] border border-white/12 text-white rounded-sm outline-none focus:border-[#1D8CF8]"
                  />
                  <button
                    onClick={() => {
                      onPlayClick();
                      onJoinRoom({ inviteCode: inviteInput.trim() });
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#1A2332] border border-white/18 hover:border-[#1D8CF8] text-white rounded-sm cursor-pointer whitespace-nowrap"
                  >
                    {t.joinByCode}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Real WebSocket server (/ws) · Faqat haqiqiy o&apos;yinchilar ko&apos;rsatiladi (soxta botlar yo&apos;q).
                </p>
              </div>
            </div>

            {/* Right: Public Rooms List */}
            <div className="p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-white">{t.publicRooms}</h3>
                <button
                  onClick={() => void refresh()}
                  className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto drift-scroll">
                {rooms.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-sm">
                    {t.noRoomsYet}
                  </div>
                ) : (
                  rooms.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 p-3 bg-[#141A24] border border-white/10 rounded-sm"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{r.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {r.mapId.toUpperCase()} · {r.playerCount}/{r.maxPlayers} · {r.hostName}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onPlayClick();
                          onJoinRoom({ roomId: r.id });
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer shrink-0"
                      >
                        Kirish
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Inside Active Room Lobby */
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">
            <div className="p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-base font-bold text-white">{mpRoom.name}</div>
                  <div className="text-xs text-slate-400 tabular-nums">
                    {mpRoom.mapId.toUpperCase()} · {mpPlayers.length}/{mpRoom.maxPlayers} {t.playersOnline}
                  </div>
                </div>
                <button
                  onClick={copyCode}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#141A24] border border-white/15 text-xs font-mono text-white rounded-sm cursor-pointer hover:border-[#1D8CF8]"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Nusxalandi!' : mpRoom.inviteCode}
                </button>
              </div>

              <div className="flex flex-col gap-1.5 max-h-[210px] overflow-y-auto drift-scroll">
                {mpPlayers.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-3 py-2 bg-[#141A24] border border-white/8 rounded-sm">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-[#1D8CF8]" />
                      <span className="text-xs font-semibold text-white">{p.name}</span>
                      <span className="text-[11px] text-slate-400">{p.carId}</span>
                    </div>
                    <span className="font-mono text-xs text-slate-300 tabular-nums">{p.score} pts</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 mt-auto">
                <button
                  onClick={() => {
                    onPlayClick();
                    setMap(mpRoom.mapId);
                    setMode('online');
                    setScreen('playing');
                  }}
                  className="flex-1 py-2.5 text-sm font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer"
                >
                  {t.startDrive}
                </button>
                <button
                  onClick={() => {
                    onPlayClick();
                    onLeaveRoom();
                  }}
                  className="px-4 py-2.5 text-xs font-medium bg-[#141A24] border border-white/15 text-slate-300 hover:text-white rounded-sm cursor-pointer"
                >
                  {t.leaveRoom}
                </button>
              </div>
            </div>

            {/* Room Chat */}
            <div className="p-5 flex flex-col gap-3 h-[340px]">
              <h3 className="font-display text-sm font-semibold text-white">Chat</h3>
              <div className="flex-1 overflow-y-auto drift-scroll flex flex-col gap-1.5 bg-[#090C12] border border-white/8 p-3 rounded-sm">
                {mpChat.map((m) => (
                  <div key={m.id} className={`text-xs ${m.system ? 'text-slate-400 italic' : 'text-slate-200'}`}>
                    {!m.system && <span className="font-semibold text-[#1D8CF8] mr-1.5">{m.senderName}:</span>}
                    <span>{m.text}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  onSendChat(chatInput.trim());
                  setChatInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  maxLength={180}
                  placeholder={t.sendMessage}
                  className="flex-1 px-3 py-2 text-xs bg-[#141A24] border border-white/12 text-white rounded-sm outline-none focus:border-[#1D8CF8]"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-[#1D8CF8] text-white rounded-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
