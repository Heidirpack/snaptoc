import { useEffect, useState } from 'react'

const DISMISSED_KEY = 'snaptoc-install-hint-dismissed'

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

export default function InstallHint() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isIos() && !isStandalone() && !localStorage.getItem(DISMISSED_KEY)) {
      setVisible(true)
    }
  }, [])

  if (!visible) return null

  return (
    <div className="install-hint">
      <span>
        Add snaptoc to your Home Screen: tap <strong>Share ⬆</strong>, then{' '}
        <strong>Add to Home Screen</strong>.
      </span>
      <button
        className="icon-btn"
        onClick={() => {
          localStorage.setItem(DISMISSED_KEY, '1')
          setVisible(false)
        }}
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  )
}
