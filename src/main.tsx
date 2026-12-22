import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { sessionWallpaper } from './wallpaper'

document.documentElement.style.setProperty('--home-wallpaper', 'url("' + sessionWallpaper() + '")')

// Track the latest input before showModal() moves focus to the back button.
document.addEventListener('pointerdown', event => {
  document.documentElement.toggleAttribute('data-touch-input', event.pointerType === 'touch')
}, true)
document.addEventListener('keydown', () => {
  document.documentElement.removeAttribute('data-touch-input')
}, true)

class AppBoundary extends Component<{children: ReactNode}> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="recovery">
      <h1>页面暂时无法打开</h1>
      <p role="alert">请检查网络后重新加载。已保存的学习记录会保留。</p>
      <button onClick={() => window.location.reload()}>重新加载</button>
    </main>
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppBoundary><App /></AppBoundary>
  </StrictMode>,
)
