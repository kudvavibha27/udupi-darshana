import { Capacitor } from '@capacitor/core'
// Phone-only behaviour, and the offline helper for the website.
export async function start() {
  if (Capacitor.isNativePlatform()) {
    const [{ App }, { SplashScreen }, { StatusBar, Style }] = await Promise.all([import('@capacitor/app'), import('@capacitor/splash-screen'), import('@capacitor/status-bar')])
    App.addListener('backButton', ({ canGoBack }) => { const d = document.querySelector('dialog[open]'); if (d) d.close(); else if (canGoBack && location.hash && location.hash !== '#home') history.back(); else App.exitApp() })
    App.addListener('appUrlOpen', ({ url }) => { const h = new URL(url).hash; if (/^#[a-z0-9-]+$/.test(h)) location.hash = h })
    StatusBar.setStyle({ style: Style.Default }).catch(() => {}); SplashScreen.hide()
  } else if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {})
}
