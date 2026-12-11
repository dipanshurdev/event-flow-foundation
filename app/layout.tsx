import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'EventFlow | Bring people together',
  description: 'A calmer way to plan events and bring people together.',
}
export const viewport: Viewport = { themeColor: '#f8f9fb', colorScheme: 'light' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className="font-sans antialiased">{children}
  
 
  </body></html>
}
