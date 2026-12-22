import { File } from 'expo-file-system';

export function filePart(uri: string, name: string, type: string) {
  const file = new File(uri);
  return { name, type, bytes: () => file.bytes() } as unknown as Blob;
}
