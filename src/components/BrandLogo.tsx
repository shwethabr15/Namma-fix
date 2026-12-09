interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md';
}

export function BrandLogo({ variant = 'light', size = 'md' }: BrandLogoProps) {
  const textColor = variant === 'dark' ? 'text-white' : 'text-[#0B1F3A]';
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M18 2C10.82 2 5 7.82 5 15C5 24.25 18 34 18 34C18 34 31 24.25 31 15C31 7.82 25.18 2 18 2Z"
          fill={variant === 'dark' ? '#16A34A' : '#0B1F3A'}
        />
        <path
          d="M18 7.5L11.5 11.5H24.5L18 7.5Z"
          fill="#FFFFFF"
        />
        <rect x="13" y="13" width="2" height="6.5" fill="#FFFFFF" />
        <rect x="17" y="13" width="2" height="6.5" fill="#FFFFFF" />
        <rect x="21" y="13" width="2" height="6.5" fill="#FFFFFF" />
        <rect
          x="11"
          y="20.5"
          width="14"
          height="2"
          rx="0.5"
          fill={variant === 'dark' ? '#ECFDF5' : '#22C55E'}
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${textSize} ${textColor} whitespace-nowrap shrink-0`}
      >
        NammaFix
      </span>
    </span>
  );
}
