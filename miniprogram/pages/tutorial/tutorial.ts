// 使用教程播放页：首页提示弹窗选「是」（简洁版），或从「第一次使用？」里选详细版 / 简洁版进入。
import { getTutorialVideo, otherTutorialVersion, tutorialUrl, TutorialVersion } from '../../utils/tutorial';

Page({
  data: {
    version: 'brief' as TutorialVersion,
    label: '',
    minutes: 0,
    src: '',
    otherVersion: 'full' as TutorialVersion,
    otherLabel: '',
    failed: false,
  },

  onLoad(options: Record<string, string | undefined>) {
    const video = getTutorialVideo(options.version);
    const other = getTutorialVideo(otherTutorialVersion(video.version));
    this.setData({
      version: video.version,
      label: video.label,
      minutes: video.minutes,
      src: video.src,
      otherVersion: other.version,
      otherLabel: other.label,
      failed: false,
    });
  },

  onVideoError(e: WechatMiniprogram.CustomEvent<{ errMsg?: string }>) {
    console.error('[tutorial] video failed', this.data.src, e && e.detail);
    this.setData({ failed: true });
  },

  /** 重新挂载 video，重新请求视频。 */
  retry() {
    this.setData({ failed: false });
  },

  switchVersion() {
    wx.redirectTo({ url: tutorialUrl(this.data.otherVersion) });
  },

  goHome() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.reLaunch({ url: '/pages/index/index' });
  },
});
