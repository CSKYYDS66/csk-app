/**
 * 平台检测工具
 * - 通过 navigator.userAgent / navigator.platform 判断客户端平台
 * - 用于下载功能按平台分发对应的安装包
 */

export type Platform = 'ios' | 'android' | 'macos' | 'windows' | 'linux' | 'unknown'

export interface PlatformInfo {
  /** 主类型 */
  platform: Platform
  /** 是否为移动设备 */
  isMobile: boolean
  /** 是否为 iOS（含 iPadOS） */
  isIOS: boolean
  /** 是否为 Android */
  isAndroid: boolean
  /** 是否为桌面设备 */
  isDesktop: boolean
  /** 是否在 Safari（含 iOS Safari） */
  isSafari: boolean
  /** 是否在微信内置浏览器（下载行为受限） */
  isWeChat: boolean
}

function detect(): PlatformInfo {
  if (typeof navigator === 'undefined') {
    return {
      platform: 'unknown',
      isMobile: false,
      isIOS: false,
      isAndroid: false,
      isDesktop: false,
      isSafari: false,
      isWeChat: false,
    }
  }

  const ua = navigator.userAgent || ''
  const platform = (navigator.platform || '').toLowerCase()

  const isIPad = /ipad/i.test(ua) || (platform === 'macintel' && navigator.maxTouchPoints > 1)
  const isIPhone = /iphone/i.test(ua)
  const isIOS = isIPhone || isIPad
  const isAndroid = /android/i.test(ua)
  const isMac = !isIOS && /mac/i.test(platform)
  const isWin = /win/i.test(platform)
  const isLinux = !isAndroid && /linux/i.test(platform)

  let platformKind: Platform = 'unknown'
  if (isIOS) platformKind = 'ios'
  else if (isAndroid) platformKind = 'android'
  else if (isMac) platformKind = 'macos'
  else if (isWin) platformKind = 'windows'
  else if (isLinux) platformKind = 'linux'

  const isMobile = isIOS || isAndroid || /mobile/i.test(ua)
  const isDesktop = !isMobile

  const isSafari = /safari/i.test(ua) && !/chrome|chromium|android/i.test(ua)
  const isWeChat = /micromessenger/i.test(ua)

  return {
    platform: platformKind,
    isMobile,
    isIOS,
    isAndroid,
    isDesktop,
    isSafari,
    isWeChat,
  }
}

/**
 * 获取当前平台信息（带缓存的单例）
 */
let cached: PlatformInfo | null = null
export function getPlatform(): PlatformInfo {
  if (!cached) cached = detect()
  return cached
}

/**
 * 平台中文标签
 */
export function platformLabel(p: Platform): string {
  switch (p) {
    case 'ios':
      return 'iOS / iPadOS'
    case 'android':
      return 'Android'
    case 'macos':
      return 'macOS'
    case 'windows':
      return 'Windows'
    case 'linux':
      return 'Linux'
    default:
      return '当前设备'
  }
}