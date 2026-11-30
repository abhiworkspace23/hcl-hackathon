export type Status = 'pending_review' | 'next_stage';
export type StoredDocument = {
  id: string;
  name: string;
  contentType: string;
  size: number;
  storageName: string;
};
export type Application = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  accountType: string;
  notes: string;
  documents: StoredDocument[];
  status: Status;
  createdAt: string;
  reviewedAt?: string;
};
