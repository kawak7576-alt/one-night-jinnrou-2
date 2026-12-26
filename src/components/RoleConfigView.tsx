import React from 'react';
import { Plus, Minus, Moon, CheckCircle2, AlertTriangle, Wand2, ArrowLeft } from 'lucide-react';
import { ClientGameState, ROLES, RoleId } from '../types/game';
import { sound } from '../utils/audio';
import { ROLE_IMAGES } from '../assets/roleImages';

interface RoleConfigViewProps {
  gameState: ClientGameState;
  onSetRoleConfig: (config: Record<RoleId, number>) => void;
  onStartNight: () => void;
  onBackToLobby?: () => void;
}

export const RoleConfigView: React.FC<RoleConfigViewProps> = ({
  gameState,
  onSetRoleConfig,
  onStartNight,
  onBackToLobby,
}) => {
  const isHost = gameState.isHost;
  const playerCount = gameState.players.length;
  const requiredCards = gameState.totalRequiredCards; // playerCount + 2
  const currentConfig = gameState.roleCardsConfig;

  const currentTotal = Object.values(currentConfig).reduce((a, b) => a + b, 0);
  const hasTwinsBomberConflict = (currentConfig.twins || 0) > 0 && (currentConfig.bomber || 0) > 0;
  const isValid = currentTotal === requiredCards && !hasTwinsBomberConflict;

  const roleList: RoleId[] = [
    'villager',
    'seer',
    'thief',
    'hunter',
    'baker',
    'red_riding_hood',
    'mayor',
    'grave_robber',
    'twins',
    'werewolf',
    'great_werewolf',
    'madman',
    'tanner',
    'bomber',
  ];

  const isRoleBlockedByConflict = (roleId: RoleId): string | null => {
    if (roleId === 'twins' && (currentConfig.bomber || 0) > 0) return 'ボマーと同席不可';
    if (roleId === 'bomber' && (currentConfig.twins || 0) > 0) return '双子と同席不可';
    return null;
  };

  const updateRoleCount = (roleId: RoleId, delta: number) => {
    if (!isHost) return;
    if (delta > 0 && isRoleBlockedByConflict(roleId)) return;
    sound.playClick();
    const current = currentConfig[roleId] || 0;
    const next = Math.max(0, current + delta);
    onSetRoleConfig({
      ...currentConfig,
      [roleId]: next,
    });
  };

  const applyPreset = (type: 'balanced' | 'chaos' | 'werewolf_heavy') => {
    if (!isHost) return;
    sound.playClick();
    const config: Record<RoleId, number> = {
      villager: 0,
      baker: 0,
      red_riding_hood: 0,
      mayor: 0,
      grave_robber: 0,
      twins: 0,
      seer: 1,
      thief: 1,
      hunter: 0,
      werewolf: 1,
      great_werewolf: 0,
      madman: 0,
      tanner: 0,
      bomber: 0,
    };

    if (type === 'balanced') {
      if (playerCount <= 3) {
        config.werewolf = 2;
        config.villager = 1;
      } else if (playerCount === 4) {
        config.werewolf = 2;
        config.villager = 2;
      } else if (playerCount === 5) {
        config.werewolf = 1;
        config.great_werewolf = 1;
        config.hunter = 1;
        config.villager = 1;
        config.tanner = 1;
      } else {
        config.werewolf = 1;
        config.great_werewolf = 1;
        config.hunter = 1;
        config.tanner = 1;
        config.villager = requiredCards - 5;
      }
    } else if (type === 'chaos') {
      config.thief = 2;
      config.tanner = 1;
      config.werewolf = 1;
      config.great_werewolf = 1;
      config.hunter = 1;
      config.villager = Math.max(0, requiredCards - 6);
    } else {
      // Werewolf heavy
      config.werewolf = 2;
      config.great_werewolf = 1;
      config.hunter = 1;
      config.villager = Math.max(0, requiredCards - 5);
    }

    // Ensure sum matches requiredCards
    let sum = Object.values(config).reduce((a, b) => a + b, 0);
    while (sum < requiredCards) {
      config.villager++;
      sum++;
    }
    while (sum > requiredCards && config.villager > 0) {
      config.villager--;
      sum--;
    }

    onSetRoleConfig(config);
  };

  const hasPreviousConfig =
    !!gameState.lastPlayedRoleConfig &&
    Object.values(gameState.lastPlayedRoleConfig).reduce((a, b) => a + b, 0) === requiredCards;

  const isCurrentlyPreviousConfig =
    hasPreviousConfig &&
    roleList.every((r) => (currentConfig[r] || 0) === (gameState.lastPlayedRoleConfig![r] || 0));

  return (
    <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full px-4 pt-3 pb-0 animate-fade-in">
      <div className="space-y-3 pb-4">
        {/* Top Status Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-sm font-bold text-white">役職カードの設定</h2>
                {isHost && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                    部屋主が編集中
                  </span>
                )}
                {isCurrentlyPreviousConfig && (
                  <span className="text-[10px] bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400/40 font-bold flex items-center gap-0.5">
                    <span>↺</span>
                    <span>前回の役職を選択中</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                参加人数 {playerCount}名 ＋ 墓地 2枚 ＝ 合計 {requiredCards}枚
              </p>
            </div>

            {/* Validation Indicator */}
            <div
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold shrink-0 ${
                isValid
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
              }`}
            >
              {isValid ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{currentTotal} / {requiredCards}枚 (OK)</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  <span>{currentTotal} / {requiredCards}枚 ({currentTotal < requiredCards ? `あと${requiredCards - currentTotal}枚不足` : `${currentTotal - requiredCards}枚過剰`})</span>
                </>
              )}
            </div>
          </div>

          {/* Quick Presets (Host only) */}
          {isHost && (
            <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
              <span className="text-slate-400 flex items-center gap-1 text-[10px] shrink-0">
                <Wand2 className="w-3 h-3" />
                プリセット:
              </span>
              {hasPreviousConfig && (
                <button
                  onClick={() => {
                    sound.playClick();
                    onSetRoleConfig({ ...gameState.lastPlayedRoleConfig! });
                  }}
                  className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition font-bold flex items-center gap-1 ${
                    isCurrentlyPreviousConfig
                      ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                      : 'bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-amber-300 border border-amber-500/40'
                  }`}
                  title="前回のゲームで選んだ役職を復元"
                >
                  <span>前回の役職</span>
                </button>
              )}
              <button
                onClick={() => applyPreset('balanced')}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-lg whitespace-nowrap transition"
              >
                標準
              </button>
              <button
                onClick={() => applyPreset('chaos')}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-lg whitespace-nowrap transition"
              >
                怪盗・吊人入り
              </button>
              <button
                onClick={() => applyPreset('werewolf_heavy')}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-lg whitespace-nowrap transition"
              >
                大狼・狩人
              </button>
            </div>
          )}
        </div>

        {/* Compact Quick Role Adjuster (Card + Name only) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 sm:p-3 shadow-lg">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-[11px] font-black text-amber-200 font-pop">
              🐾 コンパクト役職設定（名前・カード）
            </span>
            <span className="text-[10px] text-slate-400 font-bold">
              {isHost ? '＋/−で枚数を調整' : '現在の選択枚数'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {roleList.map((rid) => {
              const role = ROLES[rid];
              const count = currentConfig[rid] || 0;
              const blockedReason = isRoleBlockedByConflict(rid);
              const nameColorClass =
                role.team === 'villager'
                  ? 'text-emerald-300'
                  : role.team === 'werewolf'
                    ? 'text-rose-300'
                    : role.team === 'tanner'
                      ? 'text-purple-300'
                      : 'text-orange-300';

              return (
                <div
                  key={`compact-${rid}`}
                  className={`flex flex-col items-center p-1.5 rounded-xl border-2 transition ${
                    count > 0
                      ? `bg-slate-950/90 ${role.borderClass} shadow-sm`
                      : blockedReason
                        ? 'bg-slate-950/30 border-rose-900/50 opacity-45'
                        : 'bg-slate-950/40 border-slate-800/70 opacity-60'
                  }`}
                >
                  <span
                    className={`text-[10px] sm:text-[11px] font-black font-pop leading-tight text-center truncate w-full mb-1 ${
                      count > 0 ? nameColorClass : 'text-slate-400'
                    }`}
                  >
                    {role.name}
                  </span>

                  <img
                    src={ROLE_IMAGES[rid]}
                    alt={role.name}
                    className="w-11 h-[58px] sm:w-12 sm:h-16 rounded-lg object-cover border border-amber-400/50 shadow mb-1.5"
                  />

                  {isHost ? (
                    <div className="flex items-center justify-center gap-0.5 sm:gap-1 w-full">
                      <button
                        type="button"
                        onClick={() => updateRoleCount(rid, -1)}
                        disabled={count <= 0}
                        aria-label={`${role.name}を減らす`}
                        className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-slate-800 hover:bg-slate-700 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-200 border border-slate-700 font-bold"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span
                        className={`w-4 text-center font-black text-xs sm:text-sm ${
                          count > 0 ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateRoleCount(rid, 1)}
                        disabled={!!blockedReason}
                        aria-label={`${role.name}を増やす`}
                        title={blockedReason || undefined}
                        className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-700 flex items-center justify-center text-slate-950 font-black shadow-sm"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                        count > 0
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-slate-800/80 text-slate-500'
                      }`}
                    >
                      {count}枚
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Roles List */}
        <div className="pt-1 space-y-2">
          <div className="text-[11px] font-bold text-slate-400 px-1">
            ▼ 役職の詳細説明つき設定
          </div>
          {roleList.map((rid) => {
            const role = ROLES[rid];
            const count = currentConfig[rid] || 0;
            const blockedReason = isRoleBlockedByConflict(rid);

            return (
              <div
                key={rid}
                className={`flex items-center justify-between p-3 rounded-2xl border-2 transition pop-card ${
                  count > 0
                    ? `bg-slate-900/90 ${role.borderClass}`
                    : blockedReason
                      ? 'bg-slate-950/30 border-rose-900/50 opacity-50'
                      : 'bg-slate-950/40 border-slate-800/60 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={ROLE_IMAGES[rid]}
                    alt={role.name}
                    className="w-12 h-16 rounded-xl object-cover border-2 border-amber-400/50 shadow-md flex-shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                      <span className="text-sm font-black text-white font-pop">{role.name}</span>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full border font-bold ${role.badgeClass}`}
                      >
                        {role.teamName}
                      </span>
                      {blockedReason && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full border font-bold bg-rose-500/20 text-rose-300 border-rose-500/40">
                          {blockedReason}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-300 line-clamp-2 leading-relaxed">
                      {role.description}
                    </div>
                  </div>
                </div>

                {/* Counter controls */}
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  {isHost ? (
                    <>
                      <button
                        onClick={() => updateRoleCount(rid, -1)}
                        disabled={count <= 0}
                        className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-slate-200 border border-slate-700 pop-btn font-bold"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center font-black text-sm text-amber-200">
                        {count}
                      </span>
                      <button
                        onClick={() => updateRoleCount(rid, 1)}
                        disabled={!!blockedReason}
                        title={blockedReason || undefined}
                        className="w-8 h-8 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-700 flex items-center justify-center text-slate-950 font-black shadow-sm pop-btn"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <div className="px-3 py-1 bg-slate-800 rounded-xl text-sm font-bold text-amber-300 border border-slate-700">
                      {count} 枚
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sticky Start Button Footer */}
      <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-2.5 pb-3.5 bg-slate-950/95 backdrop-blur-md border-t border-slate-800/80">
        {isHost ? (
          <>
            <button
              onClick={() => {
                sound.playNightBell();
                onStartNight();
              }}
              disabled={!isValid}
              className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] ${
                isValid
                  ? 'bg-gradient-to-r from-indigo-700 via-purple-700 to-rose-700 hover:brightness-110 text-white shadow-purple-900/40'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>
                {hasTwinsBomberConflict
                  ? '双子とボマーは同時に入れられません'
                  : isValid
                    ? '役職を配って夜を開始する'
                    : currentTotal < requiredCards
                      ? `あと${requiredCards - currentTotal}枚追加してください（${currentTotal}/${requiredCards}枚）`
                      : `${currentTotal - requiredCards}枚減らしてください（${currentTotal}/${requiredCards}枚）`}
              </span>
            </button>
            {onBackToLobby && (
              <button
                onClick={() => {
                  sound.playClick();
                  onBackToLobby();
                }}
                className="w-full mt-2 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold border border-slate-700/80 transition flex items-center justify-center gap-1.5 active:scale-95 font-pop"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>参加わんこ一覧（部屋待機画面）に戻る</span>
              </button>
            )}
          </>
        ) : (
          <div className="text-center p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-xs text-slate-300 flex items-center justify-center gap-2">
            <Moon className="w-4 h-4 text-indigo-400 animate-pulse" />
            <span>部屋主が役職を設定中... 間もなく夜が始まります</span>
          </div>
        )}
      </div>
    </div>
  );
};
