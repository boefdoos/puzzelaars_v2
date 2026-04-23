import type { Metadata } from 'next'
import { Inter, Poppins } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const poppins = Poppins({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-poppins',
})

export const metadata: Metadata = {
  title: 'De Puzzel – Vrijwilligersplanning',
  description: 'Inschrijven als vrijwilliger voor evenementen van De Puzzel',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body className={`${inter.variable} ${poppins.variable} font-sans bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 min-h-screen`}>
        {children}
      </body>
    </html>
  )
}
