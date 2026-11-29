import { Platform } from 'react-native';

// Android's decimal-pad input type permits only one '.', which makes it
// useless for dotted addresses. visible-password gives a number row with no
// autocorrect; iOS has a purpose-made keyboard.
export const ADDRESS_KEYBOARD = Platform.select({ ios: 'numbers-and-punctuation', default: 'visible-password' });
export const NUMBER_KEYBOARD = 'number-pad';
