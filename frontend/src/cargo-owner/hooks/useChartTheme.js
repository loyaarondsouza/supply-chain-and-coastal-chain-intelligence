import { useTheme } from '../context/ThemeContext';
import { chartChrome, chartColors } from '../themes/palette';
export const useChartTheme = () => { const { theme } = useTheme(); return { colors: chartColors[theme], chrome: chartChrome[theme] }; };
