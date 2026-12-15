import { Route, Routes } from 'react-router'
import Header from './components/Header'
import NotFoundPage from './pages/NotFoundPage'
import NutritionistPickerPage from './pages/NutritionistPickerPage'
import NutritionistRequestsPage from './pages/NutritionistRequestsPage'
import SearchPage from './pages/SearchPage'

// App shell: logo row and page background. Each page lays out its own
// content under the header.
function App() {
  return (
    <div className="min-h-screen bg-page-bg font-sans text-ink">
      <Header />
      <main>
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
    </div>
  )
}

export default App
