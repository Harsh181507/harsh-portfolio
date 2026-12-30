import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const SPARK =
  'M10 5.6C11.7 10.5 13.5 12.3 18.4 14C13.5 15.7 11.7 17.5 10 22.4C8.3 17.5 6.5 15.7 1.6 14C6.5 12.3 8.3 10.5 10 5.6ZM19 1.5C19.8 3.9 20.5 4.6 22.9 5.4C20.5 6.2 19.8 6.9 19 9.3C18.2 6.9 17.5 6.2 15.1 5.4C17.5 4.6 18.2 3.9 19 1.5Z'

/** Harsh's own mark: an H with a spark for its crossbar. */
export const Mark = (p: P) => (
  <svg viewBox="0 0 20 24" fill="currentColor" aria-hidden {...p}>
    <path d="M1 3h4.6v18H1zM14.4 3H19v18h-4.6zM10 7c.75 3.3 1.7 4.25 5 5-3.3.75-4.25 1.7-5 5-.75-3.3-1.7-4.25-5-5 3.3-.75 4.25-1.7 5-5z" />
  </svg>
)
export const Spark = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth={1} strokeLinejoin="round" aria-hidden {...p}>
    <path d={SPARK} />
  </svg>
)
export const Wifi = (p: P) => (
  <svg viewBox="0 0 19 14" fill="currentColor" aria-hidden {...p}>
    <path d="M9.5 0C5.9 0 2.6 1.4.1 3.7l1.7 1.8A11.2 11.2 0 0 1 9.5 2.5c3 0 5.7 1.1 7.7 3l1.7-1.8A13.7 13.7 0 0 0 9.5 0zm0 4.7c-2.4 0-4.5.9-6.1 2.4l1.7 1.8a6.4 6.4 0 0 1 8.8 0l1.7-1.8a8.9 8.9 0 0 0-6.1-2.4zm0 4.6c-1.2 0-2.2.4-3 1.2l3 3.2 3-3.2c-.8-.8-1.8-1.2-3-1.2z" />
  </svg>
)

const line = (d: string, w = 1.8) =>
  function Line(p: P) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
        <path d={d} />
      </svg>
    )
  }
export const Search = line('M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM16 16l5.5 5.5', 2.4)
export const Info = line('M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM12 11v6M12 7.2v.1')
export const Send = line('M21 3L10.5 13.5M21 3l-6.7 18-3.8-7.5L3 9.7z', 2)
export const Stop = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2.5" />
  </svg>
)
export const Trash = line('M4 6.5h16M9 6.5V4h6v2.5M6.5 6.5l.8 13.5h9.4l.8-13.5M10 10.5v6M14 10.5v6')
export const Copy = line('M9 9h11v11H9zM15 9V4H4v11h5')
export const Check = line('M4.5 12.5l5 5 10-11', 2.4)
export const Cross = line('M6 6l12 12M18 6L6 18', 2.2)
export const Dash = line('M6 12h12', 2.6)
export const Home = line('M3.5 11L12 3.5 20.5 11M5.5 9.5V20.5h13V9.5M9.5 20.5v-6a2.5 2.5 0 0 1 5 0v6', 1.6)
export const Squares = line('M4 4h16v16H4zM8 8h8v8H8z', 1.6)
export const Out = line('M7 17L17 7M8.5 7H17v8.5')
export const Grid = line('M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z', 1.7)
export const Server = line('M4 4.5h16v6H4zM4 13.5h16v6H4zM7.5 7.5h.1M7.5 16.5h.1', 1.7)
export const Phone = line('M7.5 2.5h9a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V4a1.5 1.5 0 0 1 1.5-1.5zM10.5 18.5h3', 1.7)
export const SparkLine = line('M12 3.5c1 5.5 3 7.5 8.5 8.5-5.5 1-7.5 3-8.5 8.5-1-5.5-3-7.5-8.5-8.5 5.5-1 7.5-3 8.5-8.5z', 1.7)
export const Star = line('M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.8l6-.8z', 1.7)
export const Screen = line('M3 4.5h18v12H3zM9 20.5h6M12 16.5v4', 1.7)
export const Heart = (p: P & { on?: boolean }) => {
  const { on, ...rest } = p
  return (
    <svg viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" aria-hidden {...rest}>
      <path d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.2-8.5 11.2z" />
    </svg>
  )
}
export const Down = line('M5 9l7 7 7-7', 2.4)
export const Left = line('M15 5l-7 7 7 7', 2.2)
export const Right = line('M9 5l7 7-7 7', 2.2)
export const Mail = line('M3 5.5h18v13H3zM3.5 6.5L12 13l8.5-6.5')
export const Paper = line('M6 2.5h8l5 5v14H6zM14 2.5v5h5M9 12.5h6.5M9 16h6.5')
export const Code = line('M8 6l-5.5 6L8 18M16 6l5.5 6L16 18')
export const Plan = line('M3.5 3.5h6v5h-6zM14.5 3.5h6v5h-6zM9 15.5h6v5H9zM6.5 8.5V12h11V8.5M12 12v3.5')

export const Person = line('M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM4 20.5c.8-4 3.9-6 8-6s7.2 2 8 6')
export const People = line('M9 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM2.5 19.5c.6-3.5 3-5.3 6.5-5.3s5.9 1.8 6.5 5.3M16 4.8a3.4 3.4 0 0 1 0 6.5M18 14.5c2 .8 3.2 2.5 3.5 5')
export const Pin = line('M12 21.2s7-6 7-11.4a7 7 0 0 0-14 0c0 5.4 7 11.400 7 11.400zM12 12.300a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z')
export const Plus = line('M12 5v14M5 12h14')
export const Photo = line('M5 4.500h14a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 18V6A1.500 1.500 0 0 1 5 4.500zM4 16.500l4.700-4.700 4 4 2.600-2.600 4.700 4.700M15.500 9.200h.01')
export const Chart = line('M4 20h16M7 16.500v-5M12 16.500V5.500M17 16.500V9')
export const Reload = line('M19.6 12a7.6 7.6 0 1 1-2.300-5.450M19.600 3.800v4.300h-4.300')
export const Lock = line('M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500M5.500 10.500h13V20h-13z')
export const Briefcase = line('M3.5 8h17v11.5h-17zM8.5 8V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V8M3.5 13h17')
export const Cap = line('M12 5L2 9.5 12 14l10-4.5zM6 11.5V16c1.5 1.6 3.5 2.4 6 2.4s4.5-.8 6-2.4v-4.5M22 9.5v5.5')
export const Trophy = line('M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 5.5h-3a3.5 3.5 0 0 0 3.5 4M16.5 5.5h3a3.5 3.5 0 0 1-3.5 4M12 13.5V17M8.5 20.5h7M10 20.5c0-2 .8-3.5 2-3.5s2 1.5 2 3.5')
export const Chip = line('M7 7h10v10H7zM10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5')
export const Folder = line('M3 6.5A1.5 1.5 0 0 1 4.5 5h4.7l2 2.5h8.3A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z')
export const Rows = line('M8.5 6h12M8.5 12h12M8.5 18h12M4 6h.1M4 12h.1M4 18h.1', 2)
export const Database = line('M12 3.5c4.4 0 7.5 1.2 7.5 3s-3.1 3-7.5 3-7.5-1.2-7.5-3 3.1-3 7.5-3zM4.5 6.5v11c0 1.8 3.1 3 7.5 3s7.5-1.2 7.5-3v-11M4.5 12c0 1.8 3.1 3 7.5 3s7.5-1.2 7.5-3')
export const Cloud = line('M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10.6a4 4 0 0 1-.5 7.9z')
export const Checks = line('M4 6.5L5.5 8 8 5.3M4 12.5L5.5 14 8 11.3M4 18.5L5.5 20 8 17.3M11.5 7H20M11.5 13H20M11.5 19H20')
export const Download = line('M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 19.5h15', 2)

/* Brand marks, used only on links to Harsh's own pages (Simple Icons, CC0). */
export const GitHub = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.010-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
)
export const LinkedIn = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
)
export const LeetCode = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
  </svg>
)
