export type RoleId =
  | 'villager'
  | 'seer'
  | 'thief'
  | 'hunter'
  | 'baker'
  | 'red_riding_hood'
  | 'mayor'
  | 'grave_robber'
  | 'twins'
  | 'werewolf'
  | 'great_werewolf'
  | 'madman'
  | 'tanner'
  | 'bomber';

export type Team = 'villager' | 'werewolf' | 'tanner' | 'bomber';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  nameEn: string;
  team: Team;
  teamName: string;
  description: string;
  nightInstruction: string;
  color: string;
  accentBg: string;
  borderClass: string;
  badgeClass: string;
  icon: string;
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  villager: {
    id: 'villager',
    name: '村人',
    nameEn: 'Villager',
    team: 'villager',
    teamName: '村人陣営',
    description: '特殊な能力はありません。みんなと協力して、村を守りましょう。',
    nightInstruction: '夜にアクションはありません。静かに夜が明けるのを待ちましょう。',
    color: 'emerald',
    accentBg: 'from-emerald-950 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🧑‍🌾',
  },
  seer: {
    id: 'seer',
    name: '占い師',
    nameEn: 'Seer',
    team: 'villager',
    teamName: '村人陣営',
    description: '誰かひとりを占うか、墓地のカードを見ることができます。',
    nightInstruction: '他プレイヤー1人の役職か、墓地にある2枚のどちらかを選んで占ってください。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🔮',
  },
  thief: {
    id: 'thief',
    name: '怪盗',
    nameEn: 'Thief',
    team: 'villager',
    teamName: '村人陣営',
    description: '誰かひとりを選び、役職を交換することができます。',
    nightInstruction: '役職を交換したいプレイヤーを1人選んでください。朝になる瞬間に役職が入れ替わります。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🎭',
  },
  hunter: {
    id: 'hunter',
    name: '狩人',
    nameEn: 'Hunter',
    team: 'villager',
    teamName: '村人陣営',
    description: '処刑された場合、誰かひとりを道連れに処刑することができます。',
    nightInstruction: '夜にアクションはありません。もし処刑された時は誰かを道連れにできます。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🏹',
  },
  baker: {
    id: 'baker',
    name: 'パン屋',
    nameEn: 'Baker',
    team: 'villager',
    teamName: '村人陣営',
    description: 'ランダムに他プレイヤー1人へパンを届けます。誰に届けたかは自分でも分かりません。',
    nightInstruction: 'ランダムな他プレイヤー1人へパンを届けました。静かに夜が明けるのを待ちましょう。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🍞',
  },
  red_riding_hood: {
    id: 'red_riding_hood',
    name: '赤ずきん',
    nameEn: 'Red Riding Hood',
    team: 'villager',
    teamName: '村人陣営',
    description: '人狼を1人、こっそり確認できます。ただし、人狼に道連れにされた場合、村人陣営の敗北となります。',
    nightInstruction: '夜にアクションはありません。人狼を1人確認したら、夜が明けるのを待ちましょう。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🧺',
  },
  mayor: {
    id: 'mayor',
    name: '村長',
    nameEn: 'Mayor',
    team: 'villager',
    teamName: '村人陣営',
    description: '発言力が強いため、投票の際に、一票で二票分の効力を発揮します',
    nightInstruction: '夜にアクションはありません。静かに夜が明けるのを待ちましょう。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🎩',
  },
  grave_robber: {
    id: 'grave_robber',
    name: '墓荒らし',
    nameEn: 'Grave Robber',
    team: 'villager',
    teamName: '村人陣営',
    description: '墓地にある役職のうち、一つを自分の役職と交換しようとします',
    nightInstruction: '墓地①か墓地②を指定し、その役職と75％の確率で交換できます。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '🪦',
  },
  twins: {
    id: 'twins',
    name: '双子',
    nameEn: 'Twins',
    team: 'villager',
    teamName: '村人陣営',
    description: '誰かひとりを選び、役職をコピーすることができます。',
    nightInstruction: '他のプレイヤーを1人選んでください。朝になる瞬間に、職業がコピーされます。',
    color: 'emerald',
    accentBg: 'from-emerald-950/60 to-slate-950',
    borderClass: 'border-emerald-500/60',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    icon: '👯',
  },
  werewolf: {
    id: 'werewolf',
    name: '人狼',
    nameEn: 'Werewolf',
    team: 'werewolf',
    teamName: '人狼陣営',
    description: '人狼がひとりも処刑されなかった場合、人狼陣営の勝利となります。',
    nightInstruction: '仲間を確認してください（仲間がいない場合は単独の人狼です）。処刑を免れましょう。',
    color: 'rose',
    accentBg: 'from-rose-950 to-slate-950',
    borderClass: 'border-rose-500/60',
    badgeClass: 'bg-rose-500/20 text-rose-400 border-rose-500/50',
    icon: '🐺',
  },
  great_werewolf: {
    id: 'great_werewolf',
    name: '大狼',
    nameEn: 'Alpha Wolf',
    team: 'werewolf',
    teamName: '人狼陣営',
    description: '人狼と同じですが、墓地にある２枚の役職を見ることができます。',
    nightInstruction: '仲間を確認し、さらに墓地の2枚の役職を確認できます。村人を巧みに騙しましょう。',
    color: 'rose',
    accentBg: 'from-rose-950/90 to-red-950/90',
    borderClass: 'border-rose-500/60',
    badgeClass: 'bg-rose-500/20 text-rose-400 border-rose-500/50',
    icon: '🩸',
  },
  madman: {
    id: 'madman',
    name: '狂人',
    nameEn: 'Madman',
    team: 'werewolf',
    teamName: '人狼陣営',
    description: '人狼陣営の村人です。自分が処刑されてでも人狼を守りましょう。',
    nightInstruction: '何もすることはありません。静かに夜が明けるのを待ちましょう。',
    color: 'rose',
    accentBg: 'from-rose-950/80 to-slate-950',
    borderClass: 'border-rose-500/60',
    badgeClass: 'bg-rose-500/20 text-rose-400 border-rose-500/50',
    icon: '😈',
  },
  tanner: {
    id: 'tanner',
    name: '吊人',
    nameEn: 'Hang',
    team: 'tanner',
    teamName: '吊人陣営',
    description: '第三の陣営です。処刑された場合に勝利となります。',
    nightInstruction: '夜にアクションはありません。昼の議論で怪しまれ、処刑されるよう誘導しましょう。',
    color: 'purple',
    accentBg: 'from-purple-950 to-slate-950',
    borderClass: 'border-purple-500/60',
    badgeClass: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
    icon: '👻',
  },
  bomber: {
    id: 'bomber',
    name: 'ボマー',
    nameEn: 'Bomber',
    team: 'bomber',
    teamName: 'ボマー陣営',
    description: '人狼・大狼・吊人・怪盗・墓荒らし以外（自分・狂人を含む）からランダムに1人へ爆弾を仕掛け、そのプレイヤーを処刑できれば勝利です。',
    nightInstruction: '爆弾を仕掛けたプレイヤーを確認して、夜が明けるのを待ちましょう。',
    color: 'orange',
    accentBg: 'from-orange-950/90 to-slate-950',
    borderClass: 'border-orange-500/60',
    badgeClass: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
    icon: '💣',
  },
};

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_CONFIG'
  | 'NIGHT'
  | 'DAY_DISCUSSION'
  | 'VOTING'
  | 'EXECUTION'
  | 'RESULT';

export interface PlayerPublicInfo {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  isExecuted?: boolean;
}

export interface PlayerFullResultInfo {
  id: string;
  name: string;
  initialRole: RoleId;
  finalRole: RoleId;
  votedFor: string; // Target player name or '平和村'
  isExecuted: boolean;
  swappedByThief?: boolean;
  receivedBread?: boolean;
  bakerRecipientName?: string;
  receivedBomb?: boolean;
  bomberTargetName?: string;
  graveRobberSuccess?: boolean;
  graveRobberTargetRole?: RoleId;
  twinsCopiedRole?: RoleId;
  twinsTargetName?: string;
}

export interface ThiefSwapHistory {
  thiefId: string;
  thiefName: string;
  targetId: string;
  targetName: string;
  stolenRole: RoleId;
}

export interface GraveRobberActionHistory {
  playerId: string;
  playerName: string;
  graveyardIndex: 0 | 1;
  targetRole: RoleId;
  success: boolean;
}

export interface TwinsCopyHistory {
  twinsId: string;
  twinsName: string;
  targetId: string;
  targetName: string;
  copiedRole: RoleId;
}

export interface BakerDeliveryHistory {
  bakerId: string;
  bakerName: string;
  recipientId: string;
  recipientName: string;
}

export interface BomberTargetHistory {
  bomberId: string;
  bomberName: string;
  targetId: string;
  targetName: string;
}

export interface HunterRevengeInfo {
  hunterId: string;
  hunterName: string;
  targetId: string;
  targetName: string;
  targetRole: RoleId;
}

export interface WerewolfRevengeInfo {
  wolfId: string;
  wolfName: string;
  wolfRole: RoleId;
  targetId: string;
  targetName: string;
  targetRole: RoleId;
}

export interface ExecutionState {
  executedPlayerIds: string[];
  isPeaceVillage: boolean;
  executionStartedAt: number;
  fireStarted: boolean;
  hunterRevengeNeededFor?: {
    hunterId: string;
    hunterName: string;
  } | null;
  hunterRevengeResult?: HunterRevengeInfo | null;
  werewolfRevengeNeededFor?: {
    wolfId: string;
    wolfName: string;
    wolfRole: RoleId;
  } | null;
  werewolfRevengeResult?: WerewolfRevengeInfo | null;
}

export interface GameResultInfo {
  winnerTeam: Team;
  coWinnerTeams?: Team[];
  winnerTitle: string;
  winnerReason: string;
  allPlayers: PlayerFullResultInfo[];
  graveyard: RoleId[];
  thiefSwaps: ThiefSwapHistory[];
  hunterRevenge?: HunterRevengeInfo | null;
  werewolfRevenge?: WerewolfRevengeInfo | null;
  bakerDeliveries?: BakerDeliveryHistory[];
  bomberTargets?: BomberTargetHistory[];
  graveRobberActions?: GraveRobberActionHistory[];
  twinsCopies?: TwinsCopyHistory[];
}

export interface ClientGameState {
  roomId: string;
  phase: GamePhase;
  myPlayerId: string;
  players: PlayerPublicInfo[];
  isHost: boolean;
  roleCardsConfig: Record<RoleId, number>;
  totalRequiredCards: number;
  
  // Night personal data
  myInitialRole?: RoleId;
  myKnownTeammates?: Array<{ id: string; name: string }>;
  myKnownGraveyard?: RoleId[];
  mySeenWerewolf?: { id: string; name: string } | null;
  myBombTarget?: { id: string; name: string } | null;
  myGraveRobberResult?: {
    graveyardIndex: 0 | 1;
    targetRole: RoleId;
    success: boolean;
  } | null;
  myNightTargetResult?: {
    targetId: string;
    targetName: string;
    role: RoleId;
  };
  hasSubmittedNightAction: boolean;

  // Day Discussion data
  discussionStartedAt?: number;
  discussionReadyCount: number;
  myDiscussionReady: boolean;

  // Voting data
  votingReadyCount: number;
  myVoteTarget: string | null;

  // Execution data
  executionState?: ExecutionState;

  // Result data
  resultInfo?: GameResultInfo;

  // Real-time custom images synchronized from host/room
  roomCustomImages?: RoomCustomImages;

  // Real-time shared memo during discussion
  sharedMemo?: GameMemoState;
  gameRound?: number;
  lastPlayedRoleConfig?: Record<RoleId, number>;
  hasReceivedBread?: boolean;
  hasReceivedBomb?: boolean;
}

export interface PlayerMemoEntry {
  coRole?: RoleId | '';
  candidate1?: RoleId | '';
  candidate2?: RoleId | '';
  candidate3?: RoleId | '';
  memo?: string;
}

export interface GameMemoState {
  playerMemos: Record<string, PlayerMemoEntry>;
  graveyardCandidates: Array<RoleId | ''>;
  freeNote: string;
}

export interface RoomCustomImages {
  roles?: Partial<Record<RoleId, string>>;
  avatar?: string;
}

export type ClientAction =
  | {
      type: 'JOIN_ROOM';
      roomId: string;
      playerName: string;
      playerId?: string;
      customImages?: RoomCustomImages;
    }
  | { type: 'SYNC_CUSTOM_IMAGES'; customImages: RoomCustomImages }
  | { type: 'SET_ROLE_CONFIG'; config: Record<RoleId, number> }
  | { type: 'START_ROLE_CONFIG' }
  | { type: 'START_NIGHT' }
  | {
      type: 'SUBMIT_NIGHT_ACTION';
      seerChoice?: { targetPlayerId?: string; checkGraveyard?: boolean };
      thiefChoice?: { targetPlayerId: string };
      graveRobberChoice?: { graveyardIndex: 0 | 1 };
      twinsChoice?: { targetPlayerId: string };
      isReady?: boolean;
    }
  | { type: 'END_DISCUSSION' }
  | { type: 'SUBMIT_VOTE'; targetId: string } // targetId can be a player's ID or 'PEACE'
  | { type: 'SUBMIT_HUNTER_REVENGE'; targetPlayerId: string }
  | { type: 'SUBMIT_WEREWOLF_REVENGE'; targetPlayerId: string }
  | { type: 'KICK_PLAYER'; targetPlayerId: string }
  | { type: 'NEW_GAME' }
  | { type: 'UPDATE_SHARED_MEMO'; memo: GameMemoState };

