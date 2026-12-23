import { useMutation } from '@tanstack/react-query';

import { recommendRecipes, scanFridge } from '../api/recommend';

export const useRecommendRecipes = () => useMutation({ mutationFn: recommendRecipes });

export const useScanFridge = () => useMutation({ mutationFn: scanFridge });
