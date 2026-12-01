// 使用教程视频：打开小程序时的提示弹窗、首页「第一次使用？」里的两个入口、播放页共用。
// 视频不进代码包（主包上限 2 MB），小程序从云存储播放，网页版从自建服务器播放，地址见 services/config.ts。
import { CONFIG } from '../services/config';

export type TutorialVersion = 'brief' | 'full';

export interface TutorialVideo {
  version: TutorialVersion;
  label: string;
  /** 页面上显示的“约 N 分钟”（简洁版 3:09，详细版 5:09） */
  minutes: number;
  src: string;
}

const LABELS: Record<TutorialVersion, { label: string; minutes: number }> = {
  brief: { label: '简洁版', minutes: 3 },
  full: { label: '详细版', minutes: 5 },
};

/** 勾选「不再弹出该教程提示」后写入；首页入口不受影响。 */
export const TUTORIAL_PROMPT_OFF_KEY = 'tutorialPromptOff';

export function getTutorialVideo(version: unknown): TutorialVideo {
  const v: TutorialVersion = version === 'full' ? 'full' : 'brief';
  return { version: v, ...LABELS[v], src: CONFIG.tutorialVideos[v] };
}

export function otherTutorialVersion(version: TutorialVersion): TutorialVersion {
  return version === 'brief' ? 'full' : 'brief';
}

export function tutorialUrl(version: TutorialVersion): string {
  return `/pages/tutorial/tutorial?version=${version}`;
}

// 只在打开小程序时问一次：首页被 reLaunch 重新加载、或从后台切回来，都不再弹。
let promptedThisLaunch = false;

/** 本次打开是否需要弹出提示；调用一次后本次打开内不再返回 true。 */
export function takeTutorialPrompt(): boolean {
  if (promptedThisLaunch) return false;
  promptedThisLaunch = true;
  try {
    return wx.getStorageSync(TUTORIAL_PROMPT_OFF_KEY) !== true;
  } catch (err) {
    console.error('[tutorial] read prompt preference failed', err);
    return true;
  }
}

export function turnOffTutorialPrompt(): void {
  try {
    wx.setStorageSync(TUTORIAL_PROMPT_OFF_KEY, true);
  } catch (err) {
    // 存不下只是下次还会再问一次，不打断用户。
    console.error('[tutorial] save prompt preference failed', err);
  }
}

/** 仅供测试：模拟重新打开小程序。 */
export function resetTutorialPromptForTest(): void {
  promptedThisLaunch = false;
}
