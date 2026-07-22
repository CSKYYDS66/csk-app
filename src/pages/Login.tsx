/**
 * 登录/注册页
 * - 账号 7 位+，密码 8 位+
 * - 实时检测（输入时即提示）
 * - 纯前端双层管理员密码后门
 */
import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import { Gamepad2, User, Lock, ArrowLeft, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react'

export default function Login() {
  const navigate = useNavigate()
  // 新增 secondAdminVerify 双层校验方法
  const { isLoggedIn, login, register, secondAdminVerify } = useAuthStore()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // 双层管理员弹窗状态
  const [showAdminModal, setShowAdminModal] = useState(false)
  const [adminSecondUser, setAdminSecondUser] = useState('')
  const [adminSecondPwd, setAdminSecondPwd] = useState('')
  const [adminErr, setAdminErr] = useState('')

  // 已登录直接跳首页
  useEffect(() => {
    if (isLoggedIn) {
      navigate('/')
    }
  }, [isLoggedIn, navigate])

  // 表单校验规则
  const usernameValid = username.length >= 7
  const passwordValid = password.length >= 8
  const confirmValid = mode === 'login' || password === confirmPassword

  // 主提交逻辑（核心改造：区分普通用户 / 管理员第一层密钥）
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!usernameValid) {
      setError('账号至少需要 7 位字符')
      return
    }
    if (!passwordValid) {
      setError('密码至少需要 8 位字符')
      return
    }
    if (mode === 'register' && !confirmValid) {
      setError('两次密码输入不一致')
      return
    }

    setLoading(true)
    try {
      const res = mode === 'login' ? await login(username, password) : await register(username, password)

      if (res.success) {
        // 是否需要二次管理员验证（命中第一层管理员密钥）
        if (res.needSecondAdminCheck) {
          setShowAdminModal(true)
          setLoading(false)
          return
        }
        // 命中后台2第一层账号：跳转到后台2第二层登录
        if (res.needAdmin2Check) {
          navigate('/admin2/login2', { replace: true })
          return
        }
        setSuccess(res.message)
        setTimeout(() => navigate('/'), 600)
      } else {
        setError(res.message)
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  // 第二层管理员密码提交
  const submitSecondAdmin = async () => {
    setAdminErr('')
    const res = await secondAdminVerify(adminSecondUser, adminSecondPwd)
    if (res.success) {
      navigate('/admin')
      setShowAdminModal(false)
    } else {
      setAdminErr(res.message)
    }
  }

  return (
    <div className="space-bg min-h-screen relative flex items-center justify-center p-4">
      <div className="relative z-10 w-full max-w-md">
        {/* 返回首页 */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-neon-cyan transition mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        <div className="glass-strong rounded-2xl p-8 shadow-glass">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-neon-cyan to-neon-blue shadow-neon-cyan mb-3">
              <Gamepad2 className="w-7 h-7 text-space-950" />
            </div>
            <h1 className="font-display font-bold text-2xl neon-text-cyan">归衡游戏</h1>
            <p className="text-zinc-500 text-xs mt-1">
              {mode === 'login' ? '登录账号继续交易之旅' : '注册账号开启交易之旅'}
            </p>
          </div>

          {/* 模式切换 */}
          <div className="flex p-1 glass rounded-lg mb-6">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setSuccess('') }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                mode === 'login' ? 'neon-btn-cyan' : 'text-zinc-400'
              }`}
            >
              登录
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setSuccess('') }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                mode === 'register' ? 'neon-btn-cyan' : 'text-zinc-400'
              }`}
            >
              注册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 账号 */}
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">账号</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="至少 7 位字符"
                  className="w-full pl-10 pr-10 py-2.5 rounded-md neon-input text-sm"
                  autoComplete="username"
                />
                {username && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {usernameValid ? (
                      <CheckCircle2 className="w-4 h-4 text-neon-green" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-neon-red" />
                    )}
                  </div>
                )}
              </div>
              {username && !usernameValid && (
                <p className="text-[11px] text-neon-red mt-1">账号至少 7 位（当前 {username.length} 位）</p>
              )}
            </div>

            {/* 密码 */}
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="至少 8 位字符"
                  className="w-full pl-10 pr-10 py-2.5 rounded-md neon-input text-sm"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                {password && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {passwordValid ? (
                      <CheckCircle2 className="w-4 h-4 text-neon-green" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-neon-red" />
                    )}
                  </div>
                )}
              </div>
              {password && !passwordValid && (
                <p className="text-[11px] text-neon-red mt-1">密码至少 8 位（当前 {password.length} 位）</p>
              )}
            </div>

            {/* 确认密码（注册时） */}
            {mode === 'register' && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">确认密码</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次输入密码"
                    className="w-full pl-10 pr-10 py-2.5 rounded-md neon-input text-sm"
                  />
                  {confirmPassword && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {confirmValid ? (
                        <CheckCircle2 className="w-4 h-4 text-neon-green" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-neon-red" />
                      )}
                    </div>
                  )}
                </div>
                {confirmPassword && !confirmValid && (
                  <p className="text-[11px] text-neon-red mt-1">两次密码不一致</p>
                )}
              </div>
            )}

            {/* 错误/成功提示 */}
            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-neon-red/10 border border-neon-red/30 text-neon-red text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-neon-green/10 border border-neon-green/30 text-neon-green text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* 提交按钮 */}
            <button
              type="submit"
              disabled={loading || !usernameValid || !passwordValid || (mode === 'register' && !confirmValid)}
              className="w-full py-3 rounded-md neon-btn-cyan font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  处理中...
                </>
              ) : (
                mode === 'login' ? '登录' : '注册并登录'
              )}
            </button>
          </form>

          {/* 提示 */}
          <div className="mt-6 pt-4 border-t border-neon-cyan/10 text-center">
            <p className="text-zinc-600 text-[11px]">
              {mode === 'login' ? '还没有账号？点击上方"注册"' : '已有账号？点击上方"登录"'}
            </p>
          </div>
        </div>

        <p className="text-center text-zinc-600 text-xs mt-6">
          归衡游戏 · 失控进化专业服务平台
        </p>
      </div>

      {/* 双层管理员密码弹窗（完全适配你主题样式） */}
      {showAdminModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass-strong rounded-2xl p-6 w-full max-w-sm relative">
            <button 
              onClick={() => setShowAdminModal(false)}
              className="absolute right-4 top-4 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5"/>
            </button>
            <h3 className="text-lg font-bold text-white mb-4">管理员二次验证</h3>
            <p className="text-zinc-400 text-xs mb-5">请输入二级管理员账号密码进入后台</p>

            <div className="space-y-4">
              <input
                type="text"
                value={adminSecondUser}
                onChange={(e)=>setAdminSecondUser(e.target.value)}
                placeholder="二级管理员账号"
                className="w-full px-4 py-2.5 rounded-md neon-input text-sm"
              />
              <input
                type="password"
                value={adminSecondPwd}
                onChange={(e)=>setAdminSecondPwd(e.target.value)}
                placeholder="二级管理员密码"
                className="w-full px-4 py-2.5 rounded-md neon-input text-sm"
              />

              {adminErr && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-neon-red/10 border border-neon-red/30 text-neon-red text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{adminErr}</span>
                </div>
              )}

              <button
                onClick={submitSecondAdmin}
                className="w-full py-2.5 rounded-md neon-btn-cyan font-semibold text-sm"
              >
                确认进入后台
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}