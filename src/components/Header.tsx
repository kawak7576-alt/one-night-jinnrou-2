import React, { useState } from 'react';
import { Volume2, VolumeX, RotateCcw, BookOpen, Copy, Check, AlertTriangle } from 'lucide-react';
import { sound } from '../utils/audio';
import { useCustomImages } from '../assets/roleImages';
import { GamePhase } from '../types/game';
import { getShareUrl } from '../utils/share';

interface HeaderProps {
  roomId?: string;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  phase?: GamePhase;
  onResetGame?: () => void;
  onOpenGuide: () => void;
  onOpenQR?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  roomId,
  connectionStatus,
  phase,
  onResetGame,
  onOpenGuide,
}) => {
  const { getAppAvatar } = useCustomImages();
  const [muted, setMuted] = useState(sound.getMuted());
  const [copied, setCopied] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
    if (!next) sound.playClick();
  };

  const handleCopyLink = () => {
    sound.playClick();
    const url = getShareUrl(roomId);
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleResetClick = () => {
    sound.playClick();
    if (!onResetGame) return;

    // If game is actively playing, ask confirmation first
    if (phase && phase !== 'LOBBY' && phase !== 'ROLE_CONFIG') {
      setShowConfirmReset(true);
    } else {
      sound.playPuppyBark();
      onResetGame();
    }
  };

  const handleConfirmReset = () => {
    sound.playPuppyBark();
    setShowConfirmReset(false);
    if (onResetGame) {
      onResetGame();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-3 py-1.5 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2 overflow-x-hidden">
          {/* Title & Brand with Avatar - strictly no wrap */}
          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap min-w-0">
            <img
              src={getAppAvatar()}
              alt="わんナイト人狼"
              className="w-7 h-7 rounded-lg object-cover border border-amber-400/60 shadow-sm shrink-0"
            />
            <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
              <h1 className="text-xs sm:text-sm font-extrabold tracking-tight text-amber-200 font-pop flex items-center gap-1 shrink-0 whitespace-nowrap">
                <span>わんナイト人狼</span>
                <span className="text-xs text-amber-400">🐾</span>
              </h1>
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-400'
                    : connectionStatus === 'connecting'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-rose-500'
                }`}
                title={connectionStatus === 'connected' ? '接続中' : '切断'}
              />
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
            {roomId && (
              <>
                {/* Room Code Badge - strictly no wrap */}
                <button
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 border border-amber-500/40 rounded-lg text-xs font-mono font-bold transition active:scale-95 shrink-0 whitespace-nowrap"
                  title="部屋URLをコピー"
                >
                  <span className="whitespace-nowrap">部屋:{roomId}</span>
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-3 h-3 text-amber-300 shrink-0" />
                  )}
                </button>

                {/* Reset button: ↺ icon only, no "リセット" text */}
                <button
                  onClick={handleResetClick}
                  className="p-1.5 text-rose-300 hover:text-white bg-rose-950/50 hover:bg-rose-900 border border-rose-500/40 rounded-lg transition active:scale-95 shrink-0"
                  title="リセット（最初に戻る）"
                  aria-label="リセット"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                </button>
              </>
            )}

            {/* Guide / Rules */}
            <button
              onClick={() => {
                sound.playClick();
                onOpenGuide();
              }}
              className="p-1.5 text-slate-300 hover:text-amber-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 rounded-lg transition active:scale-95 shrink-0"
              title="役職と遊び方の説明"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>

            {/* Mute button */}
            <button
              onClick={toggleMute}
              className="p-1.5 text-slate-300 hover:text-amber-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 rounded-lg transition active:scale-95 shrink-0"
              title={muted ? '音声をオンにする' : '消音'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Reset Confirmation Dialog */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border-4 border-rose-500 rounded-3xl p-5 max-w-sm w-full text-center space-y-4 shadow-2xl pop-card">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 border-2 border-rose-500 flex items-center justify-center mx-auto text-rose-400 text-2xl">
              <RotateCcw className="w-6 h-6 animate-spin-slow" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-rose-300 font-pop">
                ゲームをリセットしますか？ 🐾
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                進行中のゲームをリセットし、全員を開始直前（役職設定画面）に戻します。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => {
                  sound.playClick();
                  setShowConfirmReset(false);
                }}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-black text-xs transition border border-slate-700 font-pop"
              >
                キャンセル
              </button>
              <button
                onClick={handleConfirmReset}
                className="py-2.5 px-3 bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 text-white rounded-xl font-black text-xs transition shadow-lg shadow-rose-950/50 font-pop pop-btn"
              >
                リセットする 🐾
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
