type IconProps = { className?: string };

const base = (className = '') => ({ className, viewBox: '0 0 24 24', width: '1em', height: '1em', 'aria-hidden': true as const });

export function CoinIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="12" r="9.2" fill="#ffd93b" stroke="#b97d10" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="6.4" fill="#ffe98a" stroke="#e0a72a" strokeWidth="1.1" />
      <path d="M12 8.4v7.2M9.4 10.2h3.4a1.9 1.9 0 0 1 0 3.8H9.4" stroke="#b97d10" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function CoinBagIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M8.2 8.5h7.6l2.4 7.2c.6 1.9-.8 3.8-2.8 3.8H8.6c-2 0-3.4-1.9-2.8-3.8z" fill="#d9a066" stroke="#7a4c22" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8.8 8.5c-.8-1.3.1-3 1.7-3h3c1.6 0 2.5 1.7 1.7 3" fill="#b9824b" stroke="#7a4c22" strokeWidth="1.4" />
      <circle cx="12" cy="14" r="3.1" fill="#ffd93b" stroke="#b97d10" strokeWidth="1.2" />
      <path d="M12 12.2v3.6M10.7 13.1h2a.9.9 0 0 1 0 1.8h-2" stroke="#b97d10" strokeWidth="1.1" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function WoodIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="3.4" y="8.6" width="16.2" height="7.6" rx="3.4" fill="#b57f49" stroke="#6b4526" strokeWidth="1.4" />
      <ellipse cx="19" cy="12.4" rx="2.6" ry="3.7" fill="#d9a06a" stroke="#6b4526" strokeWidth="1.3" />
      <ellipse cx="19" cy="12.4" rx="1.2" ry="1.9" fill="#8a5c30" />
      <path d="M7 10.4h7M7 13.9h6" stroke="#8a5c30" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function StoneIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M4.6 15.6 6.9 8l6-2.8 5.9 3.4 1.2 6-4.2 4.2-7.6.6z" fill="#aeb5bd" stroke="#5f666e" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8.4 8.9 13 7.1l3.6 2.4-1.3 4.2-4.7 1-3-2.2z" fill="#cdd3d9" opacity="0.75" />
      <path d="m15.6 16.6-2.2 2.2" stroke="#7c838c" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="#ffd93b" stroke="#c98a10" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function SeedlingIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 21v-7" stroke="#4e9c3a" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 14c-4.4 0-7-2.6-7-6 4.4 0 7 2.6 7 6z" fill="#7ad14a" stroke="#3f8a2c" strokeWidth="1.2" />
      <path d="M12 14c4.4 0 7-2.6 7-6-4.4 0-7 2.6-7 6z" fill="#54c96c" stroke="#3f8a2c" strokeWidth="1.2" />
    </svg>
  );
}

export function CartIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M3 5h2.2l2 9.4c.2.9 1 1.6 2 1.6h7.7c.9 0 1.7-.6 1.9-1.5l1.5-5.5H6.3" fill="none" stroke="#ffd93b" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9.4" cy="19.2" r="1.5" fill="#ffd93b" stroke="#b97d10" strokeWidth="0.8" />
      <circle cx="17.6" cy="19.2" r="1.5" fill="#ffd93b" stroke="#b97d10" strokeWidth="0.8" />
    </svg>
  );
}

export function ScrollIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="5" y="4.2" width="14" height="15.6" rx="2.4" fill="#f6e8cc" stroke="#a9763c" strokeWidth="1.5" />
      <path d="M8.2 8h7.6M8.2 11.4h7.6M8.2 14.8h4.6" stroke="#b07a45" strokeWidth="1.6" strokeLinecap="round" />
      <path d="m14.4 17.2 1.6 1.5 2.4-3" fill="none" stroke="#54c96c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GearIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M10.3 3h3.4l.5 2.2 1.7.7 1.9-1.2 2.4 2.4-1.2 1.9.7 1.7 2.2.5v3.4l-2.2.5-.7 1.7 1.2 1.9-2.4 2.4-1.9-1.2-1.7.7-.5 2.2h-3.4l-.5-2.2-1.7-.7-1.9 1.2-2.4-2.4 1.2-1.9-.7-1.7L3 13.7v-3.4l2.2-.5.7-1.7-1.2-1.9 2.4-2.4 1.9 1.2 1.7-.7z" fill="#cfd8e3" stroke="#6d7b8c" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.2" fill="#8d99a6" stroke="#5f6b7a" strokeWidth="1.2" />
    </svg>
  );
}

export function HoeIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M8 21 15.8 5.4" stroke="#a9744a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14.2 6.2 19.4 3.6l1.1 3.2-4.4 2.6z" fill="#aeb5bd" stroke="#5f666e" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function AxeIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M7 21 13.6 7.6" stroke="#a9744a" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M12.2 5.2 16 3l4.4 2.6-1.1 4.6-4.5 1.6-2.7-2.2z" fill="#c3cad2" stroke="#5f666e" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M14 5.4 12.6 9l2.4 1.9" stroke="#7c838c" strokeWidth="1.2" />
    </svg>
  );
}

export function PickaxeIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 21V4.5" stroke="#a9744a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M4.6 9.6c3-3.6 6-4.6 7.4-4.6s4.4 1 7.4 4.6" fill="none" stroke="#aeb5bd" strokeWidth="2.6" strokeLinecap="round" />
      <path d="m4.6 9.6-1.6 2.8 2.9-1.1M19.4 9.6l1.6 2.8-2.9-1.1" fill="#aeb5bd" stroke="#5f666e" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

export function DropletIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 3.2c3.6 4.3 6.2 7.4 6.2 10.5A6.2 6.2 0 0 1 12 20a6.2 6.2 0 0 1-6.2-6.3c0-3.1 2.6-6.2 6.2-10.5z" fill="#63c9f2" stroke="#2f86c8" strokeWidth="1.4" />
      <path d="M9.2 13.4c0 1.6 1.2 2.8 2.8 2.8" fill="none" stroke="#dff6ff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function BasketIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M3.4 10h17.2l-1.8 8.2c-.2 1-1.1 1.8-2.2 1.8H7.4c-1.1 0-2-.8-2.2-1.8z" fill="#d9a066" stroke="#7a4c22" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M7.6 10c.4-3.4 2.1-5.6 4.4-5.6s4 2.2 4.4 5.6" fill="none" stroke="#a9744a" strokeWidth="1.6" />
      <path d="M8.6 13.4v2.4M12 13.4v2.4M15.4 13.4v2.4" stroke="#a9744a" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function BrickIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="3" y="8" width="18" height="11" rx="2.2" fill="#c1573f" stroke="#7d2f21" strokeWidth="1.4" />
      <path d="M3 12.2h18M8 8v4.2M16 8v4.2M12 12.2V19" stroke="#8f3d2e" strokeWidth="1.1" />
      <rect x="6" y="4.6" width="4.6" height="3.4" rx="1.2" fill="#d46b52" stroke="#7d2f21" strokeWidth="1.1" />
      <rect x="13.4" y="4.6" width="4.6" height="3.4" rx="1.2" fill="#d46b52" stroke="#7d2f21" strokeWidth="1.1" />
    </svg>
  );
}

export function HammerIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M8.6 21 14.4 9" stroke="#a9744a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="m11.4 5.6 3.4-2.4 5.4 4.2-2.4 3.4-3.6-.8z" fill="#aeb5bd" stroke="#5f666e" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function HandIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M7.4 11.4V6.8a1.4 1.4 0 0 1 2.8 0v4M10.2 10V5.2a1.4 1.4 0 0 1 2.8 0V10M13 10.2V5.8a1.4 1.4 0 0 1 2.8 0v5M15.8 11.4V8.6a1.4 1.4 0 0 1 2.8 0v6.2c0 3.2-2.3 5.6-5.6 5.6h-1.3c-1.8 0-3.4-.9-4.4-2.4l-3-4.6a1.5 1.5 0 0 1 2.4-1.8l1.7 1.8" fill="#ffd93b" stroke="#b98a14" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RotateIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M19 12a7 7 0 1 1-2.2-5.1" fill="none" stroke="#e9fbff" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19.4 3.4v4.2h-4.2" fill="none" stroke="#e9fbff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowUpIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 20V5M6.4 10.2 12 4.6l5.6 5.6" fill="none" stroke="#10232e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="4.6" y="10" width="14.8" height="10.4" rx="2.6" fill="#ffd45c" stroke="#a9741a" strokeWidth="1.5" />
      <path d="M8 10V7.6a4 4 0 0 1 8 0V10" fill="none" stroke="#a9741a" strokeWidth="1.8" />
      <circle cx="12" cy="15.2" r="1.5" fill="#a9741a" />
    </svg>
  );
}

export function BoltIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M13.6 2.4 5.8 13.4h5l-1.4 8.2 8.8-11.8h-5.2z" fill="#ffd45c" stroke="#c98a10" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function SpeakerIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M4 9.6h3.4L12 5.6v12.8l-4.6-4H4z" fill="#cfd8e3" stroke="#6d7b8c" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M15.2 8.8a4.4 4.4 0 0 1 0 6.4M17.8 6.4a8 8 0 0 1 0 11.2" fill="none" stroke="#ffd45c" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function SparkleIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 2.6 13.7 9l6.4 1.7-6.4 1.7L12 18.8l-1.7-6.4L4 10.7 10.3 9z" fill="#ffd45c" stroke="#c98a10" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M19 3.2 19.8 5.4 22 6.2l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#fff3b8" />
    </svg>
  );
}

export function GamepadIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M7.4 7.4h9.2c2.4 0 4.4 1.8 4.6 4.2l.4 4.2c.2 1.6-1.5 2.7-2.8 1.8l-2.2-1.5H7.4l-2.2 1.5c-1.3.9-3-.2-2.8-1.8l.4-4.2c.2-2.4 2.2-4.2 4.6-4.2z" fill="#8d99a6" stroke="#5f6b7a" strokeWidth="1.3" />
      <path d="M7.4 11v3.2M5.8 12.6h3.2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16.4" cy="11.4" r="1.1" fill="#ffd45c" />
      <circle cx="18.2" cy="13.2" r="1.1" fill="#54c96c" />
    </svg>
  );
}

export function ChartIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M4 20h16" stroke="#cfd8e3" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="5.4" y="12" width="3.2" height="6" rx="0.8" fill="#54c96c" />
      <rect x="10.4" y="8" width="3.2" height="10" rx="0.8" fill="#ffd45c" />
      <rect x="15.4" y="5" width="3.2" height="13" rx="0.8" fill="#63c9f2" />
    </svg>
  );
}

export function PlayIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M7 4.6 19.4 12 7 19.4z" fill="currentColor" />
    </svg>
  );
}

export function MapIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M3 6.4 9 4l6 2.4L21 4v13.6L15 20l-6-2.4L3 20z" fill="#9fe08a" stroke="#3f8a2c" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 4v13.6M15 6.4V20" stroke="#3f8a2c" strokeWidth="1.1" />
      <circle cx="12" cy="11.4" r="1.6" fill="#ff6b5a" stroke="#8f2f22" strokeWidth="0.8" />
    </svg>
  );
}

export function MoonIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M20 14.6A8.4 8.4 0 0 1 9.4 4 8.4 8.4 0 1 0 20 14.6z" fill="#cfdcff" stroke="#7c8fd0" strokeWidth="1.3" />
      <circle cx="16.2" cy="8" r="1" fill="#fff" opacity="0.9" />
      <circle cx="18.6" cy="11.4" r="0.7" fill="#fff" opacity="0.8" />
    </svg>
  );
}

export function MinifigIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="8.4" y="3" width="7.2" height="7" rx="1.8" fill="#ffd93b" stroke="#b98a14" strokeWidth="1.1" />
      <path d="M7.4 11h9.2l1 6H6.4z" fill="#3f74b8" stroke="#20364f" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M9 17h2.4v4H8.4v-3.4M12.6 17H15l.6.6V21h-3z" fill="#3a6cb0" stroke="#20364f" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="10.6" cy="6.4" r="0.9" fill="#10222c" />
      <circle cx="13.4" cy="6.4" r="0.9" fill="#10222c" />
    </svg>
  );
}

export function PhoneIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="6.2" y="2.6" width="11.6" height="18.8" rx="2.6" fill="#2c3e50" stroke="#8d99a6" strokeWidth="1.3" />
      <rect x="7.6" y="5" width="8.8" height="12.4" rx="1.2" fill="#63c9f2" />
      <circle cx="12" cy="19.4" r="0.9" fill="#cfd8e3" />
    </svg>
  );
}

export function WheatIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 21V7" stroke="#c9a03f" strokeWidth="1.8" strokeLinecap="round" />
      <g fill="#f2c94c" stroke="#b98520" strokeWidth="0.8">
        <ellipse cx="12" cy="5" rx="2" ry="3" />
        <ellipse cx="9.4" cy="8" rx="2" ry="3" transform="rotate(-32 9.4 8)" />
        <ellipse cx="14.6" cy="8" rx="2" ry="3" transform="rotate(32 14.6 8)" />
        <ellipse cx="9.4" cy="11.6" rx="2" ry="3" transform="rotate(-32 9.4 11.6)" />
        <ellipse cx="14.6" cy="11.6" rx="2" ry="3" transform="rotate(32 14.6 11.6)" />
      </g>
    </svg>
  );
}

export function CornIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 4.4c2.4 0 4 2.6 4 7.4s-1.6 7.6-4 7.6-4-2.8-4-7.6 1.6-7.4 4-7.4z" fill="#f2c94c" stroke="#b98520" strokeWidth="1.2" />
      <path d="M12 5c-1.8-2-4.6-1.4-5.4 1.4 2 .8 3.6.4 5.4-1.4zM12 10.4c-1.8-1.8-4.4-1-5.2 1.6 2 .8 3.4.2 5.2-1.6z" fill="#6cb045" stroke="#3f8a2c" strokeWidth="1" />
      <path d="M10.4 7.2h3.2M10.4 10.2h3.2M10.4 13.2h3.2" stroke="#e0a72a" strokeWidth="0.9" />
    </svg>
  );
}

export function StrawberryIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 21c-4.4-2.2-7-5.6-7-9.2 0-2 1.4-3.4 3.4-3.4 1.4 0 2.8.8 3.6 2 .8-1.2 2.2-2 3.6-2 2 0 3.4 1.4 3.4 3.4 0 3.6-2.6 7-7 9.2z" fill="#ff4d64" stroke="#b52a3c" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8.6 9.4 12 7l3.4 2.4" fill="#54c96c" stroke="#2e8a3e" strokeWidth="1.2" strokeLinejoin="round" />
      <g fill="#ffe9a8">
        <circle cx="10" cy="12" r="0.7" /><circle cx="14" cy="12" r="0.7" />
        <circle cx="12" cy="15" r="0.7" /><circle cx="9" cy="16" r="0.7" /><circle cx="15" cy="16" r="0.7" />
      </g>
    </svg>
  );
}

export function PumpkinIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <ellipse cx="12" cy="13.6" rx="8" ry="6.4" fill="#ff9a3d" stroke="#c96a12" strokeWidth="1.3" />
      <path d="M12 7.4c-2 1-3 3.2-3 6.2s1 5 3 6M12 7.4c2 1 3 3.2 3 6.2s-1 5-3 6" fill="none" stroke="#e07a1a" strokeWidth="1.1" />
      <path d="M12 7.6V4.4" stroke="#5f7d2a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 5c1.6-.8 3-.4 3.8.8" fill="none" stroke="#6cb045" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function SunflowerIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 21v-8" stroke="#4e9c3a" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 15c-3.4 0-5-1.8-5-4.4 3 0 5 1.6 5 4.4z" fill="#6cb045" stroke="#3f8a2c" strokeWidth="1" />
      <g fill="#ffd93b" stroke="#d9a01a" strokeWidth="0.8">
        <ellipse cx="12" cy="4.6" rx="2" ry="3" />
        <ellipse cx="12" cy="11" rx="2" ry="3" />
        <ellipse cx="8.8" cy="7.8" rx="3" ry="2" />
        <ellipse cx="15.2" cy="7.8" rx="3" ry="2" />
        <ellipse cx="9.7" cy="5.2" rx="2" ry="2.6" transform="rotate(-45 9.7 5.2)" />
        <ellipse cx="14.3" cy="5.2" rx="2" ry="2.6" transform="rotate(45 14.3 5.2)" />
        <ellipse cx="9.7" cy="10.4" rx="2" ry="2.6" transform="rotate(45 9.7 10.4)" />
        <ellipse cx="14.3" cy="10.4" rx="2" ry="2.6" transform="rotate(-45 14.3 10.4)" />
      </g>
      <circle cx="12" cy="7.8" r="2.6" fill="#6b4526" stroke="#4a2e18" strokeWidth="0.8" />
    </svg>
  );
}

export function CropIcon({ id, className }: IconProps & { id: string }) {
  if (id === 'wheat') return <WheatIcon className={className} />;
  if (id === 'corn') return <CornIcon className={className} />;
  if (id === 'strawberry') return <StrawberryIcon className={className} />;
  if (id === 'pumpkin') return <PumpkinIcon className={className} />;
  if (id === 'sunflower') return <SunflowerIcon className={className} />;
  return <SeedlingIcon className={className} />;
}

export function QuestIcon({ id, className }: IconProps & { id: string }) {
  if (id === 'q_till') return <HoeIcon className={className} />;
  if (id === 'q_plant') return <SeedlingIcon className={className} />;
  if (id === 'q_water') return <DropletIcon className={className} />;
  if (id === 'q_harvest' || id === 'q_harvest2') return <BasketIcon className={className} />;
  if (id === 'q_build' || id === 'q_build2') return <BrickIcon className={className} />;
  if (id === 'q_wood') return <WoodIcon className={className} />;
  if (id === 'q_stone') return <StoneIcon className={className} />;
  if (id === 'q_sell') return <CoinBagIcon className={className} />;
  return <StarIcon className={className} />;
}

export function ActionIcon({ kind, className }: IconProps & { kind: string }) {
  switch (kind) {
    case 'till':
      return <HoeIcon className={className} />;
    case 'plant':
      return <SeedlingIcon className={className} />;
    case 'water':
      return <DropletIcon className={className} />;
    case 'harvest':
      return <BasketIcon className={className} />;
    case 'chop':
      return <AxeIcon className={className} />;
    case 'mine':
      return <PickaxeIcon className={className} />;
    case 'demolish':
      return <HammerIcon className={className} />;
    case 'build':
      return <BrickIcon className={className} />;
    default:
      return <HandIcon className={className} />;
  }
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="12" r="9.2" fill="#54c96c" stroke="#2e8a3e" strokeWidth="1.3" />
      <path d="m7.6 12.2 3 3 5.8-6.2" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 3.4 22 20.4H2z" fill="#ffb02e" stroke="#b9700f" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M12 9v5" stroke="#5a3205" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="17.2" r="1.2" fill="#5a3205" />
    </svg>
  );
}

export function UpgradeIcon({ id }: { id: string }) {
  switch (id) {
    case 'boots':
      return <ArrowUpIcon />;
    case 'can':
      return <DropletIcon />;
    case 'axe':
      return <AxeIcon />;
    case 'gloves':
      return <HandIcon />;
    case 'backpack':
      return <BasketIcon />;
    case 'sprinkler':
      return <DropletIcon />;
    default:
      return <BoltIcon />;
  }
}
