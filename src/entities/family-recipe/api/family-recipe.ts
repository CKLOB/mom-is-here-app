import { request } from '@/shared/api';

export type FamilyRecipe = {
  id: number;
  authorMemberId: number;
  kind: 'RECIPE' | 'TIP';
  title: string;
  body: string;
  ingredients: { name: string; quantity?: string | null }[];
  steps: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByMemberId?: number | null;
  createdAt: string;
  cookMinutes?: number | null;
  version: number;
};

export type CreateFamilyRecipeBody = {
  kind: 'RECIPE' | 'TIP';
  title: string;
  body: string;
  ingredients: { name: string; quantity?: string }[];
  steps: string[];
  cookMinutes?: number;
};

export const fetchFamilyRecipes = () => request<FamilyRecipe[]>('/v1/family-recipes');

export const createFamilyRecipe = (body: CreateFamilyRecipeBody) =>
  request<FamilyRecipe>('/v1/family-recipes', { method: 'POST', body });

export type ReviewFamilyRecipe = { id: number; version: number };

export const approveFamilyRecipe = ({ id, version }: ReviewFamilyRecipe) =>
  request<FamilyRecipe>(`/v1/family-recipes/${id}/approve?version=${version}`, { method: 'POST' });

export const rejectFamilyRecipe = ({ id, version }: ReviewFamilyRecipe) =>
  request<FamilyRecipe>(`/v1/family-recipes/${id}/reject?version=${version}`, { method: 'POST' });

export const deleteFamilyRecipe = (id: number) =>
  request<void>(`/v1/family-recipes/${id}`, { method: 'DELETE' });
