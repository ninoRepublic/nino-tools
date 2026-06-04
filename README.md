# nino Tools 项目文档

## 1. 项目概述

nino Tools 是一个跨平台系统工具箱，面向 macOS、Windows、Linux 用户。用户可以通过全局快捷键快速唤起工具窗口，在一个轻量、响应迅速的界面里完成开发和日常系统相关操作，例如获取本机 IP、Base64 加解码、MD5 计算、JWT 解析、CSS/JS 压缩、JS 混淆、截图、屏幕取色等。

项目目标是做成类似 Raycast、uTools、PowerToys Run 的快速工具体验，但更聚焦开发者常用的小工具和系统级便捷能力。

## 2. 当前版本

当前仓库已初始化 Tauri v2 + Rust + React + TypeScript 项目骨架，并完成 MVP 工具箱界面。

已实现：

- 工具搜索与切换。
- 本机 IP 读取的 Tauri command。
- Base64 编码/解码。
- MD5、SHA-1、SHA-256、SHA-512 计算。
- JWT Token 解析。
- JSON 格式化/压缩。
- 截图/取色模块入口。

项目使用说明见：[docs/USER_GUIDE.md](docs/USER_GUIDE.md)。

## 3. 核心目标

- 跨平台：支持 macOS、Windows、Linux。
- 快速启动：支持全局快捷键唤起，默认建议为 `Alt/Option + Space` 或 `Ctrl/Cmd + Shift + Space`。
- 轻量常驻：支持系统托盘、后台运行、单实例启动。
- 工具可扩展：每个功能以独立工具模块实现，便于后续添加新工具。
- 本地优先：所有数据处理默认在本机完成，不上传用户输入。
- 易用高效：支持搜索工具、键盘操作、历史记录、收藏常用工具。

## 4. 功能范围

### 4.1 快速启动与基础壳层

- 全局快捷键唤起/隐藏主窗口。
- 系统托盘菜单：显示、隐藏、退出、偏好设置。
- 单实例运行：避免重复打开多个进程。
- 启动项设置：允许用户选择是否开机自启。
- 偏好设置：快捷键、主题、语言、窗口位置、历史记录开关。

### 4.2 网络工具

- 获取本机 IP：
  - 展示内网 IPv4、IPv6。
  - 展示网卡名称、网络接口类型。
  - 可选展示公网 IP，需调用外部接口，应明确标注联网行为。
- 端口检测：
  - 检查本机端口是否被占用。
  - 展示占用进程信息，按平台适配实现。

### 4.3 编码与哈希工具

- Base64 编码/解码。
- URL 编码/解码。
- JSON 格式化/压缩/校验。
- MD5 计算。
- SHA-1、SHA-256、SHA-512 计算。
- UUID 生成。

### 4.4 Token 与安全辅助工具

- JWT Token 解析：
  - 解析 Header、Payload、Signature。
  - 自动格式化 JSON。
  - 显示 `exp`、`iat`、`nbf` 等时间字段的人类可读时间。
  - 默认不校验签名，后续可支持输入 Secret/Public Key 校验。
- 随机密码生成：
  - 支持长度、大小写、数字、特殊字符配置。

### 4.5 前端开发工具

- CSS 压缩。
- JS 压缩。
- JS 混淆/加密：
  - 适合简单保护源码，不应宣传为强安全方案。
  - 支持保留关键字、压缩、控制流混淆等可选配置。
- HTML 压缩。
- 正则表达式测试。
- 时间戳转换。

### 4.6 图像与屏幕工具

- 截图：
  - 全屏截图。
  - 指定屏幕截图。
  - 区域截图。
  - 复制到剪贴板或保存到本地。
- 屏幕取色：
  - 从屏幕任意位置拾取颜色。
  - 输出 HEX、RGB、HSL、HSV。
  - 保存最近颜色历史。
- 图片信息：
  - 查看尺寸、格式、文件大小。
  - 可扩展支持图片压缩、格式转换。

## 5. 技术栈

本项目确定使用 Tauri v2 作为桌面应用框架，Rust 负责系统能力和高性能本地逻辑，React + TypeScript 负责界面。

推荐组合：

- 桌面框架：Tauri v2
- 后端/系统层：Rust
- 前端框架：React
- 构建工具：Vite
- 语言：TypeScript
- UI 组件：shadcn/ui 或 Radix UI + Tailwind CSS
- 状态管理：Zustand
- 本地存储：SQLite 或 Tauri Store 插件
- 工具函数：自研核心工具模块 + 少量成熟 npm 包
- 打包发布：Tauri Bundler + GitHub Actions

选择理由：

- Tauri 应用体积小，不内置 Chromium 和 Node.js 运行时，适合作为常驻系统工具。
- Rust 适合实现系统级能力，例如截图、取色、网络接口读取、托盘、快捷键、文件操作。
- Tauri v2 已有官方插件体系，可使用全局快捷键、托盘、剪贴板、Shell、文件系统等能力。
- 前端仍然可以使用 Web 技术快速构建复杂 UI。

需要注意：

- 截图、区域选择、屏幕取色等能力跨平台差异较大，不能完全依赖前端实现。
- Linux 下 Wayland、X11 的屏幕采集权限和实现方式不同，需要单独测试。
- macOS 截图和取色需要处理系统隐私权限，例如屏幕录制权限。

## 6. 技术选型结论

确定采用：

```text
Tauri v2 + Rust + React + TypeScript + Vite + Tailwind CSS + Radix UI/shadcn/ui
```

原因是该项目既需要漂亮高效的工具界面，也需要稳定处理系统级能力。Tauri + Rust 更适合做成长期维护、轻量常驻、跨平台发布的系统工具。

## 7. 架构设计

```text
┌──────────────────────────────────────────┐
│                 UI Layer                 │
│ React / TypeScript / Tailwind / Radix UI │
└────────────────────┬─────────────────────┘
                     │
┌────────────────────▼─────────────────────┐
│              Tool Runtime                │
│ Tool registry / search / history / state │
└────────────────────┬─────────────────────┘
                     │
┌────────────────────▼─────────────────────┐
│              Tauri Commands              │
│ IPC boundary between frontend and Rust   │
└────────────────────┬─────────────────────┘
                     │
┌────────────────────▼─────────────────────┐
│              Rust Core Layer             │
│ shortcuts / tray / screenshot / color    │
│ network / clipboard / files / settings   │
└────────────────────┬─────────────────────┘
                     │
┌────────────────────▼─────────────────────┐
│              Platform APIs               │
│ macOS / Windows / Linux                  │
└──────────────────────────────────────────┘
```

## 8. 前端模块规划

```text
src/
  app/
    App.tsx
    routes.tsx
  components/
    layout/
    toolbar/
    forms/
    code-editor/
  tools/
    registry.ts
    base64/
    hash/
    jwt/
    minify/
    screenshot/
    color-picker/
  stores/
    app-store.ts
    settings-store.ts
    history-store.ts
  lib/
    format.ts
    validators.ts
    clipboard.ts
```

工具模块建议统一接口：

```ts
export interface ToolDefinition {
  id: string;
  name: string;
  keywords: string[];
  category: string;
  icon: string;
  component: React.ComponentType;
}
```

## 9. Rust 模块规划

```text
src-tauri/src/
  main.rs
  commands/
    mod.rs
    network.rs
    screenshot.rs
    color.rs
    clipboard.rs
    settings.rs
  platform/
    macos.rs
    windows.rs
    linux.rs
  services/
    shortcut.rs
    tray.rs
    single_instance.rs
```

Rust 层负责：

- 注册全局快捷键。
- 控制窗口显示、隐藏、置顶、聚焦。
- 系统托盘。
- 获取网络接口。
- 截图和屏幕取色。
- 剪贴板读写。
- 配置文件读写。

## 10. 数据与隐私

- 默认本地处理所有输入内容。
- JWT、密码、Token 等敏感输入不写入历史记录，除非用户显式开启。
- 历史记录应支持一键清空。
- 公网 IP 查询属于联网功能，需要在界面中标明。
- 不默认收集遥测数据。
- 如后续需要崩溃日志或匿名统计，应提供明确开关。

## 11. 跨平台重点风险

### macOS

- 截图和屏幕取色可能需要屏幕录制权限。
- 全局快捷键可能与系统快捷键冲突。
- 菜单栏、Dock、托盘行为需要单独适配。
- 应用签名、公证是正式分发的必要工作。

### Windows

- 截图、取色、DPI 缩放、多显示器坐标需要重点测试。
- 安装包签名会影响用户信任和杀毒软件误报率。
- 开机自启和托盘行为需要兼容不同 Windows 版本。

### Linux

- Wayland 和 X11 的截图/取色能力差异明显。
- 不同桌面环境的托盘行为可能不一致。
- AppImage、deb、rpm 等包格式需要按目标用户选择。

## 12. MVP 版本建议

第一版不要一次做完全部高级能力，建议先完成可验证核心体验：

1. 全局快捷键唤起主窗口。
2. 工具搜索与分类。
3. Base64 加解码。
4. MD5/SHA 哈希。
5. JWT 解析。
6. JSON 格式化/压缩。
7. 获取本机 IP。
8. 系统托盘与偏好设置。

第二版再加入：

1. CSS/JS/HTML 压缩。
2. JS 混淆。
3. 截图。
4. 屏幕取色。
5. 历史记录、收藏、快捷入口。

第三版扩展：

1. 插件系统。
2. 自定义工具。
3. 命令面板。
4. 工作流自动化。
5. 多语言。

## 13. 推荐依赖

前端：

- `@vitejs/plugin-react`
- `typescript`
- `react`
- `react-dom`
- `zustand`
- `tailwindcss`
- `radix-ui`
- `lucide-react`
- `monaco-editor` 或 `codemirror`
- `terser`
- `clean-css`
- `javascript-obfuscator`
- `jsonwebtoken` 或 `jose`

Rust：

- `tauri`
- `tauri-plugin-global-shortcut`
- `tauri-plugin-clipboard-manager`
- `tauri-plugin-dialog`
- `tauri-plugin-fs`
- `tauri-plugin-shell`
- `tauri-plugin-store`
- `tauri-plugin-single-instance`
- `serde`
- `serde_json`
- `sysinfo`
- `get_if_addrs`
- `image`
- `arboard`

具体截图和取色实现可以先调研 Tauri 社区插件；如果插件稳定性不能满足要求，再为 macOS、Windows、Linux 分别实现平台适配。

## 14. UI 设计建议

- 主窗口采用命令面板 + 工具详情的组合布局。
- 左侧展示工具分类和收藏，顶部提供搜索框。
- 中间为当前工具输入区和输出区。
- 右侧可选展示历史记录或参数设置。
- 支持深色/浅色主题。
- 支持完全键盘操作：
  - 搜索工具。
  - 切换输入/输出。
  - 复制结果。
  - 清空输入。

## 15. 测试策略

- 单元测试：
  - Base64、Hash、JWT、JSON、压缩等纯函数工具。
- 集成测试：
  - 前端调用 Tauri command。
  - 配置读写。
  - 历史记录。
- 端到端测试：
  - 快捷键唤起。
  - 托盘菜单。
  - 截图和取色。
- 跨平台手动测试：
  - macOS Intel/Apple Silicon。
  - Windows 10/11。
  - Ubuntu GNOME X11/Wayland。

## 16. 发布与分发

- 使用 GitHub Actions 构建 macOS、Windows、Linux 安装包。
- macOS：生成 `.dmg`，正式发布时做代码签名和公证。
- Windows：生成 `.msi` 或 `.exe` 安装包，正式发布时做代码签名。
- Linux：优先提供 AppImage，可按需提供 `.deb` 和 `.rpm`。
- 发布渠道：
  - GitHub Releases。
  - 官网下载页。
  - 后续可考虑 Homebrew、Winget、Scoop、AUR。

## 17. 开发里程碑

### Milestone 1：项目骨架

- 初始化 Tauri + React + TypeScript 项目。
- 实现主窗口、托盘、全局快捷键。
- 建立工具注册系统。

### Milestone 2：基础工具

- Base64。
- Hash。
- JWT 解析。
- JSON 格式化。
- 本机 IP。

### Milestone 3：开发者工具增强

- CSS 压缩。
- JS 压缩。
- JS 混淆。
- 时间戳转换。
- 正则测试。

### Milestone 4：屏幕工具

- 截图。
- 屏幕取色。
- 颜色历史。
- 图片信息。

### Milestone 5：产品化

- 偏好设置。
- 历史记录。
- 自动更新。
- 多平台打包。
- 签名与发布。

## 18. 官方资料参考

- Tauri 官方文档：https://tauri.app/
- Tauri Global Shortcut 插件：https://tauri.app/plugin/global-shortcut/
