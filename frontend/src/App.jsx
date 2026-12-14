import Header from './components/Header'
import SearchPage from './pages/SearchPage'

// App shell: logo row and page background. Each page lays out its own
// content under the header.
function App() {
  return (
    <div className="min-h-screen bg-page-bg font-sans text-ink">
      <Header />
      <main>
        <SearchPage />
      </main>
    </div>
  )
}

export default App
