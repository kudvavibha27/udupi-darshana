import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-tamma-2/latin-600.css'
import '@fontsource/baloo-tamma-2/latin-800.css'
import '@fontsource/baloo-tamma-2/kannada-600.css'
import '@fontsource/baloo-tamma-2/kannada-800.css'
import '@fontsource-variable/anek-kannada/wght.css'
import '@fontsource-variable/anek-devanagari/wght.css'
import './styles.css'
import App from './App.jsx'
import { PREVIEW } from './lib/backend.js'
createRoot(document.getElementById('root')).render(<App />)
if (!PREVIEW) import('./native.js').then(m => m.start())
