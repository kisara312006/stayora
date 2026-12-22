import {
  collection,
  doc,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../config/firebase'
import { myReadField } from '../utils/chatHelpers'

function requireDb() {
  if (!db) throw new Error('Firebase is not configured.')
  return db
}

// While a message is still being saved, its server time is not known yet.
// "estimate" shows the local time instead of leaving it empty.
const withEstimates = { serverTimestamps: 'estimate' }

// Calls onData with the conversation, or null if it does not exist yet.
export function subscribeConversation(id, onData, onError) {
  return onSnapshot(
    doc(requireDb(), 'conversations', id),
    (snapshot) =>
      onData(snapshot.exists() ? { id: snapshot.id, ...snapshot.data(withEstimates) } : null),
    onError,
  )
}

export function subscribeMessages(conversationId, onData, onError) {
  const messagesQuery = query(
    collection(requireDb(), 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(200),
  )
  return onSnapshot(
    messagesQuery,
    (snapshot) =>
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data(withEstimates) }))),
    onError,
  )
}

// All of one person's chats, newest first. The "participants" filter is what
// the Security Rules require in order to allow the query.
export function subscribeMyConversations(uid, onData, onError) {
  const chatsQuery = query(
    collection(requireDb(), 'conversations'),
    where('participants', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc'),
  )
  return onSnapshot(
    chatsQuery,
    (snapshot) =>
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data(withEstimates) }))),
    onError,
  )
}

export function markConversationRead(conversationId, field) {
  return updateDoc(doc(requireDb(), 'conversations', conversationId), {
    [field]: serverTimestamp(),
  })
}

// Saves the message AND updates the chat's preview in one batch, so either both
// happen or neither does. The first message of a new chat also creates the chat.
export async function sendChatMessage({
  conversationId,
  text,
  uid,
  conversation,
  newConversation,
  seekerName,
}) {
  const database = requireDb()
  const clean = text.trim()
  if (clean.length < 1 || clean.length > 1000) {
    throw new Error('Messages must be 1 to 1,000 characters long.')
  }

  const conversationRef = doc(database, 'conversations', conversationId)
  const messageRef = doc(collection(conversationRef, 'messages'))
  const batch = writeBatch(database)
  const preview = clean.slice(0, 200)

  if (conversation) {
    batch.update(conversationRef, {
      lastMessage: preview,
      lastMessageAt: serverTimestamp(),
      lastSenderId: uid,
      updatedAt: serverTimestamp(),
      [myReadField(conversation, uid)]: serverTimestamp(),
    })
  } else {
    if (!newConversation) throw new Error('This conversation could not be started.')
    batch.set(conversationRef, {
      listingId: newConversation.listingId,
      listingTitle: newConversation.listingTitle,
      ownerId: newConversation.ownerId,
      ownerName: newConversation.ownerName,
      seekerId: uid,
      seekerName,
      participants: [newConversation.ownerId, uid],
      lastMessage: preview,
      lastMessageAt: serverTimestamp(),
      lastSenderId: uid,
      ownerReadAt: null,
      seekerReadAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  batch.set(messageRef, { senderId: uid, text: clean, createdAt: serverTimestamp() })
  await batch.commit()
}