import { useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Alert from '../ui/Alert'
import Button from '../ui/Button'
import ChatThread from './ChatThread'
import { useAuth } from '../../hooks/useAuth'
import { conversationIdFor } from '../../utils/chatHelpers'

function Box({ children }) {
  return (
    <section
      aria-labelledby="chat-heading"
      className="rounded-2xl border border-taupe bg-surface p-6 shadow-sm"
    >
      <h2 id="chat-heading" className="flex items-center gap-2 text-lg">
        <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
        Message the owner
      </h2>
      <div className="mt-3 text-sm">{children}</div>
    </section>
  )
}

// Sits in the listing page sidebar and decides what to show this visitor.
export default function ListingChat({ listing }) {
  const { user, profile, authLoading, profileLoading } = useAuth()
  const location = useLocation()

  if (listing.isDemo) {
    return (
      <Box>
        <Alert variant="info">
          This is a demo listing, so messaging is switched off. Open a real listing to
          try the chat.
        </Alert>
      </Box>
    )
  }

  if (authLoading || (user && profileLoading)) {
    return (
      <Box>
        <p className="text-charcoal/80">Loading…</p>
      </Box>
    )
  }

  if (!user) {
    return (
      <Box>
        <p className="text-charcoal/90">
          Log in to chat with the owner about availability, facilities or a visit.
        </p>
        <Button to="/login" state={{ from: location }} className="mt-4 w-full">
          Log in to message the owner
        </Button>
      </Box>
    )
  }

  if (!profile) {
    return (
      <Box>
        <p className="text-charcoal/90">Finish setting up your account to send messages.</p>
        <Button to="/complete-profile" className="mt-4 w-full">
          Complete your profile
        </Button>
      </Box>
    )
  }

  if (profile.suspended) {
    return (
      <Box>
        <Alert variant="error">Your account is suspended, so you cannot send messages.</Alert>
      </Box>
    )
  }

  if (listing.ownerId === user.uid) {
    return (
      <Box>
        <p className="text-charcoal/90">
          This is your listing. People who message you about it appear in your inbox.
        </p>
        <Button to="/messages" variant="outline" className="mt-4 w-full">
          Open my messages
        </Button>
      </Box>
    )
  }

  return (
    <section aria-labelledby="chat-heading">
      <h2 id="chat-heading" className="mb-2 flex items-center gap-2 text-lg">
        <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
        Message the owner
      </h2>
      <ChatThread
        conversationId={conversationIdFor(listing.id, user.uid)}
        newConversation={{
          listingId: listing.id,
          listingTitle: listing.title,
          ownerId: listing.ownerId,
          ownerName: listing.ownerDisplayName,
        }}
        height="h-72"
      />
    </section>
  )
}