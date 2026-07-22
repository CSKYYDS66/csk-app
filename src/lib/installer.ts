/**
 * 客户端安装包生成器（多平台）
 * - Windows  → .bat 安装脚本
 * - macOS    → .command 安装脚本（Finder 中可直接双击执行）
 * - Android  → .sh 安装脚本（Termux / 终端模拟器）
 * - iOS      → 不允许通过网页分发原生安装包，自动弹出"添加到主屏幕"引导
 * - Linux    → .sh 安装脚本
 * - 通过 Blob + URL.createObjectURL 触发浏览器下载，无需后端参与
 */

import { getPlatform, type Platform } from './platform'

const APP_NAME = '归衡游戏'
const APP_NAME_EN = 'GUIHENG Client'
const APP_TAGLINE = 'OUT-OF-CONTROL EVOLUTION PLATFORM'
const APP_VERSION = '1.0.0'
const APP_PUBLISHER = '归衡游戏工作室'

const STAMP = (): string => new Date().toISOString().slice(0, 10)

// ============================================================
//  Windows 安装脚本（.bat）
//  关键修复：
//  1. 文件开头写入 UTF-8 BOM（0xEF 0xBB 0xBF），让 CMD 自动识别为 UTF-8
//  2. 内部路径全部使用 ASCII（避免 GBK/UTF-8 切换时中文路径乱码）
//  3. 优先写入 %LocalAppData%（无需管理员权限）
// ============================================================
const UTF8_BOM = '\uFEFF'

// ASCII 安装路径（CMD 安全）
const WIN_INSTALL_DIR = '%LocalAppData%\\GuihengGames\\GuihengClient'
const WIN_LAUNCHER_BAT = 'guiheng-launcher.bat'
const WIN_UNINSTALL_BAT = 'uninstall.bat'
const WIN_SHORTCUT_NAME = 'Guiheng Games Client.lnk'

const WINDOWS_INSTALLER = `${UTF8_BOM}@echo off
chcp 65001 >nul 2>&1
setlocal EnableDelayedExpansion

title ${APP_NAME} Setup
color 0B

echo.
echo  ============================================================
echo      ${APP_NAME}  ${APP_TAGLINE}
echo  ============================================================
echo.
echo   Version: ${APP_VERSION}
echo   Publisher: ${APP_PUBLISHER}
echo   Install to: ${WIN_INSTALL_DIR}
echo.
echo  --------------------------------------------------------
pause

echo.
echo [1/4] Creating install directory ...
if not exist "${WIN_INSTALL_DIR}" mkdir "${WIN_INSTALL_DIR}" >nul 2>&1
if errorlevel 1 (
  echo   X Failed to create install dir, aborting.
  pause
  exit /b 1
)
set "APP_INSTALL_DIR=${WIN_INSTALL_DIR}"
echo   OK: !APP_INSTALL_DIR!

echo.
echo [2/4] Writing launcher ...
(
  echo @echo off
  echo chcp 65001 ^>nul 2^>^&1
  echo title ${APP_NAME} Launcher
  echo echo ============================================================
  echo echo   ${APP_NAME} - ${APP_TAGLINE}
  echo echo ============================================================
  echo echo.
  echo echo Welcome to ${APP_NAME}.
  echo echo OUT-OF-CONTROL EVOLUTION PLATFORM.
  echo echo Pro service for game boosting and companionship.
  echo echo.
  echo echo Please open https://www.guiheng.games in your browser.
  echo echo.
  echo pause
) > "!APP_INSTALL_DIR!\\${WIN_LAUNCHER_BAT}"
echo   OK

echo.
echo [3/4] Creating desktop shortcut ...
set "DESK=%USERPROFILE%\\Desktop"
if exist "!DESK!" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws=New-Object -ComObject WScript.Shell;$s=$ws.CreateShortcut('!DESK!\\${WIN_SHORTCUT_NAME}');$s.TargetPath='!APP_INSTALL_DIR!\\${WIN_LAUNCHER_BAT}';$s.WorkingDirectory='!APP_INSTALL_DIR!';$s.IconLocation='shell32.dll,13';$s.Description='${APP_NAME} ${APP_NAME_EN}';$s.Save()" >nul 2>&1
  if exist "!DESK!\\${WIN_SHORTCUT_NAME}" (
    echo   OK
  ) else (
    echo   ! Shortcut creation failed. Run the launcher manually from the install dir.
  )
) else (
  echo   ! Desktop folder not found, skipping shortcut.
)

echo.
echo [4/4] Writing uninstaller ...
(
  echo @echo off
  echo chcp 65001 ^>nul 2^>^&1
  echo setlocal
  echo echo Uninstalling ${APP_NAME} ...
  echo set "TARGET=!APP_INSTALL_DIR!"
  echo set "DESK=%USERPROFILE%\\Desktop"
  echo if exist "!DESK!\\${WIN_SHORTCUT_NAME}" del /f /q "!DESK!\\${WIN_SHORTCUT_NAME}"
  echo if exist "!TARGET!" rd /s /q "!TARGET!"
  echo echo Uninstalled.
  echo pause
) > "!APP_INSTALL_DIR!\\${WIN_UNINSTALL_BAT}"
echo   OK

echo.
echo  ============================================================
echo      Installation complete!
echo      Launcher: !APP_INSTALL_DIR!\\${WIN_LAUNCHER_BAT}
echo      Uninstaller: !APP_INSTALL_DIR!\\${WIN_UNINSTALL_BAT}
echo      Desktop shortcut: ${WIN_SHORTCUT_NAME}
echo  ============================================================
echo.
pause
endlocal
exit /b 0
`

// ============================================================
//  macOS 安装脚本（.command）
//  - 内部路径使用 ASCII（避免非 UTF-8 locale 下中文路径乱码）
//  - 显示名称保留中文（CFBundleDisplayName）
// ============================================================
const MAC_BUNDLE_NAME = 'GuihengGames.app' // ASCII bundle name
const MAC_BUNDLE_DISPLAY = APP_NAME // 显示给用户看的中文名

const MACOS_INSTALLER = `#!/bin/bash
# ${APP_NAME} client installer (macOS)
# Double-click to start; if blocked by Gatekeeper,
# go to System Settings -> Privacy & Security -> Open Anyway.

export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8

set -e
APP_NAME="${MAC_BUNDLE_DISPLAY}"
APP_BUNDLE="/Applications/${MAC_BUNDLE_NAME}"
INSTALL_DIR="\${APP_BUNDLE}/Contents"

clear
echo "============================================================"
echo "  ${APP_NAME}  ${APP_TAGLINE}"
echo "============================================================"
echo
echo "  Version: ${APP_VERSION}"
echo "  Publisher: ${APP_PUBLISHER}"
echo "  Install to: \${APP_BUNDLE}"
echo
echo "Press Enter to continue, or Ctrl+C to cancel..."
read -r _

echo
echo "[1/4] Preparing install directory ..."
sudo mkdir -p "\${INSTALL_DIR}/MacOS"
sudo chown "$(whoami):admin" "\${APP_BUNDLE}" 2>/dev/null || true
echo "  OK"

echo
echo "[2/4] Writing launcher ..."
cat > "\${INSTALL_DIR}/MacOS/guiheng-launcher" <<'EOF'
#!/bin/bash
echo "============================================================"
echo "  ${APP_NAME}"
echo "  ${APP_TAGLINE}"
echo "============================================================"
echo
echo "Welcome to ${APP_NAME}."
echo "Pro service for game boosting and companionship."
echo "Please open https://www.guiheng.games in your browser."
echo
echo "Press any key to exit..."
read -n 1 _
EOF
chmod +x "\${INSTALL_DIR}/MacOS/guiheng-launcher"
echo "  OK"

echo
echo "[3/4] Writing Info.plist ..."
cat > "\${INSTALL_DIR}/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>${APP_NAME}</string>
  <key>CFBundleDisplayName</key><string>${APP_NAME}</string>
  <key>CFBundleIdentifier</key><string>com.guiheng.client</string>
  <key>CFBundleVersion</key><string>${APP_VERSION}</string>
  <key>CFBundleShortVersionString</key><string>${APP_VERSION}</string>
  <key>CFBundleExecutable</key><string>guiheng-launcher</string>
  <key>CFBundlePackageType</key><string>APPL</string>
</dict>
</plist>
EOF
echo "  OK"

echo
echo "[4/4] Creating desktop shortcut ..."
cat > "\${HOME}/Desktop/GuihengGames.command" <<EOF
#!/bin/bash
open "\${APP_BUNDLE}"
EOF
chmod +x "\${HOME}/Desktop/GuihengGames.command"
echo "  OK"

echo
echo "============================================================"
echo "  Installation complete!"
echo "  App location: \${APP_BUNDLE}"
echo "  Desktop shortcut: GuihengGames.command"
echo "============================================================"
echo
read -r _
`

// ============================================================
//  Android 安装脚本（.sh，适合 Termux / 终端模拟器）
//  - 设置 UTF-8 locale 以正确显示中文
//  - 内部路径使用 ASCII
// ============================================================
const ANDROID_INSTALLER = `#!/bin/bash
# ${APP_NAME} client installer (Android / Termux)
# Recommended: run in Termux  ->  bash guiheng-setup.sh
# For system-wide install, root access (su) is required.

export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8

set -e
APP_NAME="${APP_NAME}"
APP_VERSION="${APP_VERSION}"
TERMUX_PREFIX="/data/data/com.termux/files/usr"
INSTALL_DIR="\${PREFIX:-\${TERMUX_PREFIX}}/opt/guiheng-client"

echo "============================================================"
echo "  \${APP_NAME}  \${APP_TAGLINE}"
echo "============================================================"
echo
echo "  Version: \${APP_VERSION}"
echo "  Target: \${INSTALL_DIR}"
echo
echo "Press Enter to continue..."
read -r _

echo
echo "[1/3] Creating install directory ..."
mkdir -p "\${INSTALL_DIR}"
echo "  OK -> \${INSTALL_DIR}"

echo
echo "[2/3] Writing launcher ..."
cat > "\${INSTALL_DIR}/launcher.sh" <<'EOF'
#!/data/data/com.termux/files/usr/bin/bash
echo "============================================================"
echo "  ${APP_NAME}"
echo "  ${APP_TAGLINE}"
echo "============================================================"
echo
echo "Welcome to ${APP_NAME}."
echo "Please open https://www.guiheng.games in your browser."
EOF
chmod +x "\${INSTALL_DIR}/launcher.sh"
echo "  OK"

echo
echo "[3/3] Creating symlink ..."
ln -sf "\${INSTALL_DIR}/launcher.sh" "\${PREFIX:-\${TERMUX_PREFIX}}/bin/guiheng" 2>/dev/null || true
echo "  OK"

echo
echo "============================================================"
echo "  Installation complete!"
echo "  Run: guiheng  (or bash \${INSTALL_DIR}/launcher.sh)"
echo "============================================================"
`

// ============================================================
//  Linux 安装脚本（.sh）
// ============================================================
const LINUX_INSTALLER = `#!/bin/bash
# ${APP_NAME} client installer (Linux)

export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8

set -e
APP_NAME="${APP_NAME}"
APP_VERSION="${APP_VERSION}"
INSTALL_DIR="/opt/guiheng-client"
DESKTOP_DIR="\${HOME}/.local/share/applications"

echo "============================================================"
echo "  \${APP_NAME}  \${APP_TAGLINE}"
echo "============================================================"
echo
echo "Press Enter to continue (sudo required)..."
read -r _

echo
echo "[1/4] Creating install directory ..."
sudo mkdir -p "\${INSTALL_DIR}"
echo "  OK"

echo
echo "[2/4] Writing launcher ..."
sudo tee "\${INSTALL_DIR}/guiheng-client" > /dev/null <<'EOF'
#!/bin/bash
echo "============================================================"
echo "  ${APP_NAME}"
echo "  ${APP_TAGLINE}"
echo "============================================================"
echo
echo "Welcome to ${APP_NAME}."
xdg-open "https://www.guiheng.games" 2>/dev/null || open "https://www.guiheng.games"
EOF
sudo chmod +x "\${INSTALL_DIR}/guiheng-client"
echo "  OK"

echo
echo "[3/4] Creating .desktop entry ..."
mkdir -p "\${DESKTOP_DIR}"
cat > "\${DESKTOP_DIR}/guiheng-client.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=\${APP_NAME}
Exec=\${INSTALL_DIR}/guiheng-client
Terminal=false
Categories=Game;
EOF
echo "  OK"

echo
echo "[4/4] Done ..."
echo "============================================================"
echo "  Installation complete! Search for '\${APP_NAME}' in your app menu."
echo "============================================================"
`

// ============================================================
//  安装说明（桌面端）
// ============================================================
const README_DESKTOP = `${APP_NAME} Client Setup
============================

Version: ${APP_VERSION}
Publisher: ${APP_PUBLISHER}
Tagline: ${APP_TAGLINE}

Install Instructions
--------------------
Windows:
  Double-click "GuihengGames-Setup.bat" and follow the prompts.
  After install, launch from the desktop shortcut
  "Guiheng Games Client.lnk".
  Default install path: %LocalAppData%\\GuihengGames\\GuihengClient
  No administrator rights required.

macOS:
  Double-click "GuihengGames-Setup.command".
  If blocked by Gatekeeper, go to
  System Settings -> Privacy & Security -> Open Anyway.
  Default install path: /Applications/GuihengGames.app

Android (Termux recommended):
  Move the script to your Termux home directory and run:
    bash guiheng-setup.sh
  Or in any terminal with bash:
    bash guiheng-setup.sh

Linux:
  bash guiheng-setup.sh

iOS:
  iOS does not allow installing native apps from the web.
  Open this site in Safari, tap the Share button, then
  choose "Add to Home Screen" to install as a PWA.

Contact
-------
Web: ${APP_NAME} - Pro service for game boosting and companionship
Email: 2120790851@qq.com

(c) 2026 ${APP_PUBLISHER}
`

// ============================================================
//  iOS PWA 引导页（.html）
// ============================================================
const IOS_PWA_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#06b6d4" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="${APP_NAME}" />
<title>${APP_NAME} · iOS 安装引导</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; background: #050b14; color: #e2e8f0;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif; }
  body { min-height: 100vh; padding: env(safe-area-inset-top) 20px env(safe-area-inset-bottom); }
  .wrap { max-width: 480px; margin: 0 auto; padding: 32px 0 80px; }
  .badge { display: inline-block; font-size: 11px; letter-spacing: 2px; padding: 4px 10px;
    border-radius: 999px; background: rgba(6,182,212,0.12); color: #67e8f9;
    border: 1px solid rgba(6,182,212,0.35); margin-bottom: 16px; }
  h1 { font-size: 28px; margin: 0 0 8px; color: #67e8f9; }
  .sub { color: #94a3b8; margin: 0 0 24px; line-height: 1.55; }
  .card { background: rgba(15,23,42,0.6); border: 1px solid rgba(6,182,212,0.25);
    border-radius: 14px; padding: 18px; margin-bottom: 14px; backdrop-filter: blur(10px); }
  .step { display: flex; gap: 14px; align-items: flex-start; }
  .num { flex: 0 0 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg,#06b6d4,#a855f7);
    color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center;
    font-size: 14px; }
  .title { font-weight: 600; margin-bottom: 4px; }
  .desc { font-size: 13px; color: #94a3b8; line-height: 1.5; }
  .icon-row { display: flex; gap: 8px; align-items: center; margin-top: 6px; }
  .icon { width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center;
    background: #1e293b; border-radius: 6px; color: #67e8f9; font-size: 12px; }
  .tip { font-size: 12px; color: #64748b; line-height: 1.6;
    background: rgba(234,179,8,0.08); border-left: 3px solid #eab308; padding: 10px 12px;
    border-radius: 0 8px 8px 0; margin-top: 16px; }
  .btn { display: block; text-align: center; background: linear-gradient(135deg,#06b6d4,#a855f7);
    color: #fff; padding: 14px; border-radius: 12px; text-decoration: none;
    font-weight: 600; margin-top: 20px; }
  .meta { text-align: center; font-size: 11px; color: #475569; margin-top: 24px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="badge">${APP_TAGLINE}</div>
  <h1>${APP_NAME}</h1>
  <p class="sub">由于 Apple 政策，${APP_NAME} iOS 客户端以 PWA 形式提供。请按下方三步添加到主屏幕，像原生 App 一样使用。</p>

  <div class="card">
    <div class="step">
      <div class="num">1</div>
      <div>
        <div class="title">点击底部分享按钮</div>
        <div class="desc">在 Safari 浏览器底部点击分享按钮</div>
        <div class="icon-row">
          <span class="icon">⎙</span>
          <span class="desc">方框带向上箭头的图标</span>
        </div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="step">
      <div class="num">2</div>
      <div>
        <div class="title">选择「添加到主屏幕」</div>
        <div class="desc">在弹出菜单中向下滑动并找到该选项</div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="step">
      <div class="num">3</div>
      <div>
        <div class="title">确认添加</div>
        <div class="desc">在右上角点击「添加」即可在主屏幕看到 ${APP_NAME} 图标</div>
      </div>
    </div>
  </div>

  <div class="tip">
    提示：仅 Safari 浏览器支持「添加到主屏幕」。<br/>
    若使用其它浏览器（如微信、Chrome），请复制当前网址到 Safari 中打开后再操作。
  </div>

  <a class="btn" href="${typeof window !== 'undefined' ? window.location.origin : ''}/">打开 ${APP_NAME}</a>

  <p class="meta">© 2026 ${APP_PUBLISHER} · 联系邮箱 2120790851@qq.com</p>
</div>
</body>
</html>
`

// ============================================================
//  iOS Web App Manifest（用于 PWA "添加到主屏幕"）
// ============================================================
const IOS_PWA_MANIFEST = JSON.stringify(
  {
    id: '/?source=pwa',
    name: APP_NAME,
    short_name: APP_NAME,
    description: `${APP_NAME} - ${APP_TAGLINE}`,
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    background_color: '#050b14',
    theme_color: '#06b6d4',
    orientation: 'portrait',
    icons: [
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  },
  null,
  2,
)

// ============================================================
//  下载核心
//  关键：把 LF 转换为 CRLF（Windows CMD 必须用 CRLF 行尾，否则中文乱码 / 命令切分异常）
// ============================================================
function normalizeLineEndings(content: string): string {
  return content.replace(/\r?\n/g, '\r\n')
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  // 检测是否为 Windows .bat/.cmd，若是则强制 CRLF
  const lower = filename.toLowerCase()
  const needsCrlf = lower.endsWith('.bat') || lower.endsWith('.cmd')
  const finalContent = needsCrlf ? normalizeLineEndings(content) : content

  const blob = new Blob([finalContent], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

function triggerOpenInNewTab(filename: string, content: string, mimeType: string) {
  // iOS Safari 不允许通过 Blob + a.download 触发"另存为"，改用新标签页打开
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank')
  // 不立即 revoke，给浏览器留出加载时间
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * 根据平台返回对应的安装包配置
 * - 文件名使用 ASCII 短名（避免 Windows 资源管理器/CMD 中乱码）
 */
function pickInstaller(platform: Platform) {
  const stamp = STAMP()

  switch (platform) {
    case 'ios':
      return {
        primary: {
          filename: `GuihengGames-iOS-Setup.html`,
          content: IOS_PWA_HTML,
          mime: 'text/html;charset=utf-8',
          mode: 'open' as const,
        },
        secondary: {
          filename: 'manifest.json',
          content: IOS_PWA_MANIFEST,
          mime: 'application/manifest+json;charset=utf-8',
          mode: 'download' as const,
        },
      }

    case 'android':
      return {
        primary: {
          filename: `guiheng-setup-${stamp}.sh`,
          content: ANDROID_INSTALLER,
          mime: 'application/octet-stream;charset=utf-8',
          mode: 'download' as const,
        },
        secondary: {
          filename: `guiheng-setup-${stamp}.txt`,
          content: README_DESKTOP,
          mime: 'text/plain;charset=utf-8',
          mode: 'download' as const,
        },
      }

    case 'macos':
      return {
        primary: {
          filename: `GuihengGames-Setup-${stamp}.command`,
          content: MACOS_INSTALLER,
          mime: 'application/octet-stream;charset=utf-8',
          mode: 'download' as const,
        },
        secondary: {
          filename: `GuihengGames-Setup-${stamp}.txt`,
          content: README_DESKTOP,
          mime: 'text/plain;charset=utf-8',
          mode: 'download' as const,
        },
      }

    case 'windows':
      return {
        primary: {
          filename: `GuihengGames-Setup-${stamp}.bat`,
          content: WINDOWS_INSTALLER,
          mime: 'application/octet-stream;charset=utf-8',
          mode: 'download' as const,
        },
        secondary: {
          filename: `GuihengGames-Setup-${stamp}.txt`,
          content: README_DESKTOP,
          mime: 'text/plain;charset=utf-8',
          mode: 'download' as const,
        },
      }

    case 'linux':
      return {
        primary: {
          filename: `guiheng-setup-${stamp}.sh`,
          content: LINUX_INSTALLER,
          mime: 'application/octet-stream;charset=utf-8',
          mode: 'download' as const,
        },
        secondary: {
          filename: `guiheng-setup-${stamp}.txt`,
          content: README_DESKTOP,
          mime: 'text/plain;charset=utf-8',
          mode: 'download' as const,
        },
      }

    default:
      // unknown 平台：兜底给 Windows 安装脚本
      return {
        primary: {
          filename: `GuihengGames-Setup-${stamp}.bat`,
          content: WINDOWS_INSTALLER,
          mime: 'application/octet-stream;charset=utf-8',
          mode: 'download' as const,
        },
        secondary: {
          filename: `GuihengGames-Setup-${stamp}.txt`,
          content: README_DESKTOP,
          mime: 'text/plain;charset=utf-8',
          mode: 'download' as const,
        },
      }
  }
}

/**
 * 下载客户端安装包（主入口，按平台自动分发）
 */
export function downloadInstaller(): Platform {
  const info = getPlatform()
  const installers = pickInstaller(info.platform)

  if (installers.primary.mode === 'open') {
    triggerOpenInNewTab(installers.primary.filename, installers.primary.content, installers.primary.mime)
  } else {
    triggerDownload(installers.primary.filename, installers.primary.content, installers.primary.mime)
  }

  // 桌面端附带给一份安装说明；iOS / Android 不需要附说明（移动端直接打开引导页即可）
  if (installers.secondary && (info.isDesktop || info.platform === 'android')) {
    setTimeout(() => {
      triggerDownload(
        installers.secondary!.filename,
        installers.secondary!.content,
        installers.secondary!.mime,
      )
    }, 250)
  }

  return info.platform
}