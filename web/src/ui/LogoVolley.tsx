import { useId } from 'react'

interface Props {
  size?: number
  glow?: boolean
}

export function LogoVolley({ size = 28, glow = false }: Props) {
  const uid = useId().replace(/:/g, '')
  const bgId = `vc-logo-bg-${uid}`
  const clipId = `vc-logo-clip-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      aria-hidden="true"
      style={{
        display: 'block',
        flexShrink: 0,
        filter: glow ? 'drop-shadow(0 8px 24px rgba(20, 184, 166, 0.42))' : undefined,
      }}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="55%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#1c7ed6" />
        </linearGradient>
        <clipPath id={clipId}>
          <circle cx="256" cy="256" r="164" />
        </clipPath>
      </defs>
      <rect width="512" height="512" rx="122" fill={`url(#${bgId})`} />
      <rect
        x="6"
        y="6"
        width="500"
        height="500"
        rx="116"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="10"
      />
      <circle cx="256" cy="256" r="164" fill="#ffffff" />
      <g clipPath={`url(#${clipId})`} fill="none" stroke="#0f766e" strokeWidth="20" strokeLinecap="round">
        <path d="M 256 256 Q 320 174 256 86" />
        <path d="M 284 200 Q 351 161 404 170" />
        <g transform="rotate(120 256 256)">
          <path d="M 256 256 Q 320 174 256 86" />
          <path d="M 284 200 Q 351 161 404 170" />
        </g>
        <g transform="rotate(240 256 256)">
          <path d="M 256 256 Q 320 174 256 86" />
          <path d="M 284 200 Q 351 161 404 170" />
        </g>
      </g>
    </svg>
  )
}
