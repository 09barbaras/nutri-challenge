import { Route, Routes } from 'react-router'
import Footer from './components/Footer'
import Header from './components/Header'
import NotFoundPage from './pages/NotFoundPage'
import NutritionistPickerPage from './pages/NutritionistPickerPage'
import NutritionistRequestsPage from './pages/NutritionistRequestsPage'
import SearchPage from './pages/SearchPage'

// App shell: logo row, page background and footer. Each page lays out
// its own content under the header; on a short page the footer still
// sits at the bottom of the screen.
function App() {
  return (
    <div className="flex min-h-screen flex-col bg-page-bg font-sans text-ink">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/nutritionists" element={<NutritionistPickerPage />} />
          <Route
            path="/nutritionists/:id/requests"
            element={<NutritionistRequestsPage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
