import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, Vote, Sparkles, Skull, Moon, Ghost, ArrowRight, Play, FileText } from 'lucide-react';
import { ClientGameState, ROLES, GameMemoState } from '../types/game';
import { sound } from '../utils/audio';
import { ROLE_IMAGES, TEAM_COLORS } from '../assets/roleImages';
import { DiscussionMemoModal } from './DiscussionMemoModal';

interface ResultViewProps {
  gameState: ClientGameState;
  onNewGame: () => void;
  onUpdateSharedMemo?: (memo: GameMemoState) => void;
}

export const ResultView: React.FC<ResultViewProps> = ({
  gameState,
  onNewGame,
  onUpdateSharedMemo = () => {},
}) => {
  const result = gameState.resultInfo;
  const [isMemoOpen, setIsMemoOpen] = useState(false);

  const isVillagerWin = result?.winnerTeam === 'villager';
  const isWerewolfWin = result?.winnerTeam === 'werewolf';
  const isTannerWin = result?.winnerTeam === 'tanner';
  const isBomberWin = result?.winnerTeam === 'bomber';
  const coWinnerTeams = result?.coWinnerTeams || [];
  const hasWolfRevenge = !!result?.werewolfRevenge;
  const shouldShowIntro =
    isWerewolfWin || isTannerWin || isBomberWin || (isVillagerWin && hasWolfRevenge);

  // Intro splash screen: active initially for Werewolf, Tanner, Bomber, or Villager win after Red Riding Hood check
  const [showIntro, setShowIntro] = useState(shouldShowIntro);

  useEffect(() => {
    if (result) {
      sound.playVictory(result.winnerTeam);

      if (isVillagerWin) {
        // Celebratory confetti for Villagers
        const count = 220;
        const fire = (particleRatio: number, opts: confetti.Options) => {
          confetti({
            origin: { y: 0.6 },
            ...opts,
            particleCount: Math.floor(count * particleRatio),
          });
        };

        fire(0.25, { spread: 26, startVelocity: 55 });
        fire(0.2, { spread: 60 });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
        fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
        fire(0.1, { spread: 120, startVelocity: 45 });
      } else if (isTannerWin) {
        // Quirky purple/magenta confetti for Tanner
        confetti({
          particleCount: 90,
          spread: 90,
          colors: ['#a855f7', '#d946ef', '#6366f1', '#e879f9'],
          origin: { y: 0.5 },
        });
      } else if (isBomberWin) {
        // Explosive fire & spark bursts for Bomber
        const blast = () => {
          confetti({
            particleCount: 140,
            spread: 140,
            startVelocity: 55,
            decay: 0.9,
            colors: ['#f97316', '#ef4444', '#facc15', '#fb923c', '#ffffff'],
            origin: { y: 0.48 },
          });
        };
        setTimeout(blast, 200);
        setTimeout(() => {
          confetti({
            particleCount: 90,
            spread: 160,
            startVelocity: 40,
            colors: ['#f97316', '#ef4444', '#fde047'],
            origin: { y: 0.52 },
          });
        }, 480);
      }

      // Auto-transition to result details
      if (shouldShowIntro) {
        setShowIntro(true);
        const timer = setTimeout(() => {
          setShowIntro(false);
        }, isBomberWin ? 2800 : 2500);
        return () => clearTimeout(timer);
      }
    }
  }, [result, isVillagerWin, isTannerWin, isBomberWin, shouldShowIntro]);

  const handleDismissIntro = () => {
    sound.playClick();
    setShowIntro(false);
  };

  const handleReplayIntro = () => {
    if (result) {
      sound.playVictory(result.winnerTeam);
      if (isBomberWin) {
        setTimeout(() => {
          confetti({
            particleCount: 130,
            spread: 140,
            startVelocity: 55,
            colors: ['#f97316', '#ef4444', '#facc15', '#ffffff'],
            origin: { y: 0.48 },
          });
        }, 180);
      }
      setShowIntro(true);
      setTimeout(() => {
        setShowIntro(false);
      }, isBomberWin ? 2800 : 2500);
    }
  };

  if (!result) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="text-amber-200 text-sm font-bold font-pop">結果を集計中ワン...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full px-4 py-4 animate-fade-in pb-6 relative">
      {/* 1. WEREWOLF "DEDEEEN!" (デデーン) SHOCK INTRO OVERLAY */}
      {isWerewolfWin && showIntro && (
        <div
          onClick={handleDismissIntro}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md cursor-pointer animate-shock-shake p-4"
        >
          <div className="text-center space-y-4 max-w-sm">
            <div className="text-5xl animate-bounce">🐺 🩸 🌕</div>
            <div className="text-5xl md:text-6xl font-black text-rose-500 font-pop tracking-widest drop-shadow-[0_0_35px_rgba(244,63,94,1)] animate-dedeen-impact">
              デデーン！！
            </div>
            <div className="text-sm font-black text-rose-200 bg-rose-950/90 border-2 border-rose-500 px-5 py-2.5 rounded-2xl shadow-2xl font-pop">
              {hasWolfRevenge && result.werewolfRevenge?.targetRole === 'red_riding_hood'
                ? `赤ずきん【${result.werewolfRevenge.targetName}】を的中！人狼陣営の逆転勝利！`
                : '人狼陣営の恐怖の完全勝利...！'}
            </div>
            <p className="text-xs text-rose-300/70 font-bold">
              画面タップまたは自動（2秒）でリザルト画面へ進みます
            </p>
            <button
              onClick={handleDismissIntro}
              className="mt-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl font-black text-xs font-pop flex items-center justify-center gap-1.5 mx-auto shadow-lg pop-btn"
            >
              <span>リザルトを確認する</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. TANNER (吊人) BIZARRE / WEIRD INTRO OVERLAY */}
      {isTannerWin && showIntro && (
        <div
          onClick={handleDismissIntro}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-purple-950/90 backdrop-blur-md cursor-pointer p-4"
        >
          <div className="text-center space-y-4 max-w-sm animate-weird-wobble">
            <div className="text-5xl">👻 🌀 🪢</div>
            <div className="text-3xl md:text-4xl font-black text-purple-300 font-pop tracking-wide drop-shadow-[0_0_25px_rgba(168,85,247,0.8)]">
              ！？！？ 奇妙な勝利 ！？！？
            </div>
            <div className="text-sm font-black text-purple-200 bg-purple-900/90 border-2 border-purple-400 px-5 py-2.5 rounded-2xl shadow-2xl font-pop">
              吊人（てるてる）が処刑され単独勝利！
            </div>
            <p className="text-xs text-purple-300/70 font-bold">
              画面タップまたは自動（2秒）でリザルト画面へ進みます
            </p>
            <button
              onClick={handleDismissIntro}
              className="mt-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl font-black text-xs font-pop flex items-center justify-center gap-1.5 mx-auto shadow-lg pop-btn"
            >
              <span>リザルトを確認する</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. VILLAGER WIN AFTER WOLF RED RIDING HOOD GUESS INTRO OVERLAY */}
      {isVillagerWin && hasWolfRevenge && showIntro && (
        <div
          onClick={handleDismissIntro}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-emerald-950/90 backdrop-blur-md cursor-pointer animate-scale-up p-4"
        >
          <div className="text-center space-y-4 max-w-sm">
            <div className="text-5xl animate-bounce">🎉 🐶 🛡️</div>
            <div className="text-4xl md:text-5xl font-black text-emerald-300 font-pop tracking-wide drop-shadow-[0_0_25px_rgba(52,211,153,0.8)]">
              村人陣営の勝利！！
            </div>
            <div className="text-sm font-black text-emerald-100 bg-emerald-900/90 border-2 border-emerald-400 px-5 py-2.5 rounded-2xl shadow-2xl font-pop leading-relaxed">
              赤ずきんを守り切った！
              <br />
              <span className="text-xs text-emerald-200 font-bold">
                （【{result.werewolfRevenge?.targetName}】は赤ずきんではありませんでした）
              </span>
            </div>
            <p className="text-xs text-emerald-300/70 font-bold">
              画面タップまたは自動（2秒）でリザルト画面へ進みます
            </p>
            <button
              onClick={handleDismissIntro}
              className="mt-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-black text-xs font-pop flex items-center justify-center gap-1.5 mx-auto shadow-lg pop-btn"
            >
              <span>リザルトを確認する</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 4. BOMBER EXPLOSION VICTORY INTRO OVERLAY */}
      {isBomberWin && showIntro && (
        <div
          onClick={handleDismissIntro}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md cursor-pointer animate-bomb-shake p-4 overflow-hidden"
        >
          {/* Explosion Flash & Expanding Shockwave Rings */}
          <div className="absolute inset-0 pointer-events-none animate-explosion-flash" />
          <div
            className="absolute top-1/2 left-1/2 w-56 h-56 rounded-full border-orange-400 pointer-events-none animate-explosion-shockwave"
          />
          <div
            className="absolute top-1/2 left-1/2 w-40 h-40 rounded-full border-yellow-300 pointer-events-none animate-explosion-shockwave"
            style={{ animationDelay: '0.18s' }}
          />

          <div className="text-center space-y-4 max-w-sm relative z-10">
            <div className="text-6xl animate-bounce drop-shadow-[0_0_25px_rgba(249,115,22,0.9)]">
              💥💣🔥
            </div>
            <div className="text-4xl md:text-5xl font-black text-orange-400 font-pop tracking-wide drop-shadow-[0_0_35px_rgba(249,115,22,1)] animate-boom-title">
              {result.winnerTitle}
            </div>
            {coWinnerTeams.length > 0 && (
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black border bg-orange-500/20 text-orange-300 border-orange-400/50">
                  💣 ボマー陣営
                </span>
                {coWinnerTeams.map((team) => (
                  <span
                    key={team}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${TEAM_COLORS[team].badgeClass}`}
                  >
                    {TEAM_COLORS[team].name}
                  </span>
                ))}
              </div>
            )}
            <div className="text-xs font-black text-orange-100 bg-orange-950/90 border-2 border-orange-500 px-4 py-2.5 rounded-2xl shadow-2xl font-pop leading-relaxed">
              {result.winnerReason}
            </div>
            <p className="text-xs text-orange-300/80 font-bold">
              画面タップまたは自動（約3秒）でリザルト画面へ進みます
            </p>
            <button
              onClick={handleDismissIntro}
              className="mt-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-red-500 hover:brightness-110 text-white rounded-2xl font-black text-xs font-pop flex items-center justify-center gap-1.5 mx-auto shadow-lg pop-btn"
            >
              <span>リザルトを確認する</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN RESULT VIEW (Always accessible & clear) */}
      <div className="space-y-4 relative z-10">
        {/* Victory Announcement Banner */}
        {isVillagerWin && (
          <div className="border-4 border-emerald-400 bg-gradient-to-b from-emerald-950 via-slate-950 to-indigo-950 rounded-3xl p-5 text-center shadow-2xl pop-card relative overflow-hidden">
            {hasWolfRevenge && (
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black text-emerald-400 font-pop">🐶 村人陣営</span>
                <button
                  onClick={handleReplayIntro}
                  className="flex items-center gap-1 text-[10px] text-emerald-300 bg-emerald-900/60 hover:bg-emerald-800 border border-emerald-500/40 px-2 py-1 rounded-xl font-pop transition"
                >
                  <Play className="w-3 h-3 text-emerald-400" />
                  <span>勝利演出を再開</span>
                </button>
              </div>
            )}
            <div className="text-4xl mb-1">🎉 🐶 🐾</div>
            <div className="text-xs font-black text-emerald-400 font-pop tracking-widest uppercase mb-1">
              ─ 平和な村の勝利 ─
            </div>
            <h2 className="text-2xl font-black text-emerald-300 font-pop tracking-tight">
              {result.winnerTitle}
            </h2>
            <p className="text-xs text-emerald-100/90 mt-2 leading-relaxed bg-black/40 p-2.5 rounded-2xl border border-emerald-500/30 font-bold">
              {result.winnerReason}
            </p>
          </div>
        )}

        {isWerewolfWin && (
          <div className="border-4 border-rose-600 bg-gradient-to-b from-rose-950 via-slate-950 to-red-950 rounded-3xl p-5 text-center shadow-[0_0_40px_rgba(225,29,72,0.4)] pop-card relative overflow-hidden">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-black text-rose-400 font-pop">🐺 人狼陣営</span>
              <button
                onClick={handleReplayIntro}
                className="flex items-center gap-1 text-[10px] text-rose-300 bg-rose-900/60 hover:bg-rose-800 border border-rose-500/40 px-2 py-1 rounded-xl font-pop transition"
              >
                <Play className="w-3 h-3 text-rose-400" />
                <span>デデーン演出を再開</span>
              </button>
            </div>
            <div className="text-3xl mb-1">🐺 🩸 🌕</div>
            <h2 className="text-2xl font-black text-rose-400 font-pop tracking-tight drop-shadow-[0_0_15px_rgba(244,63,94,0.6)]">
              {result.winnerTitle}
            </h2>
            <p className="text-xs text-rose-100/90 mt-2 leading-relaxed bg-black/60 p-2.5 rounded-2xl border border-rose-500/40 font-bold">
              {result.winnerReason}
            </p>
          </div>
        )}

        {isTannerWin && (
          <div className="border-4 border-purple-500 bg-gradient-to-b from-purple-950 via-slate-950 to-fuchsia-950 rounded-3xl p-5 text-center shadow-[0_0_35px_rgba(168,85,247,0.4)] pop-card relative overflow-hidden">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-black text-purple-300 font-pop">👻 吊人陣営</span>
              <button
                onClick={handleReplayIntro}
                className="flex items-center gap-1 text-[10px] text-purple-300 bg-purple-900/60 hover:bg-purple-800 border border-purple-500/40 px-2 py-1 rounded-xl font-pop transition"
              >
                <Play className="w-3 h-3 text-purple-400" />
                <span>奇妙な演出を再開</span>
              </button>
            </div>
            <div className="text-3xl mb-1">👻 🌀 🪢</div>
            <h2 className="text-2xl font-black text-purple-300 font-pop tracking-tight">
              {result.winnerTitle}
            </h2>
            <p className="text-xs text-purple-100/90 mt-2 leading-relaxed bg-black/50 p-2.5 rounded-2xl border border-purple-500/30 font-bold">
              {result.winnerReason}
            </p>
          </div>
        )}

        {isBomberWin && (
          <div className="border-4 border-orange-500 bg-gradient-to-b from-orange-950 via-slate-950 to-red-950 rounded-3xl p-5 text-center shadow-[0_0_40px_rgba(249,115,22,0.45)] pop-card relative overflow-hidden">
            <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-black text-orange-300 font-pop">💣 ボマー陣営</span>
                {coWinnerTeams.map((team) => (
                  <span
                    key={team}
                    className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${TEAM_COLORS[team].badgeClass}`}
                  >
                    ＋{TEAM_COLORS[team].name}
                  </span>
                ))}
              </div>
              <button
                onClick={handleReplayIntro}
                className="flex items-center gap-1 text-[10px] text-orange-300 bg-orange-900/60 hover:bg-orange-800 border border-orange-500/40 px-2 py-1 rounded-xl font-pop transition"
              >
                <Play className="w-3 h-3 text-orange-400" />
                <span>爆発演出を再開</span>
              </button>
            </div>
            <div className="text-3xl mb-1">💥 💣 🔥</div>
            <h2 className="text-2xl font-black text-orange-300 font-pop tracking-tight drop-shadow-[0_0_15px_rgba(249,115,22,0.7)]">
              {result.winnerTitle}
            </h2>
            <p className="text-xs text-orange-100/90 mt-2 leading-relaxed bg-black/55 p-2.5 rounded-2xl border border-orange-500/40 font-bold">
              {result.winnerReason}
            </p>
          </div>
        )}

        {/* Players Roles & Votes */}
        <div className="bg-slate-900/95 border-2 border-amber-500/30 rounded-3xl p-4 shadow-xl space-y-3 pop-card">
          <div className="flex items-center justify-between text-xs font-black text-amber-200 font-pop">
            <span className="flex items-center gap-1.5">
              <span>🐾 ワンコたちの最終役職と投票先</span>
            </span>
            <span className="text-[10px] text-amber-300 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
              全開示
            </span>
          </div>

          <div className="space-y-2.5">
            {result.allPlayers.map((player) => {
              const initRole = ROLES[player.initialRole];
              const finalRole = ROLES[player.finalRole];
              const isSwapped = player.initialRole !== player.finalRole;
              const hasWerewolvesInPlayers = result.allPlayers.some(
                (p) => p.finalRole === 'werewolf' || p.finalRole === 'great_werewolf'
              );
              const isMadmanAsVillager = player.finalRole === 'madman' && !hasWerewolvesInPlayers;

              return (
                <div
                  key={player.id}
                  className={`p-3 rounded-2xl border-2 text-xs transition ${
                    player.isExecuted
                      ? 'bg-rose-950/40 border-rose-500 shadow-md'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-white text-sm font-pop">
                        {player.name}
                      </span>
                      {player.isExecuted && (
                        <span className="px-2 py-0.5 bg-red-600 text-white rounded-full text-[10px] font-black font-pop shadow-sm animate-pulse">
                          🔥 処刑
                        </span>
                      )}
                      {player.receivedBread && (
                        <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-bold flex items-center gap-0.5 shadow-sm">
                          <span>🍞</span>
                          <span>パン受取</span>
                        </span>
                      )}
                      {player.bakerRecipientName && (
                        <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-[10px] font-bold flex items-center gap-0.5 shadow-sm">
                          <span>🍞</span>
                          <span>【{player.bakerRecipientName}】へお届け</span>
                        </span>
                      )}
                      {player.receivedBomb && (
                        <span className="px-2 py-0.5 bg-orange-500/20 text-orange-300 border border-orange-500/50 rounded-full text-[10px] font-bold flex items-center gap-0.5 shadow-sm">
                          <span>💣</span>
                          <span>爆弾対象</span>
                        </span>
                      )}
                      {player.bomberTargetName && (
                        <span className="px-2 py-0.5 bg-red-500/20 text-orange-200 border border-orange-500/50 rounded-full text-[10px] font-bold flex items-center gap-0.5 shadow-sm">
                          <span>💣</span>
                          <span>【{player.bomberTargetName}】へ爆弾設置</span>
                        </span>
                      )}
                    </div>

                    {/* Voted Target */}
                    <div className="flex items-center gap-1 text-[11px] text-slate-300 bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-700 font-bold">
                      <Vote className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        投票先: <strong className="text-amber-200">{player.votedFor}</strong>
                        {player.finalRole === 'mayor' && (
                          <span className="ml-1 text-[9px] text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded-full border border-emerald-500/40">
                            2票分
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Role Transition with Dog Cards */}
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-800/80 flex-wrap">
                    <div className="flex items-center gap-2">
                      <img
                        src={ROLE_IMAGES[player.initialRole]}
                        alt={initRole.name}
                        className="w-10 h-14 rounded-lg object-cover border-2 border-amber-400 shadow-sm"
                      />
                      <div>
                        <div className="text-[9px] text-slate-400 font-bold">初期役職</div>
                        <div className="text-xs font-black text-white font-pop">{initRole.name}</div>
                        <span className={`inline-block text-[9px] px-1.5 py-0.2 rounded-full border font-bold mt-0.5 ${TEAM_COLORS[initRole.team].badgeClass}`}>
                          {TEAM_COLORS[initRole.team].name}
                        </span>
                      </div>
                    </div>

                    {isSwapped ? (
                      <>
                        <span className="text-amber-400 font-black text-sm">➔</span>
                        <div className="flex items-center gap-2">
                          <img
                            src={ROLE_IMAGES[player.finalRole]}
                            alt={finalRole.name}
                            className="w-10 h-14 rounded-lg object-cover border-2 border-amber-400 shadow-sm animate-pulse"
                          />
                          <div>
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="text-[9px] text-amber-400 font-bold">最終役職</span>
                              {player.graveRobberSuccess ? (
                                <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1 rounded font-bold border border-emerald-500/30">
                                  墓地交換
                                </span>
                              ) : player.twinsCopiedRole ? (
                                <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1 rounded font-bold border border-emerald-500/30">
                                  双子コピー
                                </span>
                              ) : (
                                <span className="text-[8px] bg-amber-500/20 text-amber-300 px-1 rounded font-bold border border-amber-500/30">
                                  怪盗交換
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-black text-amber-300 font-pop">
                              {finalRole.name}
                            </div>
                            <span className={`inline-block text-[9px] px-1.5 py-0.2 rounded-full border font-bold mt-0.5 ${TEAM_COLORS[finalRole.team].badgeClass}`}>
                              {TEAM_COLORS[finalRole.team].name}
                            </span>
                          </div>
                        </div>
                      </>
                    ) : player.graveRobberSuccess === false && player.graveRobberTargetRole ? (
                      <div className="text-[10px] text-rose-300 bg-rose-950/40 px-2.5 py-1 rounded-xl border border-rose-500/30 font-bold">
                        🪦 墓地交換失敗（対象: {ROLES[player.graveRobberTargetRole].name}）
                      </div>
                    ) : player.twinsCopiedRole && player.twinsTargetName ? (
                      <div className="text-[10px] text-emerald-300 bg-emerald-950/40 px-2.5 py-1 rounded-xl border border-emerald-500/30 font-bold">
                        👯 【{player.twinsTargetName}】（{ROLES[player.twinsCopiedRole].name}）をコピー
                      </div>
                    ) : null}

                    {isMadmanAsVillager && (
                      <div className="text-[10px] text-emerald-300 bg-emerald-950/50 px-2.5 py-1 rounded-xl border border-emerald-500/40 font-bold">
                        🕊️ 人狼不在のため村人陣営扱い
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Graveyard Cards (墓地の2枚) with Dog Illustrations */}
        <div className="bg-slate-900/95 border-2 border-amber-500/30 rounded-3xl p-4 shadow-xl space-y-2 pop-card">
          <div className="text-xs font-black text-amber-200 font-pop flex items-center gap-1.5">
            <span>🪦 墓地に残っていた2枚のカード 🐾</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {result.graveyard.map((roleId, idx) => {
              const role = ROLES[roleId];
              return (
                <div
                  key={idx}
                  className={`p-2 rounded-2xl border-2 ${role.borderClass} bg-slate-950 flex items-center gap-2.5 shadow-md`}
                >
                  <img
                    src={ROLE_IMAGES[roleId]}
                    alt={role.name}
                    className="w-12 h-16 rounded-xl object-cover border-2 border-amber-400 flex-shrink-0"
                  />
                  <div>
                    <div className="font-black text-xs text-white font-pop">{role.name}</div>
                    <span className={`inline-block text-[9px] px-1.5 py-0.2 rounded-full border font-bold mt-0.5 ${TEAM_COLORS[role.team].badgeClass}`}>
                      {TEAM_COLORS[role.team].name}
                    </span>
                    <div className="text-[9px] text-amber-300 font-mono">{role.nameEn}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Thief Swaps History (if any) */}
        {result.thiefSwaps && result.thiefSwaps.length > 0 && (
          <div className="bg-slate-950 p-3 rounded-2xl border border-amber-500/30 text-xs space-y-1">
            <div className="font-black text-amber-400 font-pop flex items-center gap-1">
              <span>🎭 怪盗の交換記録 🐾</span>
            </div>
            {result.thiefSwaps.map((swap, idx) => (
              <div key={idx} className="text-slate-200 text-[11px] font-bold">
                怪盗【{swap.thiefName}】は【{swap.targetName}】の役職（{ROLES[swap.stolenRole].name}）と交換しました。
              </div>
            ))}
          </div>
        )}

        {/* Grave Robber History (if any) */}
        {result.graveRobberActions && result.graveRobberActions.length > 0 && (
          <div className="bg-slate-900/95 border-2 border-emerald-500/40 rounded-3xl p-4 shadow-xl space-y-2 pop-card">
            <div className="font-black text-emerald-300 font-pop flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-base">🪦</span>
                <span>墓荒らしの略奪記録 🐾</span>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 font-bold">
                成功率75%
              </span>
            </div>
            <div className="space-y-1.5">
              {result.graveRobberActions.map((gr, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2.5 rounded-2xl border border-emerald-500/20 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2 shadow-sm"
                >
                  <div className="flex items-center gap-1.5 font-bold text-[11px]">
                    <span className="text-emerald-400">🪦 墓荒らし【{gr.playerName}】</span>
                    <span className="text-slate-400">➔</span>
                    <span className="text-amber-200">
                      {gr.graveyardIndex === 0 ? '墓地①' : '墓地②'}（{ROLES[gr.targetRole].name}）
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold ${
                      gr.success
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {gr.success ? '✨ 交換成功！' : '💨 交換失敗'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Twins Copies History (if any) */}
        {result.twinsCopies && result.twinsCopies.length > 0 && (
          <div className="bg-slate-900/95 border-2 border-emerald-500/40 rounded-3xl p-4 shadow-xl space-y-2 pop-card">
            <div className="font-black text-emerald-300 font-pop flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-base">👯</span>
                <span>双子のコピー記録 🐾</span>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 font-bold">
                朝の瞬間コピー
              </span>
            </div>
            <div className="space-y-1.5">
              {result.twinsCopies.map((copy, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2.5 rounded-2xl border border-emerald-500/20 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2 shadow-sm"
                >
                  <div className="flex items-center gap-1.5 font-bold text-[11px]">
                    <span className="text-emerald-400">👯 双子【{copy.twinsName}】</span>
                    <span className="text-slate-400">➔</span>
                    <span className="text-amber-200">
                      【{copy.targetName}】（{ROLES[copy.copiedRole].name}）
                    </span>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full border font-bold bg-emerald-500/20 text-emerald-300 border-emerald-500/40">
                    コピー完了
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Baker Deliveries History (if any) */}
        {result.bakerDeliveries && result.bakerDeliveries.length > 0 && (
          <div className="bg-slate-900/95 border-2 border-emerald-500/40 rounded-3xl p-4 shadow-xl space-y-2 pop-card">
            <div className="font-black text-emerald-300 font-pop flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-base">🍞</span>
                <span>パン屋のお届け記録 🐾</span>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 font-bold">
                夜のアクション
              </span>
            </div>
            <div className="space-y-1.5">
              {result.bakerDeliveries.map((delivery, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2.5 rounded-2xl border border-emerald-500/20 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2 shadow-sm"
                >
                  <div className="flex items-center gap-2 font-bold text-[11px]">
                    <span className="text-emerald-400">🍞 パン屋【{delivery.bakerName}】</span>
                    <span className="text-slate-400">➔</span>
                    <span className="text-amber-300">【{delivery.recipientName}】</span>
                  </div>
                  <span className="text-[10px] text-emerald-200 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-500/40 font-bold">
                    焼きたてパンをお届け！
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* If Baker was in graveyard */}
        {result.graveyard.includes('baker') && (!result.bakerDeliveries || result.bakerDeliveries.length === 0) && (
          <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs">
            <div className="font-bold text-slate-400 flex items-center gap-1.5 text-[11px]">
              <span>🍞</span>
              <span>パン屋は墓地にいたため、パンは誰にも届きませんでした。</span>
            </div>
          </div>
        )}

        {/* Bomber Targets History (if any) */}
        {result.bomberTargets && result.bomberTargets.length > 0 && (
          <div className="bg-slate-900/95 border-2 border-orange-500/40 rounded-3xl p-4 shadow-xl space-y-2 pop-card">
            <div className="font-black text-orange-300 font-pop flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-base">💣</span>
                <span>ボマーの爆弾設置記録 🐾</span>
              </div>
              <span className="text-[10px] bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded-full border border-orange-500/30 font-bold">
                夜のアクション
              </span>
            </div>
            <div className="space-y-1.5">
              {result.bomberTargets.map((bomb, idx) => {
                const targetPlayer = result.allPlayers.find((p) => p.id === bomb.targetId);
                const targetWasExecuted = !!targetPlayer?.isExecuted;
                return (
                  <div
                    key={idx}
                    className="bg-slate-950 p-2.5 rounded-2xl border border-orange-500/25 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2 shadow-sm"
                  >
                    <div className="flex items-center gap-2 font-bold text-[11px]">
                      <span className="text-orange-400">💣 ボマー【{bomb.bomberName}】</span>
                      <span className="text-slate-400">➔</span>
                      <span className="text-amber-200">
                        {bomb.bomberId === bomb.targetId
                          ? '【自身】に設置'
                          : `【${bomb.targetName}】に設置`}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold ${
                        targetWasExecuted
                          ? 'bg-orange-500/20 text-orange-200 border-orange-400/50'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {targetWasExecuted ? '💥 処刑成功！' : '処刑されず'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* If Bomber was in graveyard */}
        {result.graveyard.includes('bomber') && (!result.bomberTargets || result.bomberTargets.length === 0) && (
          <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs">
            <div className="font-bold text-slate-400 flex items-center gap-1.5 text-[11px]">
              <span>💣</span>
              <span>ボマーは墓地にいたため、爆弾は仕掛けられませんでした。</span>
            </div>
          </div>
        )}

        {/* Werewolf Revenge History (if triggered by Red Riding Hood rule) */}
        {result.werewolfRevenge && (
          <div className="bg-slate-900/95 border-2 border-rose-500/40 rounded-3xl p-4 shadow-xl space-y-2 pop-card">
            <div className="font-black text-rose-300 font-pop flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-base">🐺</span>
                <span>人狼の道連れ記録（赤ずきん判定） 🐾</span>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                  result.werewolfRevenge.targetRole === 'red_riding_hood'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {result.werewolfRevenge.targetRole === 'red_riding_hood' ? '赤ずきん的中！' : '回避成功'}
              </span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-2xl border border-rose-500/20 text-[11px] text-slate-200 font-bold">
              処刑された{ROLES[result.werewolfRevenge.wolfRole]?.name || '人狼'}【{result.werewolfRevenge.wolfName}】が【{result.werewolfRevenge.targetName}】（{ROLES[result.werewolfRevenge.targetRole]?.name}）を道連れにしました。
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons at Bottom */}
      <div className="pt-4 space-y-2.5">
        {/* Memo Button for Post-Game Review (感想戦) */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setIsMemoOpen(true);
          }}
          className="w-full py-3.5 px-5 bg-gradient-to-r from-amber-500/20 via-slate-900 to-indigo-500/20 hover:from-amber-500/30 hover:to-indigo-500/30 border-2 border-amber-400/50 rounded-2xl font-black text-sm text-amber-200 shadow-lg flex items-center justify-between transition active:scale-[0.98] group"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-xl p-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 group-hover:scale-110 transition">
              📃
            </span>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span>会議メモを見る</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 font-bold border border-indigo-400/40">
                  感想戦用
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-normal">
                会議中のメモや推理の答え合わせができます
              </p>
            </div>
          </div>
          <div className="text-xs font-bold text-amber-400 bg-amber-400/10 px-3 py-1.5 rounded-xl border border-amber-400/30 group-hover:bg-amber-400 group-hover:text-slate-950 transition">
            開く →
          </div>
        </button>

        {/* New Game Button at Bottom */}
        <button
          onClick={() => {
            sound.playPuppyBark();
            onNewGame();
          }}
          className="w-full py-4 px-6 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:brightness-110 active:scale-[0.98] text-slate-950 rounded-2xl font-black text-base shadow-xl flex items-center justify-center gap-2 transition font-pop pop-btn"
        >
          <RotateCcw className="w-5 h-5 text-slate-950" />
          <span>もう一度あそぶ（参加わんこ一覧に戻る） 🐾</span>
        </button>
      </div>

      {/* Discussion Memo Modal */}
      <DiscussionMemoModal
        isOpen={isMemoOpen}
        onClose={() => setIsMemoOpen(false)}
        gameState={gameState}
        onUpdateSharedMemo={onUpdateSharedMemo}
      />
    </div>
  );
};
