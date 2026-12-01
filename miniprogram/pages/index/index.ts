import { getUserProfile, saveUserProfile, UserProfile } from '../../services/userProfile';
import { getActiveMealSession, startMealSession } from '../../utils/mealSession';
import { takeTutorialPrompt, tutorialUrl, turnOffTutorialPrompt, TutorialVersion } from '../../utils/tutorial';

Page({
  data: {
    participantCode: '',
    guideOpen: false,
    tutorialPromptVisible: false,
    tutorialDontAsk: false,
  },

  onLoad() {
    if (takeTutorialPrompt()) this.setData({ tutorialPromptVisible: true });
  },

  toggleGuide() {
    this.setData({ guideOpen: !this.data.guideOpen });
  },

  toggleTutorialDontAsk() {
    this.setData({ tutorialDontAsk: !this.data.tutorialDontAsk });
  },

  closeTutorialPrompt() {
    if (this.data.tutorialDontAsk) turnOffTutorialPrompt();
    this.setData({ tutorialPromptVisible: false });
  },

  /** 提示弹窗选「是」：播放简洁版。 */
  watchTutorialFromPrompt() {
    this.closeTutorialPrompt();
    wx.navigateTo({ url: tutorialUrl('brief') });
  },

  /** 提示弹窗选「否」：跳过。 */
  skipTutorialPrompt() {
    this.closeTutorialPrompt();
  },

  /** 「第一次使用？」展开后的视频入口。 */
  openTutorial(e: WechatMiniprogram.TouchEvent) {
    const version: TutorialVersion = e.currentTarget.dataset.version === 'full' ? 'full' : 'brief';
    wx.navigateTo({ url: tutorialUrl(version) });
  },

  onShow() {
    const profile = getUserProfile();
    this.setData({ participantCode: profile?.participantCode || '' });
  },

  onParticipantCodeInput(e: WechatMiniprogram.Input) {
    this.setData({ participantCode: e.detail.value });
  },

  saveProfile(): UserProfile | null {
    try {
      const profile = saveUserProfile({ participantCode: this.data.participantCode });
      this.setData({ participantCode: profile.participantCode });
      return profile;
    } catch (err) {
      console.error('[index] save participant code failed', err);
      const message = err instanceof Error ? err.message : '请填写参与者编码';
      wx.showToast({ title: message, icon: 'none' });
      return null;
    }
  },

  async goUpload() {
    if (!this.saveProfile()) return;
    // 如果用户中途离开，回到首页时继续原饭局，避免遗留一顿无法结束的记录。
    const mealSessionId = getActiveMealSession() || startMealSession();
    wx.navigateTo({ url: `/pages/upload/upload?mealSessionId=${encodeURIComponent(mealSessionId)}` });
  },

  async saveAndContinue() {
    await this.goUpload();
  },

  goHistory() {
    wx.navigateTo({ url: '/pages/history/history' });
  },

  goQuestionnaire() {
    if (!this.saveProfile()) return;
    wx.navigateTo({ url: '/pages/questionnaire/questionnaire' });
  },

  goDaily() {
    if (!this.saveProfile()) return;
    wx.navigateTo({ url: '/pages/daily/daily' });
  },

  goQuestionnaireHistory() {
    if (!this.saveProfile()) return;
    wx.navigateTo({ url: '/pages/questionnaire-history/questionnaire-history' });
  },
});
