const hasFinal = (name: string) => {
  const word = name.trim();
  const code = word.charCodeAt(word.length - 1);
  return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
};

export const withGa = (name: string) => `${name}${hasFinal(name) ? '이' : '가'}`;

export const withWa = (name: string) => `${name}${hasFinal(name) ? '과' : '와'}`;
