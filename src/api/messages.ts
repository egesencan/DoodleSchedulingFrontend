import { apiRequest } from './client'
import type { ChatMessage, CreateMessagePayload, GetMessagesParams } from './types'

export function getMessages(params: GetMessagesParams = {}): Promise<ChatMessage[]> {
  return apiRequest<ChatMessage[]>('/messages', { query: params })
}

export function createMessage(payload: CreateMessagePayload): Promise<ChatMessage> {
  return apiRequest<ChatMessage>('/messages', { method: 'POST', body: payload })
}
