import { Navigate, Route, Routes } from 'react-router-dom'
import { Bag } from './pages/Bag'
import { Checkout } from './pages/Checkout'
import { Coupons } from './pages/Coupons'
import { Listing } from './pages/Listing'
import { Success } from './pages/Success'

function App() {
  return (
    <main>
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
  )
}

export default App
