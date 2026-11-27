import { createContext, useContext, useEffect, useState } from 'react'
const Ctx = createContext()
export const useTheme = () => useContext(Ctx)
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  return <Ctx.Provider value={{ theme, toggle: () => setTheme(t => t === 'light' ? 'dark' : 'light') }}>{children}</Ctx.Provider>
}
