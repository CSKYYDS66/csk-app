/**
 * 顶部导航栏（用户端）
 * 左：Logo「归衡游戏」
 * 右：下载客户端按钮 + 登录/用户名
 */
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import { Gamepad2, Download, LogOut, User as UserIcon, Home as HomeIcon } from 'lucide-react'
import { useState } from 'react'
import { downloadInstaller } from '@/lib/installer'
import { getPlatform } from '@/lib/platform'
import InstallGuideModal from '@/components/InstallGuideModal'
import { usePWA } from '@/lib/usePWA'

export default function Navbar() {
  const navigate = useNavigate()
  const { isLoggedIn, user, logout } = useAuthStore()
  const { isInstalled, showInstall, isMobile } = usePWA()
  const [menuOpen, setMenuOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)

  const hasBanner = showInstall && isMobile

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  const handleMyProfile = () => {
    setMenuOpen(false)
    navigate('/profile')
  }

  const handleDownload = () => {
    const platform = downloadInstaller()
    // iOS 走 PWA 引导，再额外弹一次应用内引导
    if (platform === 'ios') {
      setGuideOpen(true)
    }
    // 微信内置浏览器：下载可能被拦截，弹引导提示用户去浏览器
    else if (getPlatform().isWeChat) {
      setGuideOpen(true)
    }
  }

  return (
    <header
      className={`sticky top-0 z-40 glass-strong border-b border-neon-cyan/20 ${
        hasBanner ? 'mt-[68px] sm:mt-0' : ''
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative">
            <Gamepad2 className="w-7 h-7 text-neon-cyan animate-pulse-glow" />
            <div className="absolute inset-0 bg-neon-cyan/30 blur-lg group-hover:bg-neon-cyan/50 transition" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display font-bold text-lg neon-text-cyan tracking-wider">
              GUIHENG
            </span>
            <span className="text-[10px] text-neon-cyan/70 font-mono tracking-widest">
              归衡游戏
            </span>
          </div>
        </Link>

        {/* 右侧操作 */}
        <div className="flex items-center gap-3">
          {/* 下载客户端按钮 - 已安装则隐藏 */}
          {!isInstalled && (
            <button
              type="button"
              onClick={handleDownload}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-md neon-btn-cyan font-medium text-sm transition"
              title="下载归衡游戏客户端安装包"
            >
              <Download className="w-4 h-4" />
              下载
            </button>
          )}

          {isLoggedIn ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-md neon-btn-ghost text-sm"
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[120px] truncate">{user?.username}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-44 glass-strong rounded-md border border-neon-cyan/20 overflow-hidden">
                  <button
                    onClick={handleMyProfile}
                    className="w-full text-left px-4 py-2.5 text-sm text-zinc-200 hover:bg-neon-cyan/10 hover:text-neon-cyan transition flex items-center gap-2"
                  >
                    <HomeIcon className="w-4 h-4" />
                    我的主页
                  </button>
                  {!isInstalled && (
                    <button
                      onClick={() => {
                        setMenuOpen(false)
                        handleDownload()
                      }}
                      className="w-full text-left block px-4 py-2.5 text-sm text-zinc-200 hover:bg-neon-cyan/10 hover:text-neon-cyan transition sm:hidden"
                    >
                      下载客户端
                    </button>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm text-neon-red hover:bg-neon-red/10 transition flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    退出登录
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-md neon-btn-ghost text-sm font-medium"
            >
              登录 / 注册
            </Link>
          )}
        </div>
      </nav>

      <InstallGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </header>
  )
}
