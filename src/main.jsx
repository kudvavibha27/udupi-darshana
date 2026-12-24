import { createRoot } from 'react-dom/client'
import '@fontsource-variable/red-hat-display/wght.css'
import '@fontsource-variable/red-hat-text/wght.css'
import '@fontsource-variable/noto-sans-kannada/wght.css'
import '@fontsource-variable/noto-sans-devanagari/wght.css'
import './styles.css'
import App from './App.jsx'
import { PREVIEW } from './lib/backend.js'
createRoot(document.getElementById('root')).render(<App />)
if (!PREVIEW) import('./native.js').then(m => m.start())
