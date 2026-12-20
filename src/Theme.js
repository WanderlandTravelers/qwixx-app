import { buildTheme } from './colors';

// Default theme (no custom row colors). The app rebuilds it from the
// user's settings at runtime; see buildTheme in ./colors.
export default buildTheme();
