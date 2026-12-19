import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* BrowserRouter gives every page a real URL (/bag, /checkout, ...) */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
