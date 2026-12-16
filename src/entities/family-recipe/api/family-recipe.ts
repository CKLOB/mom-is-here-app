import { request } from '@/shared/api';

export type FamilyRecipe = {
  id: number;
  authorMemberId: number;
  kind: 'RECIPE' | 'TIP';
  title: string;
  body: string;
  ingredients: { name: string; quantity?: string | null }[];
  steps: string[];
  /** 부모가 승인해야 가족에게 보인다 */
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByMemberId?: number | null;
  createdAt: string;
};

export type CreateFamilyRecipeBody = {
  kind: 'RECIPE' | 'TIP';
  title: string;
  body: string;
  ingredients: { name: string; quantity?: string }[];
  steps: string[];
};

export const fetchFamilyRecipes = () => request<FamilyRecipe[]>('/v1/family-recipes');

export const createFamilyRecipe = (body: CreateFamilyRecipeBody) =>
  request<FamilyRecipe>('/v1/family-recipes', { method: 'POST', body });

export const approveFamilyRecipe = (id: number) =>
  request<FamilyRecipe>(`/v1/family-recipes/${id}/approve`, { method: 'POST' });

export const rejectFamilyRecipe = (id: number) =>
  request<FamilyRecipe>(`/v1/family-recipes/${id}/reject`, { method: 'POST' });
