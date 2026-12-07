import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { App } from './App'
import { Toaster } from 'sonner'
import './index.css'
import './redesign.css'
import './tailwind.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="top-center" closeButton toastOptions={{ style: { fontFamily: 'inherit', fontSize: 15, borderRadius: 12, border: '1px solid var(--line)' } }} />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
