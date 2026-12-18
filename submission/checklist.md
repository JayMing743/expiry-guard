# AWS Amplify Your Ideas — 提交清单（Expiry Guard）

- 比赛：Amplify Your Ideas（AWS Builder Center）
- 官方页：https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae
- 奖金：总池 $100,000；5 类别各冠军 $15,000 + 亚军 $5,000（另有 AWS credits 与周边）
- **截止：2027-01-16 15:59（Asia/Shanghai）** ＝ 2027-01-15 23:59 PT
- 类别标签：`#daily-life-enhancement`
- 资格：18+（少爷已于 2026-12-18 确认满 18 ✅）；中国大陆不在排除名单（香港在名单内）

## 已完成（本地准备，未对外发布）

- [x] 原创应用「Expiry Guard / 过期守卫」：`index.html` + `styles.css` + `app.js`，纯静态、无构建步骤
- [x] 功能：增删改、倒计时与紧急程度分组、已领取/已过期状态、累计省钱与 7 天风险统计、搜索筛选排序、localStorage 持久化、JSON 导入导出、.ics 日历导出（提前 1 天 + 1 小时提醒）、相对日期演示数据、空状态与表单错误处理
- [x] `amplify.yml`（Amplify 静态托管：无构建、发布根目录三文件）
- [x] `README.md`（英文：功能、本地运行、Amplify 部署步骤、架构、$0 成本）
- [x] `submission/article.md`（500+ 词英文文章草稿，含问题 / aha moment / 技巧 / 学到的 / 运行成本 / 类别标签）
- [x] `submission/demo-video-script.md`（3 分钟内英文旁白脚本 + 画面说明）

## AWS Agent Toolkit — Amplify skill（已查证官方文档，未安装）

官方安装命令（AWS 文档 Amplify Getting started / CLI 参考）：

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

- 前置：已安装 AWS CLI（Agent Toolkit 向导要求 CLI 2.35.0+；向导命令为 `aws configure agent-toolkit`）。
- 备选（官方 Skills 页）：`npx skills add aws/agent-toolkit-for-aws/skills`
- 参考：https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html
- 参考：https://docs.aws.amazon.com/cli/latest/reference/agent-toolkit/add-skill.html
- 参考：https://docs.aws.amazon.com/agent-toolkit/latest/userguide/skills.html

提交要求里有「Amplify skill 安装/使用证明」：正式部署时需在少爷确认后安装该 skill，并保留安装与使用过程的截图/日志作为证明材料，附在提交里。

## 还差少爷确认 / 亲自完成的事项（按顺序）

1. [ ] **Builder Center 账号**：在 builder.aws.com 注册 profile 并报名比赛（少爷目前没有 AWS 相关账号，需本人注册确认）。
2. [ ] **AWS 账号**：注册 AWS 账号用于 Amplify 免费层部署；免费层注册可能要求绑卡验证（规则说明不会自动转付费、未经同意不扣款），绑卡须少爷本人操作确认。
3. [ ] **安装 Amplify skill 并留证明**：在部署机器上运行上面的官方命令，截图保存（证明材料）。
4. [ ] **公开 GitHub 仓库**：把本目录推到少爷 GitHub 的公开仓库（README 已就绪）；推送前确认仓库名与公开可见性。
5. [ ] **正式部署**：Amplify 控制台连接 GitHub 仓库（或用 skill 驱动部署），拿到公开 `*.amplifyapp.com` 网址，确认评委可访问、应用在评审期保持在线。
6. [ ] **演示视频**：按 `demo-video-script.md` 用正式网址录制 <3 分钟视频并上传，拿到链接。
7. [ ] **发布文章**：把 `article.md` 补上正式网址、仓库链接、视频链接后，发布到 AWS Builder Center，带 `#daily-life-enhancement` 标签。
8. [ ] **正式提交**：在截止前（建议提前至少 2 天，即 2027-01-14 前）完成提交表单，逐项核对：公开网址、GitHub 仓库、视频、文章、类别标签、skill 证明。
9. [ ] **获奖后续（如入围）**：留意 Builder Center / 邮箱通知；领奖涉及身份、税务表格与收款方式，届时再由少爷确认。

## 注意事项

- 应用须为未发表过的原创作品：本应用为本次比赛新建，正式提交前不要在其他比赛重复投稿同一作品。
- 评审期保持 Amplify 网址可访问；免费层额度内运行成本 $0，不要升级付费计划。
- 所有账号注册、绑卡、推送、发布动作均需少爷逐项确认后再执行；本清单完成前不视为已报名/已部署。
