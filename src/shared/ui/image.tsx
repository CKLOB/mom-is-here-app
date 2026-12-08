import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';

// expo-image가 className(크기·라운드)을 style로 받게 한다
cssInterop(Image, { className: 'style' });

export { Image };
