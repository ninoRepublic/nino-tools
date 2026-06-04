# nino Tools 使用说明书

## 1. 简介

nino Tools 是一个基于 Tauri v2、Rust、React、TypeScript 开发的跨平台系统工具箱。它提供开发者常用的小工具，并支持通过全局快捷键快速唤起。

当前版本是项目 MVP，已包含：

- 本机 IP 查看
- Base64 编码/解码
- MD5、SHA-1、SHA-256、SHA-512 计算
- JWT Token 解析
- JSON 格式化/压缩
- 截图/取色模块入口

## 2. 环境要求

运行和开发本项目需要：

- Node.js 18 或更高版本
- npm 9 或更高版本
- Rust stable 工具链
- Tauri v2 所需系统依赖

macOS 推荐安装：

```bash
xcode-select --install
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Windows 推荐安装：

- Microsoft C++ Build Tools
- WebView2 Runtime
- Rust stable

Linux 需要安装 WebKitGTK、构建工具和系统托盘相关依赖。不同发行版包名不同，建议参考 Tauri 官方文档。

## 3. 安装依赖

在项目根目录执行：

```bash
npm install
```

## 4. 启动开发环境

启动 Tauri 桌面应用：

```bash
npm run tauri:dev
```

只启动前端页面：

```bash
npm run dev
```

只启动前端时，本机 IP 工具无法调用 Rust command，需要使用 `npm run tauri:dev` 运行完整桌面应用。

## 5. 构建安装包

```bash
npm run tauri:build
```

构建产物会生成在：

```text
src-tauri/target/release/bundle/
```

## 6. 快捷键

默认全局快捷键：

```text
Alt/Option + Space
```

触发后会显示或隐藏 nino Tools 主窗口。

如果快捷键和系统或其他应用冲突，后续版本会在偏好设置中提供自定义配置。

## 7. 工具使用

### 7.1 本机 IP

打开“本机 IP”工具后，应用会调用 Rust 层获取本机网络接口地址。

展示内容包括：

- 网卡名称
- IP 类型
- IP 地址

点击“刷新”可重新读取。

### 7.2 Base64

打开“Base64”工具：

1. 选择“编码”或“解码”。
2. 在输入框中输入文本。
3. 右侧会自动生成结果。
4. 点击复制按钮复制输出。

### 7.3 Hash

打开“Hash”工具后输入文本，应用会自动计算：

- MD5
- SHA-1
- SHA-256
- SHA-512

每一行右侧都有复制按钮。

### 7.4 JWT 解析

打开“JWT 解析”工具后粘贴 Token，应用会解析：

- Header
- Payload
- Signature

`exp`、`iat`、`nbf` 等时间字段会额外显示可读时间。

当前版本只解析内容，不校验签名。

### 7.5 JSON

打开“JSON”工具：

1. 输入 JSON 文本。
2. 选择“格式化”或“压缩”。
3. 复制处理后的结果。

如果 JSON 不合法，输出区会显示错误信息。

### 7.6 截图 / 取色

当前版本预留了截图和取色模块入口。

后续计划支持：

- 全屏截图
- 指定屏幕截图
- 区域截图
- 从屏幕任意位置取色
- HEX、RGB、HSL、HSV 输出

## 8. 项目结构

```text
nino-tools/
  src/
    app/                 React 应用主壳
    components/          通用 UI 组件
    lib/                 工具函数
    tools/               工具模块
  src-tauri/
    src/                 Rust 代码
    capabilities/        Tauri 权限配置
    tauri.conf.json      Tauri 应用配置
  docs/
    USER_GUIDE.md        使用说明书
```

## 9. 常见问题

### 本机 IP 工具提示无法调用 Tauri 命令

说明当前是通过 `npm run dev` 启动的纯前端页面。请改用：

```bash
npm run tauri:dev
```

### 全局快捷键没有反应

可能原因：

- 快捷键被系统占用。
- 应用没有成功注册全局快捷键。
- macOS 或 Linux 桌面环境限制了快捷键行为。

后续版本会增加快捷键设置和状态提示。

### macOS 截图或取色无法使用

截图和取色功能通常需要屏幕录制权限。后续实现该功能时，需要在系统设置里授权 nino Tools。

## 10. 后续规划

- CSS/JS/HTML 压缩
- JS 混淆
- 截图
- 屏幕取色
- 历史记录
- 收藏工具
- 偏好设置
- 多平台打包发布
