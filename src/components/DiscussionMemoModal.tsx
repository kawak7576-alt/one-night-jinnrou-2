import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { X, FileText, Lock, Globe, RotateCcw, Sparkles } from 'lucide-react';
import { ClientGameState, RoleId, ROLES, GameMemoState, PlayerMemoEntry } from '../types/game';

interface DiscussionMemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameState: ClientGameState;
  onUpdateSharedMemo: (memo: GameMemoState) => void;
}

const emptyMemoState = (): GameMemoState => ({
  playerMemos: {},
  graveyardCandidates: ['', '', '', ''],
  freeNote: '',
});

const normalizeMemoState = (raw?: GameMemoState | null): GameMemoState => {
  if (!raw) return emptyMemoState();
  return {
    playerMemos: raw.playerMemos || {},
    graveyardCandidates: Array.isArray(raw.graveyardCandidates)
      ? [
          raw.graveyardCandidates[0] || '',
          raw.graveyardCandidates[1] || '',
          raw.graveyardCandidates[2] || '',
          raw.graveyardCandidates[3] || '',
        ]
      : ['', '', '', ''],
    freeNote: raw.freeNote || '',
  };
};

interface MemoTextareaProps {
  value: string;
  onCommit: (nextValue: string) => void;
  resetSignal: number;
  placeholder?: string;
  rows?: number;
  id?: string;
  className?: string;
}

const MemoTextarea: React.FC<MemoTextareaProps> = ({
  value,
  onCommit,
  resetSignal,
  placeholder,
  rows = 3,
  id,
  className = '',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const draftRef = useRef(value);
  const isComposingRef = useRef(false);
  const isFocusedRef = useRef(false);
  const hasPendingRef = useRef(false);
  const lastLocalEditAtRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  // Hard reset when user clears memo or game round changes
  const prevResetSignalRef = useRef(resetSignal);
  useEffect(() => {
    if (prevResetSignalRef.current !== resetSignal) {
      prevResetSignalRef.current = resetSignal;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      hasPendingRef.current = false;
      isComposingRef.current = false;
      draftRef.current = value;
      if (textareaRef.current && textareaRef.current.value !== value) {
        textareaRef.current.value = value;
      }
    }
  }, [resetSignal, value]);

  // Sync external updates only when not actively composing or typing locally
  useEffect(() => {
    if (value === draftRef.current) return;
    if (isComposingRef.current || hasPendingRef.current) return;
    if (isFocusedRef.current && Date.now() - lastLocalEditAtRef.current < 1500) return;
    draftRef.current = value;
    if (textareaRef.current && textareaRef.current.value !== value) {
      textareaRef.current.value = value;
    }
  }, [value]);

  const flushPending = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (hasPendingRef.current) {
      hasPendingRef.current = false;
      onCommitRef.current(draftRef.current);
    }
  }, []);

  const scheduleCommit = useCallback(() => {
    hasPendingRef.current = true;
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      if (hasPendingRef.current) {
        hasPendingRef.current = false;
        onCommitRef.current(draftRef.current);
      }
    }, 150);
  }, []);

  // Flush pending edits on unmount (e.g. closing modal or switching tabs)
  useEffect(() => {
    return () => {
      flushPending();
    };
  }, [flushPending]);

  return (
    <textarea
      ref={textareaRef}
      id={id}
      rows={rows}
      placeholder={placeholder}
      defaultValue={value}
      onChange={(e) => {
        const next = e.target.value;
        draftRef.current = next;
        lastLocalEditAtRef.current = Date.now();
        if (!isComposingRef.current) {
          scheduleCommit();
        }
      }}
      onCompositionStart={() => {
        isComposingRef.current = true;
        if (debounceTimerRef.current !== null) {
          window.clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
      }}
      onCompositionEnd={(e) => {
        isComposingRef.current = false;
        const next = e.currentTarget.value;
        draftRef.current = next;
        lastLocalEditAtRef.current = Date.now();
        scheduleCommit();
      }}
      onFocus={() => {
        isFocusedRef.current = true;
      }}
      onBlur={() => {
        isFocusedRef.current = false;
        isComposingRef.current = false;
        flushPending();
      }}
      className={className}
    />
  );
};

export const DiscussionMemoModal: React.FC<DiscussionMemoModalProps> = ({
  isOpen,
  onClose,
  gameState,
  onUpdateSharedMemo,
}) => {
  const [activeTab, setActiveTab] = useState<'shared' | 'personal'>('shared');
  const [resetVersion, setResetVersion] = useState(0);

  // Always default to Shared tab whenever memo modal is opened
  useEffect(() => {
    if (isOpen) {
      setActiveTab('shared');
    }
  }, [isOpen]);

  // Track the current game round to reset per new match
  const currentRound = gameState.gameRound || 1;
  const [activeRound, setActiveRound] = useState(currentRound);

  // Key for local storage of personal memo, partitioned by game round
  const personalStorageKey = `wan_memo_round${currentRound}_${gameState.roomId}_${gameState.myPlayerId}`;

  // Local state for personal memo
  const [personalMemo, setPersonalMemo] = useState<GameMemoState>(() => {
    try {
      const stored = localStorage.getItem(personalStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          playerMemos: parsed.playerMemos || {},
          graveyardCandidates: Array.isArray(parsed.graveyardCandidates)
            ? [
                parsed.graveyardCandidates[0] || '',
                parsed.graveyardCandidates[1] || '',
                parsed.graveyardCandidates[2] || '',
                parsed.graveyardCandidates[3] || '',
              ]
            : ['', '', '', ''],
          freeNote: parsed.freeNote || '',
        };
      }
    } catch {
      // ignore
    }
    return emptyMemoState();
  });

  // Whenever gameRound increments (new game starts), automatically reset personal memo completely
  useEffect(() => {
    if (currentRound !== activeRound) {
      setActiveRound(currentRound);
      setPersonalMemo(emptyMemoState());
      setResetVersion((v) => v + 1);
    }
  }, [currentRound, activeRound]);

  // Save personal memo to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(personalStorageKey, JSON.stringify(personalMemo));
    } catch {
      // ignore
    }
  }, [personalMemo, personalStorageKey]);

const ROLE_ORDER: RoleId[] = [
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

  // Compute all role cards in the game (ordered list, e.g. 村人 村人 占い師 怪盗 狩人 パン屋 人狼 人狼)
  const allGameCards = useMemo(() => {
    const list: RoleId[] = [];
    const config = gameState.roleCardsConfig || {};

    for (const r of ROLE_ORDER) {
      const count = config[r] || 0;
      for (let i = 0; i < count; i++) {
        list.push(r);
      }
    }
    return list;
  }, [gameState.roleCardsConfig]);

  // Unique roles present in this game config (for dropdowns, sorted by standard order)
  const selectableRoles = useMemo(() => {
    const config = gameState.roleCardsConfig || {};
    return ROLE_ORDER.filter((r) => (config[r] || 0) > 0);
  }, [gameState.roleCardsConfig]);

  // Shared memo normalized & ref-tracked to prevent stale overwrites across rapid field edits
  const sharedMemo: GameMemoState = useMemo(
    () => normalizeMemoState(gameState.sharedMemo),
    [gameState.sharedMemo]
  );

  const sharedMemoRef = useRef<GameMemoState>(sharedMemo);
  useEffect(() => {
    sharedMemoRef.current = sharedMemo;
  }, [sharedMemo]);

  const currentMemo = activeTab === 'personal' ? personalMemo : sharedMemo;

  // Explicit tab-bound updaters (avoids cross-tab leaks during unmount/tab switch)
  const updateMemoForTab = useCallback(
    (tab: 'shared' | 'personal', updater: (prev: GameMemoState) => GameMemoState) => {
      if (tab === 'personal') {
        setPersonalMemo((prev) => updater(prev));
      } else {
        const next = updater(sharedMemoRef.current);
        sharedMemoRef.current = next;
        onUpdateSharedMemo(next);
      }
    },
    [onUpdateSharedMemo]
  );

  const handlePlayerMemoChange = useCallback(
    (
      tab: 'shared' | 'personal',
      playerId: string,
      field: keyof PlayerMemoEntry,
      value: string
    ) => {
      updateMemoForTab(tab, (prev) => {
        const existing = prev.playerMemos[playerId] || {};
        return {
          ...prev,
          playerMemos: {
            ...prev.playerMemos,
            [playerId]: {
              ...existing,
              [field]: value,
            },
          },
        };
      });
    },
    [updateMemoForTab]
  );

  const handleGraveyardChange = useCallback(
    (tab: 'shared' | 'personal', slotIndex: number, value: RoleId | '') => {
      updateMemoForTab(tab, (prev) => {
        const newGraveyard = [...prev.graveyardCandidates];
        while (newGraveyard.length < 4) newGraveyard.push('');
        newGraveyard[slotIndex] = value;
        return {
          ...prev,
          graveyardCandidates: newGraveyard,
        };
      });
    },
    [updateMemoForTab]
  );

  const handleFreeNoteChange = useCallback(
    (tab: 'shared' | 'personal', text: string) => {
      updateMemoForTab(tab, (prev) => ({
        ...prev,
        freeNote: text,
      }));
    },
    [updateMemoForTab]
  );

  const handleResetCurrent = () => {
    const isShared = activeTab === 'shared';
    const confirmText = isShared
      ? '共有のメモをリセットしますか？全員の画面からクリアされます。'
      : '自分のメモをリセットしますか？';
    if (window.confirm(confirmText)) {
      updateMemoForTab(activeTab, () => emptyMemoState());
      setResetVersion((v) => v + 1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col bg-slate-900 border-2 border-amber-500/40 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">📃</span>
            <div>
              <h2 className="font-black text-sm tracking-wide text-amber-300 flex items-center gap-1.5">
                <span>会議メモ</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  推理用
                </span>
              </h2>
              <p className="text-[10px] text-slate-400">
                発言や役職の推理を記録しておきましょう
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game Active Roles Banner */}
        <div className="px-5 py-2.5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-slate-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>このゲームの役職構成（全{allGameCards.length}枚）</span>
            </span>
            <span className="text-[10px] text-slate-400">
              ※墓地に2枚含まれます
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allGameCards.map((roleId, idx) => {
              const role = ROLES[roleId];
              return (
                <span
                  key={`${roleId}-${idx}`}
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg border shadow-sm ${
                    role.team === 'werewolf'
                      ? 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                      : role.team === 'tanner'
                      ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                      : 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                  }`}
                >
                  <span className="text-xs">{role.icon}</span>
                  <span>{role.name}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Tab Navigation (Shared on Left, Personal on Right) */}
        <div className="flex items-center border-b border-slate-800 bg-slate-950/90 px-4 pt-2">
          <button
            onClick={() => setActiveTab('shared')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === 'shared'
                ? 'border-indigo-400 text-indigo-300 bg-indigo-500/10 rounded-t-xl'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span>共有のメモ</span>
          </button>

          <button
            onClick={() => setActiveTab('personal')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === 'personal'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10 rounded-t-xl'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>自分のメモ</span>
          </button>
        </div>

        {/* Tab Status Bar */}
        <div className="flex items-center justify-between px-5 py-1.5 bg-slate-950/40 text-[10px] text-slate-400 border-b border-slate-800/60">
          <div className="flex items-center gap-1.5">
            {activeTab === 'personal' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-emerald-400 font-medium">
                  ブラウザに自動保存中（他の人には見えません）
                </span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></span>
                <span className="text-indigo-300 font-medium">
                  部屋の全員とリアルタイム同期中
                </span>
              </>
            )}
          </div>
          <button
            onClick={handleResetCurrent}
            className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-400 transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>クリア</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Players Table (Horizontally scrollable on mobile for spacious memo field) */}
          <div className="bg-slate-950/60 rounded-2xl border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
              <span className="font-bold text-slate-300">プレイヤー別メモ</span>
              <span className="text-[10px] text-amber-400/80 sm:hidden">
                ↔ 左右にスクロールできます
              </span>
            </div>

            <div className="overflow-x-auto pb-1 -mx-1 px-1">
              <div className="min-w-[480px] sm:min-w-full space-y-2">
                {/* Header row */}
                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 px-1 pb-1 border-b border-slate-800/80">
                  <div className="w-20 sm:w-24 shrink-0">プレイヤー</div>
                  <div className="w-20 sm:w-24 shrink-0">CO</div>
                  <div className="w-20 sm:w-24 shrink-0">候補</div>
                  <div className="flex-1 min-w-[180px]">メモ</div>
                </div>

                {/* Player Rows */}
                <div className="space-y-2.5">
                  {gameState.players.map((p) => {
                    const isMe = p.id === gameState.myPlayerId;
                    const pMemo = currentMemo.playerMemos[p.id] || {};

                    return (
                      <div
                        key={p.id}
                        className={`flex items-start gap-2 p-2 rounded-xl border text-xs transition ${
                          isMe
                            ? 'bg-amber-950/20 border-amber-500/40'
                            : 'bg-slate-900/60 border-slate-800'
                        }`}
                      >
                        {/* Player Name */}
                        <div className="w-20 sm:w-24 shrink-0 flex flex-col justify-start pt-1 min-w-0 pr-1">
                          <span className="font-bold text-white truncate text-xs">
                            {p.name}
                          </span>
                          {isMe && (
                            <span className="text-[9px] text-amber-400 font-semibold">
                              （あなた）
                            </span>
                          )}
                        </div>

                        {/* CO Role Dropdown (Single, Compact, No Emoji) */}
                        <div className="w-20 sm:w-24 shrink-0 pt-0.5">
                          <select
                            value={pMemo.coRole || ''}
                            onChange={(e) =>
                              handlePlayerMemoChange(activeTab, p.id, 'coRole', e.target.value)
                            }
                            className={`w-full text-[11px] py-1 px-1.5 rounded-lg border font-bold truncate focus:outline-none focus:ring-1 focus:ring-amber-400 ${
                              pMemo.coRole
                                ? 'bg-amber-950/60 border-amber-500/60 text-amber-200'
                                : 'bg-slate-950 border-slate-700 text-slate-400'
                            }`}
                          >
                            <option value="">未選択</option>
                            {selectableRoles.map((r) => (
                              <option key={r} value={r}>
                                {ROLES[r].name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Role Candidates: 3 Stacked Dropdowns (候補1, 候補2, 候補3) */}
                        <div className="w-20 sm:w-24 shrink-0 flex flex-col gap-1">
                          <select
                            value={pMemo.candidate1 || ''}
                            onChange={(e) =>
                              handlePlayerMemoChange(activeTab, p.id, 'candidate1', e.target.value)
                            }
                            className={`w-full text-[10px] py-1 px-1 rounded-lg border font-medium truncate focus:outline-none focus:ring-1 focus:ring-amber-400 ${
                              pMemo.candidate1
                                ? 'bg-slate-800 border-slate-600 text-slate-200'
                                : 'bg-slate-950 border-slate-800 text-slate-500'
                            }`}
                          >
                            <option value="">候補1</option>
                            {selectableRoles.map((r) => (
                              <option key={r} value={r}>
                                {ROLES[r].name}
                              </option>
                            ))}
                          </select>

                          <select
                            value={pMemo.candidate2 || ''}
                            onChange={(e) =>
                              handlePlayerMemoChange(activeTab, p.id, 'candidate2', e.target.value)
                            }
                            className={`w-full text-[10px] py-1 px-1 rounded-lg border font-medium truncate focus:outline-none focus:ring-1 focus:ring-amber-400 ${
                              pMemo.candidate2
                                ? 'bg-slate-800 border-slate-600 text-slate-200'
                                : 'bg-slate-950 border-slate-800 text-slate-500'
                            }`}
                          >
                            <option value="">候補2</option>
                            {selectableRoles.map((r) => (
                              <option key={r} value={r}>
                                {ROLES[r].name}
                              </option>
                            ))}
                          </select>

                          <select
                            value={pMemo.candidate3 || ''}
                            onChange={(e) =>
                              handlePlayerMemoChange(activeTab, p.id, 'candidate3', e.target.value)
                            }
                            className={`w-full text-[10px] py-1 px-1 rounded-lg border font-medium truncate focus:outline-none focus:ring-1 focus:ring-amber-400 ${
                              pMemo.candidate3
                                ? 'bg-slate-800 border-slate-600 text-slate-200'
                                : 'bg-slate-950 border-slate-800 text-slate-500'
                            }`}
                          >
                            <option value="">候補3</option>
                            {selectableRoles.map((r) => (
                              <option key={r} value={r}>
                                {ROLES[r].name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Player Free Note (3 lines textarea expanding generously) */}
                        <div className="flex-1 min-w-[180px] h-full">
                          <MemoTextarea
                            key={`${activeTab}-${p.id}`}
                            rows={3}
                            placeholder="メモ..."
                            value={pMemo.memo || ''}
                            resetSignal={resetVersion}
                            onCommit={(nextVal) =>
                              handlePlayerMemoChange(activeTab, p.id, 'memo', nextVal)
                            }
                            className="w-full h-[76px] text-[11px] p-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-400 resize-none leading-relaxed"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Graveyard Candidates Section (墓地: 4 slots, simple without labels) */}
          <div className="bg-slate-950/60 rounded-2xl border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <span>⚰️ 墓地（候補 4枠）</span>
              </span>
              <span className="text-[10px] text-slate-400">
                余ったカード2枚の候補を選択
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((slotIdx) => {
                const val = currentMemo.graveyardCandidates[slotIdx] || '';
                return (
                  <div key={slotIdx}>
                    <select
                      value={val}
                      onChange={(e) =>
                        handleGraveyardChange(activeTab, slotIdx, e.target.value as RoleId | '')
                      }
                      className={`w-full text-[11px] py-1.5 px-2 rounded-xl border font-bold truncate focus:outline-none focus:ring-1 focus:ring-amber-400 ${
                        val
                          ? 'bg-slate-800 border-amber-500/40 text-amber-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      <option value="">未選択</option>
                      {selectableRoles.map((r) => (
                        <option key={r} value={r}>
                          {ROLES[r].name}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Free Notebook (ノート) */}
          <div className="bg-slate-950/60 rounded-2xl border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="discussion-free-note"
                className="font-bold text-slate-200 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>ノート（自由記述・推理メモ）</span>
              </label>
              <span className="text-[10px] text-slate-400">
                {activeTab === 'personal' ? '自分専用' : '全員にリアルタイム反映'}
              </span>
            </div>

            <MemoTextarea
              key={`${activeTab}-freeNote`}
              id="discussion-free-note"
              rows={4}
              value={currentMemo.freeNote || ''}
              resetSignal={resetVersion}
              onCommit={(nextVal) => handleFreeNoteChange(activeTab, nextVal)}
              placeholder="例　狩人は墓地確定"
              className="w-full text-xs p-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-400 leading-relaxed resize-y font-mono"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-400 flex items-center gap-1">
            <span>タブ切替で自分用と全員用を使い分けできます</span>
          </div>
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg transition active:scale-95"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
