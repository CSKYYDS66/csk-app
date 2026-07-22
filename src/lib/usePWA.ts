import { useState, useEffect, useCallback } from 'react'
import { getPlatform } from './platform'

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
    appinstalled: Event
  }
}

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
  prompt(): Promise<void>
}

const STORAGE_KEY = 'guiheng_install_dismissed'

export function usePWA() {
  const [isInstalled, setIsInstalled] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isDismissed, setIsDismissed] = useState(false)

  const checkInstalled = useCallback(() => {
    if (typeof window === 'undefined') return false

    const displayMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as any).standalone === true

    const urlParams = new URLSearchParams(window.location.search)
    const fromPWA = urlParams.get('source') === 'pwa'

    return displayMode || fromPWA
  }, [])

  useEffect(() => {
    const installed = checkInstalled()
    setIsInstalled(installed)

    if (!installed) {
      const dismissed = localStorage.getItem(STORAGE_KEY)
      if (dismissed === '1') setIsDismissed(true)
    }

    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
      localStorage.removeItem(STORAGE_KEY)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setIsInstalled(checkInstalled())
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [checkInstalled])

  const install = useCallback(async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === 'accepted') {
        setIsInstalled(true)
      }
      setDeferredPrompt(null)
      return choice.outcome === 'accepted'
    }
    return false
  }, [deferredPrompt])

  const dismiss = useCallback(() => {
    setIsDismissed(true)
    localStorage.setItem(STORAGE_KEY, '1')
  }, [])

  const showInstall = !isInstalled && !isDismissed

  const platform = getPlatform()

  const isIOS = platform.isIOS
  const isAndroid = platform.isAndroid
  const isMobile = platform.isMobile

  return {
    isInstalled,
    deferredPrompt,
    canInstall: !!deferredPrompt,
    install,
    dismiss,
    showInstall,
    isIOS,
    isAndroid,
    isMobile,
    platform: platform.platform,
  }
}
