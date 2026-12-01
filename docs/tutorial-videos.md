# 使用教程视频（2026-12-01）

打开小程序时弹窗询问「您是否需要观看使用教程？」：选「是」播放简洁版，选「否」跳过；勾选「不再弹出该教程提示」后本机以后不再询问。首页最下方「第一次使用？」展开后，可随时选详细版或简洁版观看。原有页面的样式和结构不变，只加了弹窗、展开项里的两个入口和一个播放页 `pages/tutorial/tutorial`。

| 版本 | 时长 | 大小 | 小程序云存储 | 网页版服务器 |
| --- | --- | --- | --- | --- |
| 简洁版 | 3:09（页面写「约 3 分钟」） | 17 MB | `tutorial/tutorial-brief.mp4` | `DATA_DIR/tutorial/tutorial-brief.mp4` |
| 详细版 | 5:09（页面写「约 5 分钟」） | 28 MB | `tutorial/tutorial-full.mp4` | `DATA_DIR/tutorial/tutorial-full.mp4` |

两段视频均为竖屏 544×960、H.264 + AAC，文件头已在前（边下边播），不需要转码。原件在本机 `1201视频/`，**不进仓库**（有人出镜、体积大）。

## 弹窗规则

- 每次**打开**小程序问一次：从后台切回、首页被重新加载都不再问；
- 「是」「否」都会按勾选框保存：勾了就写入本机存储 `tutorialPromptOff = true`，以后不再弹；没勾下次照常弹；
- 想让某台手机重新出现弹窗：删除小程序本地缓存（微信里长按小程序 → 删除，或开发者工具「清缓存」）；
- 逻辑在 `miniprogram/utils/tutorial.ts`，回归测试 `tests/tutorial.test.cjs`。

## 小程序：上传到云存储（一次；换视频时同名覆盖）

视频太大，不能放进代码包（主包上限 2 MB），播放页直接用云文件 ID 播放（`miniprogram/services/config.ts` 的 `tutorialVideos`）。两种上传方式任选：

- **命令行**（CloudBase CLI 已在 devDependencies，需先 `npx tcb login`）：

  ```bash
  npx tcb storage upload 1201视频/简洁版.mp4 tutorial/tutorial-brief.mp4 -e cloud1-d8gfgeids7d390dbc
  npx tcb storage upload 1201视频/详细版.mp4 tutorial/tutorial-full.mp4 -e cloud1-d8gfgeids7d390dbc
  ```

- **开发者工具**：云开发 → 存储 → 新建文件夹 `tutorial` → 进入后上传 `1201视频/云存储上传/` 里已改好英文名的两个文件。

上传后确认存储权限为「所有用户可读」（默认即是），否则参与者手机上会显示「视频没有加载出来」。

## 网页版：放到服务器

服务器上视频放在 `DATA_DIR/tutorial/`（默认 `/opt/food-web/data/tutorial/`），由需要登录的接口 `/api/tutorial-videos/brief|full` 提供，支持断点续传（iOS 与微信内置浏览器播放视频必需）。部署一次即可，`deploy.sh` 不会删掉它：

```bash
scp 1201视频/云存储上传/tutorial-*.mp4 ubuntu@服务器IP:/tmp/
ssh ubuntu@服务器IP 'sudo install -d -o foodweb -g foodweb /opt/food-web/data/tutorial \
  && sudo install -o foodweb -g foodweb -m 640 /tmp/tutorial-*.mp4 /opt/food-web/data/tutorial/ && rm /tmp/tutorial-*.mp4'
```

本地联调时放在 `web-data/tutorial/`（或 `DATA_DIR` 指向的目录）下同名文件即可。
