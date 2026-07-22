import { useState } from 'react'
import { X, Download, Smartphone, Share2, Plus, Apple, ChevronDown } from 'lucide-react'
import { usePWA } from '@/lib/usePWA'
import { downloadInstaller } from '@/lib/installer'
import InstallGuideModal from './InstallGuideModal'

export default function InstallBanner() {
  const { showInstall, dismiss, isIOS, isMobile, install, canInstall } = usePWA()
  const [expanded, setExpanded] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)

  if (!showInstall || !isMobile) return null

  const handleInstall = async () => {
    if (isIOS) {
      setGuideOpen(true)
      return
    }
    if (canInstall) {
      const ok = await install()
      if (ok) dismiss()
      return
    }
    downloadInstaller()
  }

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 z-50 glass-strong border-b border-neon-cyan/20 animate-fade-in-down"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center flex-shrink-0">
              {isIOS ? (
                <Apple className="w-5 h-5 text-white" />
              ) : (
                <Smartphone className="w-5 h-5 text-white" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-zinc-100">
                安装{isIOS ? 'iOS' : '手机'}客户端
              </div>
              <div className="text-xs text-zinc-400">
                {isIOS ? '添加到主屏幕，像原生App一样使用' : '一键安装，随时畅玩'}
              </div>
            </div>

            <button
              type="button"
              onClick={handleInstall}
              className="flex items-center gap-1 px-3 py-2 rounded-md neon-btn-cyan text-xs font-semibold flex-shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {isIOS ? '添加' : '安装'}
            </button>

            <button
              type="button"
              onClick={dismiss}
              className="w-8 h-8 rounded-md flex items-center justify-center text-zinc-500 hover:text-zinc-300 flex-shrink-0"
              aria-label="关闭"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isIOS && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="w-full flex items-center justify-center gap-1 mt-2 text-xs text-zinc-500"
            >
              <span>查看步骤</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
          )}

          {isIOS && expanded && (
            <div className="mt-3 space-y-2 pb-1">
              <div className="flex items-start gap-2 p-2 rounded-lg bg-neon-cyan/5 border border-neon-cyan/15">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                  1
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 text-zinc-200 text-xs font-medium">
                    <Share2 className="w-3.5 h-3.5 text-neon-cyan" />
                    <span>点击底部分享按钮</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Safari 底部方框带向上箭头的图标</p>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2 rounded-lg bg-neon-cyan/5 border border-neon-cyan/15">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                  2
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 text-zinc-200 text-xs font-medium">
                    <Plus className="w-3.5 h-3.5 text-neon-cyan" />
                    <span>选择「添加到主屏幕」</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">在弹出菜单中向下滑动找到该选项</p>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2 rounded-lg bg-neon-cyan/5 border border-neon-cyan/15">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                  3
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-zinc-200 text-xs font-medium">点击「添加」确认</div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">右上角点击添加，主屏幕即出现图标</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <InstallGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </>
  )
}
