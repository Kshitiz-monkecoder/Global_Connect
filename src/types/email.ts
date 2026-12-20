export type EmailOutboxStatus = "PENDING" | "SENT" | "FAILED";

export interface EmailOutboxRow {
  id: string;
  to: string;
  template: string;
  payload: unknown;
  status: EmailOutboxStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}
