export default function BanshLogo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g>
        <circle cx="60" cy="80" r="35" stroke="#001f3f" strokeWidth="8" fill="none" />
        <circle cx="60" cy="50" r="8" fill="#001f3f" />
        <rect x="85" y="70" width="70" height="20" rx="10" fill="#001f3f" />
        <line x1="110" y1="70" x2="110" y2="90" stroke="#001f3f" strokeWidth="6" />
        <line x1="125" y1="70" x2="125" y2="90" stroke="#001f3f" strokeWidth="6" />
        <line x1="140" y1="70" x2="140" y2="90" stroke="#001f3f" strokeWidth="6" />
        <circle cx="65" cy="80" r="12" fill="#c97137" opacity="0.7" />
        <circle cx="95" cy="80" r="10" fill="#c97137" opacity="0.7" />
      </g>
    </svg>
  );
}
