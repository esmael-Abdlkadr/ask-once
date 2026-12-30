import { useWindowDimensions } from 'react-native';
import { widestPage } from './theme';

export function usePageWidth(): number {
  return Math.min(useWindowDimensions().width, widestPage);
}
