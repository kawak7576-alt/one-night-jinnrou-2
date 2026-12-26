import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  RotateCcw,
  Sparkles,
  Check,
  Download,
  Share2,
  Loader2,
  Users,
} from 'lucide-react';
import { RoleId, ROLES, RoomCustomImages } from '../types/game';
import {
  useCustomImages,
  DEFAULT_ROLE_IMAGES,
  DEFAULT_APP_AVATAR,
  TEAM_COLORS,
} from '../assets/roleImages';
import { sound } from '../utils/audio';
import { downloadProjectZip, bakeCustomImagesToServer } from '../utils/downloadZip';

interface CustomImagesModalProps {
  onClose: () => void;
  onSyncRoomImages?: (images?: RoomCustomImages) => void;
}

export const CustomImagesModal: React.FC<CustomImagesModalProps> = ({ onClose, onSyncRoomImages }) => {
  const {
    getRoleImage,
    getAppAvatar,
    setCustomRoleImage,
    setCustomAvatar,
    resetCustomRoleImage,
    resetCustomAvatar,
    resetAllCustomImages,
    hasCustomRoleImage,
    hasCustomAvatar,
  } = useCustomImages();

  const [activeTab, setActiveTab] = useState<'roles' | 'avatar' | 'ogp' | 'github'>('roles');
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [processingRole, setProcessingRole] = useState<string | null>(null);

  // Auto-bake any existing localStorage images to server when modal opens
  useEffect(() => {
    bakeCustomImagesToServer();
  }, []);

  const [ogpPreview, setOgpPreview] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('wan_custom_ogp_image') || '/ogp_banner.jpg';
    }
    return '/ogp_banner.jpg';
  });
  const [isCustomOgp, setIsCustomOgp] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('wan_custom_ogp_image');
    }
    return false;
  });
  const [isUploadingOgp, setIsUploadingOgp] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 2500);
  };

  const compressAndReadImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 720;
          let { width, height } = img;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました'));
      reader.readAsDataURL(file);
    });
  };

  // High quality 1200x630 (16:9) compression for social media OGP banners (LINE/Discord/Twitter)
  const compressOgpImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const targetWidth = 1200;
          const targetHeight = 630;
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }

          // Dark background in case of transparent png or letterbox
          ctx.fillStyle = '#020617';
          ctx.fillRect(0, 0, targetWidth, targetHeight);

          // Cover fit calculation
          const imgAspect = img.width / img.height;
          const targetAspect = targetWidth / targetHeight;
          let drawWidth = targetWidth;
          let drawHeight = targetHeight;
          let offsetX = 0;
          let offsetY = 0;

          if (imgAspect > targetAspect) {
            drawHeight = targetHeight;
            drawWidth = Math.round(targetHeight * imgAspect);
            offsetX = Math.round((targetWidth - drawWidth) / 2);
          } else {
            drawWidth = targetWidth;
            drawHeight = Math.round(targetWidth / imgAspect);
            offsetY = Math.round((targetHeight - drawHeight) / 2);
          }

          ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました'));
      reader.readAsDataURL(file);
    });
  };

  const handleRoleFileChange = async (roleId: RoleId, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setProcessingRole(roleId);
      sound.playClick();
      const dataUrl = await compressAndReadImage(file);
      setCustomRoleImage(roleId, dataUrl);
      await bakeCustomImagesToServer();
      if (onSyncRoomImages) onSyncRoomImages();
      showToast(`${ROLES[roleId].name}のイラストを変更しました！🐾`);
    } catch (err) {
      alert('画像の処理に失敗しました。別の画像をお試しください。');
    } finally {
      setProcessingRole(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setProcessingRole('avatar');
      sound.playClick();
      const dataUrl = await compressAndReadImage(file);
      setCustomAvatar(dataUrl);
      await bakeCustomImagesToServer();
      if (onSyncRoomImages) onSyncRoomImages();
      showToast('アプリアイコンを変更しました！🐾');
    } catch (err) {
      alert('画像の処理に失敗しました。別の画像をお試しください。');
    } finally {
      setProcessingRole(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleOgpFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingOgp(true);
      sound.playClick();
      const dataUrl = await compressOgpImage(file);
      setOgpPreview(dataUrl);
      setIsCustomOgp(true);
      localStorage.setItem('wan_custom_ogp_image', dataUrl);

      // Upload to server endpoint so external bots (LINE/Discord) can fetch it immediately
      const res = await fetch('/api/upload-ogp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl }),
      });

      await bakeCustomImagesToServer();
      if (onSyncRoomImages) onSyncRoomImages();

      if (res.ok) {
        showToast('SNS共有サムネイル（OGP画像）を変更しました！🐾');
      } else {
        showToast('サムネイルを更新しました！');
      }
    } catch (err) {
      alert('画像の処理に失敗しました。別の画像をお試しください。');
    } finally {
      setIsUploadingOgp(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleResetOgp = async () => {
    try {
      sound.playClick();
      localStorage.removeItem('wan_custom_ogp_image');
      setIsCustomOgp(false);
      setOgpPreview('/ogp_banner.jpg?t=' + Date.now());
      await fetch('/api/reset-ogp', { method: 'POST' });
      await bakeCustomImagesToServer();
      if (onSyncRoomImages) onSyncRoomImages();
      showToast('サムネイル画像を初期イラストに戻しました');
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownloadOgp = () => {
    sound.playClick();
    const a = document.createElement('a');
    a.href = ogpPreview;
    a.download = 'ogp_banner.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('「ogp_banner.jpg」をダウンロードしました！💾');
  };

  const handleDownloadProjectZip = async () => {
    sound.playPuppyBark();
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;
    const ok = await downloadProjectZip(setIsDownloadingZip);
    if (ok) {
      showToast(
        inIframe
          ? '別タブでダウンロードページを開きました！🐾'
          : '最新版ZIPのダウンロードを開始しました！🐾'
      );
    }
  };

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border-2 border-amber-500/40 rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden pop-card">
        {/* Header */}
        <div className="p-4 border-b border-amber-500/20 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎨</span>
            <div>
              <h2 className="text-sm font-black text-amber-200 font-pop">
                イラスト・画像カスタマイズ
              </h2>
              <p className="text-[10px] text-slate-400">
                役職カードやアバター、URL共有サムネイルを自由に変更できますワン！
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="bg-emerald-900/90 text-emerald-100 text-xs py-2 px-4 flex items-center justify-center gap-1.5 border-b border-emerald-700 font-bold animate-fade-in">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Tab switch */}
        <div className="flex p-2 bg-slate-950/40 border-b border-slate-800 gap-1.5 overflow-x-auto">
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('roles');
            }}
            className={`flex-1 min-w-[80px] py-2 px-2 rounded-xl text-[11px] font-black transition font-pop ${
              activeTab === 'roles'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            役職カード
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('avatar');
            }}
            className={`flex-1 min-w-[65px] py-2 px-2 rounded-xl text-[11px] font-black transition font-pop ${
              activeTab === 'avatar'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            アイコン
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('ogp');
            }}
            className={`flex-1 min-w-[95px] py-2 px-2 rounded-xl text-[11px] font-black transition font-pop flex items-center justify-center gap-1 ${
              activeTab === 'ogp'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Share2 className="w-3 h-3" />
            <span>サムネイル</span>
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('github');
            }}
            className={`flex-1 min-w-[110px] py-2 px-2 rounded-xl text-[11px] font-black transition font-pop flex items-center justify-center gap-1 ${
              activeTab === 'github'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Download className="w-3 h-3 text-amber-400" />
            <span>最新ZIP保存</span>
          </button>
        </div>

        {/* Body content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {activeTab === 'roles' && (
            <div className="space-y-3">
              {roleList.map((roleId) => {
                const role = ROLES[roleId];
                const currentImg = getRoleImage(roleId);
                const isCustom = hasCustomRoleImage(roleId);
                const isProcessing = processingRole === roleId;

                return (
                  <div
                    key={roleId}
                    className={`p-3 rounded-2xl border-2 transition flex items-center justify-between gap-3 ${
                      isCustom
                        ? 'bg-amber-950/20 border-amber-400/50 shadow-sm'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    {/* Left: Thumbnail & Name */}
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <img
                          src={currentImg}
                          alt={role.name}
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-400/60 shadow-md bg-slate-900"
                        />
                        {isCustom && (
                          <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[9px] px-1 py-0.2 rounded-full font-black shadow">
                            CUSTOM
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black text-white font-pop">
                            {role.name}
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded-md border font-bold ${
                              TEAM_COLORS[role.team].badgeClass
                            }`}
                          >
                            {TEAM_COLORS[role.team].name}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {role.nameEn}
                        </div>
                        <div className="text-[9px] text-amber-200/80 font-bold mt-0.5">
                          {isCustom ? '🎨 あなたのオリジナル画像' : '✨ デフォルトイラスト'}
                        </div>
                      </div>
                    </div>

                    {/* Right: Upload & Reset Buttons */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={(el) => {
                          fileInputRefs.current[roleId] = el;
                        }}
                        onChange={(e) => handleRoleFileChange(roleId, e)}
                      />

                      <button
                        onClick={() => fileInputRefs.current[roleId]?.click()}
                        disabled={isProcessing}
                        className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black rounded-xl text-xs transition shadow-sm font-pop pop-btn"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isProcessing ? '処理中...' : '変更'}</span>
                      </button>

                      {isCustom && (
                        <button
                          onClick={async () => {
                            sound.playClick();
                            resetCustomRoleImage(roleId);
                            await bakeCustomImagesToServer();
                            if (onSyncRoomImages) onSyncRoomImages();
                            showToast(`${role.name}を初期イラストに戻しました`);
                          }}
                          className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition active:scale-95 border border-slate-700"
                          title="初期イラストに戻す"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'avatar' && (
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-4 text-center">
              <div className="relative inline-block mx-auto">
                <img
                  src={getAppAvatar()}
                  alt="アプリアイコン"
                  className="w-24 h-24 rounded-3xl object-cover border-4 border-amber-400 shadow-2xl mx-auto"
                />
                {hasCustomAvatar() && (
                  <span className="absolute -top-2 -right-2 bg-amber-400 text-slate-950 text-[10px] px-2 py-0.5 rounded-full font-black shadow">
                    CUSTOM
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-black text-amber-200 font-pop">
                  アプリアイコン / ヘッダー画像
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  ヘッダーやトップ画面に表示されるメインマスコット画像です。
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={(el) => {
                    fileInputRefs.current['avatar'] = el;
                  }}
                  onChange={handleAvatarFileChange}
                />

                <button
                  onClick={() => fileInputRefs.current['avatar']?.click()}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition font-pop pop-btn"
                >
                  <Upload className="w-4 h-4" />
                  <span>アイコン画像を変更する</span>
                </button>

                {hasCustomAvatar() && (
                  <button
                    onClick={async () => {
                      sound.playClick();
                      resetCustomAvatar();
                      await bakeCustomImagesToServer();
                      if (onSyncRoomImages) onSyncRoomImages();
                      showToast('アプリアイコンを初期画像に戻しました');
                    }}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition border border-slate-700 active:scale-95 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>初期に戻す</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'ogp' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 text-center">
                <div className="text-xs text-amber-300 font-bold mb-1 flex items-center justify-center gap-1">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>URL送信時のリンクプレビュー再現</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-3">
                  LINE、Discord、X(Twitter)、SlackなどでURLを送った際に表示されるサムネイル画像です。
                </p>

                {/* Simulated Social Card */}
                <div className="max-w-sm mx-auto bg-slate-900 border-2 border-slate-700 rounded-2xl overflow-hidden shadow-xl text-left">
                  <div className="px-3 py-2 bg-slate-950/80 border-b border-slate-800 text-[10px] text-slate-400 font-mono truncate">
                    {typeof window !== 'undefined' ? window.location.origin : 'https://wan-night-jinnrou.onrender.com'}
                  </div>
                  <div className="p-3">
                    <div className="text-xs font-bold text-sky-400 mb-0.5">
                      わんナイト人狼
                    </div>
                    <div className="text-[11px] text-slate-300 mb-2 font-medium">
                      みんなで遊べるオンライン推理ゲーム
                    </div>
                    <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-700 shadow-inner bg-slate-950">
                      <img
                        src={ogpPreview}
                        alt="OGPプレビュー"
                        className="w-full h-full object-cover"
                      />
                      {isCustomOgp && (
                        <span className="absolute top-2 right-2 bg-amber-400 text-slate-950 text-[10px] px-2 py-0.5 rounded-full font-black shadow">
                          CUSTOM OGP
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons for OGP */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={(el) => {
                    fileInputRefs.current['ogp'] = el;
                  }}
                  onChange={handleOgpFileChange}
                />

                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <button
                    onClick={() => fileInputRefs.current['ogp']?.click()}
                    disabled={isUploadingOgp}
                    className="w-full flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:brightness-110 active:scale-95 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition font-pop pop-btn"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isUploadingOgp ? 'サーバーにアップロード中...' : 'サムネイル画像を変更する 📁'}</span>
                  </button>

                  {isCustomOgp && (
                    <button
                      onClick={handleResetOgp}
                      className="w-full sm:w-auto px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition border border-slate-700 active:scale-95 flex items-center justify-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>初期に戻す</span>
                    </button>
                  )}
                </div>

                <button
                  onClick={handleDownloadOgp}
                  className="w-full py-2.5 px-3 bg-slate-800/80 hover:bg-slate-800 text-amber-200 border border-amber-500/30 rounded-xl text-xs font-bold transition active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>この画像を「ogp_banner.jpg」として保存（GitHub用）</span>
                </button>

                <button
                  onClick={handleDownloadProjectZip}
                  disabled={isDownloadingZip}
                  className="w-full py-2 px-3 bg-slate-900/90 hover:bg-slate-800 text-amber-300 border border-amber-500/20 rounded-xl text-[11px] font-bold transition active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>最新プロジェクト一式(ZIP)をダウンロード</span>
                </button>
              </div>

              {/* GitHub explanation card */}
              <div className="bg-slate-950/90 p-3.5 rounded-2xl border border-amber-500/30 text-[11px] text-slate-300 space-y-2">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Render / GitHub に永久保存する手順</span>
                </div>
                <p className="text-slate-300 leading-relaxed text-[10px]">
                  上記「サムネイル画像を変更する」を押すと、サーバー側にも即座に反映され、URLを送信した際のサムネイルが切り替わります。
                </p>
                <p className="text-slate-400 leading-relaxed text-[10px]">
                  さらに Render の再起動後も永久にこの画像を保持したい場合は、上の「GitHub用に保存」でダウンロードした <code>ogp_banner.jpg</code> を、GitHubリポジトリの <code>public/ogp_banner.jpg</code> に上書きコミットしてください！
                </p>
              </div>
            </div>
          )}

          {/* GitHub & Render Update Tab */}
          {activeTab === 'github' && (
            <div className="space-y-3.5 animate-fade-in">
              <div className="bg-slate-950/90 p-4 rounded-2xl border-2 border-amber-500/50 text-center shadow-lg">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center mx-auto mb-2.5 text-2xl border border-amber-500/30">
                  📦
                </div>
                <h4 className="text-sm font-black text-amber-200 mb-1 font-pop">
                  最新ゲームファイル（ZIP）ダウンロード
                </h4>
                <p className="text-xs text-slate-300 mb-2 leading-relaxed">
                  現在設定されている<strong className="text-amber-200">アイコン・役職イラスト・サムネイル</strong>を初期ファイルとして組み込んだ最新プロジェクトですワン！
                </p>

                {/* Baked image notification */}
                <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-xl p-2.5 text-[11px] text-emerald-300 mb-3 text-left flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="leading-snug">
                    <span className="font-bold text-emerald-200">現在の画像組み込み済み (v1.1.1):</span>
                    <div className="text-emerald-300/80 text-[10px] mt-0.5">
                      ダウンロード時にブラウザの画像がZIP内の初期ファイルに自動反映されます。GitHubへ上書きすれば、Render上でも全員にこの画像がデフォルト表示されます！
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleDownloadProjectZip}
                  disabled={isDownloadingZip}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black rounded-xl text-sm shadow-xl flex items-center justify-center gap-2 transition font-pop cursor-pointer pop-btn"
                >
                  {isDownloadingZip ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      <span>ZIPファイルを準備中...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 text-slate-950" />
                      <span>最新ZIPをダウンロード (v1.1.1) 🐾</span>
                    </>
                  )}
                </button>
                <div className="mt-2.5">
                  <a
                    href="/download?auto=1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-2.5 px-3 bg-slate-900/90 hover:bg-slate-800 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold text-center transition active:scale-95 shadow"
                  >
                    別タブで保存ページを開く（ダウンロードできない場合はこちら）↗️
                  </a>
                </div>
                <div className="text-[10px] text-amber-200/80 mt-2 font-mono font-bold">
                  ファイル名: wan-night-werewolf-v1.1.1.zip
                </div>
              </div>

              {/* Room sync highlight */}
              <div className="bg-slate-950/90 p-3 rounded-2xl border border-indigo-500/40 text-xs text-slate-300 space-y-1">
                <div className="font-black text-indigo-300 text-xs flex items-center gap-1.5 font-pop">
                  <Users className="w-4 h-4 text-indigo-400" />
                  <span>👥 招待コードでのリアルタイム画像同期（新機能）</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  あなたが部屋主（ホスト）の場合、招待コードで合流した友人の画面にも、あなたのカスタム画像がリアルタイムで自動同期されるようになりました！
                </p>
              </div>

              {/* Step-by-step instructions */}
              <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 text-xs text-slate-300 space-y-2">
                <div className="font-black text-amber-300 text-xs flex items-center gap-1.5 font-pop">
                  <span>🚀</span>
                  <span>GitHub & Render への反映手順（超カンタン4ステップ）</span>
                </div>
                <ol className="list-decimal list-inside space-y-2 text-[11px] text-slate-300 leading-relaxed pl-1">
                  <li>
                    <strong className="text-amber-200">ZIPをダウンロードして解凍:</strong>
                    <div className="text-slate-400 pl-4">
                      上の黄色いボタンを押すとPCに保存されます。右クリックして「すべて展開（解凍）」してください。
                    </div>
                  </li>
                  <li>
                    <strong className="text-amber-200">GitHubリポジトリに上書き:</strong>
                    <div className="text-slate-400 pl-4">
                      展開したフォルダの中身（<code>src</code> や <code>package.json</code> など）を、GitHubリポジトリ（またはPCの作業フォルダ）にすべて上書きします。
                    </div>
                  </li>
                  <li>
                    <strong className="text-amber-200">コミット＆プッシュ:</strong>
                    <div className="text-slate-400 pl-4">
                      GitHubの「Commit changes」を押すか、ターミナルで <code>git push origin main</code> を実行します。
                    </div>
                  </li>
                  <li>
                    <strong className="text-amber-200">Renderで自動ビルド完了:</strong>
                    <div className="text-slate-400 pl-4">
                      GitHubの更新を検知して、Renderが自動的に最新版へ再デプロイしてくれます！
                    </div>
                  </li>
                </ol>
              </div>

              {/* Version & Included files note */}
              <div className="bg-slate-900/60 p-3 rounded-2xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <div className="font-bold text-slate-300">📌 このバージョン(v1.1.1)で更新された主なファイル:</div>
                <ul className="list-disc list-inside space-y-0.5 text-[10px] text-slate-400 pl-1">
                  <li><code>src/assets/images/*</code> (現在の画像が組み込まれた初期画像ファイル)</li>
                  <li><code>src/types/game.ts</code> & <code>server.ts</code> (部屋メンバーへの画像リアルタイム共有)</li>
                  <li><code>src/utils/downloadZip.ts</code> (画像ベイク連動ZIPダウンロード)</li>
                  <li><code>VERSION.txt</code> (v1.1.1)</li>
                </ul>
              </div>
            </div>
          )}

          {/* General tip notice */}
          {activeTab !== 'ogp' && activeTab !== 'github' && (
            <div className="bg-slate-950/80 p-3 rounded-2xl border border-amber-500/20 text-[11px] text-slate-300 space-y-1">
              <div className="font-bold text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>イラストの反映について</span>
              </div>
              <p className="text-slate-400 leading-relaxed text-[10px]">
                この画面でアップロードした役職カード画像は、お使いの端末（ブラウザ）に安全に保存され、即座にすべてのゲーム画面（夜の役職カード、結果発表など）に反映されます。
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-2">
          {activeTab === 'roles' ? (
            <button
              onClick={() => {
                if (confirm('すべての役職イラストを初期状態に戻しますか？')) {
                  sound.playClick();
                  resetAllCustomImages();
                  showToast('すべての画像を初期イラストに戻しました');
                }
              }}
              className="text-[11px] font-bold text-slate-400 hover:text-rose-400 transition flex items-center gap-1 px-2 py-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>すべて初期に戻す</span>
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-amber-200 font-bold rounded-xl text-xs border border-amber-500/30 transition font-pop"
          >
            完了
          </button>
        </div>
      </div>
    </div>
  );
};
