import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource/nunito-sans/300.css'
import '@fontsource/nunito-sans/400.css'
import '@fontsource/nunito-sans/600.css'
import './styles/theme.css'
import App from './App.jsx'
import { initI18n } from './i18n'

// No automatic retries: a failed load shows the error at once, and
// "Try again" retries on request.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})

initI18n()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
