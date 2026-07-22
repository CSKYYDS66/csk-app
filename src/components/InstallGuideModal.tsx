/**
 * 客户端安装引导弹窗
 * - iOS：显示「添加到主屏幕」三步引导
 * - Android / macOS / Windows：显示对应平台的安装提示与下载状态
 * - 移动端底部抽屉风格，桌面端居中模态风格
 */
import { useEffect, useState } from 'react'
import { X, Share2, Plus, Check, Smartphone, Apple, Terminal, Download } from 'lucide-react'
import { getPlatform, platformLabel, type Platform } from '@/lib/platform'

interface Props {
  open: boolean
  onClose: () => void
}

const APP_NAME = '归衡游戏'

interface Step {
  icon: React.ReactNode
  title: string
  desc: string
}

function getSteps(platform: Platform): Step[] {
  if (platform === 'ios') {
    return [
      {
        icon: <Share2 className="w-5 h-5" />,
        title: '点击底部分享按钮',
        desc: '在 Safari 浏览器底部点击「分享」（方框带向上箭头的图标）',
      },
      {
        icon: <Plus className="w-5 h-5" />,
        title: '选择「添加到主屏幕」',
        desc: '在弹出菜单中向下滑动并找到「添加到主屏幕」选项',
      },
      {
        icon: <Check className="w-5 h-5" />,
        title: '点击「添加」确认',
        desc: '在右上角点击「添加」即可在主屏幕看到归衡游戏图标',
      },
    ]
  }
  if (platform === 'android') {
    return [
      {
        icon: <Download className="w-5 h-5" />,
        title: '下载安装脚本',
        desc: '已为你下载「guiheng-setup-日期.sh」到本地下载目录',
      },
      {
        icon: <Terminal className="w-5 h-5" />,
        title: '在终端执行',
        desc: '推荐使用 Termux：执行 bash ~/下载/guiheng-setup-日期.sh',
      },
      {
        icon: <Check className="w-5 h-5" />,
        title: '完成安装',
        desc: '完成后输入 guiheng 即可启动客户端',
      },
    ]
  }
  if (platform === 'macos') {
    return [
      {
        icon: <Download className="w-5 h-5" />,
        title: '下载安装脚本',
        desc: '已为你下载「GuihengGames-Setup-日期.command」',
      },
      {
        icon: <Terminal className="w-5 h-5" />,
        title: '双击或在终端运行',
        desc: '首次打开若被拦截，请在「系统设置 → 隐私与安全性」点击「仍要打开」',
      },
      {
        icon: <Check className="w-5 h-5" />,
        title: '完成安装',
        desc: '安装至 /Applications/GuihengGames.app，桌面会生成快捷方式',
      },
    ]
  }
  // windows / linux / unknown
  return [
    {
      icon: <Download className="w-5 h-5" />,
      title: '下载安装脚本',
      desc:
        platform === 'linux'
          ? '已为你下载「guiheng-setup-日期.sh」'
          : '已为你下载「GuihengGames-Setup-日期.bat」',
    },
    {
      icon: <Terminal className="w-5 h-5" />,
      title: platform === 'linux' ? '在终端执行' : '双击运行',
      desc:
        platform === 'linux'
          ? '执行 bash guiheng-setup-日期.sh'
          : '双击运行安装程序，按提示操作（无需管理员）',
    },
    {
      icon: <Check className="w-5 h-5" />,
      title: '完成安装',
      desc:
        platform === 'linux'
          ? '应用菜单中会显示 GuihengGames 入口'
          : '桌面会出现「Guiheng Games Client.lnk」快捷方式',
    },
  ]
}

function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  if (platform === 'ios') return <Apple className={className} />
  if (platform === 'android') return <Smartphone className={className} />
  return <Terminal className={className} />
}

export default function InstallGuideModal({ open, onClose }: Props) {
  const [platform, setPlatform] = useState<Platform>('unknown')
  useEffect(() => {
    if (open) {
      setPlatform(getPlatform().platform)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  const steps = getSteps(platform)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
    >
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* 弹窗本体 */}
      <div className="relative w-full sm:max-w-md glass-strong rounded-t-2xl sm:rounded-2xl border border-neon-cyan/30 shadow-neon-cyan animate-fade-in-up">
        {/* 顶部 */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-neon-cyan/15">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-neon-cyan/15 border border-neon-cyan/30 flex items-center justify-center text-neon-cyan">
              <PlatformIcon platform={platform} className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="install-guide-title"
                className="font-display font-bold text-base text-zinc-100"
              >
                {APP_NAME} · 安装引导
              </h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                已为 {platformLabel(platform)} 定制安装流程
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-neon-cyan hover:bg-neon-cyan/10 transition"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 步骤 */}
        <div className="px-5 py-4 space-y-3 max-h-[60vh] sm:max-h-[70vh] overflow-y-auto">
          {steps.map((s, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-3 rounded-lg bg-neon-cyan/5 border border-neon-cyan/15"
            >
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple text-white flex items-center justify-center font-bold text-sm">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-zinc-100 font-medium text-sm">
                  {s.icon}
                  <span>{s.title}</span>
                </div>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}

          {/* 微信提示 */}
          <div className="text-[11px] text-zinc-500 bg-neon-yellow/5 border-l-2 border-neon-yellow/40 px-3 py-2 rounded-r leading-relaxed">
            若在微信中无法下载，请点击右上角 · · · 选择「在浏览器打开」。
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="px-5 pb-5 pt-2 border-t border-neon-cyan/15">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-lg neon-btn-cyan font-semibold text-sm"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  )
}