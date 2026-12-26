import { useState, useEffect } from 'react';
import animeWolfAvatar from './images/anime_wolf_avatar_1791112852812.jpg';
import animeVillager from './images/anime_villager_1791111579756.jpg';
import animeSeer from './images/anime_seer_1791111597572.jpg';
import animeThief from './images/anime_thief_1791111613085.jpg';
import animeHunter from './images/anime_hunter_1791111627794.jpg';
import animeBaker from './images/anime_baker.png';
import animeRedRidingHood from './images/anime_red_riding_hood.png';
import animeMayor from './images/anime_mayor.png';
import animeGraveRobber from './images/anime_grave_robber.png';
import animeTwins from './images/anime_twins.png';
import animeWerewolf from './images/anime_werewolf_1791111641708.jpg';
import animeGreatWerewolf from './images/anime_greatwolf_1791111655849.jpg';
import animeMadman from './images/anime_madman.png';
import animeTanner from './images/anime_tanner_1791111671092.jpg';
import animeBomber from './images/anime_bomber.png';
import { RoleId, Team, RoomCustomImages } from '../types/game';

export const DEFAULT_ROLE_IMAGES: Record<RoleId, string> = {
  villager: animeVillager,
  seer: animeSeer,
  thief: animeThief,
  hunter: animeHunter,
  baker: animeBaker,
  red_riding_hood: animeRedRidingHood,
  mayor: animeMayor,
  grave_robber: animeGraveRobber,
  twins: animeTwins,
  werewolf: animeWerewolf,
  great_werewolf: animeGreatWerewolf,
  madman: animeMadman,
  tanner: animeTanner,
  bomber: animeBomber,
};

export const DEFAULT_APP_AVATAR = animeWolfAvatar;

let activeRoomCustomImages: RoomCustomImages | null = null;

const STORAGE_PREFIX = 'wan_custom_role_img_';
const AVATAR_STORAGE_KEY = 'wan_custom_app_avatar';
const UPDATE_EVENT_NAME = 'wan_custom_images_changed';

export function setActiveRoomCustomImages(images: RoomCustomImages | null) {
  activeRoomCustomImages = images;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME));
  }
}

export function getActiveRoomCustomImages(): RoomCustomImages | null {
  return activeRoomCustomImages;
}

export function getCustomRoleImage(roleId: RoleId): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(`${STORAGE_PREFIX}${roleId}`);
  } catch {
    return null;
  }
}

export function getRoleImage(roleId: RoleId): string {
  if (activeRoomCustomImages?.roles?.[roleId]) {
    return activeRoomCustomImages.roles[roleId]!;
  }
  const custom = getCustomRoleImage(roleId);
  return custom || DEFAULT_ROLE_IMAGES[roleId];
}

export function hasCustomRoleImage(roleId: RoleId): boolean {
  return !!getCustomRoleImage(roleId);
}

export function setCustomRoleImage(roleId: RoleId, dataUrl: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${roleId}`, dataUrl);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME));
  } catch (e) {
    console.error('Failed to save custom role image:', e);
  }
}

export function resetCustomRoleImage(roleId: RoleId) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${roleId}`);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME));
  } catch (e) {
    console.error('Failed to reset custom role image:', e);
  }
}

export function getCustomAvatar(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(AVATAR_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getAppAvatar(): string {
  if (activeRoomCustomImages?.avatar) {
    return activeRoomCustomImages.avatar;
  }
  const custom = getCustomAvatar();
  return custom || DEFAULT_APP_AVATAR;
}

export function hasCustomAvatar(): boolean {
  return !!getCustomAvatar();
}

export function setCustomAvatar(dataUrl: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, dataUrl);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME));
  } catch (e) {
    console.error('Failed to save custom avatar:', e);
  }
}

export function resetCustomAvatar() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AVATAR_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME));
  } catch (e) {
    console.error('Failed to reset custom avatar:', e);
  }
}

export function resetAllCustomImages() {
  if (typeof window === 'undefined') return;
  try {
    const roles: RoleId[] = ['villager', 'seer', 'thief', 'hunter', 'baker', 'red_riding_hood', 'mayor', 'grave_robber', 'twins', 'werewolf', 'great_werewolf', 'madman', 'tanner', 'bomber'];
    roles.forEach((r) => localStorage.removeItem(`${STORAGE_PREFIX}${r}`));
    localStorage.removeItem(AVATAR_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME));
  } catch (e) {
    console.error('Failed to reset all images:', e);
  }
}

export function collectAllCustomImages(): {
  avatar?: string;
  roles: Partial<Record<RoleId, string>>;
  ogp?: string;
} {
  const avatar = getCustomAvatar() || undefined;
  const roles: Partial<Record<RoleId, string>> = {};
  const roleList: RoleId[] = ['villager', 'seer', 'thief', 'hunter', 'baker', 'red_riding_hood', 'mayor', 'grave_robber', 'twins', 'werewolf', 'great_werewolf', 'madman', 'tanner', 'bomber'];
  roleList.forEach((r) => {
    const c = getCustomRoleImage(r);
    if (c) roles[r] = c;
  });
  let ogp: string | undefined;
  if (typeof window !== 'undefined') {
    ogp = localStorage.getItem('wan_custom_ogp_image') || undefined;
  }
  return { avatar, roles, ogp };
}

export function useCustomImages() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => {
      setVersion((v) => v + 1);
    };
    window.addEventListener(UPDATE_EVENT_NAME, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(UPDATE_EVENT_NAME, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  return {
    getRoleImage,
    getAppAvatar,
    setCustomRoleImage,
    setCustomAvatar,
    resetCustomRoleImage,
    resetCustomAvatar,
    resetAllCustomImages,
    hasCustomRoleImage,
    hasCustomAvatar,
    collectAllCustomImages,
    activeRoomCustomImages,
  };
}

// Transparent Proxy so existing `ROLE_IMAGES[roleId]` automatically reads custom uploaded images!
export const ROLE_IMAGES: Record<RoleId, string> = new Proxy(DEFAULT_ROLE_IMAGES, {
  get(target, prop: string) {
    if (prop in target) {
      return getRoleImage(prop as RoleId);
    }
    return (target as any)[prop];
  },
});

export const APP_AVATAR = DEFAULT_APP_AVATAR;

// Unified team colors as requested:
// 村人陣営 = 緑色 (Green)
// 人狼陣営 = 赤色 (Red)
// 吊人陣営 = 紫色 (Purple)
export const TEAM_COLORS: Record<Team, {
  name: string;
  badgeClass: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  hex: string;
}> = {
  villager: {
    name: '村人陣営',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-emerald-950/40',
    textClass: 'text-emerald-400',
    bgClass: 'bg-emerald-950/60',
    borderClass: 'border-emerald-500',
    hex: '#10b981',
  },
  werewolf: {
    name: '人狼陣営',
    badgeClass: 'bg-rose-500/20 text-rose-400 border-rose-500/50 shadow-rose-950/40',
    textClass: 'text-rose-400',
    bgClass: 'bg-rose-950/60',
    borderClass: 'border-rose-500',
    hex: '#f43f5e',
  },
  tanner: {
    name: '吊人陣営',
    badgeClass: 'bg-purple-500/20 text-purple-400 border-purple-500/50 shadow-purple-950/40',
    textClass: 'text-purple-400',
    bgClass: 'bg-purple-950/60',
    borderClass: 'border-purple-500',
    hex: '#a855f7',
  },
  bomber: {
    name: 'ボマー陣営',
    badgeClass: 'bg-orange-500/20 text-orange-400 border-orange-500/50 shadow-orange-950/40',
    textClass: 'text-orange-400',
    bgClass: 'bg-orange-950/60',
    borderClass: 'border-orange-500',
    hex: '#f97316',
  },
};
