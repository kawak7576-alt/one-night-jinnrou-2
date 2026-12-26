import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  RoleId,
  Team,
  GamePhase,
  ClientGameState,
  ClientAction,
  ThiefSwapHistory,
  HunterRevengeInfo,
  WerewolfRevengeInfo,
  BakerDeliveryHistory,
  BomberTargetHistory,
  GraveRobberActionHistory,
  TwinsCopyHistory,
  ROLES,
  RoomCustomImages,
  GameMemoState,
} from './src/types/game.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface InternalPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  ws?: WebSocket;
  initialRole?: RoleId;
  currentRole?: RoleId;
  votedFor?: string | null; // playerId or 'PEACE'
  isExecuted?: boolean;
  nightSubmitted?: boolean;
  seerChoice?: { targetPlayerId?: string; checkGraveyard?: boolean };
  thiefChoice?: { targetPlayerId: string; timestamp: number };
  graveRobberChoice?: { graveyardIndex: 0 | 1; targetRole: RoleId; success: boolean; timestamp: number };
  twinsChoice?: { targetPlayerId: string; timestamp: number };
  redRidingHoodSeenWolf?: { id: string; name: string } | null;
  bomberTarget?: { id: string; name: string } | null;
}

interface InternalRoom {
  roomId: string;
  createdAt: number;
  phase: GamePhase;
  players: InternalPlayer[];
  roleCardsConfig: Record<RoleId, number>;
  graveyard: RoleId[];
  thiefSwaps: ThiefSwapHistory[];
  discussionStartedAt?: number;
  discussionTimeout?: NodeJS.Timeout;
  executionStartedAt?: number;
  executedPlayerIds: string[];
  votedExecutedPlayerIds?: string[];
  isPeaceVillage: boolean;
  hunterRevengeNeededFor?: { hunterId: string; hunterName: string } | null;
  hunterRevengeResult?: HunterRevengeInfo | null;
  werewolfRevengeNeededFor?: { wolfId: string; wolfName: string; wolfRole: RoleId } | null;
  werewolfRevengeResult?: WerewolfRevengeInfo | null;
  redRidingHoodSeenWolfIds?: string[];
  winnerTeam?: Team;
  coWinnerTeams?: Team[];
  winnerTitle?: string;
  winnerReason?: string;
  customImages?: RoomCustomImages;
  sharedMemo?: GameMemoState;
  gameRound?: number;
  kickedPlayerIds?: Set<string>;
  lastPlayedRoleConfig?: Record<RoleId, number>;
  lastPlayedPlayerCount?: number;
  breadRecipientIds?: string[];
  bakerDeliveries?: BakerDeliveryHistory[];
  bombTargetIds?: string[];
  bomberTargets?: BomberTargetHistory[];
  graveRobberActions?: GraveRobberActionHistory[];
  twinsCopies?: TwinsCopyHistory[];
}

const rooms = new Map<string, InternalRoom>();

function getDefaultRoleConfig(playerCount: number): Record<RoleId, number> {
  const total = playerCount + 2;
  const config: Record<RoleId, number> = {
    villager: 0,
    seer: 1,
    thief: 1,
    hunter: 0,
    baker: 0,
    red_riding_hood: 0,
    mayor: 0,
    grave_robber: 0,
    twins: 0,
    werewolf: 1,
    great_werewolf: 0,
    madman: 0,
    tanner: 0,
    bomber: 0,
  };

  if (playerCount <= 3) {
    // 3 players = 5 cards
    config.werewolf = 2;
    config.villager = 1;
  } else if (playerCount === 4) {
    // 4 players = 6 cards
    config.werewolf = 2;
    config.villager = 2;
  } else if (playerCount === 5) {
    // 5 players = 7 cards
    config.werewolf = 1;
    config.great_werewolf = 1;
    config.hunter = 1;
    config.baker = 1;
    config.villager = 0;
    config.tanner = 1;
  } else if (playerCount === 6) {
    // 6 players = 8 cards
    config.werewolf = 1;
    config.great_werewolf = 1;
    config.hunter = 1;
    config.baker = 1;
    config.villager = 1;
    config.tanner = 1;
  } else if (playerCount === 7) {
    // 7 players = 9 cards
    config.werewolf = 1;
    config.great_werewolf = 1;
    config.hunter = 1;
    config.baker = 1;
    config.villager = 2;
    config.tanner = 1;
  } else {
    // 8 players = 10 cards
    config.werewolf = 1;
    config.great_werewolf = 1;
    config.hunter = 1;
    config.baker = 1;
    config.villager = 3;
    config.tanner = 1;
  }

  // Adjust to make sure sum equals total
  let currentSum = Object.values(config).reduce((a, b) => a + b, 0);
  while (currentSum < total) {
    config.villager++;
    currentSum++;
  }
  while (currentSum > total && config.villager > 0) {
    config.villager--;
    currentSum--;
  }

  return config;
}

function generateRoomCode(): string {
  // 部屋番号は基本01にして (Default is '01')
  if (!rooms.has('01') || rooms.get('01')!.players.length === 0) {
    return '01';
  }
  // 人気の部屋番号候補: 02, 03, 07, 12, 77
  const candidates = ['02', '03', '07', '12', '77'];
  for (const c of candidates) {
    if (!rooms.has(c) || rooms.get(c)!.players.length === 0) {
      return c;
    }
  }
  for (let i = 1; i <= 99; i++) {
    const c = i < 10 ? `0${i}` : `${i}`;
    if (!rooms.has(c) || rooms.get(c)!.players.length === 0) return c;
  }
  return '01';
}

function broadcastRoom(room: InternalRoom) {
  room.players.forEach((player) => {
    if (player.ws && player.ws.readyState === WebSocket.OPEN) {
      const sanitized = getSanitizedStateForPlayer(room, player);
      player.ws.send(JSON.stringify(sanitized));
    }
  });
}

function broadcastRoomExcept(room: InternalRoom, excludePlayerId: string) {
  room.players.forEach((player) => {
    if (player.id !== excludePlayerId && player.ws && player.ws.readyState === WebSocket.OPEN) {
      const sanitized = getSanitizedStateForPlayer(room, player);
      player.ws.send(JSON.stringify(sanitized));
    }
  });
}

function getSanitizedStateForPlayer(room: InternalRoom, player: InternalPlayer): ClientGameState {
  const totalRequired = room.players.length + 2;

  // Werewolf teammates
  let myKnownTeammates: Array<{ id: string; name: string }> | undefined;
  if (
    room.phase === 'NIGHT' &&
    (player.initialRole === 'werewolf' || player.initialRole === 'great_werewolf')
  ) {
    myKnownTeammates = room.players
      .filter(
        (p) =>
          p.id !== player.id &&
          (p.initialRole === 'werewolf' || p.initialRole === 'great_werewolf')
      )
      .map((p) => ({ id: p.id, name: p.name }));
  }

  // Graveyard visibility
  let myKnownGraveyard: RoleId[] | undefined;
  if (room.phase === 'NIGHT') {
    if (player.initialRole === 'great_werewolf') {
      myKnownGraveyard = [...room.graveyard];
    } else if (player.initialRole === 'seer' && player.seerChoice?.checkGraveyard) {
      myKnownGraveyard = [...room.graveyard];
    }
  }

  // Night target result (for Seer or Thief)
  let myNightTargetResult:
    | { targetId: string; targetName: string; role: RoleId }
    | undefined;
  if (room.phase === 'NIGHT') {
    if (player.initialRole === 'seer' && player.seerChoice?.targetPlayerId) {
      const target = room.players.find((p) => p.id === player.seerChoice?.targetPlayerId);
      if (target && target.initialRole) {
        myNightTargetResult = {
          targetId: target.id,
          targetName: target.name,
          role: target.initialRole === 'madman' ? 'villager' : target.initialRole,
        };
      }
    } else if (player.initialRole === 'thief' && player.thiefChoice?.targetPlayerId) {
      const target = room.players.find((p) => p.id === player.thiefChoice?.targetPlayerId);
      if (target && target.initialRole) {
        myNightTargetResult = {
          targetId: target.id,
          targetName: target.name,
          role: target.initialRole,
        };
      }
    } else if (player.initialRole === 'twins' && player.twinsChoice?.targetPlayerId) {
      const target = room.players.find((p) => p.id === player.twinsChoice?.targetPlayerId);
      if (target && target.initialRole) {
        myNightTargetResult = {
          targetId: target.id,
          targetName: target.name,
          role: target.initialRole,
        };
      }
    }
  }

  const mySeenWerewolf =
    room.phase === 'NIGHT' && player.initialRole === 'red_riding_hood'
      ? player.redRidingHoodSeenWolf ?? null
      : undefined;

  const myBombTarget =
    room.phase === 'NIGHT' && player.initialRole === 'bomber'
      ? player.bomberTarget ?? null
      : undefined;

  const myGraveRobberResult =
    room.phase === 'NIGHT' && player.initialRole === 'grave_robber' && player.graveRobberChoice
      ? {
          graveyardIndex: player.graveRobberChoice.graveyardIndex,
          targetRole: player.graveRobberChoice.targetRole,
          success: player.graveRobberChoice.success,
        }
      : undefined;

  // Discussion & Voting counts
  const discussionReadyCount = room.players.filter((p) => p.isReady).length;
  const votingReadyCount = room.players.filter(
    (p) => p.votedFor !== null && p.votedFor !== undefined
  ).length;

  const publicPlayers = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    isHost: p.isHost,
    isReady: p.isReady,
    isConnected: p.isConnected,
    isExecuted: p.isExecuted,
  }));

  // Execution state
  const executionState =
    room.phase === 'EXECUTION'
      ? {
          executedPlayerIds: room.executedPlayerIds,
          isPeaceVillage: room.isPeaceVillage,
          executionStartedAt: room.executionStartedAt || Date.now(),
          fireStarted: Date.now() - (room.executionStartedAt || Date.now()) >= 3000,
          hunterRevengeNeededFor: room.hunterRevengeNeededFor,
          hunterRevengeResult: room.hunterRevengeResult,
          werewolfRevengeNeededFor: room.werewolfRevengeNeededFor,
          werewolfRevengeResult: room.werewolfRevengeResult,
        }
      : undefined;

  // Result state
  const resultInfo =
    room.phase === 'RESULT'
      ? {
          winnerTeam: room.winnerTeam!,
          coWinnerTeams: room.coWinnerTeams || [],
          winnerTitle: room.winnerTitle!,
          winnerReason: room.winnerReason!,
          graveyard: room.graveyard,
          thiefSwaps: room.thiefSwaps,
          hunterRevenge: room.hunterRevengeResult,
          werewolfRevenge: room.werewolfRevengeResult,
          bakerDeliveries: room.bakerDeliveries || [],
          bomberTargets: room.bomberTargets || [],
          graveRobberActions: room.graveRobberActions || [],
          twinsCopies: room.twinsCopies || [],
          allPlayers: room.players.map((p) => {
            let votedForName = '未投票';
            if (p.votedFor === 'PEACE') {
              votedForName = '🕊️ 平和村';
            } else if (p.votedFor) {
              const target = room.players.find((pl) => pl.id === p.votedFor);
              votedForName = target ? target.name : '不明';
            }
            const wasSwapped = room.thiefSwaps.some((s) => s.targetId === p.id);
            const deliveryReceived = (room.bakerDeliveries || []).find((d) => d.recipientId === p.id);
            const deliverySent = (room.bakerDeliveries || []).find((d) => d.bakerId === p.id);
            const bombReceived = (room.bomberTargets || []).find((b) => b.targetId === p.id);
            const bombSent = (room.bomberTargets || []).find((b) => b.bomberId === p.id);
            const grAction = (room.graveRobberActions || []).find((g) => g.playerId === p.id);
            const twinsCopy = (room.twinsCopies || []).find((t) => t.twinsId === p.id);
            return {
              id: p.id,
              name: p.name,
              initialRole: p.initialRole!,
              finalRole: p.currentRole!,
              votedFor: votedForName,
              isExecuted: !!p.isExecuted,
              swappedByThief: wasSwapped,
              receivedBread: !!deliveryReceived,
              bakerRecipientName: deliverySent ? deliverySent.recipientName : undefined,
              receivedBomb: !!bombReceived,
              bomberTargetName: bombSent ? bombSent.targetName : undefined,
              graveRobberSuccess: grAction ? grAction.success : undefined,
              graveRobberTargetRole: grAction ? grAction.targetRole : undefined,
              twinsCopiedRole: twinsCopy ? twinsCopy.copiedRole : undefined,
              twinsTargetName: twinsCopy ? twinsCopy.targetName : undefined,
            };
          }),
        }
      : undefined;

  return {
    roomId: room.roomId,
    phase: room.phase,
    myPlayerId: player.id,
    isHost: player.isHost,
    players: publicPlayers,
    roleCardsConfig: room.roleCardsConfig,
    totalRequiredCards: totalRequired,
    myInitialRole: room.phase !== 'LOBBY' && room.phase !== 'ROLE_CONFIG' ? player.initialRole : undefined,
    myKnownTeammates,
    myKnownGraveyard,
    mySeenWerewolf,
    myBombTarget,
    myGraveRobberResult,
    myNightTargetResult,
    hasSubmittedNightAction: !!player.nightSubmitted,
    discussionStartedAt: room.discussionStartedAt,
    discussionReadyCount,
    myDiscussionReady: player.isReady,
    votingReadyCount,
    myVoteTarget: player.votedFor || null,
    executionState,
    resultInfo,
    roomCustomImages: room.customImages,
    sharedMemo: room.sharedMemo,
    gameRound: room.gameRound || 1,
    lastPlayedRoleConfig: room.lastPlayedRoleConfig,
    hasReceivedBread: room.breadRecipientIds ? room.breadRecipientIds.includes(player.id) : false,
    hasReceivedBomb:
      room.phase === 'NIGHT' && room.bombTargetIds
        ? room.bombTargetIds.includes(player.id)
        : false,
  };
}

function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function processNightCompletion(room: InternalRoom) {
  // Sort thief actions by timestamp
  const thieves = room.players
    .filter((p) => p.initialRole === 'thief' && p.thiefChoice)
    .sort((a, b) => (a.thiefChoice!.timestamp || 0) - (b.thiefChoice!.timestamp || 0));

  const thiefSwaps: ThiefSwapHistory[] = [];

  for (const thief of thieves) {
    const targetId = thief.thiefChoice!.targetPlayerId;
    const target = room.players.find((p) => p.id === targetId);
    if (target && target.currentRole && thief.currentRole) {
      const stolenRole = target.currentRole;
      const thiefOriginalRole = thief.currentRole;

      target.currentRole = thiefOriginalRole;
      thief.currentRole = stolenRole;

      thiefSwaps.push({
        thiefId: thief.id,
        thiefName: thief.name,
        targetId: target.id,
        targetName: target.name,
        stolenRole,
      });
    }
  }

  room.thiefSwaps = thiefSwaps;

  // Grave Robber swaps execute AFTER Thief swaps so Thief still steals 'grave_robber'
  // while Grave Robber swaps their role with the chosen graveyard card (75% chance).
  const graveRobbers = room.players
    .filter((p) => p.initialRole === 'grave_robber' && p.graveRobberChoice)
    .sort((a, b) => (a.graveRobberChoice!.timestamp || 0) - (b.graveRobberChoice!.timestamp || 0));

  const graveRobberActions: GraveRobberActionHistory[] = [];
  for (const gr of graveRobbers) {
    const choice = gr.graveRobberChoice!;
    const idx = choice.graveyardIndex;
    const graveyardRole = room.graveyard[idx];
    graveRobberActions.push({
      playerId: gr.id,
      playerName: gr.name,
      graveyardIndex: idx,
      targetRole: choice.targetRole,
      success: choice.success,
    });
    if (choice.success && graveyardRole && gr.currentRole) {
      const prevRole = gr.currentRole;
      gr.currentRole = graveyardRole;
      room.graveyard[idx] = prevRole;
    }
  }
  room.graveRobberActions = graveRobberActions;

  // Twins copies execute AFTER Thief and Grave Robber swaps so Thief still steals 'twins'
  // and Twins receives the target's initial role (consistent with what Twins saw at night).
  // The copied player keeps their own role and is unaware they were copied.
  const twinsPlayers = room.players
    .filter((p) => p.initialRole === 'twins' && p.twinsChoice)
    .sort((a, b) => (a.twinsChoice!.timestamp || 0) - (b.twinsChoice!.timestamp || 0));

  const twinsCopies: TwinsCopyHistory[] = [];
  for (const twins of twinsPlayers) {
    const targetId = twins.twinsChoice!.targetPlayerId;
    const target = room.players.find((p) => p.id === targetId);
    if (target && target.initialRole) {
      const copiedRole = target.initialRole;
      twins.currentRole = copiedRole;
      twinsCopies.push({
        twinsId: twins.id,
        twinsName: twins.name,
        targetId: target.id,
        targetName: target.name,
        copiedRole,
      });
    }
  }
  room.twinsCopies = twinsCopies;

  // Reset ready flags for day discussion
  room.players.forEach((p) => {
    p.isReady = false;
  });

  if (room.discussionTimeout) {
    clearTimeout(room.discussionTimeout);
    room.discussionTimeout = undefined;
  }

  room.phase = 'DAY_DISCUSSION';
  room.discussionStartedAt = Date.now();

  // 10:00 (600 seconds) discussion timer -> automatically transition to voting when reached 00:00
  room.discussionTimeout = setTimeout(() => {
    if (room.phase === 'DAY_DISCUSSION') {
      transitionToVoting(room);
    }
  }, 600 * 1000);

  broadcastRoom(room);
}

function transitionToVoting(room: InternalRoom) {
  if (room.discussionTimeout) {
    clearTimeout(room.discussionTimeout);
    room.discussionTimeout = undefined;
  }
  room.phase = 'VOTING';
  room.players.forEach((p) => {
    p.isReady = false;
    p.votedFor = null;
  });
  broadcastRoom(room);
}

function processVotingCompletion(room: InternalRoom) {
  // Count votes (Mayor's final role vote counts as 2 votes)
  const voteCounts = new Map<string, number>();
  room.players.forEach((p) => {
    const target = p.votedFor || 'PEACE';
    const weight = p.currentRole === 'mayor' ? 2 : 1;
    voteCounts.set(target, (voteCounts.get(target) || 0) + weight);
  });

  const totalPlayers = room.players.length;
  const peaceVotes = voteCounts.get('PEACE') || 0;

  // Check if ALL players received the same vote count
  // E.g. 1 vote each for everyone
  const playerVoteEntries = room.players.map((p) => ({
    id: p.id,
    votes: voteCounts.get(p.id) || 0,
  }));

  const allPlayerVotesEqual =
    playerVoteEntries.length > 0 &&
    playerVoteEntries.every((entry) => entry.votes === playerVoteEntries[0].votes) &&
    peaceVotes === 0;

  let executedIds: string[] = [];
  let isPeace = false;

  if (allPlayerVotesEqual && totalPlayers > 1) {
    // "全員の投票数が同じ場合は平和村とし、誰も処刑しない"
    isPeace = true;
    executedIds = [];
  } else {
    // Find highest vote count
    let maxCount = 0;
    voteCounts.forEach((count) => {
      if (count > maxCount) maxCount = count;
    });

    if (peaceVotes === maxCount && peaceVotes > 0) {
      // Peace Village got highest votes!
      // Check if any player also tied with peace: rule specifies "平和村の場合は「平和村に投票された」と表示する"
      isPeace = true;
      executedIds = [];
    } else {
      // Find all players who received maxCount
      const topPlayers = playerVoteEntries.filter((e) => e.votes === maxCount);
      if (topPlayers.length > 0) {
        executedIds = topPlayers.map((tp) => tp.id);
      }
    }
  }

  room.executedPlayerIds = executedIds;
  room.votedExecutedPlayerIds = [...executedIds];
  room.isPeaceVillage = isPeace;
  room.players.forEach((p) => {
    p.isExecuted = executedIds.includes(p.id);
  });

  room.phase = 'EXECUTION';
  room.executionStartedAt = Date.now();
  room.hunterRevengeNeededFor = null;
  room.hunterRevengeResult = null;
  room.werewolfRevengeNeededFor = null;
  room.werewolfRevengeResult = null;

  // Check if any executed player has the Hunter role (final role)
  const executedHunter = room.players.find(
    (p) => executedIds.includes(p.id) && p.currentRole === 'hunter'
  );

  if (executedHunter) {
    room.hunterRevengeNeededFor = {
      hunterId: executedHunter.id,
      hunterName: executedHunter.name,
    };
  }

  // Check if Red Riding Hood is set among players and a Werewolf/Great Werewolf was executed
  const redRidingHoodInPlayers = room.players.some((p) => p.currentRole === 'red_riding_hood');
  const executedWolves = room.players.filter(
    (p) =>
      executedIds.includes(p.id) &&
      (p.currentRole === 'werewolf' || p.currentRole === 'great_werewolf')
  );

  if (redRidingHoodInPlayers && executedWolves.length > 0) {
    // If multiple wolves were executed, prefer the wolf seen by Red Riding Hood
    const seenWolf = executedWolves.find((w) =>
      room.redRidingHoodSeenWolfIds?.includes(w.id)
    );
    const chosenWolf = seenWolf || executedWolves[0];
    room.werewolfRevengeNeededFor = {
      wolfId: chosenWolf.id,
      wolfName: chosenWolf.name,
      wolfRole: chosenWolf.currentRole!,
    };
  }

  broadcastRoom(room);

  // If neither hunter revenge nor werewolf revenge is needed, automatically schedule evaluation after fire animation
  if (!room.hunterRevengeNeededFor && !room.werewolfRevengeNeededFor) {
    const delay = room.isPeaceVillage ? 3500 : 4500;
    setTimeout(() => {
      if (room.phase === 'EXECUTION') {
        evaluateGameResult(room);
      }
    }, delay);
  }
}

function checkNightProgress(room: InternalRoom) {
  if (room.phase !== 'NIGHT') return;
  const connectedPlayers = room.players.filter((p) => p.isConnected);
  if (connectedPlayers.length === 0) return;

  const allConnectedSubmitted = connectedPlayers.every((p) => p.nightSubmitted);
  const allPlayersAccountedFor = room.players.every((p) => p.nightSubmitted || !p.isConnected);

  if (allConnectedSubmitted && allPlayersAccountedFor) {
    processNightCompletion(room);
  } else {
    broadcastRoom(room);
  }
}

function checkDiscussionProgress(room: InternalRoom) {
  if (room.phase !== 'DAY_DISCUSSION') return;
  const connectedPlayers = room.players.filter((p) => p.isConnected);
  if (connectedPlayers.length === 0) return;

  const allConnectedReady = connectedPlayers.every((p) => p.isReady);
  const allPlayersAccountedFor = room.players.every((p) => p.isReady || !p.isConnected);

  if (allConnectedReady && allPlayersAccountedFor) {
    transitionToVoting(room);
  } else {
    broadcastRoom(room);
  }
}

function checkVotingProgress(room: InternalRoom) {
  if (room.phase !== 'VOTING') return;
  const connectedPlayers = room.players.filter((p) => p.isConnected);
  if (connectedPlayers.length === 0) return;

  const allConnectedVoted = connectedPlayers.every(
    (p) => p.votedFor !== null && p.votedFor !== undefined
  );
  const allPlayersAccountedFor = room.players.every(
    (p) => (p.votedFor !== null && p.votedFor !== undefined) || !p.isConnected
  );

  if (allConnectedVoted && allPlayersAccountedFor) {
    processVotingCompletion(room);
  } else {
    broadcastRoom(room);
  }
}

function evaluateGameResult(room: InternalRoom) {
  const executedPlayers = room.players.filter((p) => p.isExecuted);
  const revenge = room.hunterRevengeResult;
  const wolfRevenge = room.werewolfRevengeResult;

  // Bomber win condition check: a player who had a bomb planted on them was executed by vote
  const votedExecutedIds = room.votedExecutedPlayerIds || room.executedPlayerIds || [];
  const executedBombedTargets = (room.bomberTargets || []).filter((bt) =>
    votedExecutedIds.includes(bt.targetId)
  );
  const bomberWon = executedBombedTargets.length > 0;
  const bombedTargetNames = executedBombedTargets.map((b) => `【${b.targetName}】`).join('・');
  room.coWinnerTeams = [];

  // 0. Red Riding Hood rule (Werewolf revenge snipes Red Riding Hood):
  // "赤ずきんが人狼に道連れにされた場合、人狼陣営の勝利（村人陣営の敗北）"
  if (wolfRevenge && wolfRevenge.targetRole === 'red_riding_hood') {
    const wolfRoleName = ROLES[wolfRevenge.wolfRole]?.name || '人狼';
    if (bomberWon) {
      room.winnerTeam = 'bomber';
      room.coWinnerTeams = ['werewolf'];
      room.winnerTitle = 'ボマー＆人狼陣営の勝利！';
      room.winnerReason = `爆弾を仕掛けられた${bombedTargetNames}が処刑され、さらに処刑された${wolfRoleName}【${wolfRevenge.wolfName}】が赤ずきん【${wolfRevenge.targetName}】を道連れにしたため、ボマーと人狼陣営の勝利です！`;
    } else {
      room.winnerTeam = 'werewolf';
      room.winnerTitle = '人狼陣営の勝利！';
      room.winnerReason = `処刑された${wolfRoleName}【${wolfRevenge.wolfName}】が道連れにした【${wolfRevenge.targetName}】は赤ずきんでした！人狼陣営の逆転勝利！`;
    }
    finishGame(room);
    return;
  }

  // 1. Hunter revenge rules:
  // "道連れで処刑されたプレイヤーが人狼陣営だった場合、村人陣営の勝利とする。
  //  道連れで処刑されたプレイヤーが吊人だった場合は、人狼陣営の勝利とする。"
  if (revenge) {
    const revengeRole = revenge.targetRole;
    if (revengeRole === 'werewolf' || revengeRole === 'great_werewolf') {
      if (bomberWon) {
        room.winnerTeam = 'bomber';
        room.coWinnerTeams = ['villager'];
        room.winnerTitle = 'ボマー＆村人陣営の勝利！';
        room.winnerReason = `爆弾を仕掛けられた${bombedTargetNames}が処刑され、さらに狩人【${revenge.hunterName}】が人狼陣営【${revenge.targetName}】を道連れにしたため、ボマーと村人陣営の勝利です！`;
      } else {
        room.winnerTeam = 'villager';
        room.winnerTitle = '村人陣営の勝利！';
        room.winnerReason = `狩人【${revenge.hunterName}】が道連れにした【${revenge.targetName}】は人狼陣営でした！村人陣営の逆転勝利！`;
      }
      finishGame(room);
      return;
    } else if (revengeRole === 'tanner') {
      if (bomberWon) {
        room.winnerTeam = 'bomber';
        room.coWinnerTeams = ['werewolf'];
        room.winnerTitle = 'ボマー＆人狼陣営の勝利！';
        room.winnerReason = `爆弾を仕掛けられた${bombedTargetNames}が処刑され、さらに狩人【${revenge.hunterName}】の道連れが吊人【${revenge.targetName}】だったため、ボマーと人狼陣営の勝利です！`;
      } else {
        room.winnerTeam = 'werewolf';
        room.winnerTitle = '人狼陣営の勝利！';
        room.winnerReason = `狩人【${revenge.hunterName}】の道連れが吊人【${revenge.targetName}】だったため、人狼陣営の勝利となりました！`;
      }
      finishGame(room);
      return;
    }
  }

  // 2 & 3. Check Tanner and Werewolf execution conditions
  const executedTanner = executedPlayers.find(
    (p) => p.currentRole === 'tanner' && wolfRevenge?.targetId !== p.id
  );
  const executedWerewolf = executedPlayers.find(
    (p) => p.currentRole === 'werewolf' || p.currentRole === 'great_werewolf'
  );

  // Bomber victory (solo or co-win with Villager / Tanner when Thief swapped or tie-vote)
  if (bomberWon) {
    const coWinners: Team[] = [];
    if (executedWerewolf) coWinners.push('villager');
    if (executedTanner) coWinners.push('tanner');

    room.winnerTeam = 'bomber';
    room.coWinnerTeams = coWinners;

    if (executedWerewolf && executedTanner) {
      room.winnerTitle = 'ボマー＆村人＆吊人陣営の勝利！';
      room.winnerReason = `爆弾を仕掛けられた${bombedTargetNames}の処刑に加え、人狼と吊人も処刑されたため、ボマー・村人・吊人の同時勝利です！`;
    } else if (executedWerewolf) {
      room.winnerTitle = 'ボマー＆村人陣営の勝利！';
      room.winnerReason = `爆弾を仕掛けられた${bombedTargetNames}（人狼陣営【${executedWerewolf.name}】）が投票で処刑されたため、ボマーと村人陣営の勝利です！`;
    } else if (executedTanner) {
      room.winnerTitle = 'ボマー＆吊人の勝利！';
      room.winnerReason = `爆弾を仕掛けられた${bombedTargetNames}（吊人【${executedTanner.name}】）が投票で処刑されたため、ボマーと吊人の勝利です！`;
    } else {
      room.winnerTitle = 'ボマーの勝利！';
      room.winnerReason = `ボマーが爆弾を仕掛けた${bombedTargetNames}が投票によって処刑されたため、ボマーの勝利です！`;
    }
    finishGame(room);
    return;
  }

  // 2. Tanner condition (without Bomber win):
  if (executedTanner) {
    room.winnerTeam = 'tanner';
    room.winnerTitle = '吊人陣営の単独勝利！';
    room.winnerReason = `吊人（てるてる）【${executedTanner.name}】が処刑されたため、吊人の単独勝利です！`;
    finishGame(room);
    return;
  }

  // 3. Werewolf condition (without Bomber win):
  if (executedWerewolf) {
    room.winnerTeam = 'villager';
    room.winnerTitle = '村人陣営の勝利！';
    room.winnerReason = `人狼陣営の【${executedWerewolf.name}】が処刑されたため、村人陣営の勝利です！`;
    finishGame(room);
    return;
  }

  // If no werewolves were executed:
  // Were there any werewolves among the living players?
  const werewolvesInVillage = room.players.filter(
    (p) => p.currentRole === 'werewolf' || p.currentRole === 'great_werewolf'
  );
  const madmanInVillage = room.players.some((p) => p.currentRole === 'madman');

  if (werewolvesInVillage.length === 0 && room.isPeaceVillage) {
    // Peace Village and no werewolves existed (Madman also wins as Villager team):
    room.winnerTeam = 'villager';
    room.winnerTitle = madmanInVillage
      ? '村人陣営＆狂人の勝利！（平和村達成）'
      : '村人陣営の勝利！（平和村達成）';
    room.winnerReason = madmanInVillage
      ? '村に人狼・大狼が1人もおらず、誰も処刑されなかったため、平和村となり村人陣営と狂人の勝利です！'
      : '村に人狼・大狼が1人もおらず、誰も処刑されなかったため、平和村となり村人陣営の勝利です！';
  } else if (werewolvesInVillage.length > 0) {
    room.winnerTeam = 'werewolf';
    room.winnerTitle = '人狼陣営の勝利！';
    room.winnerReason = madmanInVillage
      ? '人狼・大狼が1人も処刑されなかったため、人狼陣営と狂人の勝利です！'
      : '人狼・大狼が1人も処刑されなかったため、人狼陣営の完全勝利です！';
  } else {
    // No werewolves, but someone was executed:
    room.winnerTeam = 'werewolf';
    room.winnerTitle = madmanInVillage
      ? '人狼陣営の勝利！（村人・狂人敗北）'
      : '人狼陣営の勝利！';
    room.winnerReason = madmanInVillage
      ? '村に人狼・大狼がおらず狂人も村人陣営でしたが、平和村を達成できず処刑を行ってしまったため敗北しました。'
      : '人狼がいない平和村だったにもかかわらず、無実の村人を処刑してしまったため敗北しました。';
  }

  finishGame(room);
}

function finishGame(room: InternalRoom) {
  room.phase = 'RESULT';
  broadcastRoom(room);
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  let customOgpBuffer: Buffer | null = null;
  let customOgpMime = 'image/jpeg';
  let ogpVersion = Date.now();

  const publicBannerPath = path.resolve(__dirname, 'public', 'ogp_banner.jpg');
  if (fs.existsSync(publicBannerPath)) {
    try {
      customOgpBuffer = fs.readFileSync(publicBannerPath);
    } catch (e) {
      console.error('Failed reading banner:', e);
    }
  }

  // Dynamic OGP banner serving route with fast cache
  app.get(['/ogp_banner.jpg', '/ogp.jpg'], (_req, res) => {
    if (customOgpBuffer) {
      res.setHeader('Content-Type', customOgpMime);
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.send(customOgpBuffer);
    }
    if (fs.existsSync(publicBannerPath)) {
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.sendFile(publicBannerPath);
    }
    res.status(404).send('Banner not found');
  });

  // Dedicated HTML download page (avoids iframe sandbox / preview interception)
  app.get('/download', (_req, res) => {
    const zipPath = path.resolve(__dirname, 'public', 'project.zip');
    if (!fs.existsSync(zipPath)) {
      try {
        execSync('python3 scripts/build-zip.py', { cwd: __dirname, timeout: 30000 });
      } catch (e) {
        console.error('Failed rebuilding zip for /download page:', e);
      }
    }
    const zipSizeMb = fs.existsSync(zipPath)
      ? (fs.statSync(zipPath).size / (1024 * 1024)).toFixed(1)
      : null;
    const dlUrl = `/project.zip?t=${Date.now()}`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>わんナイト人狼 最新ZIPダウンロード</title>
  <style>
    body {
      background: #020617;
      color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 16px;
      box-sizing: border-box;
    }
    .card {
      background: #0f172a;
      border: 2px solid rgba(245, 158, 11, 0.5);
      border-radius: 24px;
      max-width: 480px;
      width: 100%;
      padding: 32px 24px;
      text-align: center;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .btn {
      display: inline-block;
      width: 100%;
      box-sizing: border-box;
      padding: 16px 20px;
      background: linear-gradient(to right, #f59e0b, #ea580c);
      color: #020617;
      font-weight: 900;
      font-size: 16px;
      border-radius: 16px;
      text-decoration: none;
      margin-top: 20px;
      box-shadow: 0 10px 15px -3px rgba(245, 158, 11, 0.3);
      cursor: pointer;
    }
    .btn:hover { filter: brightness(1.1); }
    .note { color: #94a3b8; font-size: 12px; margin-top: 16px; line-height: 1.6; }
    .badge {
      display: inline-block;
      background: rgba(245, 158, 11, 0.2);
      color: #fde68a;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: bold;
      margin-bottom: 12px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size: 42px; margin-bottom: 8px;">📦</div>
    <div class="badge">🐾 最新バージョン v1.1.1${zipSizeMb ? `（約 ${zipSizeMb} MB）` : ''}</div>
    <h2 style="margin: 0 0 8px; color: #fde68a; font-size: 20px;">わんナイト人狼 完全版ZIP</h2>
    <p style="color: #cbd5e1; font-size: 13px; margin: 0 0 16px; line-height: 1.6;">
      現在設定されているイラスト（アプリアイコン、役職カード、SNSサムネイル）が初期ファイルとして組み込まれた最新プロジェクトです。
    </p>
    <a href="${dlUrl}" download="wan-night-werewolf-v1.1.1.zip" class="btn" id="dlBtn">
      💾 ZIPファイルをダウンロードする
    </a>
    <div class="note">
      ※ダウンロードが始まらない場合は、上のボタンを押してください。<br>
      ファイル名: <code>wan-night-werewolf-v1.1.1.zip</code>
    </div>
  </div>
  <script>
    (function() {
      var params = new URLSearchParams(window.location.search);
      if (params.get('auto') === '1' || document.referrer) {
        setTimeout(function() {
          window.location.assign('${dlUrl}');
        }, 300);
      }
    })();
  </script>
</body>
</html>`);
  });

  // Explicit fresh download endpoint for latest source ZIP (avoids browser / CDN caching)
  app.get(['/download-project', '/project.zip', '/download-latest.zip'], (_req, res) => {
    const zipPath = path.resolve(__dirname, 'public', 'project.zip');
    if (!fs.existsSync(zipPath)) {
      try {
        execSync('python3 scripts/build-zip.py', { cwd: __dirname, timeout: 30000 });
      } catch (e) {
        console.error('Failed rebuilding zip on demand:', e);
      }
    }
    if (fs.existsSync(zipPath)) {
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="wan-night-werewolf-v1.1.1.zip"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      return res.sendFile(zipPath);
    }
    res.status(404).send('Project zip not found');
  });

  // Serve public static assets (including ogp_banner.jpg)
  app.use(express.static(path.resolve(__dirname, 'public'), { maxAge: '1d' }));

  function isSocialCrawler(userAgent?: string): boolean {
    if (!userAgent) return false;
    const ua = userAgent.toLowerCase();
    // Real users on mobile LINE in-app browser have "mobile", "safari", and "line/XX"
    // They are REAL HUMAN USERS, not link crawlers!
    if (ua.includes('mobile') && ua.includes('safari') && !ua.includes('spider') && !ua.includes('bot')) {
      return false;
    }
    return (
      ua.includes('linespider') ||
      ua.includes('line-poker') ||
      ua.includes('facebookexternalhit') ||
      ua.includes('facebot') ||
      ua.includes('twitterbot') ||
      ua.includes('slackbot') ||
      ua.includes('discordbot') ||
      ua.includes('whatsapp') ||
      ua.includes('telegrambot') ||
      ua.includes('skypeuripreview') ||
      ua.includes('applebot') ||
      ua.includes('googlebot') ||
      ua.includes('bingbot') ||
      ua.includes('crawler') ||
      ua.includes('spider')
    );
  }

  function renderOgpHtml(req: express.Request): string {
    const host =
      (req.headers['x-forwarded-host'] as string) ||
      req.get('host') ||
      'ais-pre-z5hj5kj2d4v2rofolad7gz-378023332687.asia-northeast1.run.app';
    const protocol = (req.headers['x-forwarded-proto'] as string) || 'https';
    const baseUrl = `${protocol}://${host}`;
    const ogImageUrl = `${baseUrl}/ogp_banner.jpg?v=${ogpVersion}`;
    const rawRoom = typeof req.query.room === 'string' ? req.query.room.replace(/[^0-9]/g, '').slice(0, 2) : '';
    const targetGameUrl = rawRoom ? `/?room=${rawRoom}&from_entry=1` : '/';
    const canonicalUrl = `${baseUrl}${req.originalUrl}`;

    return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>わんナイト人狼</title>
  <meta name="description" content="みんなで遊べるオンライン推理ゲーム">
  
  <!-- OpenGraph for LINE and Social Networks -->
  <meta property="og:title" content="わんナイト人狼">
  <meta property="og:description" content="みんなで遊べるオンライン推理ゲーム">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${ogImageUrl}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="わんナイト人狼">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="わんナイト人狼">
  <meta name="twitter:description" content="みんなで遊べるオンライン推理ゲーム">
  <meta name="twitter:image" content="${ogImageUrl}">
  <link rel="icon" type="image/jpeg" href="/ogp_banner.jpg">
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      background: #020617;
      color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      max-width: 420px;
      width: 100%;
      background: #0f172a;
      border: 2px solid rgba(245, 158, 11, 0.4);
      border-radius: 28px;
      overflow: hidden;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
      text-align: center;
    }
    .banner {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      display: block;
    }
    .content {
      padding: 24px 20px;
    }
    h1 {
      margin: 0 0 6px;
      font-size: 26px;
      color: #fde68a;
      font-weight: 900;
      letter-spacing: -0.02em;
    }
    p {
      margin: 0 0 18px;
      font-size: 14px;
      color: #94a3b8;
      font-weight: 700;
    }
    .room-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.4);
      border-radius: 14px;
      padding: 8px 16px;
      font-size: 14px;
      font-weight: 800;
      margin-bottom: 20px;
    }
    .btn {
      display: block;
      width: 100%;
      background: linear-gradient(135deg, #f59e0b, #ea580c);
      color: #020617;
      font-weight: 900;
      font-size: 16px;
      padding: 16px;
      border-radius: 18px;
      text-decoration: none;
      box-shadow: 0 10px 25px -5px rgba(245, 158, 11, 0.4);
      cursor: pointer;
      border: none;
    }
    .btn:active {
      transform: scale(0.98);
    }
    .footer {
      margin-top: 16px;
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="card">
    <img src="${ogImageUrl}" alt="わんナイト人狼" class="banner" />
    <div class="content">
      <h1>わんナイト人狼 🐾</h1>
      <p>みんなで遊べるオンライン推理ゲーム</p>
      ${
        rawRoom
          ? `<div class="room-badge">🐾 部屋コード: <strong style="font-size:18px; color:#fef08a;">${rawRoom}</strong></div>`
          : ''
      }
      <a href="${targetGameUrl}" class="btn">
        ${rawRoom ? `部屋【${rawRoom}】に参加する 🐾` : 'ゲームに参加する 🐾'}
      </a>
      <div class="footer">ブラウザでそのまま遊べる完全無料ワンコ人狼</div>
    </div>
  </div>
</body>
</html>`;
  }

  // Public entry route for LINE / SNS crawler & preview
  app.get('/entry', (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(renderOgpHtml(req));
  });

  // Crawler interceptor on root paths: only triggers for real bot crawlers, never for real users
  app.get(['/', '/index.html'], (req, res, next) => {
    if (!req.query.from_entry && isSocialCrawler(req.headers['user-agent'])) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(renderOgpHtml(req));
    }
    next();
  });

  // Health check endpoint for Render / Cloud hosting
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', uptime: process.uptime() });
  });

  // API to upload custom OGP thumbnail (for LINE/Discord/SNS link preview)
  app.post('/api/upload-ogp', (req, res) => {
    try {
      const { image } = req.body;
      if (!image || typeof image !== 'string') {
        return res.status(400).json({ error: '画像データが見つかりません' });
      }

      const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;
      let mime = 'image/jpeg';
      if (matches && matches.length === 3) {
        mime = matches[1];
        buffer = Buffer.from(matches[2], 'base64');
      } else {
        buffer = Buffer.from(image, 'base64');
      }

      customOgpBuffer = buffer;
      customOgpMime = mime;
      ogpVersion = Date.now();

      // Save to public and dist
      const publicPath = path.resolve(__dirname, 'public', 'ogp_banner.jpg');
      fs.writeFileSync(publicPath, buffer);
      fs.writeFileSync(path.resolve(__dirname, 'public', 'ogp.jpg'), buffer);

      if (fs.existsSync(path.resolve(__dirname, 'dist'))) {
        fs.writeFileSync(path.resolve(__dirname, 'dist', 'ogp_banner.jpg'), buffer);
        fs.writeFileSync(path.resolve(__dirname, 'dist', 'ogp.jpg'), buffer);
      }

      return res.json({ success: true, timestamp: ogpVersion });
    } catch (err: any) {
      console.error('Error saving OGP image:', err);
      return res.status(500).json({ error: '画像の保存に失敗しました' });
    }
  });

  // API to reset OGP thumbnail to default
  app.post('/api/reset-ogp', (_req, res) => {
    try {
      ogpVersion = Date.now();
      const defaultBackup = path.resolve(__dirname, 'public', 'ogp_banner_default.jpg');
      const publicPath = path.resolve(__dirname, 'public', 'ogp_banner.jpg');
      if (fs.existsSync(defaultBackup)) {
        const defaultBuf = fs.readFileSync(defaultBackup);
        customOgpBuffer = defaultBuf;
        customOgpMime = 'image/jpeg';
        fs.writeFileSync(publicPath, defaultBuf);
        fs.writeFileSync(path.resolve(__dirname, 'public', 'ogp.jpg'), defaultBuf);
        if (fs.existsSync(path.resolve(__dirname, 'dist'))) {
          fs.writeFileSync(path.resolve(__dirname, 'dist', 'ogp_banner.jpg'), defaultBuf);
          fs.writeFileSync(path.resolve(__dirname, 'dist', 'ogp.jpg'), defaultBuf);
        }
      }
      return res.json({ success: true, timestamp: ogpVersion });
    } catch (err: any) {
      return res.status(500).json({ error: 'リセットに失敗しました' });
    }
  });

  // API to get OGP status
  app.get('/api/ogp-status', (_req, res) => {
    res.json({
      timestamp: ogpVersion,
    });
  });

  // Simple room check API
  app.get('/api/room/:code', (req, res) => {
    const code = req.params.code.toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ exists: false });
    }
    return res.json({
      exists: true,
      playerCount: room.players.length,
      phase: room.phase,
    });
  });

  // Active rooms list API (for RoomSelectModal)
  app.get('/api/active-rooms', (_req, res) => {
    const list: Array<{ code: string; playerCount: number; phase: string }> = [];
    rooms.forEach((r, code) => {
      if (r.players.length > 0) {
        list.push({
          code,
          playerCount: r.players.length,
          phase: r.phase,
        });
      }
    });
    list.sort((a, b) => a.code.localeCompare(b.code));
    return res.json({ rooms: list });
  });

  function decodeBase64Image(dataUrl: string): Buffer {
    const matches = dataUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (matches && matches.length === 3) {
      return Buffer.from(matches[2], 'base64');
    }
    return Buffer.from(dataUrl, 'base64');
  }

  // API to bake all current custom images directly into the codebase and generate the latest downloadable ZIP!
  app.post('/api/bake-custom-images', (req, res) => {
    try {
      const { avatar, roles, ogp } = req.body;
      let hasChanges = false;

      // 1. Avatar
      if (avatar && typeof avatar === 'string') {
        const buf = decodeBase64Image(avatar);
        const avatarPath = path.resolve(__dirname, 'src', 'assets', 'images', 'anime_wolf_avatar_1791112852812.jpg');
        fs.writeFileSync(avatarPath, buf);
        hasChanges = true;
      }

      // 2. Roles
      const roleFileMap: Record<string, string> = {
        villager: 'anime_villager_1791111579756.jpg',
        seer: 'anime_seer_1791111597572.jpg',
        thief: 'anime_thief_1791111613085.jpg',
        hunter: 'anime_hunter_1791111627794.jpg',
        baker: 'anime_baker.png',
        red_riding_hood: 'anime_red_riding_hood.png',
        mayor: 'anime_mayor.png',
        grave_robber: 'anime_grave_robber.png',
        twins: 'anime_twins.png',
        werewolf: 'anime_werewolf_1791111641708.jpg',
        great_werewolf: 'anime_greatwolf_1791111655849.jpg',
        madman: 'anime_madman.png',
        tanner: 'anime_tanner_1791111671092.jpg',
        bomber: 'anime_bomber.png',
      };

      if (roles && typeof roles === 'object') {
        for (const [rid, dataUrl] of Object.entries(roles)) {
          if (roleFileMap[rid] && typeof dataUrl === 'string') {
            const buf = decodeBase64Image(dataUrl);
            const targetPath = path.resolve(__dirname, 'src', 'assets', 'images', roleFileMap[rid]);
            fs.writeFileSync(targetPath, buf);
            hasChanges = true;
          }
        }
      }

      // 3. OGP
      if (ogp && typeof ogp === 'string') {
        const buf = decodeBase64Image(ogp);
        customOgpBuffer = buf;
        customOgpMime = 'image/jpeg';
        ogpVersion = Date.now();
        fs.writeFileSync(path.resolve(__dirname, 'public', 'ogp_banner.jpg'), buf);
        fs.writeFileSync(path.resolve(__dirname, 'public', 'ogp.jpg'), buf);
        fs.writeFileSync(path.resolve(__dirname, 'src', 'assets', 'images', 'ogp_werewolf_banner_1791241420723.jpg'), buf);
        hasChanges = true;
      }

      // 4. Update VERSION.txt
      const versionTxt = `Wan-Night Werewolf (わんナイト人狼)
Version: 1.1.1
Build: 2026-10-14 (Custom Assets Baked)

Included Features:
- Real-time room custom illustrations synchronization (Host to all room members)
- In-app baking of current role illustrations, avatar, and OGP into default files
- Direct in-app source ZIP download (v1.1.1)
- Mobile 1-screen viewport optimization
- 2-digit room code system (10-99)
`;
      fs.writeFileSync(path.resolve(__dirname, 'VERSION.txt'), versionTxt);

      // 5. Rebuild project.zip
      execSync('python3 scripts/build-zip.py', { cwd: __dirname, timeout: 30000 });

      return res.json({
        success: true,
        version: '1.1.1',
        hasChanges,
        timestamp: Date.now(),
      });
    } catch (err: any) {
      console.error('Error baking custom images:', err);
      return res.status(500).json({ error: '画像の保存とZIPの生成に失敗しました: ' + (err as any).message });
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    let currentRoomId: string | null = null;
    let currentPlayerId: string | null = null;

    ws.on('message', (data: string) => {
      try {
        const action: ClientAction = JSON.parse(data.toString());

        if (action.type === 'JOIN_ROOM') {
          const isCreating = !action.roomId || !action.roomId.trim();
          let roomId = '';
          if (isCreating) {
            roomId = generateRoomCode();
          } else {
            roomId = action.roomId.replace(/[^0-9]/g, '').slice(0, 2);
          }

          if (!isCreating && (!roomId || roomId.length !== 2)) {
            ws.send(
              JSON.stringify({
                error: '部屋コードは2桁の数字（例: 42）を入力してくださいワン。',
              })
            );
            return;
          }

          let room = rooms.get(roomId);

          if (!room) {
            // Create new room (first player becomes host)
            room = {
              roomId,
              createdAt: Date.now(),
              phase: 'LOBBY',
              players: [],
              roleCardsConfig: getDefaultRoleConfig(3),
              graveyard: [],
              thiefSwaps: [],
              executedPlayerIds: [],
              isPeaceVillage: false,
              kickedPlayerIds: new Set<string>(),
            };
            rooms.set(roomId, room);
          }

          let player: InternalPlayer | undefined;
          if (action.playerId) {
            // Check if this player was kicked from this room
            if (room.kickedPlayerIds?.has(action.playerId)) {
              ws.send(
                JSON.stringify({
                  kicked: true,
                  error: 'この部屋から追放されているため再入室できませんワン。',
                })
              );
              return;
            }
            player = room.players.find((p) => p.id === action.playerId);
          }

          if (player) {
            // Reconnect existing player
            const oldWs = player.ws;
            player.name = action.playerName || player.name;
            player.isConnected = true;
            player.ws = ws;

            // Close any old stale websocket connection for this player
            if (oldWs && oldWs !== ws && oldWs.readyState === WebSocket.OPEN) {
              try {
                oldWs.close();
              } catch (_) {}
            }
          } else {
            // Check if player limit reached (max 8)
            if (room.players.length >= 8) {
              ws.send(JSON.stringify({ error: '定員（8名）に達しています' }));
              return;
            }

            const isFirst = room.players.length === 0;
            player = {
              id: action.playerId || `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: action.playerName || `プレイヤー${room.players.length + 1}`,
              isHost: isFirst,
              isReady: false,
              isConnected: true,
              ws,
            };
            room.players.push(player);
            if (
              room.lastPlayedRoleConfig &&
              room.lastPlayedPlayerCount === room.players.length &&
              Object.values(room.lastPlayedRoleConfig).reduce((a, b) => a + b, 0) === room.players.length + 2
            ) {
              room.roleCardsConfig = { ...room.lastPlayedRoleConfig };
            } else {
              room.roleCardsConfig = getDefaultRoleConfig(room.players.length);
            }
          }

          // If custom images were sent during join, store them into the room
          if (action.customImages && (player.isHost || !room.customImages)) {
            room.customImages = {
              ...(room.customImages || {}),
              ...action.customImages,
              roles: {
                ...(room.customImages?.roles || {}),
                ...(action.customImages.roles || {}),
              },
            };
          }

          currentRoomId = roomId;
          currentPlayerId = player.id;

          broadcastRoom(room);

          // Check if reconnect completes pending phase
          if (room.phase === 'NIGHT') {
            checkNightProgress(room);
          } else if (room.phase === 'DAY_DISCUSSION') {
            checkDiscussionProgress(room);
          } else if (room.phase === 'VOTING') {
            checkVotingProgress(room);
          }
          return;
        }

        if (!currentRoomId || !currentPlayerId) return;
        const room = rooms.get(currentRoomId);
        if (!room) return;
        const player = room.players.find((p) => p.id === currentPlayerId);
        if (!player) return;

        if (action.type === 'SYNC_CUSTOM_IMAGES') {
          if (player.isHost && action.customImages) {
            room.customImages = {
              ...(room.customImages || {}),
              ...action.customImages,
              roles: {
                ...(room.customImages?.roles || {}),
                ...(action.customImages.roles || {}),
              },
            };
            broadcastRoom(room);
          }
          return;
        }

        if (action.type === 'START_ROLE_CONFIG') {
          if (!player.isHost) return;
          if (room.players.length < 3 || room.players.length > 8) return;
          room.phase = 'ROLE_CONFIG';

          // If playing again in the same room with the same number of players, pre-select previous roles!
          if (
            room.lastPlayedRoleConfig &&
            room.lastPlayedPlayerCount === room.players.length &&
            Object.values(room.lastPlayedRoleConfig).reduce((a, b) => a + b, 0) === room.players.length + 2
          ) {
            room.roleCardsConfig = { ...room.lastPlayedRoleConfig };
          } else {
            const currentSum = Object.values(room.roleCardsConfig || {}).reduce((a, b) => a + b, 0);
            if (currentSum !== room.players.length + 2) {
              room.roleCardsConfig = getDefaultRoleConfig(room.players.length);
            }
          }
          broadcastRoom(room);
          return;
        }

        if (action.type === 'SET_ROLE_CONFIG') {
          if (!player.isHost) return;
          if ((action.config.twins || 0) > 0 && (action.config.bomber || 0) > 0) {
            return;
          }
          room.roleCardsConfig = action.config;
          broadcastRoom(room);
          return;
        }

        if (action.type === 'START_NIGHT') {
          if (!player.isHost) return;
          const totalCards = Object.values(room.roleCardsConfig).reduce((a, b) => a + b, 0);
          const required = room.players.length + 2;
          if (totalCards !== required) return;
          if ((room.roleCardsConfig.twins || 0) > 0 && (room.roleCardsConfig.bomber || 0) > 0) {
            return;
          }

          // Remember the roles played in this game for instant replay
          room.lastPlayedRoleConfig = { ...room.roleCardsConfig };
          room.lastPlayedPlayerCount = room.players.length;

          // Assemble card deck
          const deck: RoleId[] = [];
          for (const [roleId, count] of Object.entries(room.roleCardsConfig)) {
            for (let i = 0; i < count; i++) {
              deck.push(roleId as RoleId);
            }
          }

          const shuffled = shuffle(deck);

          // Deal cards
          room.players.forEach((p, idx) => {
            p.initialRole = shuffled[idx];
            p.currentRole = shuffled[idx];
            p.isReady = false;
            p.nightSubmitted = false;
            p.seerChoice = undefined;
            p.thiefChoice = undefined;
            p.graveRobberChoice = undefined;
            p.twinsChoice = undefined;
            p.redRidingHoodSeenWolf = undefined;
            p.bomberTarget = undefined;
            p.votedFor = null;
            p.isExecuted = false;
          });

          room.graveyard = [shuffled[room.players.length], shuffled[room.players.length + 1]];
          room.thiefSwaps = [];
          room.graveRobberActions = [];
          room.twinsCopies = [];
          room.sharedMemo = undefined;
          room.gameRound = (room.gameRound || 0) + 1;
          room.redRidingHoodSeenWolfIds = [];
          room.votedExecutedPlayerIds = [];
          room.coWinnerTeams = [];

          // Red Riding Hood logic: spot 1 random werewolf/great_werewolf among players
          const redRidingHoodPlayers = room.players.filter(
            (p) => p.initialRole === 'red_riding_hood'
          );
          const werewolfPlayers = room.players.filter(
            (p) => p.initialRole === 'werewolf' || p.initialRole === 'great_werewolf'
          );
          for (const rr of redRidingHoodPlayers) {
            if (werewolfPlayers.length > 0) {
              const seenWolf = werewolfPlayers[Math.floor(Math.random() * werewolfPlayers.length)];
              rr.redRidingHoodSeenWolf = { id: seenWolf.id, name: seenWolf.name };
              if (!room.redRidingHoodSeenWolfIds.includes(seenWolf.id)) {
                room.redRidingHoodSeenWolfIds.push(seenWolf.id);
              }
            } else {
              rr.redRidingHoodSeenWolf = null;
            }
          }

          // Baker logic: deliver bread to a random other player if Baker is in the game
          const bakerPlayers = room.players.filter((p) => p.initialRole === 'baker');
          room.breadRecipientIds = [];
          room.bakerDeliveries = [];
          if (bakerPlayers.length > 0) {
            for (const baker of bakerPlayers) {
              const eligible = room.players.filter((p) => p.id !== baker.id);
              if (eligible.length > 0) {
                const chosen = eligible[Math.floor(Math.random() * eligible.length)];
                if (!room.breadRecipientIds.includes(chosen.id)) {
                  room.breadRecipientIds.push(chosen.id);
                }
                room.bakerDeliveries.push({
                  bakerId: baker.id,
                  bakerName: baker.name,
                  recipientId: chosen.id,
                  recipientName: chosen.name,
                });
              }
            }
          }

          // Bomber logic: plant a bomb on a random player (including self and Madman),
          // excluding Werewolf, Great Werewolf, Tanner, Thief, and Grave Robber
          const bomberPlayers = room.players.filter((p) => p.initialRole === 'bomber');
          room.bombTargetIds = [];
          room.bomberTargets = [];
          if (bomberPlayers.length > 0) {
            for (const bomber of bomberPlayers) {
              const eligible = room.players.filter((p) => {
                const role = p.initialRole;
                if (!role) return false;
                if (
                  role === 'werewolf' ||
                  role === 'great_werewolf' ||
                  role === 'tanner' ||
                  role === 'thief' ||
                  role === 'grave_robber'
                ) {
                  return false;
                }
                return true;
              });
              if (eligible.length > 0) {
                const chosen = eligible[Math.floor(Math.random() * eligible.length)];
                bomber.bomberTarget = { id: chosen.id, name: chosen.name };
                if (!room.bombTargetIds.includes(chosen.id)) {
                  room.bombTargetIds.push(chosen.id);
                }
                room.bomberTargets.push({
                  bomberId: bomber.id,
                  bomberName: bomber.name,
                  targetId: chosen.id,
                  targetName: chosen.name,
                });
              } else {
                bomber.bomberTarget = null;
              }
            }
          }

          room.phase = 'NIGHT';

          broadcastRoom(room);
          return;
        }

        if (action.type === 'SUBMIT_NIGHT_ACTION') {
          if (room.phase !== 'NIGHT') return;

          if (action.seerChoice) {
            player.seerChoice = action.seerChoice;
          }
          if (action.thiefChoice) {
            player.thiefChoice = {
              targetPlayerId: action.thiefChoice.targetPlayerId,
              timestamp: Date.now(),
            };
          }
          if (
            action.graveRobberChoice &&
            player.initialRole === 'grave_robber' &&
            !player.graveRobberChoice &&
            (action.graveRobberChoice.graveyardIndex === 0 || action.graveRobberChoice.graveyardIndex === 1)
          ) {
            const idx = action.graveRobberChoice.graveyardIndex;
            const targetRole = room.graveyard[idx];
            if (targetRole) {
              player.graveRobberChoice = {
                graveyardIndex: idx,
                targetRole,
                success: Math.random() < 0.75,
                timestamp: Date.now(),
              };
            }
          }
          if (
            action.twinsChoice &&
            player.initialRole === 'twins' &&
            action.twinsChoice.targetPlayerId !== player.id
          ) {
            const exists = room.players.some((p) => p.id === action.twinsChoice!.targetPlayerId);
            if (exists) {
              player.twinsChoice = {
                targetPlayerId: action.twinsChoice.targetPlayerId,
                timestamp: Date.now(),
              };
            }
          }

          if (action.isReady === true) {
            player.isReady = true;
            player.nightSubmitted = true;
          } else {
            // Player just made an action/choice, allow them to view results without completing night
            player.isReady = false;
            player.nightSubmitted = false;
          }

          // Check if all players completed night actions
          checkNightProgress(room);
          return;
        }

        if (action.type === 'END_DISCUSSION') {
          if (room.phase !== 'DAY_DISCUSSION') return;
          player.isReady = true;

          // If all ready, go to VOTING
          checkDiscussionProgress(room);
          return;
        }

        if (action.type === 'SUBMIT_VOTE') {
          if (room.phase !== 'VOTING') return;
          // Valid target check: cannot vote for self unless PEACE
          if (action.targetId === player.id) return;

          player.votedFor = action.targetId;
          player.isReady = true;

          // Check if all voted
          checkVotingProgress(room);
          return;
        }

        if (action.type === 'SUBMIT_HUNTER_REVENGE') {
          if (room.phase !== 'EXECUTION') return;
          if (room.hunterRevengeNeededFor?.hunterId !== player.id) return;

          const target = room.players.find((p) => p.id === action.targetPlayerId);
          if (!target || target.id === player.id) return;

          target.isExecuted = true;
          if (!room.executedPlayerIds.includes(target.id)) {
            room.executedPlayerIds.push(target.id);
          }

          room.hunterRevengeResult = {
            hunterId: player.id,
            hunterName: player.name,
            targetId: target.id,
            targetName: target.name,
            targetRole: target.currentRole!,
          };
          room.hunterRevengeNeededFor = null;

          broadcastRoom(room);

          if (!room.werewolfRevengeNeededFor) {
            setTimeout(() => {
              if (room.phase === 'EXECUTION') {
                evaluateGameResult(room);
              }
            }, 3500);
          }
          return;
        }

        if (action.type === 'SUBMIT_WEREWOLF_REVENGE') {
          if (room.phase !== 'EXECUTION') return;
          if (room.werewolfRevengeNeededFor?.wolfId !== player.id) return;

          const target = room.players.find((p) => p.id === action.targetPlayerId);
          if (!target || target.id === player.id) return;

          target.isExecuted = true;
          if (!room.executedPlayerIds.includes(target.id)) {
            room.executedPlayerIds.push(target.id);
          }

          room.werewolfRevengeResult = {
            wolfId: player.id,
            wolfName: player.name,
            wolfRole: room.werewolfRevengeNeededFor.wolfRole,
            targetId: target.id,
            targetName: target.name,
            targetRole: target.currentRole!,
          };
          room.werewolfRevengeNeededFor = null;

          broadcastRoom(room);

          if (!room.hunterRevengeNeededFor) {
            setTimeout(() => {
              if (room.phase === 'EXECUTION') {
                evaluateGameResult(room);
              }
            }, 3500);
          }
          return;
        }

        if (action.type === 'KICK_PLAYER') {
          if (!player.isHost) {
            ws.send(JSON.stringify({ error: '部屋主のみがプレイヤーを追放できます。' }));
            return;
          }
          if (action.targetPlayerId === player.id) {
            ws.send(JSON.stringify({ error: '自分自身を追放することはできません。' }));
            return;
          }

          if (!room.kickedPlayerIds) {
            room.kickedPlayerIds = new Set<string>();
          }
          room.kickedPlayerIds.add(action.targetPlayerId);

          const targetIndex = room.players.findIndex((p) => p.id === action.targetPlayerId);
          if (targetIndex !== -1) {
            const kicked = room.players[targetIndex];
            if (kicked.ws && kicked.ws.readyState === WebSocket.OPEN) {
              try {
                kicked.ws.send(
                  JSON.stringify({
                    kicked: true,
                    error: '部屋主によって部屋から追放されましたワン。',
                  })
                );
                kicked.ws.close();
              } catch (_) {}
            }
            room.players.splice(targetIndex, 1);
            if (
              room.lastPlayedRoleConfig &&
              room.lastPlayedPlayerCount === room.players.length &&
              Object.values(room.lastPlayedRoleConfig).reduce((a, b) => a + b, 0) === room.players.length + 2
            ) {
              room.roleCardsConfig = { ...room.lastPlayedRoleConfig };
            } else {
              room.roleCardsConfig = getDefaultRoleConfig(room.players.length);
            }
            broadcastRoom(room);
          }
          return;
        }

        if (action.type === 'NEW_GAME') {
          if (room.discussionTimeout) {
            clearTimeout(room.discussionTimeout);
            room.discussionTimeout = undefined;
          }
          // Reset to LOBBY (the screen where participating players gather) while keeping all current players in room
          room.phase = 'LOBBY';
          if (
            room.lastPlayedRoleConfig &&
            room.lastPlayedPlayerCount === room.players.length &&
            Object.values(room.lastPlayedRoleConfig).reduce((a, b) => a + b, 0) === room.players.length + 2
          ) {
            room.roleCardsConfig = { ...room.lastPlayedRoleConfig };
          } else {
            room.roleCardsConfig = getDefaultRoleConfig(room.players.length);
          }
          room.graveyard = [];
          room.thiefSwaps = [];
          room.graveRobberActions = [];
          room.twinsCopies = [];
          room.executedPlayerIds = [];
          room.votedExecutedPlayerIds = [];
          room.isPeaceVillage = false;
          room.hunterRevengeNeededFor = null;
          room.hunterRevengeResult = null;
          room.werewolfRevengeNeededFor = null;
          room.werewolfRevengeResult = null;
          room.redRidingHoodSeenWolfIds = [];
          room.winnerTeam = undefined;
          room.coWinnerTeams = undefined;
          room.winnerTitle = undefined;
          room.winnerReason = undefined;
          room.sharedMemo = undefined;
          room.gameRound = (room.gameRound || 0) + 1;
          room.breadRecipientIds = [];
          room.bakerDeliveries = [];
          room.bombTargetIds = [];
          room.bomberTargets = [];

          room.players.forEach((p) => {
            p.initialRole = undefined;
            p.currentRole = undefined;
            p.isReady = false;
            p.nightSubmitted = false;
            p.seerChoice = undefined;
            p.thiefChoice = undefined;
            p.graveRobberChoice = undefined;
            p.twinsChoice = undefined;
            p.redRidingHoodSeenWolf = undefined;
            p.bomberTarget = undefined;
            p.votedFor = null;
            p.isExecuted = false;
          });

          broadcastRoom(room);
          return;
        }

        if (action.type === 'UPDATE_SHARED_MEMO') {
          room.sharedMemo = action.memo;
          broadcastRoomExcept(room, player.id);
          return;
        }
      } catch (err) {
        console.error('WebSocket message handling error:', err);
      }
    });

    ws.on('close', () => {
      if (currentRoomId && currentPlayerId) {
        const room = rooms.get(currentRoomId);
        if (room) {
          const player = room.players.find((p) => p.id === currentPlayerId);
          // Only mark offline if this closing socket is still the player's active socket
          if (player && player.ws === ws) {
            player.isConnected = false;
            player.ws = undefined;

            // If in LOBBY and disconnected, allow host reassignment if needed
            if (room.phase === 'LOBBY') {
              const connectedPlayers = room.players.filter((p) => p.isConnected);
              if (connectedPlayers.length > 0 && !connectedPlayers.some((p) => p.isHost)) {
                connectedPlayers[0].isHost = true;
              }
            }

            broadcastRoom(room);

            if (room.phase === 'NIGHT') {
              checkNightProgress(room);
            } else if (room.phase === 'DAY_DISCUSSION') {
              checkDiscussionProgress(room);
            } else if (room.phase === 'VOTING') {
              checkVotingProgress(room);
            }
          }
        }
      }
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Disable caching for HTML so mobile and external players always receive the newest deployment immediately
    app.use((req, res, next) => {
      if (req.path === '/' || req.path === '/index.html') {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
      next();
    });
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🐺 Werewolf Game Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
