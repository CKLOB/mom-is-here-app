let seq = 0;

export const tempId = () => --seq;

export const isTempId = (id: number) => id < 0;
