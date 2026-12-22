import { useMutation } from '@tanstack/react-query';

import { recommendRecipes } from '../api/recommend';

export const useRecommendRecipes = () => useMutation({ mutationFn: recommendRecipes });
