import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Send, ShieldAlert } from 'lucide-react'
import Alert from '../ui/Alert'
import { inputClass } from '../ui/formStyles'
import { useAuth } from '../../hooks/useAuth'
import { useConversation } from '../../hooks/useChat'
import { markConversationRead, sendChatMessage } from '../../services/chatService'
import {
  MAX_MESSAGE_LENGTH,
  counterpartName,
  formatChatTime,
  myReadField,
} from '../../utils/chatHelpers'
import { toDate } from '../../utils/format'

const starters = [
  'Is this room still available?',
  'Can I visit this week?',
  'What is included in the monthly rent?',
]

// One conversation. If it does not exist yet, "newConversation" holds the
// listing and owner details needed to start it when the first message is sent.
export default function ChatThread({
  conversationId,
  newConversation = null,
  showListingLink = false,
  height = 'h-80',
}) {
  const { user, profile } = useAuth()
  const { conversation, exists, loading, error, messages, messagesLoading, messagesError } =
    useConversation(conversationId)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const listRef = useRef(null)
  const readMarker = useRef('')

  // Mark the chat as read when the other person's latest message is on screen
  useEffect(() => {
    if (!exists || !conversation || !user) return
    if (conversation.lastSenderId === user.uid) return
    const last = toDate(conversation.lastMessageAt)
    if (!last) return
    const field = myReadField(conversation, user.uid)
    const mine = toDate(conversation[field])
    if (mine && mine >= last) return

    const marker = `${conversationId}:${last.getTime()}`
    if (readMarker.current === marker) return
    readMarker.current = marker
    markConversationRead(conversationId, field).catch((caught) => {
      console.error('Could not mark the chat as read:', caught.code ?? caught.message)
      readMarker.current = ''
    })
  }, [exists, conversation, user, conversationId])

  // Keep the newest message in view
  useEffect(() => {
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages.length, messagesLoading])

  async function handleSend(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending || !user || !profile) return

    setSending(true)
    setSendError('')
    try {
      await sendChatMessage({
        conversationId,
        text,
        uid: user.uid,
        conversation,
        newConversation,
        seekerName: profile.displayName,
      })
      setDraft('')
    } catch (caught) {
      console.error('Message not sent:', caught.code ?? caught.message)
      setSendError(
        caught.code === 'permission-denied'
          ? 'Your message was not sent. If you are sending messages very quickly, wait a moment and try again.'
          : 'Could not send your message. Check your connection and try again.',
      )
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      handleSend(event)
    }
  }

  const otherName = conversation
    ? counterpartName(conversation, user?.uid)
    : newConversation?.ownerName
  const canStart = !exists && !loading && !error && newConversation
  const notFound = !exists && !loading && !error && !newConversation

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-taupe bg-surface">
      <div className="border-b border-taupe px-4 py-3">
        <p className="truncate font-semibold text-ink">{otherName || 'Chat'}</p>
        {showListingLink && conversation && (
          <Link
            to={`/accommodation/${conversation.listingId}`}
            className="block truncate text-xs text-charcoal/80 underline"
          >
            About: {conversation.listingTitle}
          </Link>
        )}
      </div>

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Messages"
        className={`${height} space-y-3 overflow-y-auto bg-cream/40 p-4`}
      >
        {(loading || messagesLoading) && (
          <p className="flex items-center gap-2 text-sm text-charcoal/80">
            <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
            Loading conversation…
          </p>
        )}
        {error && (
          <Alert variant="error">
            We couldn’t open this conversation. It may not exist, or you may not have
            access to it.
          </Alert>
        )}
        {notFound && <Alert variant="info">This conversation could not be found.</Alert>}
        {messagesError && (
          <Alert variant="error">We couldn’t load the messages. Please refresh the page.</Alert>
        )}

        {canStart && (
          <div className="space-y-3 text-sm text-charcoal/90">
            <p>
              Ask {newConversation.ownerName || 'the owner'} about availability,
              facilities or arranging a visit.
            </p>
            <div className="flex flex-wrap gap-2">
              {starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setDraft(starter)}
                  className="rounded-full border border-taupe bg-surface px-3 py-1 text-xs text-ink hover:border-ink"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        <ul className="space-y-3">
          {messages.map((message) => {
            const mine = message.senderId === user?.uid
            return (
              <li key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                    mine
                      ? 'rounded-br-sm bg-navy text-white dark:bg-gold dark:text-navy'
                      : 'rounded-bl-sm border border-taupe bg-cream text-charcoal'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <p
                    className={`mt-1 text-[10px] ${
                      mine ? 'text-white/70 dark:text-navy/70' : 'text-charcoal/60'
                    }`}
                  >
                    {formatChatTime(message.createdAt)}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {(exists || canStart) && (
        <form onSubmit={handleSend} className="border-t border-taupe p-3">
          <label htmlFor={`chat-${conversationId}`} className="sr-only">
            Your message
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id={`chat-${conversationId}`}
              rows={2}
              maxLength={MAX_MESSAGE_LENGTH}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a message…"
              className={`${inputClass} resize-none`}
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="rounded-xl bg-navy p-3 text-white transition-colors hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gold dark:text-navy"
            >
              {sending ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1 flex justify-between text-[11px] text-charcoal/70">
            <span>Enter to send. Shift+Enter for a new line.</span>
            <span>
              {draft.length}/{MAX_MESSAGE_LENGTH}
            </span>
          </p>
          {sendError && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {sendError}
            </p>
          )}
          <p className="mt-2 flex gap-2 text-[11px] text-charcoal/70">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            Never send money or ID documents in a chat. Visit the property and verify the
            owner first.
          </p>
        </form>
      )}
    </div>
  )
}