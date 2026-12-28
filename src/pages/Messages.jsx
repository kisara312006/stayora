import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle } from 'lucide-react'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import LoadingScreen from '../components/ui/LoadingScreen'
import ChatThread from '../components/chat/ChatThread'
import LivePill from '../components/ui/LivePill'
import { useAuth } from '../hooks/useAuth'
import { useMyConversations } from '../hooks/useChat'
import { counterpartName, formatChatTime, isUnread } from '../utils/chatHelpers'

export default function Messages() {
  const { conversationId } = useParams()
  const { user } = useAuth()
  const { conversations, loading, error } = useMyConversations(user.uid)
  const hasSelection = Boolean(conversationId)

  return (
    <Container className="max-w-6xl py-10">
      <h1 className="flex flex-wrap items-center gap-3 text-3xl">
        Messages
        <LivePill />
      </h1>
      <p className="mt-1 text-charcoal/80">
        Chats about listings. Never send money or ID documents in a chat.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[22rem_1fr]">
        {/* On a phone, show either the list or the open chat */}
        <aside className={hasSelection ? 'hidden lg:block' : 'block'}>
          {loading && <LoadingScreen label="Loading your messages…" />}

          {error && (
            <Alert variant="error">
              We couldn’t load your messages. If you have just deployed the database
              indexes, wait a few minutes for them to finish building, then refresh.
            </Alert>
          )}

          {!loading && !error && conversations.length === 0 && (
            <div className="rounded-2xl border border-taupe bg-surface p-6 text-center">
              <MessageCircle className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
              <h2 className="mt-2 text-lg">No conversations yet</h2>
              <p className="mt-1 text-sm text-charcoal/80">
                Open a listing and message the owner. If you are an owner, messages from
                people interested in your listings will appear here.
              </p>
              <Button to="/explore" variant="outline" className="mt-4">
                Browse accommodation
              </Button>
            </div>
          )}

          {!loading && !error && conversations.length > 0 && (
            <ul className="space-y-2">
              {conversations.map((chat) => {
                const unread = isUnread(chat, user.uid)
                const active = chat.id === conversationId
                return (
                  <li key={chat.id}>
                    <Link
                      to={`/messages/${chat.id}`}
                      aria-current={active ? 'page' : undefined}
                      className={`block rounded-xl border p-3 ${
                        active
                          ? 'border-ink bg-cream'
                          : 'border-taupe bg-surface hover:border-ink'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm text-ink ${unread ? 'font-bold' : 'font-semibold'}`}
                        >
                          {counterpartName(chat, user.uid)}
                        </span>
                        <span className="shrink-0 text-[11px] text-charcoal/70">
                          {formatChatTime(chat.lastMessageAt)}
                        </span>
                      </div>
                      <p className="truncate text-xs text-charcoal/80">{chat.listingTitle}</p>
                      <p
                        className={`mt-1 truncate text-sm ${
                          unread ? 'font-semibold text-ink' : 'text-charcoal/80'
                        }`}
                      >
                        {chat.lastSenderId === user.uid ? 'You: ' : ''}
                        {chat.lastMessage}
                      </p>
                      {unread && (
                        <span className="chip chip-accent mt-1">
                          New
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section className={hasSelection ? 'block' : 'hidden lg:block'}>
          {hasSelection ? (
            <>
              <Link
                to="/messages"
                className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-ink hover:underline lg:hidden"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                All messages
              </Link>
              <ChatThread
                key={conversationId}
                conversationId={conversationId}
                showListingLink
                height="h-[26rem] lg:h-[32rem]"
              />
            </>
          ) : (
            <div className="flex h-full min-h-[16rem] items-center justify-center rounded-2xl border border-dashed border-taupe p-8 text-center text-charcoal/70">
              Select a conversation to read it.
            </div>
          )}
        </section>
      </div>
    </Container>
  )
}