import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`rounded-full p-2 text-white/85 transition-colors hover:bg-white/10 hover:text-white ${className}`}
    >
      {isDark ? (
        <Sun className="theme-icon h-5 w-5" aria-hidden="true" />
      ) : (
        <Moon className="theme-icon h-5 w-5" aria-hidden="true" />
      )}
    </button>
  )
}
