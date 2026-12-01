// 使用教程：打开小程序时的提示弹窗（是 / 否 / 不再弹出）、首页视频入口、播放页。
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2018 },
}).outputText, filename);

const clone = (value) => JSON.parse(JSON.stringify(value));
let storage, navigation, pageStack;
global.wx = {
  getStorageSync: (key) => storage[key] === undefined ? '' : clone(storage[key]),
  setStorageSync: (key, value) => { storage[key] = clone(value); },
  showToast() {},
  navigateTo: ({ url }) => navigation.push(['navigateTo', url]),
  redirectTo: ({ url }) => navigation.push(['redirectTo', url]),
  navigateBack: () => navigation.push(['navigateBack']),
  reLaunch: ({ url }) => navigation.push(['reLaunch', url]),
};
global.getCurrentPages = () => pageStack;

const { CONFIG } = require('../miniprogram/services/config.ts');
const tutorial = require('../miniprogram/utils/tutorial.ts');
const definitions = {};
for (const name of ['index', 'tutorial']) {
  global.Page = (definition) => { definitions[name] = definition; };
  require(`../miniprogram/pages/${name}/${name}.ts`);
}
const makePage = (name) => ({
  ...definitions[name],
  data: clone(definitions[name].data),
  setData(values, cb) { Object.assign(this.data, clone(values)); if (cb) cb(); },
});
/** 模拟一次冷启动：进程内“本次已问过”清零，本机存储保留。 */
function launch() {
  tutorial.resetTutorialPromptForTest();
  const page = makePage('index');
  page.onLoad();
  return page;
}

beforeEach((t) => {
  storage = {};
  navigation = [];
  pageStack = [{}, {}];
  t.mock.method(console, 'error', () => {});
});

test('打开小程序时弹出提示；选「是」播放简洁版', () => {
  const page = launch();
  assert.equal(page.data.tutorialPromptVisible, true);
  assert.equal(page.data.tutorialDontAsk, false);
  page.watchTutorialFromPrompt();
  assert.equal(page.data.tutorialPromptVisible, false);
  assert.deepEqual(navigation, [['navigateTo', '/pages/tutorial/tutorial?version=brief']]);
  // 没勾选「不再弹出」：下次打开还会问
  assert.equal(launch().data.tutorialPromptVisible, true);
});

test('选「否」直接跳过，不打开视频；同一次打开里回到首页不再弹', () => {
  const page = launch();
  page.skipTutorialPrompt();
  assert.equal(page.data.tutorialPromptVisible, false);
  assert.deepEqual(navigation, []);
  // 首页被 reLaunch 重新加载（同一次打开）：不再弹
  const again = makePage('index');
  again.onLoad();
  assert.equal(again.data.tutorialPromptVisible, false);
});

test('勾选「不再弹出该教程提示」后，无论选是或否，以后打开都不再弹', () => {
  for (const choice of ['skipTutorialPrompt', 'watchTutorialFromPrompt']) {
    storage = {};
    const page = launch();
    page.toggleTutorialDontAsk();
    assert.equal(page.data.tutorialDontAsk, true);
    page[choice]();
    assert.equal(storage[tutorial.TUTORIAL_PROMPT_OFF_KEY], true);
    assert.equal(launch().data.tutorialPromptVisible, false, choice);
  }
});

test('勾选后又取消勾选：不保存，下次照常弹出', () => {
  const page = launch();
  page.toggleTutorialDontAsk();
  page.toggleTutorialDontAsk();
  page.skipTutorialPrompt();
  assert.deepEqual(storage, {});
  assert.equal(launch().data.tutorialPromptVisible, true);
});

test('读不到本机存储时照常弹出，不报错中断', () => {
  const original = wx.getStorageSync;
  wx.getStorageSync = () => { throw new Error('storage unavailable'); };
  try {
    assert.equal(launch().data.tutorialPromptVisible, true);
  } finally {
    wx.getStorageSync = original;
  }
});

test('「第一次使用？」里可选详细版或简洁版', () => {
  const page = makePage('index');
  page.openTutorial({ currentTarget: { dataset: { version: 'full' } } });
  page.openTutorial({ currentTarget: { dataset: { version: 'brief' } } });
  assert.deepEqual(navigation, [
    ['navigateTo', '/pages/tutorial/tutorial?version=full'],
    ['navigateTo', '/pages/tutorial/tutorial?version=brief'],
  ]);
});

test('播放页按版本取视频地址；未知版本按简洁版', () => {
  const full = makePage('tutorial');
  full.onLoad({ version: 'full' });
  assert.equal(full.data.src, CONFIG.tutorialVideos.full);
  assert.equal(full.data.label, '详细版');
  assert.equal(full.data.minutes, 5);
  assert.equal(full.data.otherLabel, '简洁版');

  const brief = makePage('tutorial');
  brief.onLoad({ version: 'whatever' });
  assert.equal(brief.data.src, CONFIG.tutorialVideos.brief);
  assert.equal(brief.data.label, '简洁版');
  assert.equal(brief.data.minutes, 3);
  assert.match(CONFIG.tutorialVideos.brief, /^cloud:\/\/cloud1-d8gfgeids7d390dbc\.[^/]+\/tutorial\/tutorial-brief\.mp4$/);
  assert.match(CONFIG.tutorialVideos.full, /^cloud:\/\/cloud1-d8gfgeids7d390dbc\.[^/]+\/tutorial\/tutorial-full\.mp4$/);
});

test('播放页：加载失败可重试，可切换版本，返回首页', () => {
  const page = makePage('tutorial');
  page.onLoad({ version: 'brief' });
  page.onVideoError({ detail: { errMsg: 'MEDIA_ERR_NETWORK' } });
  assert.equal(page.data.failed, true);
  page.retry();
  assert.equal(page.data.failed, false);

  page.switchVersion();
  page.goHome();
  pageStack = [{}];
  page.goHome();
  assert.deepEqual(navigation, [
    ['redirectTo', '/pages/tutorial/tutorial?version=full'],
    ['navigateBack'],
    ['reLaunch', '/pages/index/index'],
  ]);
});
