import { useWindowDimensions } from 'react-native';

// iOS reports a fontScale of 1.0 at the default text size, ~1.24 at the
// largest standard size, ~1.35 at the next step and 1.8 and up through the
// accessibility sizes. From here on, two columns of headlines or a row of
// text beside its actions leave a word or two per line.
export const LARGE_TEXT_SCALE = 1.3;

/**
 * Whether the person's text size is large enough that side-by-side layouts
 * should stack (HIG → Typography: "Reduce the number of columns when the
 * font size increases"; "consider using a stacked layout"). Follows a
 * change in Settings while the app runs.
 */
export const useLargeText = (): boolean => {
  const { fontScale } = useWindowDimensions();
  return fontScale >= LARGE_TEXT_SCALE;
};
