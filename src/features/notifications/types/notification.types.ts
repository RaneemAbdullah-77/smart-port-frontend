export type NotificationSummaryPriority = 'low' | 'medium' | 'high' | 'urgent'

export type BeneficiaryTone = 'emerald' | 'amber' | 'blue'

export interface IncomingNotificationRecord {
  incomingNotificationId: number
  notificationNumber: string
  notificationType: string
  senderPartyId: number
  voyageId: number
  status: string
  sentAt: string
  notificationTypeName?: string | null
  senderPartyName?: string | null
  statusName?: string | null
  createdAt: string
  updatedAt: string
}

export interface IncomingNotificationPayload {
  notificationNumber: string
  notificationType: string
  senderPartyId: number
  voyageId: number
  status: string
  sentAt: string
}

export interface OutgoingNotificationRecord {
  outgoingNotificationId: number
  notificationNumber: string
  notificationType: string
  voyageId: number
  status: string
  sentAt: string
  notificationTypeName?: string | null
  statusName?: string | null
  beneficiaries: unknown[]
  createdAt: string
  updatedAt: string
}

export interface OutgoingNotificationPayload {
  notificationNumber: string
  notificationType: string
  voyageId: number
  status: string
  sentAt: string
  beneficiaryPartyIds: number[]
}

export interface PartyOption {
  id: number
  label: string
}
