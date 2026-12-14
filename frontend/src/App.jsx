import Header from './components/Header'
import SearchPage from './pages/SearchPage'

function App() {
  return (
    <div className="min-h-screen bg-page-bg font-sans text-ink">
      <Header />
      <main className="mx-auto max-w-page px-4 py-6">
        <SearchPage />
      </main>
    </div>
  )
}

export default App
