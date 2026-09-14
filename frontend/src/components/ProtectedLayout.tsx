import type { ReactNode } from 'react'
import { Navbar } from './Navbar'

interface ProtectedLayoutProps {
  children: ReactNode
}

export const ProtectedLayout = ({ children }: ProtectedLayoutProps) => {
  return (
    <div className="protected-layout">
      <Navbar />
      <main className="protected-layout-content">
        {children}
      </main>
    </div>
  )
}
