import React, { useState, useEffect } from 'react';
import { X, Shuffle, Users, Check } from 'lucide-react';
import { sound } from '../utils/audio';

interface ActiveRoomInfo {
  code: string;
  playerCount: number;
  phase: string;
}

interface RoomSelectModalProps {
  currentRoomId?: string;
  onSelectRoom: (roomId: string) => void;
  onClose: () => void;
}

export const POPULAR_ROOM_CODES = ['01', '02', '03', '07', '12', '77'];

export const RoomSelectModal: React.FC<RoomSelectModalProps> = ({
  currentRoomId,
  onSelectRoom,
  onClose,
}) => {
  const [inputCode, setInputCode] = useState(() => {
    if (currentRoomId && currentRoomId.trim()) {
      return currentRoomId.padStart(2, '0').slice(-2);
    }
    return '01';
  });

  const [activeRooms, setActiveRooms] = useState<ActiveRoomInfo[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);

  // Fetch active rooms on mount and periodically
  useEffect(() => {
    let isMounted = true;
    const fetchRooms = async () => {
      try {
        setIsLoadingRooms(true);
        const res = await fetch('/api/active-rooms');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data.rooms)) {
            setActiveRooms(data.rooms);
          }
        }
      } catch (err) {
        console.error('Failed to fetch active rooms:', err);
      } finally {
        if (isMounted) setIsLoadingRooms(false);
      }
    };

    fetchRooms();
    const interval = setInterval(fetchRooms, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
    setInputCode(clean);
  };

  const handleRandomRoom = () => {
    sound.playClick();
    // Pick random 2-digit number from 01 to 99
    const num = Math.floor(Math.random() * 99) + 1;
    const code = num < 10 ? `0${num}` : num.toString();
    setInputCode(code);
  };

  const handleSelectCode = (code: string) => {
    sound.playClick();
    setInputCode(code);
  };

  const handleConfirm = () => {
    sound.playPuppyBark();
    const clean = (inputCode || '01').padStart(2, '0').slice(-2);
    onSelectRoom(clean);
    onClose();
  };

  // Check if current room has active status
  const currentRoomInfo = activeRooms.find((r) => r.code === inputCode);
  const displayActiveRooms = activeRooms.length > 0 ? activeRooms : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative bg-[#0c1222] border-2 border-amber-500/80 rounded-[28px] max-w-sm sm:max-w-md w-full p-5 sm:p-6 shadow-2xl shadow-amber-950/40 flex flex-col pop-card">
        {/* Close Button */}
        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition border border-slate-700/60 active:scale-95 z-10"
          title="閉じる"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Icon & Title */}
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#141b2c] border-2 border-amber-500/40 flex items-center justify-center text-amber-400 font-black text-2xl mx-auto shadow-inner mb-3">
            #
          </div>
          <h3 className="text-xl font-black text-white font-pop tracking-wide">
            部屋番号の選択・変更
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            友達と同じ<strong className="text-amber-400 font-bold">2桁の番号（01〜99）</strong>を入力すると合流できます
          </p>
        </div>

        {/* Room Input Card */}
        <div className="bg-[#0b1328] border border-slate-800/90 rounded-2xl p-4 my-4 shadow-inner space-y-3">
          <div className="text-xs font-bold text-slate-300 text-center">
            部屋番号を入力（01〜99）
          </div>

          <div className="flex items-center justify-center gap-2.5">
            {/* Number Input Box */}
            <div className="flex items-center bg-[#070b16] border-2 border-amber-400 rounded-2xl px-4 py-2 shadow-md focus-within:ring-2 focus-within:ring-amber-400/40">
              <span className="text-slate-500 font-mono text-xl font-black mr-2 select-none">
                #
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                value={inputCode}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleConfirm();
                  }
                }}
                className="w-14 bg-transparent text-amber-400 font-mono text-3xl font-black text-center focus:outline-none tracking-wider"
                placeholder="01"
              />
            </div>

            {/* Confirm Button */}
            <button
              onClick={handleConfirm}
              className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black text-sm rounded-2xl shadow-lg transition flex items-center gap-1 font-pop pop-btn cursor-pointer"
            >
              <span>決定</span>
              <span className="text-base font-bold">→</span>
            </button>
          </div>

          {/* Random Room Button */}
          <button
            type="button"
            onClick={handleRandomRoom}
            className="w-full py-2.5 px-3 bg-[#0e172e] hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-slate-700/60 transition active:scale-98 cursor-pointer font-pop"
          >
            <Shuffle className="w-3.5 h-3.5 text-amber-400" />
            <span>ランダムな部屋番号にする</span>
          </button>
        </div>

        {/* Popular Room Candidates */}
        <div className="mb-3">
          <div className="text-xs font-bold text-slate-300 mb-2">
            人気の部屋番号:
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {POPULAR_ROOM_CODES.map((code) => {
              const isSelected = inputCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectCode(code)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-black transition active:scale-95 ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 shadow-md border-2 border-amber-400 scale-105'
                      : 'bg-[#0e1629] hover:bg-slate-800 text-slate-200 border border-slate-800'
                  }`}
                >
                  #{code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Players Present / Active Rooms */}
        <div>
          <div className="text-xs font-bold text-slate-300 mb-2 flex items-center justify-between">
            <span>プレイヤーがいる部屋:</span>
            {isLoadingRooms && (
              <span className="text-[10px] text-slate-500 font-mono">更新中...</span>
            )}
          </div>

          <div className="space-y-2 max-h-36 overflow-y-auto">
            {displayActiveRooms.length > 0 ? (
              displayActiveRooms.map((room) => {
                const isSelected = inputCode === room.code;
                const isCurrent = currentRoomId === room.code;
                return (
                  <div
                    key={room.code}
                    onClick={() => handleSelectCode(room.code)}
                    className={`p-3 rounded-xl flex items-center justify-between text-xs transition cursor-pointer border ${
                      isSelected
                        ? 'bg-amber-950/40 border-amber-400/80 shadow-md'
                        : 'bg-amber-950/20 border-amber-500/30 hover:bg-amber-950/35'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-amber-400 text-sm">
                        #{room.code}
                      </span>
                      <span className="text-slate-300 font-bold">
                        {room.phase === 'LOBBY' ? '待機中' : '対戦中'}
                      </span>
                      {isCurrent && (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] px-1.5 py-0.5 rounded font-bold font-pop">
                          現在地
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-300 font-bold font-mono">
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                      <span>{room.playerCount}人</span>
                    </div>
                  </div>
                );
              })
            ) : (
              // Default fallback card matching the screenshot when starting
              <div
                onClick={() => handleSelectCode('01')}
                className="p-3 bg-amber-950/20 border border-amber-500/40 rounded-xl flex items-center justify-between text-xs cursor-pointer hover:bg-amber-950/35 transition"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-amber-400 text-sm">
                    #01
                  </span>
                  <span className="text-slate-300 font-bold">待機中</span>
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] px-1.5 py-0.5 rounded font-bold font-pop">
                    {currentRoomId === '01' ? '現在地' : 'おすすめ'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300 font-bold font-mono">
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>{currentRoomId === '01' ? '1人' : '1人'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
