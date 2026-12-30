# ChattyST · 网易云登录

在 SillyTavern 的「扩展」页扫码连接网易云音乐账号。可以查看连接状态、记住本机登录、退出账号。只包含账号功能，不会替换原来的 ChattyST 脚本、主题或播放器。

**署名 ChattyST　·　允许非商业二改与分享　·　禁止商用**  
转发或二改时，请保留原署名、致谢、版权与许可声明。详见 [许可](LICENSE)。

## 安装扩展

在酒馆打开「扩展 → 安装扩展程序」，粘贴这一行，安装完成后刷新页面。

```text
https://github.com/ChattyST/NetEase-Login
```

打开「扩展 → ChattyST · 网易云登录」。展开面板时只检查当前酒馆的账号服务。服务可用时，点「扫码登录」，在网易云音乐 App 内确认。用同一部手机时，可以截图后从扫一扫的相册中选取，注意不要分享二维码。

**如果提示「扩展已安装，账号服务未开启」，说明前端已装好。** 酒馆的「安装扩展程序」只加载网页界面。实际扫码需要酒馆管理员在同一台服务器启用下方账号服务。已经配置过 ChattyST 网易云服务的酒馆可以直接使用。未启用服务的酒馆无法只靠前端扩展完成扫码。

## 账号服务 · 酒馆管理员

同一个仓库同时提供服务端入口 `index.mjs` 和网页入口 `login.js`。两者由酒馆分别加载。已装同款服务端插件的用户请勿重复安装。

1. 在 SillyTavern 主目录运行下面的命令。终端里的 `plugins.js` 会将仓库装到 `plugins/NetEase-Login`。
2. 检查 `plugins` 中已有的所有插件都可信。备份当前使用的 `config.yaml`，设置 `enableServerPlugins: true`，然后重启酒馆服务。
3. 刷新网页，展开登录面板，点「重新检查」。服务随酒馆启动，无需额外的常驻进程。

```sh
node plugins.js install https://github.com/ChattyST/NetEase-Login.git
```

服务器插件具有服务进程的权限。若酒馆开启了服务器插件自动更新，后续版本也可能在启动时加载。托管酒馆由房主决定是否开放此功能。

## 登录和隐私

- 使用当前酒馆的同源接口，页面不要求输入网易云密码或粘贴 Cookie。二维码由账号服务生成，登录凭据由酒馆服务器处理。只在自己信任的酒馆登录，服务器管理员可能接触这些数据，其他同源脚本也可能使用当前会话。
- 默认登录状态保存在服务进程内。重启服务或闲置超过 24 小时后可能需要重新扫码。本机直连可以主动勾选「在这台设备记住登录」，浏览器保存加密的恢复数据，最长 30 天。授权失效、清除站点数据或更换地址、账号及浏览器后可能要重新登录。
- 已经使用 ChattyST 播放器时，登录或退出后刷新页面同步状态。每日推荐、私人 FM、歌单与收藏操作仍在原播放器中完成。可播放范围由网易云账号的实际授权决定。
- 面板关闭时会取消未完成的扫码。退出账号请点「退出登录」并确认。仅停用或删除扩展不会自动注销已登录的会话。
- 没有作者端的账号采集或分析服务。请勿在反馈中提供登录二维码、Cookie、恢复数据或酒馆完整配置。

## 兼容性

使用 SillyTavern 1.20.2 的扩展安装和发现接口、服务器插件加载器进行本地验证。扫码流程使用模拟响应，尚未使用真实网易云账号验证。网易云的服务变化可能影响登录。

## 致谢

感谢 [Binaryify](https://github.com/Binaryify) 和 [NeteaseCloudMusicApi](https://github.com/Binaryify/NeteaseCloudMusicApi) 的贡献者。插件的扫码登录、日推、私人 FM、歌单、收藏和账号播放功能使用了 [NeteaseCloudMusicApi 4.34.1](https://www.npmjs.com/package/NeteaseCloudMusicApi/v/4.34.1) 中的部分模块。上游 GitHub 仓库已归档。本项目独立维护，与网易云音乐官方无隶属关系。

感谢 [SillyTavern](https://github.com/SillyTavern/SillyTavern) 团队提供的[服务器插件文档](https://docs.sillytavern.app/for-contributors/server-plugins/)，以及以下项目的作者与贡献者。

- [Ryan Day · node-qrcode](https://github.com/soldair/node-qrcode) 提供登录二维码生成。
- [Matt Zabriskie 和 Axios 贡献者](https://github.com/axios/axios) 提供 HTTP 客户端。
- [CryptoJS](https://github.com/brix/crypto-js) 与 [Digital Bazaar · Forge](https://github.com/digitalbazaar/forge) 提供上游模块使用的工具库。

- [SillyTavern 界面扩展文档](https://docs.sillytavern.app/for-contributors/writing-extensions/) 说明扩展清单和加载方式。

## 许可与第三方声明

[ChattyST-NetEase 非商业使用许可](LICENSE) 仅适用于本项目的原创代码和原创文档。第三方组件保留各自的许可条件。

NeteaseCloudMusicApi 原始版权声明为 Copyright (c) 2013-2022 Binaryify，采用 MIT 许可。Forge 在本插件中按 BSD-3-Clause 条款使用。各第三方组件的版权声明、许可原文和免责声明均保留在 [index.mjs](index.mjs) 末尾的 Third-party notices 中，重新分发时请一并保留。
