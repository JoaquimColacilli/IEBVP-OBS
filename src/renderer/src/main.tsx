import './styles/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

const FACES = ['400 72px Spectral', '500 40px "IBM Plex Sans"', '600 40px "IBM Plex Sans"']

function fontsLoaded(): Promise<unknown> {
  const loading = Promise.all(FACES.map((face) => document.fonts.load(face, 'Aaáñ')))
  const fallback = new Promise((resolve) => setTimeout(resolve, 1500))
  return Promise.race([loading, fallback]).catch(() => undefined)
}

void fontsLoaded().then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  )
})
