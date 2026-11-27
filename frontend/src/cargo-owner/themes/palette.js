// Exact platform palette (shared with Port Authority and Shipping Company dashboards).
export const palette = {
  'ink-black': { 50: '#edf0f8', 100: '#dbe1f0', 200: '#b6c3e2', 300: '#92a5d3', 400: '#6d87c5', 500: '#496ab6', 600: '#3a5492', 700: '#2c3f6d', 800: '#1d2a49', 900: '#0f1524', 950: '#0a0f1a' },
  'deep-space-blue': { 50: '#edf1f7', 100: '#dbe4f0', 200: '#b8c9e0', 300: '#94add1', 400: '#7092c2', 500: '#4d77b3', 600: '#3d5f8f', 700: '#2e476b', 800: '#1f3047', 900: '#0f1824', 950: '#0b1119' },
  'blue-slate': { 50: '#eef3f6', 100: '#dee6ed', 200: '#bccddc', 300: '#9bb4ca', 400: '#799bb9', 500: '#5882a7', 600: '#466886', 700: '#354e64', 800: '#233443', 900: '#121a21', 950: '#0c1217' },
  'dusty-denim': { 50: '#eff2f5', 100: '#dfe5ec', 200: '#bfcad9', 300: '#9fb0c6', 400: '#8096b3', 500: '#607b9f', 600: '#4d6380', 700: '#394a60', 800: '#263140', 900: '#131920', 950: '#0d1116' },
  eggshell: { 50: '#f8f5ed', 100: '#f1ecda', 200: '#e2d9b6', 300: '#d4c691', 400: '#c6b26c', 500: '#b89f47', 600: '#937f39', 700: '#6e602b', 800: '#49401d', 900: '#25200e', 950: '#1a160a' },
};

// Recharts takes plain colours (CSS variables do not work in SVG attributes).
export const chartColors = {
  light: ['#3d5f8f', '#b89f47', '#799bb9', '#2c3f6d', '#937f39', '#9fb0c6'],
  dark: ['#799bb9', '#c6b26c', '#4d77b3', '#d4c691', '#8096b3', '#5882a7'],
};
export const chartChrome = {
  light: { grid: '#e2d9b6', axis: '#466886', tipBg: '#fdfbf6', tipBorder: '#e2d9b6', text: '#0f1524' },
  dark: { grid: '#1f3047', axis: '#9fb0c6', tipBg: '#0f1824', tipBorder: '#1f3047', text: '#f1ecda' },
};
