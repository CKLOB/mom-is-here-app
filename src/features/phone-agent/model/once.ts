const done = new Set<number>();

export const alreadyRan = (actionId?: number | null) => actionId != null && done.has(actionId);

export const markRan = (actionId?: number | null) => {
  if (actionId != null) done.add(actionId);
};
