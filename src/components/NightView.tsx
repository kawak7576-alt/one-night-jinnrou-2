import React, { useState } from 'react';
import { Moon, Eye, Shuffle, Check, Users, Sparkles, AlertCircle } from 'lucide-react';
import { ClientGameState, ROLES, RoleId } from '../types/game';
import { sound } from '../utils/audio';
import { ROLE_IMAGES } from '../assets/roleImages';

interface NightViewProps {
  gameState: ClientGameState;
  onSubmitAction: (params: {
    seerChoice?: { targetPlayerId?: string; checkGraveyard?: boolean };
    thiefChoice?: { targetPlayerId: string };
    graveRobberChoice?: { graveyardIndex: 0 | 1 };
    twinsChoice?: { targetPlayerId: string };
    isReady?: boolean;
  }) => void;
}

export const NightView: React.FC<NightViewProps> = ({ gameState, onSubmitAction }) => {
  const [isCardRevealed, setIsCardRevealed] = useState(false);
  const [seerTargetId, setSeerTargetId] = useState<string | null>(null);
  const [thiefTargetId, setThiefTargetId] = useState<string | null>(null);
  const [twinsTargetId, setTwinsTargetId] = useState<string | null>(null);
  const [seerActionTaken, setSeerActionTaken] = useState<'player' | 'graveyard' | null>(null);
  const [isBreadConfirmed, setIsBreadConfirmed] = useState(false);
  const [isBombConfirmed, setIsBombConfirmed] = useState(false);

  const myRole = gameState.myInitialRole ? ROLES[gameState.myInitialRole] : null;
  const otherPlayers = gameState.players.filter((p) => p.id !== gameState.myPlayerId);
  const readyCount = gameState.players.filter((p) => p.isReady).length;
  const totalPlayers = gameState.players.length;
  const isSubmitted = gameState.hasSubmittedNightAction;

  const handleRevealCard = () => {
    if (!isCardRevealed) {
      sound.playCardFlip();
      setIsCardRevealed(true);
    }
  };

  const handleSeerPickPlayer = (targetId: string) => {
    sound.playClick();
    setSeerTargetId(targetId);
    setSeerActionTaken('player');
    onSubmitAction({
      seerChoice: { targetPlayerId: targetId },
      isReady: false,
    });
  };

  const handleSeerPickGraveyard = () => {
    sound.playClick();
    setSeerActionTaken('graveyard');
    onSubmitAction({
      seerChoice: { checkGraveyard: true },
      isReady: false,
    });
  };

  const handleThiefSelectPlayer = (targetId: string) => {
    sound.playClick();
    setThiefTargetId(targetId);
    onSubmitAction({
      thiefChoice: { targetPlayerId: targetId },
      isReady: false,
    });
  };

  const handleGraveRobberPick = (graveyardIndex: 0 | 1) => {
    if (gameState.myGraveRobberResult) return;
    sound.playCardFlip();
    onSubmitAction({
      graveRobberChoice: { graveyardIndex },
      isReady: false,
    });
  };

  const handleTwinsSelectPlayer = (targetId: string) => {
    sound.playClick();
    setTwinsTargetId(targetId);
    onSubmitAction({
      twinsChoice: { targetPlayerId: targetId },
      isReady: false,
    });
  };

  const handleFinishNight = () => {
    sound.playPuppyBark();
    onSubmitAction({ isReady: true });
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full px-4 py-4 animate-fade-in relative">
      {/* Background ambient stars / moon */}
      <div className="absolute top-2 right-4 text-slate-700/30 text-6xl pointer-events-none select-none">
        🌙
      </div>

      <div className="space-y-4">
        {/* Top Phase Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-1 shadow-sm">
            <Moon className="w-3.5 h-3.5 text-indigo-400" />
            <span>夜のフェーズ</span>
          </div>
          <p className="text-xs text-slate-400">
            あなたの役職を確認し、能力を使用してください
          </p>
        </div>

        {/* The Role Card (Tap to flip/reveal) */}
        <div className="flex justify-center">
          <div
            onClick={handleRevealCard}
            className={`w-full max-w-[280px] h-[360px] rounded-2xl cursor-pointer perspective-1000 transition-transform duration-500 active:scale-95 shadow-2xl relative ${
              !isCardRevealed ? 'border-2 border-indigo-500/40 bg-gradient-to-b from-slate-900 to-indigo-950' : ''
            }`}
          >
            {!isCardRevealed ? (
              // Card Back (Mystery)
              <div className="w-full h-full rounded-3xl flex flex-col items-center justify-center p-6 text-center border-4 border-amber-400/40 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950 pop-card">
                <div className="w-20 h-20 rounded-2xl border-2 border-amber-400/40 flex items-center justify-center text-4xl mb-3 shadow-lg shadow-indigo-950 bg-slate-900/80 animate-pulse">
                  🐾
                </div>
                <div className="font-pop font-black text-lg text-amber-200 mb-1">
                  わんナイト人狼
                </div>
                <div className="text-xs text-slate-950 bg-amber-400 px-3.5 py-1.5 rounded-full font-black font-pop animate-bounce shadow-md">
                  タップして役職を確認 🐾
                </div>
                <p className="text-[10px] text-amber-200/60 mt-4 font-bold">
                  ※画面を他プレイヤーに見られないようご注意ください
                </p>
              </div>
            ) : myRole ? (
              // Card Front (Revealed with Dog Illustration)
              <div
                className={`w-full h-full rounded-3xl p-3.5 flex flex-col justify-between border-4 ${myRole.borderClass} bg-slate-950 pop-card shadow-2xl animate-flip-in relative overflow-hidden`}
              >
                {/* Dog Card Illustration Image */}
                <div className="relative rounded-2xl overflow-hidden border-2 border-amber-400/40 shadow-inner flex-1 mb-2 bg-slate-900">
                  <img
                    src={ROLE_IMAGES[myRole.id]}
                    alt={myRole.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full border-2 font-black ${myRole.badgeClass} shadow-md backdrop-blur-sm bg-slate-950/80`}
                    >
                      {myRole.teamName}
                    </span>
                  </div>
                  <div className="absolute top-2 right-2 text-xs bg-slate-950/80 px-2 py-0.5 rounded-full text-amber-300 font-mono font-bold border border-amber-500/30">
                    {myRole.nameEn}
                  </div>
                </div>

                {/* Card Title & Info */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xl font-black text-white font-pop tracking-tight">
                      {myRole.name}
                    </span>
                    <span className="text-xs text-amber-300 font-bold">🐾</span>
                  </div>

                  <div className="text-[11px] bg-slate-900/90 p-2 rounded-xl text-amber-200/90 border border-amber-500/30 text-center font-bold">
                    {myRole.nightInstruction}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Role Specific Actions Panel */}
        {isCardRevealed && myRole && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3 animate-fade-in">
            {/* Seer (占い師) */}
            {myRole.id === 'seer' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  <span>どちらか1つを選択して占ってください:</span>
                </div>

                {!seerActionTaken ? (
                  <div className="space-y-2">
                    <div className="text-[11px] text-slate-400">▼ 他のプレイヤー1人を占う</div>
                    <div className="grid grid-cols-2 gap-2">
                      {otherPlayers.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => handleSeerPickPlayer(p.id)}
                          className="p-2.5 bg-slate-800 hover:bg-indigo-950/60 active:scale-95 border border-slate-700 hover:border-indigo-500/50 rounded-xl text-xs font-bold text-white transition text-center"
                        >
                          👤 {p.name}
                        </button>
                      ))}
                    </div>

                    <div className="text-[11px] text-slate-400 pt-1">▼ または墓地を占う</div>
                    <button
                      onClick={handleSeerPickGraveyard}
                      className="w-full p-2.5 bg-slate-800 hover:bg-indigo-950/60 active:scale-95 border border-slate-700 hover:border-indigo-500/50 rounded-xl text-xs font-bold text-indigo-300 transition flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      <span>墓地にある残り2枚を確認する</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-indigo-500/30 text-center space-y-2">
                    <div className="text-xs font-black text-indigo-400 font-pop">✨ 占い結果 🐾</div>
                    {gameState.myNightTargetResult ? (
                      <div className="text-sm text-white">
                        【{gameState.myNightTargetResult.targetName}】の初期役職は...
                        <div className="flex items-center justify-center gap-2 mt-2 p-2 bg-slate-900 rounded-xl border border-indigo-500/40">
                          <img
                            src={ROLE_IMAGES[gameState.myNightTargetResult.role]}
                            alt="占った役職"
                            className="w-12 h-16 rounded-lg object-cover border border-amber-400"
                          />
                          <div className="text-left">
                            <div className="text-base font-black text-amber-300 font-pop">
                              {ROLES[gameState.myNightTargetResult.role].name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {ROLES[gameState.myNightTargetResult.role].teamName}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : gameState.myKnownGraveyard ? (
                      <div>
                        <div className="text-xs text-slate-300 font-bold mb-1.5">墓地にあった2枚:</div>
                        <div className="flex justify-center gap-2">
                          {gameState.myKnownGraveyard.map((rid, idx) => (
                            <div
                              key={idx}
                              className="p-1.5 bg-slate-900 rounded-xl text-xs font-bold text-white border border-indigo-500/30 flex items-center gap-2"
                            >
                              <img
                                src={ROLE_IMAGES[rid]}
                                alt={ROLES[rid].name}
                                className="w-10 h-14 rounded-lg object-cover border border-amber-400"
                              />
                              <div className="text-left pr-2">
                                <div className="text-xs font-black font-pop">{ROLES[rid].name}</div>
                                <div className="text-[9px] text-slate-400">{ROLES[rid].teamName}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">透視中...</div>
                    )}
                    {/* Confirmation Button for Seer */}
                    <button
                      onClick={handleFinishNight}
                      disabled={isSubmitted}
                      className={`w-full mt-3 py-3 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] font-pop ${
                        isSubmitted
                          ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 shadow-emerald-950/40 pop-btn animate-pulse'
                      }`}
                    >
                      <Check className="w-4 h-4 text-slate-950" />
                      <span>
                        {isSubmitted
                          ? '夜の行動を終えました（待機中...）'
                          : '占い結果を確認した（夜を終える） 🐾'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Thief (怪盗) */}
            {myRole.id === 'thief' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Shuffle className="w-4 h-4" />
                  <span>役職を交換するプレイヤーを1人選んでください:</span>
                </div>

                {!gameState.myNightTargetResult ? (
                  <div className="grid grid-cols-2 gap-2">
                    {otherPlayers.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => handleThiefSelectPlayer(p.id)}
                        className={`p-2.5 rounded-xl text-xs font-bold transition text-center border ${
                          thiefTargetId === p.id
                            ? 'bg-amber-600 border-amber-400 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                        }`}
                      >
                        🎭 {p.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-amber-500/30 text-center space-y-2">
                    <div className="text-xs font-black text-amber-400 font-pop">
                      🎭 交換相手の役職を確認しました 🐾
                    </div>
                    <div className="text-sm text-white">
                      【{gameState.myNightTargetResult.targetName}】さんの役職は...
                      <div className="flex items-center justify-center gap-2 mt-2 p-2 bg-slate-900 rounded-xl border border-amber-500/40">
                        <img
                          src={ROLE_IMAGES[gameState.myNightTargetResult.role]}
                          alt="奪った役職"
                          className="w-12 h-16 rounded-lg object-cover border border-amber-400"
                        />
                        <div className="text-left">
                          <div className="text-base font-black text-amber-300 font-pop">
                            {ROLES[gameState.myNightTargetResult.role].name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {ROLES[gameState.myNightTargetResult.role].teamName}
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-amber-200/70 pt-1 font-bold">
                      朝になる瞬間に役職が入れ替わり、あなたはその役職の陣営になります。相手は交換されたことを知りません。
                    </p>

                    {/* Confirmation Button for Thief */}
                    <button
                      onClick={handleFinishNight}
                      disabled={isSubmitted}
                      className={`w-full mt-3 py-3 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] font-pop ${
                        isSubmitted
                          ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                          : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 shadow-amber-950/40 pop-btn animate-pulse'
                      }`}
                    >
                      <Check className="w-4 h-4 text-slate-950" />
                      <span>
                        {isSubmitted
                          ? '夜の行動を終えました（待機中...）'
                          : '交換結果を確認した（夜を終える） 🐾'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Twins (双子) */}
            {myRole.id === 'twins' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <span>👯</span>
                  <span>役職をコピーする他のプレイヤーを1人選んでください:</span>
                </div>

                {!gameState.myNightTargetResult ? (
                  <div className="grid grid-cols-2 gap-2">
                    {otherPlayers.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => handleTwinsSelectPlayer(p.id)}
                        className={`p-2.5 rounded-xl text-xs font-bold transition text-center border ${
                          twinsTargetId === p.id
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-slate-800 hover:bg-emerald-950/60 border-slate-700 hover:border-emerald-500/50 text-slate-200'
                        }`}
                      >
                        👯 {p.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bg-slate-950 p-3 rounded-2xl border border-emerald-500/40 text-center space-y-2">
                    <div className="text-xs font-black text-emerald-400 font-pop">
                      👯 コピーする役職を確認しました 🐾
                    </div>
                    <div className="text-sm text-white">
                      【{gameState.myNightTargetResult.targetName}】さんの役職は...
                      <div className="flex items-center justify-center gap-2 mt-2 p-2 bg-slate-900 rounded-xl border border-emerald-500/40">
                        <img
                          src={ROLE_IMAGES[gameState.myNightTargetResult.role]}
                          alt="コピーする役職"
                          className="w-12 h-16 rounded-lg object-cover border border-amber-400"
                        />
                        <div className="text-left">
                          <div className="text-base font-black text-amber-300 font-pop">
                            {ROLES[gameState.myNightTargetResult.role].name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {ROLES[gameState.myNightTargetResult.role].teamName}
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-emerald-200/80 pt-1 font-bold leading-relaxed">
                      朝になる瞬間にこの役職がコピーされます。コピー先の夜の能力は使用できず、勝利条件はコピー先の役職を参照します。相手はコピーされたことを知りません。
                    </p>

                    <button
                      onClick={handleFinishNight}
                      disabled={isSubmitted}
                      className={`w-full mt-3 py-3 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] font-pop ${
                        isSubmitted
                          ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 shadow-emerald-950/40 pop-btn animate-pulse'
                      }`}
                    >
                      <Check className="w-4 h-4 text-slate-950" />
                      <span>
                        {isSubmitted
                          ? '夜の行動を終えました（待機中...）'
                          : 'コピー対象を確認した（夜を終える） 🐾'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Werewolf (人狼) */}
            {myRole.id === 'werewolf' && (
              <div className="bg-slate-950 p-3 rounded-xl border border-rose-600/30 space-y-2 text-center">
                <div className="text-xs font-bold text-rose-400 flex items-center justify-center gap-1.5">
                  <span>🐺 人狼の仲間確認</span>
                </div>
                {gameState.myKnownTeammates && gameState.myKnownTeammates.length > 0 ? (
                  <div>
                    <p className="text-xs text-slate-300 mb-1.5">あなたの仲間:</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {gameState.myKnownTeammates.map((mate) => (
                        <span
                          key={mate.id}
                          className="px-3 py-1 bg-rose-950/80 border border-rose-500/40 text-rose-300 rounded-lg text-xs font-bold"
                        >
                          🐺 {mate.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-amber-400 bg-amber-950/30 p-2 rounded-lg border border-amber-500/20">
                    仲間の人狼はいません（あなたは単独の人狼です）。墓地に人狼がいる可能性があります。
                  </div>
                )}
              </div>
            )}

            {/* Great Werewolf (大狼) */}
            {myRole.id === 'great_werewolf' && (
              <div className="bg-slate-950 p-3 rounded-xl border border-red-600/40 space-y-2.5 text-center">
                <div className="text-xs font-bold text-red-400 flex items-center justify-center gap-1.5">
                  <span>🩸 大狼の能力発動</span>
                </div>
                {/* Teammates */}
                <div>
                  <p className="text-[11px] text-slate-400 mb-1">仲間の人狼:</p>
                  {gameState.myKnownTeammates && gameState.myKnownTeammates.length > 0 ? (
                    <div className="flex flex-wrap justify-center gap-2">
                      {gameState.myKnownTeammates.map((mate) => (
                        <span
                          key={mate.id}
                          className="px-2.5 py-1 bg-rose-950/80 border border-rose-500/40 text-rose-300 rounded-lg text-xs font-bold"
                        >
                          🐺 {mate.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">（単独の大狼です）</span>
                  )}
                </div>

                {/* Graveyard cards */}
                <div className="pt-2 border-t border-slate-800">
                  <p className="text-[11px] text-amber-300 font-bold mb-1.5">墓地にある2枚のカード 🐾:</p>
                  <div className="flex justify-center gap-2">
                    {gameState.myKnownGraveyard ? (
                      gameState.myKnownGraveyard.map((rid, idx) => (
                        <div
                          key={idx}
                          className="p-1.5 bg-slate-900 rounded-xl text-xs font-bold text-red-300 border border-red-500/30 flex items-center gap-2"
                        >
                          <img
                            src={ROLE_IMAGES[rid]}
                            alt={ROLES[rid].name}
                            className="w-10 h-14 rounded-lg object-cover border border-amber-400"
                          />
                          <div className="text-left pr-2">
                            <div className="text-xs font-black font-pop">{ROLES[rid].name}</div>
                            <div className="text-[9px] text-slate-400">{ROLES[rid].teamName}</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">取得中...</span>
                    )}
                  </div>

                  {/* Confirmation Button for Great Werewolf */}
                  <button
                    onClick={handleFinishNight}
                    disabled={isSubmitted}
                    className={`w-full mt-2.5 py-2.5 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-md transition active:scale-[0.98] font-pop ${
                      isSubmitted
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                        : 'bg-gradient-to-r from-rose-500 to-red-500 hover:brightness-110 text-slate-950 shadow-rose-950/40 pop-btn'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 text-slate-950" />
                    <span>
                      {isSubmitted ? '夜の行動を終えました（待機中...）' : '墓地を確認した（夜を終える） 🐾'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Hunter (狩人) */}
            {myRole.id === 'hunter' && (
              <div className="bg-slate-950 p-3 rounded-xl border border-cyan-500/30 text-center space-y-1 text-xs">
                <div className="font-bold text-cyan-400">🏹 狩人の心得</div>
                <p className="text-slate-300 text-[11px]">
                  夜のアクションはありません。昼の投票で処刑された場合、誰か1人を道連れにして射殺できます！
                </p>
              </div>
            )}

            {/* Tanner (吊人) */}
            {myRole.id === 'tanner' && (
              <div className="bg-slate-950 p-3 rounded-xl border border-purple-500/30 text-center space-y-1 text-xs">
                <div className="font-bold text-purple-400">👻 吊人（てるてる）の目的</div>
                <p className="text-slate-300 text-[11px]">
                  夜のアクションはありません。昼の議論で怪しまれ、処刑されることで単独勝利となります！
                </p>
              </div>
            )}

            {/* Villager (村人) */}
            {myRole.id === 'villager' && (
              <div className="bg-slate-950 p-3 rounded-xl border border-emerald-500/30 text-center space-y-1 text-xs">
                <div className="font-bold text-emerald-400">🧑‍🌾 村人の心得</div>
                <p className="text-slate-300 text-[11px]">
                  夜のアクションはありません。朝の議論で人狼の嘘を見破りましょう！
                </p>
              </div>
            )}

            {/* Madman (狂人) */}
            {myRole.id === 'madman' && (
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-rose-500/40 text-center space-y-2 text-xs">
                <div className="font-bold text-rose-400 flex items-center justify-center gap-1.5 text-sm font-pop">
                  <span>😈 狂人の心得</span>
                </div>
                <p className="text-slate-200 text-[11px] leading-relaxed">
                  夜のアクションはありません。誰が人狼かは分かりませんが、プレイヤーに人狼がいる場合は自分が処刑されてでも人狼を守りましょう！
                </p>
                <div className="text-[10px] text-amber-200/90 bg-rose-950/30 p-2 rounded-xl border border-rose-500/20 leading-relaxed">
                  ※ 占い師には「村人」と判定されます。<br />
                  ※ 人狼が1人もプレイヤーにいない場合は「村人陣営」になるため、平和村を目指して誰も処刑しないようにしましょう！
                </div>
              </div>
            )}

            {/* Baker (パン屋) */}
            {myRole.id === 'baker' && (
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-amber-500/40 text-center space-y-2 text-xs">
                <div className="font-bold text-amber-300 flex items-center justify-center gap-1.5 text-sm font-pop">
                  <span>🍞 パン屋の夜の行動</span>
                </div>
                <div className="bg-amber-950/40 p-3 rounded-xl border border-amber-500/30 text-amber-200 text-xs font-bold leading-relaxed">
                  ランダムな他プレイヤー1人へパンを届けました。静かに夜が明けるのを待ちましょう。
                </div>
                <p className="text-[10px] text-slate-400">
                  ※誰にパンを届けたかはシステムが自動で行うため自分でも分かりません。
                </p>
              </div>
            )}

            {/* Red Riding Hood (赤ずきん) */}
            {myRole.id === 'red_riding_hood' && (
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-emerald-500/40 text-center space-y-2.5 text-xs">
                <div className="font-bold text-emerald-300 flex items-center justify-center gap-1.5 text-sm font-pop">
                  <span>🧺 赤ずきんのこっそり確認</span>
                </div>
                {gameState.mySeenWerewolf ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-300">
                      あなたがこっそり確認した人狼陣営（1人）:
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-950/80 border-2 border-rose-500/50 text-rose-200 rounded-2xl text-sm font-black shadow-md font-pop">
                      <span>🐺</span>
                      <span>{gameState.mySeenWerewolf.name}</span>
                    </div>
                    <p className="text-[10px] text-amber-300/90 leading-relaxed bg-amber-950/30 p-2 rounded-xl border border-amber-500/20">
                      ※ 正体がバレて処刑された人狼に道連れにされると村人陣営の敗北になります。慎重に立ち回りましょう！
                    </p>
                  </div>
                ) : (
                  <div className="text-xs text-emerald-300 bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/30 font-bold">
                    プレイヤーの中に人狼・大狼はいませんでした（墓地にいる可能性があります）。
                  </div>
                )}
              </div>
            )}

            {/* Mayor (村長) */}
            {myRole.id === 'mayor' && (
              <div className="bg-slate-950 p-3 rounded-xl border border-emerald-500/30 text-center space-y-1 text-xs">
                <div className="font-bold text-emerald-400">🎩 村長の心得</div>
                <p className="text-slate-300 text-[11px]">
                  夜のアクションはありません。昼の投票では、あなたの一票が二票分の効力を発揮します！
                </p>
              </div>
            )}

            {/* Grave Robber (墓荒らし) */}
            {myRole.id === 'grave_robber' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-emerald-300 flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5">
                    <span>🪦</span>
                    <span>墓地①か墓地②を選んでめくってください</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black">
                    成功率 75%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {([0, 1] as const).map((idx) => {
                    const label = idx === 0 ? '墓地①' : '墓地②';
                    const grResult = gameState.myGraveRobberResult;
                    const isPicked = grResult?.graveyardIndex === idx;
                    const isOtherPicked = !!grResult && !isPicked;

                    if (isPicked && grResult) {
                      const revealedRole = ROLES[grResult.targetRole];
                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl p-2.5 border-2 flex flex-col items-center text-center animate-flip-in shadow-xl ${
                            grResult.success
                              ? 'bg-emerald-950/60 border-emerald-400'
                              : 'bg-rose-950/50 border-rose-400/80'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1.5">
                            <span className="text-[10px] font-black text-amber-300 font-pop">
                              {label}
                            </span>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${
                                grResult.success
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-rose-500 text-white'
                              }`}
                            >
                              {grResult.success ? '交換成功' : '交換失敗'}
                            </span>
                          </div>
                          <img
                            src={ROLE_IMAGES[grResult.targetRole]}
                            alt={revealedRole.name}
                            className="w-16 h-22 rounded-xl object-cover border-2 border-amber-400 shadow-md mb-1.5"
                          />
                          <div className="text-xs font-black text-white font-pop">
                            {revealedRole.name}
                          </div>
                          <div className="text-[9px] text-slate-300 font-bold">
                            {revealedRole.teamName}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!!grResult}
                        onClick={() => handleGraveRobberPick(idx)}
                        className={`rounded-2xl p-4 border-2 flex flex-col items-center justify-center text-center transition min-h-[164px] ${
                          isOtherPicked
                            ? 'bg-slate-950/40 border-slate-800 opacity-45 cursor-default'
                            : 'bg-gradient-to-b from-slate-900 to-indigo-950/80 hover:from-indigo-950 hover:to-slate-900 border-emerald-500/50 hover:border-amber-400 active:scale-95 shadow-lg cursor-pointer'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-2xl bg-slate-900/90 border border-amber-400/40 flex items-center justify-center text-2xl mb-2 shadow">
                          🪦
                        </div>
                        <div className="text-sm font-black text-amber-200 font-pop mb-1">
                          {label}
                        </div>
                        <div className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                          {isOtherPicked ? '未選択' : 'タップしてめくる'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {gameState.myGraveRobberResult && (
                  <div
                    className={`p-3 rounded-2xl border-2 text-center space-y-1.5 animate-fade-in ${
                      gameState.myGraveRobberResult.success
                        ? 'bg-emerald-950/60 border-emerald-400/80'
                        : 'bg-rose-950/50 border-rose-500/70'
                    }`}
                  >
                    {gameState.myGraveRobberResult.success ? (
                      <>
                        <div className="text-sm font-black text-emerald-300 font-pop">
                          ✨ 交換の成功！
                        </div>
                        <div className="text-xs text-white font-bold leading-relaxed">
                          {gameState.myGraveRobberResult.graveyardIndex === 0 ? '墓地①' : '墓地②'}の【
                          <span className="text-amber-300">
                            {ROLES[gameState.myGraveRobberResult.targetRole].name}
                          </span>
                          】と自分の役職を交換しました！
                        </div>
                        <p className="text-[10px] text-emerald-200/90 leading-relaxed">
                          あなたは「{ROLES[gameState.myGraveRobberResult.targetRole].name}（
                          {ROLES[gameState.myGraveRobberResult.targetRole].teamName}
                          ）」になり、勝利条件も交換先の役職を参照します。
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-black text-rose-300 font-pop">
                          💨 交換の失敗…
                        </div>
                        <div className="text-xs text-white font-bold leading-relaxed">
                          {gameState.myGraveRobberResult.graveyardIndex === 0 ? '墓地①' : '墓地②'}は【
                          <span className="text-amber-300">
                            {ROLES[gameState.myGraveRobberResult.targetRole].name}
                          </span>
                          】でしたが、略奪に失敗しました。
                        </div>
                        <p className="text-[10px] text-rose-200/90 leading-relaxed">
                          あなたは「墓荒らし（村人陣営）」のままです。村人陣営として勝利を目指しましょう！
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Bomber (ボマー) */}
            {myRole.id === 'bomber' && (
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-orange-500/40 text-center space-y-2.5 text-xs">
                <div className="font-bold text-orange-300 flex items-center justify-center gap-1.5 text-sm font-pop">
                  <span>💣 ボマーの爆弾設置</span>
                </div>
                {gameState.myBombTarget ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-300">
                      {gameState.myBombTarget.id === gameState.myPlayerId
                        ? '今夜はあなた自身に爆弾が仕掛けられました！'
                        : 'あなたが今夜爆弾を仕掛けたプレイヤー:'}
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-950/80 border-2 border-orange-500/60 text-orange-200 rounded-2xl text-sm font-black shadow-md font-pop">
                      <span>💣</span>
                      <span>
                        {gameState.myBombTarget.name}
                        {gameState.myBombTarget.id === gameState.myPlayerId ? '（あなた自身）' : ''}
                      </span>
                    </div>
                    <p className="text-[10px] text-orange-200/80 leading-relaxed bg-orange-950/30 p-2 rounded-xl border border-orange-500/20">
                      {gameState.myBombTarget.id === gameState.myPlayerId
                        ? '※ 自分に爆弾が仕掛けられたため、吊人のように自分が投票で処刑されればボマーの勝利です！'
                        : '※ このプレイヤーを投票で処刑できればボマー陣営の勝利！（対象は人狼・大狼・吊人・怪盗・墓荒らし以外から自分・狂人を含めてランダムに選ばれます）'}
                    </p>
                  </div>
                ) : (
                  <div className="text-xs text-orange-300 bg-orange-950/30 p-2.5 rounded-xl border border-orange-500/30 font-bold">
                    爆弾を仕掛けられる対象（人狼・大狼・吊人・怪盗・墓荒らし以外）がいませんでした。
                  </div>
                )}
              </div>
            )}

            {/* Bread Delivery Notification Section */}
            {gameState.hasReceivedBread && (
              <div className="bg-gradient-to-br from-amber-950/80 via-slate-950 to-amber-950/90 border-2 border-amber-400/70 rounded-2xl p-3.5 shadow-xl space-y-2.5 text-center animate-fade-in">
                <div className="flex items-center gap-2.5 text-left">
                  <span className="text-3xl p-1.5 bg-amber-500/20 rounded-2xl border border-amber-500/30">🍞</span>
                  <div>
                    <div className="text-xs font-black text-amber-300 font-pop flex items-center gap-1">
                      <span>パン屋からパンが届きました！</span>
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                    <div className="text-[11px] text-slate-200 leading-snug">
                      村のパン屋さんが、あなたに焼きたてのパンを届けてくれたようです。
                    </div>
                  </div>
                </div>

                {!isBreadConfirmed ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setIsBreadConfirmed(true);
                    }}
                    className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:brightness-110 active:scale-95 text-slate-950 font-black rounded-xl text-xs transition shadow-md font-pop flex items-center justify-center gap-1.5 pop-btn"
                  >
                    <span>🍞 パンを受け取って確認する</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 py-2 px-3 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold font-pop">
                    <Check className="w-4 h-4 text-amber-400" />
                    <span>焼きたてパンを受け取りました（確認済み）</span>
                  </div>
                )}
              </div>
            )}

            {/* Bomb Planted Notification Section (Stacked independently below Bread window) */}
            {gameState.hasReceivedBomb && (
              <div className="bg-gradient-to-br from-orange-950/90 via-slate-950 to-red-950/90 border-2 border-orange-500/80 rounded-2xl p-3.5 shadow-xl space-y-2.5 text-center animate-fade-in">
                <div className="flex items-center gap-2.5 text-left">
                  <span className="text-3xl p-1.5 bg-orange-500/20 rounded-2xl border border-orange-500/40">💣</span>
                  <div>
                    <div className="text-xs font-black text-orange-300 font-pop flex items-center gap-1">
                      <span>爆弾が仕掛けられました！</span>
                    </div>
                    <div className="text-[11px] text-slate-200 leading-snug">
                      {myRole.id === 'bomber' && gameState.myBombTarget?.id === gameState.myPlayerId
                        ? 'あなた自身に爆弾が仕掛けられました！吊人のように自分が処刑されるとボマーの勝利になります。'
                        : '何者か（ボマー）によって、あなたに爆弾が仕掛けられたようです…！自分が処刑されるとボマーの勝利になります。'}
                    </div>
                  </div>
                </div>

                {!isBombConfirmed ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setIsBombConfirmed(true);
                    }}
                    className="w-full py-2.5 px-3 bg-gradient-to-r from-orange-500 via-red-500 to-orange-500 hover:brightness-110 active:scale-95 text-white font-black rounded-xl text-xs transition shadow-md font-pop flex items-center justify-center gap-1.5 pop-btn"
                  >
                    <span>💣 爆弾を確認した</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 py-2 px-3 bg-orange-500/20 text-orange-300 border border-orange-500/40 rounded-xl text-xs font-bold font-pop">
                    <Check className="w-4 h-4 text-orange-400" />
                    <span>爆弾を確認しました（確認済み）</span>
                  </div>
                )}
              </div>
            )}

            {/* Confirmation Ready Button */}
            <div className="pt-2">
              <button
                onClick={handleFinishNight}
                disabled={
                  isSubmitted ||
                  (myRole.id === 'seer' && !seerActionTaken) ||
                  (myRole.id === 'thief' && !thiefTargetId) ||
                  (myRole.id === 'twins' && !twinsTargetId && !gameState.myNightTargetResult) ||
                  (myRole.id === 'grave_robber' && !gameState.myGraveRobberResult) ||
                  (gameState.hasReceivedBread && !isBreadConfirmed) ||
                  (gameState.hasReceivedBomb && !isBombConfirmed)
                }
                className={`w-full py-3.5 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-xl transition active:scale-[0.98] font-pop pop-btn ${
                  isSubmitted
                    ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                    : (myRole.id === 'seer' && !seerActionTaken) ||
                      (myRole.id === 'thief' && !thiefTargetId) ||
                      (myRole.id === 'twins' && !twinsTargetId && !gameState.myNightTargetResult) ||
                      (myRole.id === 'grave_robber' && !gameState.myGraveRobberResult) ||
                      (gameState.hasReceivedBread && !isBreadConfirmed) ||
                      (gameState.hasReceivedBomb && !isBombConfirmed)
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    : 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:brightness-110 text-slate-950 shadow-orange-950/40'
                }`}
              >
                <Check className="w-4 h-4 text-slate-950" />
                <span>
                  {isSubmitted
                    ? '✅ 全員の行動終了を待っていますワン...'
                    : (myRole.id === 'seer' && !seerActionTaken)
                    ? '占う対象を選んでください 🔮'
                    : (myRole.id === 'thief' && !thiefTargetId)
                    ? '交換相手を選んでください 🎭'
                    : (myRole.id === 'twins' && !twinsTargetId && !gameState.myNightTargetResult)
                    ? 'コピーする相手を選んでください 👯'
                    : (myRole.id === 'grave_robber' && !gameState.myGraveRobberResult)
                    ? '墓地①か墓地②を選んでください 🪦'
                    : (gameState.hasReceivedBread && !isBreadConfirmed)
                    ? '届いたパンを確認してください 🍞'
                    : (gameState.hasReceivedBomb && !isBombConfirmed)
                    ? '仕掛けられた爆弾を確認してください 💣'
                    : '夜を終える（確認完了） 🐾'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Progress Counter */}
      <div className="pt-3">
        <div className="flex items-center justify-between px-2 text-[11px] text-slate-400 bg-slate-950/60 py-2 rounded-xl border border-slate-800/80">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>夜の完了状況:</span>
          </div>
          <div className="font-bold text-white">
            {readyCount} / {totalPlayers}人 完了
          </div>
        </div>
      </div>
    </div>
  );
};
