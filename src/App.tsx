import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { ensureFoodData, ensureRecipeData } from './lib/foodData'
import TodayPage from './pages/TodayPage'
import FoodsPage from './pages/FoodsPage'
import FoodDetailPage from './pages/FoodDetailPage'
import ProfilePage from './pages/ProfilePage'
import AddPage from './pages/AddPage'
import RecipesPage from './pages/RecipesPage'
import RecipeDetailPage from './pages/RecipeDetailPage'
import RecipeEditPage from './pages/RecipeEditPage'

export default function App() {
  const [status, setStatus] = useState<string | null>(null)

  useEffect(() => {
    ensureFoodData(setStatus)
      .then(() => ensureRecipeData(setStatus))
      .finally(() => setStatus(null))
    // Ask the browser to keep our data even when storage is tight.
    navigator.storage?.persist?.()
  }, [])

  return (
    <HashRouter>
      <div className="app">
        <main className="content">
          {status && <div className="banner">{status}</div>}
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/foods" element={<FoodsPage />} />
            <Route path="/foods/:id" element={<FoodDetailPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/add" element={<AddPage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/recipes/new" element={<RecipeEditPage />} />
            <Route path="/recipes/:id" element={<RecipeDetailPage />} />
            <Route path="/recipes/:id/edit" element={<RecipeEditPage />} />
          </Routes>
        </main>
        <nav className="tabbar">
          <NavLink to="/" end>Heute</NavLink>
          <NavLink to="/recipes">Rezepte</NavLink>
          <NavLink to="/foods">Lebensmittel</NavLink>
          <NavLink to="/profile">Profil</NavLink>
        </nav>
      </div>
    </HashRouter>
  )
}
