import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Bag } from './pages/Bag'
import { Checkout } from './pages/Checkout'
import { Coupons } from './pages/Coupons'
import { Listing } from './pages/Listing'
import { Success } from './pages/Success'

// The router keeps the scroll position between pages, so opening the bag from
// halfway down the listing would land halfway down the bag. Start each page at the top.
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Listing />} />
          <Route path="/bag" element={<Bag />} />
          <Route path="/coupons" element={<Coupons />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/success" element={<Success />} />
          {/* Any unknown URL goes back to the listing; replace keeps it out of history */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

export default App
