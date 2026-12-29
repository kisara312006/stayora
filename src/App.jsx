import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import ProtectedRoute from './routes/ProtectedRoute'
import Home from './pages/Home'
import About from './pages/About'
import Contact from './pages/Contact'
import Explore from './pages/Explore'
import ListingDetails from './pages/ListingDetails'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import CompleteProfile from './pages/CompleteProfile'
import Profile from './pages/Profile'
import OwnerDashboard from './pages/OwnerDashboard'
import OwnerListingEditor from './pages/OwnerListingEditor'
import Messages from './pages/Messages'
import MyReservations from './pages/MyReservations'
import NotFound from './pages/NotFound'
import PlaceholderPage from './pages/PlaceholderPage'
import FirebaseCheck from './pages/FirebaseCheck'

// Pages that will be built in later phases use PlaceholderPage for now,
// so every link works and nothing shows a "not found" error.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />

        {/* Accommodation */}
        <Route path="explore" element={<Explore />} />
        <Route path="accommodation/:id" element={<ListingDetails />} />

        {/* Accounts */}
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="complete-profile" element={<CompleteProfile />} />
        <Route
          path="account"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Owners */}
        <Route
          path="owner"
          element={
            <ProtectedRoute role="owner">
              <OwnerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="owner/listings/new"
          element={
            <ProtectedRoute role="owner">
              <OwnerListingEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="owner/listings/:id/edit"
          element={
            <ProtectedRoute role="owner">
              <OwnerListingEditor />
            </ProtectedRoute>
          }
        />

                <Route
          path="reservations"
          element={
            <ProtectedRoute>
              <MyReservations />
            </ProtectedRoute>
          }
        />

                {/* Messages */}
        <Route
          path="messages"
          element={
            <ProtectedRoute>
              <Messages />
            </ProtectedRoute>
          }
        />
        <Route
          path="messages/:conversationId"
          element={
            <ProtectedRoute>
              <Messages />
            </ProtectedRoute>
          }
        />

        {/* Admin */}
        <Route
          path="admin"
          element={
            <ProtectedRoute admin>
              <PlaceholderPage
                title="Admin dashboard"
                phase="Phase 9"
                description="User, listing and reservation management will appear here."
              />
            </ProtectedRoute>
          }
        />

        {/* Later phases */}
        <Route
          path="assistant"
          element={
            <PlaceholderPage
              title="Stayora AI assistant"
              phase="Phase 8"
              description="The AI chatbot will live here."
            />
          }
        />
        <Route
          path="games"
          element={
            <PlaceholderPage
              title="Games"
              phase="Phase 10"
              description="Room Match and Stay Smart Quiz will appear here."
            />
          }
        />
        <Route
          path="privacy"
          element={
            <PlaceholderPage
              title="Privacy Policy"
              phase="a later phase"
              description="Your real privacy policy text must be written and added before launch."
            />
          }
        />
        <Route
          path="terms"
          element={
            <PlaceholderPage
              title="Terms and Conditions"
              phase="a later phase"
              description="Your real terms text must be written and added before launch."
            />
          }
        />
        <Route
          path="safety"
          element={
            <PlaceholderPage
              title="Help and Safety Guidelines"
              phase="a later phase"
              description="Safety guidance for seekers and owners will appear here."
            />
          }
        />

        {import.meta.env.DEV && (
          <Route path="dev/firebase-check" element={<FirebaseCheck />} />
        )}

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}