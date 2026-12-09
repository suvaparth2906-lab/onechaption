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
  {
    suffix: 'Amber Glow',
    fontFamily1: 'Montserrat',
    fontFamily2: 'Montserrat',
    color1: '#FFFFFF',
    color2: '#F59E0B',
    uppercase: true,
    highlightMode: 'color',
    animation: 'glow',
    maxWordsPerLine: 3,
    strokeWidth: 3,
    backgroundBox: false,
  },
  {
    suffix: 'Cobalt Pill',
    fontFamily1: 'Roboto',
    fontFamily2: 'Roboto',
    color1: '#FFFFFF',
    color2: '#2563EB',
    uppercase: false,
    highlightMode: 'box',
    animation: 'pop',
    maxWordsPerLine: 3,
    strokeWidth: 0,
    backgroundBox: false,
  },
  {
    suffix: 'Crimson Bar',
    fontFamily1: 'Bebas Neue',
    fontFamily2: 'Bebas Neue',
    color1: '#FFFFFF',
    color2: '#DC2626',
    uppercase: true,
    highlightMode: 'box',
    animation: 'slide',
    maxWordsPerLine: 2,
    strokeWidth: 2,
    backgroundBox: true,
  },
  {
    suffix: 'Mint Script',
    fontFamily1: 'Plus Jakarta Sans',
    fontFamily2: 'Charm',
    color1: '#F8FAFC',
    color2: '#34D399',
    uppercase: false,
    highlightMode: 'underline',
    animation: 'fade',
    maxWordsPerLine: 3,
    strokeWidth: 2,
    backgroundBox: false,
  },
  {
    suffix: 'Violet Pop',
    fontFamily1: 'Poppins',
    fontFamily2: 'Poppins',
    color1: '#FFFFFF',
    color2: '#9333EA',
    uppercase: false,
    highlightMode: 'box',
    animation: 'pop',
    maxWordsPerLine: 3,
    strokeWidth: 0,
    backgroundBox: false,
  },
  {
    suffix: 'Ice Serif',
    fontFamily1: 'Playfair Display',
    fontFamily2: 'Inter',
    color1: '#E0F2FE',
    color2: '#38BDF8',
    uppercase: false,
    highlightMode: 'color',
    animation: 'fade',
    maxWordsPerLine: 4,
    strokeWidth: 1,
    backgroundBox: false,
  },
];

const CATEGORY_PALETTES: Record<
  TemplateCategory,
  { color1: string; color2: string; font1: string; font2: string }
> = {
  'My Captions': { color1: '#FFFFFF', color2: '#F472B6', font1: 'Plus Jakarta Sans', font2: 'Charm' },
  Dynamic: { color1: '#FFFFFF', color2: '#A855F7', font1: 'Montserrat', font2: 'Oswald' },
  Karaoke: { color1: '#FFFFFF', color2: '#FFD166', font1: 'Roboto', font2: 'Charm' },
  Multiline: { color1: '#E2E8F0', color2: '#38BDF8', font1: 'Inter', font2: 'Inter' },
  Creator: { color1: '#FFFFFF', color2: '#EF4444', font1: 'Bebas Neue', font2: 'Montserrat' },
  'Two-Tone': { color1: '#FDE047', color2: '#22D3EE', font1: 'Poppins', font2: 'Playfair Display' },
  Highlight: { color1: '#FFFFFF', color2: '#10B981', font1: 'Oswald', font2: 'Oswald' },
  Classic: { color1: '#F8FAFC', color2: '#94A3B8', font1: 'Playfair Display', font2: 'Playfair Display' },
  Word: { color1: '#FFFFFF', color2: '#FB7185', font1: 'Bebas Neue', font2: 'Bebas Neue' },
};

export const CAPTION_TEMPLATES: CaptionTemplateConfig[] = TEMPLATE_CATEGORIES.flatMap(
  (category, catIdx) => {
    const palette = CATEGORY_PALETTES[category];
    return BASE_STYLES.map((style, styleIdx) => ({
      id: `${catIdx + 1}-${styleIdx + 1}`,
      name: `${category} ${style.suffix}`,
      category,
      fontFamily1: styleIdx % 2 === 0 ? palette.font1 : style.fontFamily1,
      fontFamily2: styleIdx % 2 === 0 ? palette.font2 : style.fontFamily2,
      color1: palette.color1,
      color2: styleIdx === 0 ? palette.color2 : style.color2,
      textSize: category === 'Word' ? 115 : category === 'Multiline' ? 88 : 95,
      uppercase: category === 'Creator' || category === 'Word' ? true : style.uppercase,
      highlightMode: category === 'Highlight' ? 'box' : style.highlightMode,
      animation: style.animation,
      maxWordsPerLine: category === 'Word' ? 1 : category === 'Multiline' ? 5 : style.maxWordsPerLine,
      position: 'bottom',
      strokeWidth: category === 'Classic' ? 1 : style.strokeWidth,
      shadowDepth: 2,
      backgroundBox: category === 'Classic' && styleIdx % 2 === 1 ? true : style.backgroundBox,
    }));
  }
);
