import { request } from '@/shared/api';

export type Bill = {
  id: number;
  name: string;
  amount: number | null;
  dayOfMonth: number;
  remindDaysBefore: number;
  nextDueOn: string;
};

export type BillInput = {
  name: string;
  amount: number | null;
  dayOfMonth: number;
  remindDaysBefore: number;
};

export const fetchBills = () => request<Bill[]>('/v1/bills');

export const createBill = (body: BillInput) => request<Bill>('/v1/bills', { method: 'POST', body });

export const updateBill = ({ id, ...body }: BillInput & { id: number }) =>
  request<Bill>(`/v1/bills/${id}`, { method: 'PUT', body });

export const deleteBill = (id: number) => request<void>(`/v1/bills/${id}`, { method: 'DELETE' });

export const payBill = (bill: Bill) =>
  request<Bill>(`/v1/bills/${bill.id}/paid`, { method: 'PUT', body: { dueOn: bill.nextDueOn } });

export const sendWellbeing = () => request<{ sent: boolean }>('/v1/wellbeing', { method: 'POST' });
