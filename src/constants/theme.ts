export const lightColors = {
  background: '#F6F7F4',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF1EA',
  ink: '#101413',
  muted: '#69716B',
  border: '#DDE3DA',
  primary: '#0D6B5F',
  primarySoft: '#DDF2ED',
  accent: '#C6532B',
  accentSoft: '#FBE6DC',
  blue: '#205D9E',
  blueSoft: '#DCEAF6',
  warning: '#A66B00',
  warningSoft: '#F5E9C8',
  danger: '#A33A35',
  dangerSoft: '#F5DAD8',
  codeBg: '#20211E',
  codeInk: '#F4F0E5',
  favorite: '#D49100'
};

export const darkColors = {
  background: '#0C0F0E',
  surface: '#171B19',
  surfaceMuted: '#222825',
  ink: '#F4F2EC',
  muted: '#A7AAA3',
  border: '#303833',
  primary: '#7BC8B8',
  primarySoft: '#173E38',
  accent: '#E58C68',
  accentSoft: '#4E2B22',
  blue: '#8BBBE6',
  blueSoft: '#1B344D',
  warning: '#E1B85E',
  warningSoft: '#473A19',
  danger: '#F08A84',
  dangerSoft: '#4D2423',
  codeBg: '#090A09',
  codeInk: '#F4F0E5',
  favorite: '#F1C04E'
};

export const colors = lightColors;

export type ThemeColors = typeof lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32
};

export const radii = {
  sm: 6,
  md: 8,
  lg: 12
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 22,
    elevation: 3
  },
  raised: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.14,
    shadowRadius: 30,
    elevation: 6
  }
};

export const languagePalette = [
  { bg: '#DDEEEA', fg: '#186A5E' },
  { bg: '#DCEAF6', fg: '#235E9B' },
  { bg: '#F7DFD5', fg: '#B84D2A' },
  { bg: '#F5E9C8', fg: '#8A5900' },
  { bg: '#E7E1F2', fg: '#694D96' }
];

export const darkLanguagePalette = [
  { bg: '#173E38', fg: '#7BC8B8' },
  { bg: '#1B344D', fg: '#8BBBE6' },
  { bg: '#4E2B22', fg: '#E58C68' },
  { bg: '#473A19', fg: '#E1B85E' },
  { bg: '#342847', fg: '#C3A7F0' }
];
