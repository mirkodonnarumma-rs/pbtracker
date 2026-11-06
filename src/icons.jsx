function Svg({ size = 20, viewBox = '0 0 24 24', children, ...rest }) {
  return (
    <svg width={size} height={size} viewBox={viewBox} fill="none" {...rest}>
      {children}
    </svg>
  );
}

export function CheckIcon({ size = 15, stroke = 'rgba(243,242,242,.75)', strokeWidth = 3.5 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth}>
      <path d="M4 12l6 6L20 5" />
    </Svg>
  );
}

export function ChevronRightIcon({ size = 16, stroke = 'rgba(243,242,242,.3)', strokeWidth = 2.5 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </Svg>
  );
}

export function ArrowRightIcon({ size = 22, stroke = '#fff', strokeWidth = 2.5 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 5l7 7-7 7" />
    </Svg>
  );
}

export function BackIcon({ size = 22, stroke = '#f3f2f2', strokeWidth = 2.5 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M11 19l-7-7 7-7" />
    </Svg>
  );
}

export function ResetIcon({ size = 24, stroke = 'currentColor', strokeWidth = 2.2 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
    </Svg>
  );
}

export function TodayTabIcon({ size = 19, stroke = 'currentColor', strokeWidth = 2.2 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </Svg>
  );
}

export function ProgramTabIcon({ size = 19, stroke = 'currentColor', strokeWidth = 2.2 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="4" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  );
}

export function HistoryTabIcon({ size = 19, stroke = 'currentColor', strokeWidth = 2.2 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
    </Svg>
  );
}

export function NoteIcon({ size = 22, stroke = '#fff', strokeWidth = 2.5 }) {
  return (
    <Svg size={size} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM13.5 7.5l3 3" />
    </Svg>
  );
}
