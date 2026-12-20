import { toDate } from './format'

export const MAX_MESSAGE_LENGTH = 1000

// One chat per seeker per listing.
export function conversationIdFor(listingId, seekerId) {
  return `${listingId}_${seekerId}`
}

// Which "last read" field belongs to this person
export function myReadField(conversation, uid) {
  return uid === conversation.ownerId ? 'ownerReadAt' : 'seekerReadAt'
}

export function counterpartName(conversation, uid) {
  return uid === conversation.ownerId ? conversation.seekerName : conversation.ownerName
}

// A chat is unread if the last message is from the other person and is newer
// than the last time this person opened the chat.
export function isUnread(conversation, uid) {
  if (conversation.lastSenderId === uid) return false
  const last = toDate(conversation.lastMessageAt)
  if (!last) return false
  const mine = toDate(conversation[myReadField(conversation, uid)])
  return !mine || mine < last
}

export function formatChatTime(value) {
  const date = toDate(value)
  if (!date) return ''
  const sameDay = date.toDateString() === new Date().toDateString()
  return new Intl.DateTimeFormat(
    'en-GB',
    sameDay
      ? { hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
  ).format(date)
}