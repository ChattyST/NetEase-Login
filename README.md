# ChattyST · 网易云登录

在 SillyTavern 的「扩展」页扫码连接网易云音乐账号。可以查看连接状态、记住本机登录、退出账号。只包含账号功能，不会替换原来的 ChattyST 脚本、主题或播放器。

**署名 ChattyST　·　允许非商业二改与分享　·　禁止商用**  
转发或二改时，请保留原署名、致谢、版权与许可声明。详见 [许可](LICENSE)。

## 安装与更新

**已装旧版**　在「扩展 → 管理扩展程序」找到「ChattyST · 网易云登录」，检查更新并更新到 1.1.0，刷新酒馆页面。已经可以扫码的酒馆可以继续使用。

**首次安装**　在「扩展 → 安装扩展程序」粘贴下面的地址，安装完成后刷新。

```text
https://github.com/ChattyST/NetEase-Login.git
```

打开「扩展 → ChattyST · 网易云登录」。看到「扫码登录」就可以用网易云音乐 App 扫码确认。同一部手机可以截图后从扫一扫的相册中选取，请勿分享二维码。

### 如果看到「扩展已安装，账号服务未开启」

网页扩展和账号服务由酒馆分别加载。**每台酒馆只需要房主配置一次。** 使用别人搭建的酒馆时，请联系房主。只使用搜歌、导入公开歌单等功能可以跳过登录。

1. 展开「安装与卸载 · 仅房主」。安卓本机默认勾选「Termux · ~/SillyTavern，执行后启动酒馆」。目录或启动方式不同请取消勾选。
2. 点「复制安装命令」，到运行酒馆的终端按 Ctrl+C 停服。粘贴整行，按回车。屏幕上换行不影响复制。
3. 勾选 Termux 时，命令成功后会接着运行 `bash start.sh`。未勾选时，请在 SillyTavern 主目录执行命令，然后按原方式启动酒馆。
4. 等酒馆启动完成，刷新页面，打开登录面板扫码。以后照常启动酒馆即可。

复制按钮只复制文字。浏览器不允许复制时，长按命令手动复制。账号服务跟随酒馆运行，无需额外开一个 Termux 窗口。

### 手动路径

面板会根据当前扩展是个人安装还是全局安装生成命令。未能识别位置时，在酒馆主目录选择对应的**一条**命令。个人安装使用自己的账户目录名替换 `default-user`。下方路径适用于默认数据目录和主目录中的 `config.yaml`。

个人安装

```sh
node data/default-user/extensions/NetEase-Login/setup.cjs install
```

全局安装

```sh
node public/scripts/extensions/third-party/NetEase-Login/setup.cjs install
```

### 命令会改动哪些文件

- `setup.cjs` 使用酒馆已有的 Node.js 和 YAML 依赖，核对随附的 `index.mjs`，把账号服务放到 `plugins/ChattyST-NetEase.mjs`。安装脚本本身只处理本机文件。后续酒馆的启动脚本可能联网安装依赖。
- 如果需要开启服务器插件，会先备份 `config.yaml`，仅将顶层的 `enableServerPlugins` 设为 `true`。这个开关对整台酒馆生效，服务器插件拥有酒馆服务进程的权限。检测到其他插件且需要开启开关时，请核对来源，确认全部可信后再输入 `y`。
- 如果旧版使用 `plugins/NetEase-Login` 目录安装，重新执行安装命令会将可识别的旧目录移至本机备份，仅启用一份服务。遇到修改过的同名文件会暂停，避免覆盖。将来若更新说明提到账号服务有变化，请更新扩展后再执行一次安装命令。
- 原配置和移出的服务文件保留在酒馆主目录的 `.chattyst-netease/`。配置备份可能包含隐私信息，请勿分享这个目录。

## 卸载

**只想退出账号**　打开「ChattyST · 网易云登录」，点「退出登录 → 确认退出」。如果只想停用自己的登录面板，再去「管理扩展程序」停用个人扩展即可。

**完整卸载**　请房主按以下顺序操作。共用酒馆移除账号服务会影响所有用户，请先让使用者退出登录。

1. 如果已连接，先退出登录。展开「安装与卸载 · 仅房主 → 卸载账号服务」，点「复制卸载命令」。**此时先保留网页扩展**，卸载脚本就在扩展目录里。
2. 在终端停止酒馆，粘贴并执行命令。启动方式与安装时相同。手动执行时把上方对应命令结尾的 `install` 换成 `uninstall`。
3. 酒馆启动后，打开「扩展 → 管理扩展程序」，删除「ChattyST · 网易云登录」并刷新。若已先删掉扩展，用上面的 GitHub 地址重新安装网页扩展，再执行卸载命令。

卸载会将识别出的账号服务移出 `plugins`。只有在本脚本曾开启服务器插件且没有其他插件时，才恢复这个开关。其他配置改动、主题、播放器、歌单及本机备份都会保留。

## 登录和隐私

- 使用当前酒馆的同源接口，页面不要求输入网易云密码或粘贴 Cookie。二维码由账号服务生成，登录凭据由酒馆服务器处理。只在自己信任的酒馆登录，服务器管理员可能接触这些数据，其他同源脚本也可能使用当前会话。
- 默认登录状态保存在服务进程内。重启服务或闲置超过 24 小时后可能需要重新扫码。本机直连可以主动勾选「在这台设备记住登录」，浏览器保存加密的恢复数据，最长 30 天。授权失效、清除站点数据或更换地址、账号及浏览器后可能要重新登录。
- 已经使用 ChattyST 播放器时，登录或退出后刷新页面同步状态。每日推荐、私人 FM、歌单与收藏操作仍在原播放器中完成。可播放范围由网易云账号的实际授权决定。
- 面板关闭时会取消未完成的扫码。退出账号请点「退出登录」并确认。仅停用或删除扩展不会自动注销已登录的会话。
- 没有作者端的账号采集或分析服务。请勿在反馈中提供登录二维码、Cookie、恢复数据或酒馆完整配置。

## 兼容性

使用 SillyTavern 1.20.2 的扩展安装和发现接口、服务器插件加载器进行本地验证。已测试个人与全局目录、重复安装、旧版迁移、卸载及配置保留。扫码流程使用模拟响应，尚未使用真实网易云账号验证。网易云的服务变化可能影响登录。

## 致谢

感谢 [Binaryify](https://github.com/Binaryify) 和 [NeteaseCloudMusicApi](https://github.com/Binaryify/NeteaseCloudMusicApi) 的贡献者。插件的扫码登录、日推、私人 FM、歌单、收藏和账号播放功能使用了 [NeteaseCloudMusicApi 4.34.1](https://www.npmjs.com/package/NeteaseCloudMusicApi/v/4.34.1) 中的部分模块。上游 GitHub 仓库已归档。本项目独立维护，与网易云音乐官方无隶属关系。

感谢 [SillyTavern](https://github.com/SillyTavern/SillyTavern) 团队提供的[服务器插件文档](https://docs.sillytavern.app/for-contributors/server-plugins/)，以及以下项目的作者与贡献者。

- [Ryan Day · node-qrcode](https://github.com/soldair/node-qrcode) 提供登录二维码生成。
- [Matt Zabriskie 和 Axios 贡献者](https://github.com/axios/axios) 提供 HTTP 客户端。
- [CryptoJS](https://github.com/brix/crypto-js) 与 [Digital Bazaar · Forge](https://github.com/digitalbazaar/forge) 提供上游模块使用的工具库。
- [YAML](https://github.com/eemeli/yaml) 用于读取酒馆配置，使用酒馆已经安装的依赖。
- [SillyTavern 界面扩展文档](https://docs.sillytavern.app/for-contributors/writing-extensions/) 说明扩展清单和加载方式。

## 许可与第三方声明

[ChattyST-NetEase 非商业使用许可](LICENSE) 仅适用于本项目的原创代码和原创文档。第三方组件保留各自的许可条件。

NeteaseCloudMusicApi 原始版权声明为 Copyright (c) 2013-2022 Binaryify，采用 MIT 许可。Forge 在本插件中按 BSD-3-Clause 条款使用。各第三方组件的版权声明、许可原文和免责声明均保留在 [index.mjs](index.mjs) 末尾的 Third-party notices 中，重新分发时请一并保留。
