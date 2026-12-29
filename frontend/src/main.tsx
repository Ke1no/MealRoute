import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { ErrorBoundary } from '@/components/feedback'
import { SessionProvider } from '@/lib/session'
import { isDemo } from '@/lib/api'
import App from './App'
import './index.css'

// Hash routes also work when a visitor refreshes a deep link on GitHub Pages.
const Router = isDemo ? HashRouter : BrowserRouter
const client = new QueryClient({
  defaultOptions: {
    // Let fetch report a lost connection. Never queue a checkout or an account change for reconnect.
    queries: { networkMode: 'always', refetchOnReconnect: true, retry: 1 },
    mutations: { networkMode: 'always', retry: false, gcTime: 0 },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <Router>
          <SessionProvider>
            <App />
            <Toaster position="top-center" closeButton />
          </SessionProvider>
        </Router>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
