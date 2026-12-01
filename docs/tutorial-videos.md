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

### 存储权限：只放开 `tutorial/`（2026-12-01 正式版事故后补）

本环境云存储的读权限不公开（应为「仅创建者可读写」，匿名访问任何路径都返回 403），这是为了保护参与者的菜品照片。控制台上传的视频没有创建者 openid，参与者读不到，手机上就会显示「视频没有加载出来」（2026-12-01 正式版多人遇到的就是这个）。**不要**把整个存储改成公开读，那样 `meal-images/` 里的照片也会公开。

云开发控制台 → 存储 → 权限设置 → 自定义安全规则，在原有读规则上加一条 `tutorial/` 目录：

```json
{
  "read": "/^tutorial\\//.test(resource.path) || resource.openid == auth.openid",
  "write": "resource.openid == auth.openid"
}
```

`write` 保持原样不动。保存后 1–3 分钟生效，不用重新发版。规则写法见 [CloudBase 存储安全规则](https://docs.cloudbase.net/storage/security-rules)（正则里的 `/` 在 JSON 中要写成 `\\/`）。

路径判断放在前面：未登录的请求没有 `auth`，先算 `auth.openid` 可能让整条规则判为拒绝。

**以手机实测为准**：打开正式版 → 首页「第一次使用？」→ 简洁版，能出画面就是修好了。下面的匿名 curl 只能查存储桶名对不对：2026-12-01 把路径判断放前面的规则保存后，等了 5 分钟以上仍一直返回 403，说明不带签名的直接访问不走自定义安全规则，看不出手机端能不能播：

```bash
curl -sI https://636c-cloud1-d8gfgeids7d390dbc-1445744425.tcb.qcloud.la/tutorial/tutorial-brief.mp4 | head -1
```

- `200`：可读；
- `418`：存储桶名不对（`config.ts` 里的 `tutorialVideos` 地址写错）；
- `403`：自定义规则下的正常结果，不说明手机端能不能播。

## 网页版：放到服务器

服务器上视频放在 `DATA_DIR/tutorial/`（默认 `/opt/food-web/data/tutorial/`），由需要登录的接口 `/api/tutorial-videos/brief|full` 提供，支持断点续传（iOS 与微信内置浏览器播放视频必需）。部署一次即可，`deploy.sh` 不会删掉它：

```bash
scp 1201视频/云存储上传/tutorial-*.mp4 ubuntu@服务器IP:/tmp/
ssh ubuntu@服务器IP 'sudo install -d -o foodweb -g foodweb /opt/food-web/data/tutorial \
  && sudo install -o foodweb -g foodweb -m 640 /tmp/tutorial-*.mp4 /opt/food-web/data/tutorial/ && rm /tmp/tutorial-*.mp4'
```

本地联调时放在 `web-data/tutorial/`（或 `DATA_DIR` 指向的目录）下同名文件即可。
