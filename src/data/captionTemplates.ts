export type TemplateCategory =
  | 'My Captions'
  | 'Dynamic'
  | 'Karaoke'
  | 'Multiline'
  | 'Creator'
  | 'Two-Tone'
  | 'Highlight'
  | 'Classic'
  | 'Word';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'My Captions',
  'Dynamic',
  'Karaoke',
  'Multiline',
  'Creator',
  'Two-Tone',
  'Highlight',
  'Classic',
  'Word',
];

export interface CaptionTemplateConfig {
  id: string;
  name: string;
  category: TemplateCategory;
  fontFamily1: string;
  fontFamily2: string;
  color1: string;
  color2: string;
  textSize: number;
  uppercase: boolean;
  highlightMode: 'box' | 'color' | 'underline';
  animation: 'pop' | 'fade' | 'glow' | 'slide' | 'none';
  maxWordsPerLine: number;
  position: 'top' | 'middle' | 'bottom';
  strokeWidth: number;
  shadowDepth: number;
  backgroundBox: boolean;
}

const BASE_STYLES: Array<{
  suffix: string;
  fontFamily1: string;
  fontFamily2: string;
  color1: string;
  color2: string;
  uppercase: boolean;
  highlightMode: 'box' | 'color' | 'underline';
  animation: 'pop' | 'fade' | 'glow' | 'slide' | 'none';
  maxWordsPerLine: number;
  strokeWidth: number;
  backgroundBox: boolean;
}> = [
  {
    suffix: 'Pulse',
    fontFamily1: 'Montserrat',
    fontFamily2: 'Charm',
    color1: '#FFFFFF',
    color2: '#FFD166',
    uppercase: true,
    highlightMode: 'color',
    animation: 'pop',
    maxWordsPerLine: 3,
    strokeWidth: 4,
    backgroundBox: false,
  },
  {
    suffix: 'Boxed',
    fontFamily1: 'Poppins',
    fontFamily2: 'Poppins',
    color1: '#FFFFFF',
    color2: '#EC4899',
    uppercase: false,
    highlightMode: 'box',
    animation: 'pop',
    maxWordsPerLine: 3,
    strokeWidth: 0,
    backgroundBox: true,
  },
  {
    suffix: 'Neon',
    fontFamily1: 'Bebas Neue',
    fontFamily2: 'Oswald',
    color1: '#E2E8F0',
    color2: '#00F5D4',
    uppercase: true,
    highlightMode: 'color',
    animation: 'glow',
    maxWordsPerLine: 2,
    strokeWidth: 3,
    backgroundBox: false,
  },
  {
    suffix: 'Underline',
    fontFamily1: 'Roboto',
    fontFamily2: 'Playfair Display',
    color1: '#FFFFFF',
    color2: '#38BDF8',
    uppercase: false,
    highlightMode: 'underline',
    animation: 'slide',
    maxWordsPerLine: 4,
    strokeWidth: 2,
    backgroundBox: false,
  },
  {
    suffix: 'Editorial',
    fontFamily1: 'Playfair Display',
    fontFamily2: 'Charm',
    color1: '#F8FAFC',
    color2: '#FACC15',
    uppercase: false,
    highlightMode: 'color',
    animation: 'fade',
    maxWordsPerLine: 3,
    strokeWidth: 2,
    backgroundBox: false,
  },
  {
    suffix: 'Impact',
    fontFamily1: 'Oswald',
    fontFamily2: 'Montserrat',
    color1: '#FFFFFF',
    color2: '#4ADE80',
    uppercase: true,
    highlightMode: 'box',
    animation: 'pop',
    maxWordsPerLine: 2,
    strokeWidth: 4,
    backgroundBox: false,
  },
];

export const CAPTION_TEMPLATES: CaptionTemplateConfig[] = TEMPLATE_CATEGORIES.flatMap(
  (category, catIdx) =>
    BASE_STYLES.map((style, styleIdx) => ({
      id: `${catIdx + 1}-${styleIdx + 1}`,
      name: `${category} ${style.suffix}`,
      category,
      fontFamily1: style.fontFamily1,
      fontFamily2: style.fontFamily2,
      color1: style.color1,
      color2: style.color2,
      textSize: category === 'Word' ? 115 : category === 'Multiline' ? 88 : 95,
      uppercase: style.uppercase,
      highlightMode: style.highlightMode,
      animation: style.animation,
      maxWordsPerLine: category === 'Word' ? 1 : category === 'Multiline' ? 5 : style.maxWordsPerLine,
      position: 'bottom',
      strokeWidth: style.strokeWidth,
      shadowDepth: 2,
      backgroundBox: style.backgroundBox,
    }))
);
