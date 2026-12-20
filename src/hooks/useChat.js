import { useEffect, useState } from 'react'
import {
  subscribeConversation,
  subscribeMessages,
  subscribeMyConversations,
} from '../services/chatService'

// One chat: the conversation document, plus its messages once it exists.
export function useConversation(conversationId) {
  const [convResult, setConvResult] = useState({ id: null, conversation: null, error: false })
  const [msgResult, setMsgResult] = useState({ id: null, messages: [], error: false })

  useEffect(() => {
    if (!conversationId) return undefined
    return subscribeConversation(
      conversationId,
      (conversation) => setConvResult({ id: conversationId, conversation, error: false }),
      (error) => {
        console.error('Could not open the chat:', error.code)
        setConvResult({ id: conversationId, conversation: null, error: true })
      },
    )
  }, [conversationId])

  const loading = Boolean(conversationId) && convResult.id !== conversationId
  const conversation = !loading && !convResult.error ? convResult.conversation : null
  const exists = conversation !== null

  // Messages can only be read once the conversation exists
  useEffect(() => {
    if (!exists) return undefined
    return subscribeMessages(
      conversationId,
      (messages) => setMsgResult({ id: conversationId, messages, error: false }),
      (error) => {
        console.error('Could not load messages:', error.code)
        setMsgResult({ id: conversationId, messages: [], error: true })
      },
    )
  }, [conversationId, exists])

  const messagesReady = exists && msgResult.id === conversationId
  return {
    conversation,
    exists,
    loading,
    error: !loading && convResult.error,
    messages: messagesReady ? msgResult.messages : [],
    messagesLoading: exists && !messagesReady,
    messagesError: messagesReady && msgResult.error,
  }
}

// All of a person's chats (for the inbox and the unread badge).
export function useMyConversations(uid) {
  const [result, setResult] = useState({ uid: null, conversations: [], error: false })

  useEffect(() => {
    if (!uid) return undefined
    return subscribeMyConversations(
      uid,
      (conversations) => setResult({ uid, conversations, error: false }),
      (error) => {
        console.error('Could not load your messages:', error.code)
        setResult({ uid, conversations: [], error: true })
      },
    )
  }, [uid])

  const loading = Boolean(uid) && result.uid !== uid
  return {
    conversations: loading ? [] : result.conversations,
    loading,
    error: !loading && result.error,
  }
}