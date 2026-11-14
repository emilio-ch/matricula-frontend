import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { SesionProvider } from './auth/SesionContext'
import { AvisosProvider } from './components/Avisos'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SesionProvider>
        <AvisosProvider>
          <App />
        </AvisosProvider>
      </SesionProvider>
    </BrowserRouter>
  </StrictMode>,
)
