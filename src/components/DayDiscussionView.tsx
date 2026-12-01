import React, { useEffect, useState } from 'react';
import { Sun, Check, Users, MessageSquare, FileText, Globe } from 'lucide-react';
import { ClientGameState, GameMemoState } from '../types/game';
import { sound } from '../utils/audio';
import { DiscussionMemoModal } from './DiscussionMemoModal';

interface DayDiscussionViewProps {
  gameState: ClientGameState;
  onEndDiscussion: () => void;
  onUpdateSharedMemo: (memo: GameMemoState) => void;
}

export const DayDiscussionView: React.FC<DayDiscussionViewProps> = ({
  gameState,
  onEndDiscussion,
  onUpdateSharedMemo,
}) => {
  const TOTAL_DISCUSSION_SECONDS = 600; // 10 minutes (10:00)
  const [remainingSeconds, setRemainingSeconds] = useState(TOTAL_DISCUSSION_SECONDS);
  const [isMemoOpen, setIsMemoOpen] = useState(false);

  // Play morning chime on mount
  useEffect(() => {
    sound.playMorningChime();
  }, []);

  // Countdown timer from 10:00 down to 00:00
  useEffect(() => {
    const startTime = gameState.discussionStartedAt || Date.now();
    const updateTimer = () => {
      const now = Date.now();
      const elapsedSec = Math.floor((now - startTime) / 1000);
      const left = Math.max(0, TOTAL_DISCUSSION_SECONDS - elapsedSec);
      setRemainingSeconds(left);

      // Auto-transition to voting when timer reaches 00:00
      if (left === 0 && !gameState.myDiscussionReady) {
        onEndDiscussion();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [gameState.discussionStartedAt, gameState.myDiscussionReady, onEndDiscussion]);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isReady = gameState.myDiscussionReady;
  const readyCount = gameState.discussionReadyCount;
  const totalCount = gameState.players.length;

  const handleEndDiscussionClick = () => {
    if (isReady) return;
    sound.playClick();
    onEndDiscussion();
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full px-4 py-5 animate-fade-in">
      <div className="space-y-5">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold mb-1 shadow-sm">
            <Sun className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
            <span>朝の話し合い</span>
          </div>
          <p className="text-xs text-slate-400">
            夜の行動を推理し、誰が人狼かを話し合いましょう
          </p>
        </div>

        {/* Central Prominent Timer (10:00 Countdown) */}
        <div className={`bg-gradient-to-b from-slate-900 via-slate-900 to-amber-950/20 border-2 ${remainingSeconds <= 60 ? 'border-rose-500/60 animate-pulse' : 'border-amber-500/30'} rounded-3xl p-6 text-center shadow-2xl relative overflow-hidden transition-colors`}>
          <div className={`text-xs font-bold uppercase tracking-widest mb-1 ${remainingSeconds <= 60 ? 'text-rose-400' : 'text-amber-400/80'}`}>
            話し合い残り時間
          </div>

          <div className={`text-6xl font-black font-mono tracking-wider drop-shadow-[0_0_15px_rgba(245,158,11,0.3)] my-2 ${remainingSeconds <= 60 ? 'text-rose-400' : 'text-white'}`}>
            {timeFormatted}
          </div>

          <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <span>（00:00になると自動で投票に進みます）</span>
          </div>
        </div>

        {/* Prominent Memo / Notes Button (Requirement 5) */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setIsMemoOpen(true);
          }}
          className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-indigo-500/15 hover:from-amber-500/25 hover:to-indigo-500/25 border-2 border-amber-400/50 shadow-xl flex items-center justify-between text-left transition group active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 group-hover:scale-110 transition shadow-inner">
              📃
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-amber-300">
                会議メモ
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 font-bold border border-indigo-400/40">
                自分用 / 共有
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-400/10 px-3 py-1.5 rounded-xl border border-amber-400/30 group-hover:bg-amber-400 group-hover:text-slate-950 transition">
            <span>開く</span>
            <span className="text-sm leading-none">→</span>
          </div>
        </button>

        {/* Player Ready Status Badges */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-400" />
              <span>全員の準備状況</span>
            </span>
            <span className="font-bold text-amber-400">
              {readyCount} / {totalCount}人 が話し合い終了
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {gameState.players.map((p) => (
              <div
                key={p.id}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between transition ${
                  p.isReady
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <span className="font-medium truncate max-w-[90px]">{p.name}</span>
                {p.isReady ? (
                  <span className="flex items-center gap-0.5 text-[10px] text-emerald-400 font-bold">
                    <Check className="w-3.5 h-3.5" />
                    <span>完了</span>
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500">議論中...</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Discussion Advice Tips */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 text-[11px] text-slate-400 space-y-1">
          <div className="font-bold text-slate-300 flex items-center gap-1 text-xs">
            <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            <span>議論のヒント</span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-400">
            <li>占い師は誰を占ったか名乗り出てみましょう。</li>
            <li>怪盗は誰と役職を交換したかを言ってみましょう（嘘をつくのも作戦！）。</li>
            <li>人狼が村に1人もいないと思ったら「平和村」に投票できます。</li>
          </ul>
        </div>
      </div>

      {/* Big Action Button (Requirement 14 & 15) */}
      <div className="pt-4">
        <button
          onClick={handleEndDiscussionClick}
          disabled={isReady}
          className={`w-full py-4 px-6 rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-xl transition active:scale-[0.98] ${
            isReady
              ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40 cursor-default'
              : 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 hover:brightness-110 text-white shadow-amber-900/40'
          }`}
        >
          <Check className="w-5 h-5" />
          <span>
            {isReady
              ? `話し合い終了済み（他の人を待機中 ${readyCount}/${totalCount}）`
              : '話し合い終了（投票へ進む）'}
          </span>
        </button>
      </div>

      {/* Memo Modal */}
      <DiscussionMemoModal
        isOpen={isMemoOpen}
        onClose={() => setIsMemoOpen(false)}
        gameState={gameState}
        onUpdateSharedMemo={onUpdateSharedMemo}
      />
    </div>
  );
};
