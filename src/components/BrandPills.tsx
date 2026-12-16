export function BrandRhythmPills({
  className = '',
  orientation = 'vertical',
}: {
  className?: string;
  orientation?: 'vertical' | 'horizontal';
}) {
  if (orientation === 'horizontal') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`} aria-hidden="true">
        <span className="h-2 w-5 rounded-full bg-[#E2E7E7]" />
        <span className="h-2 w-8 rounded-full bg-[#B3BFBF]" />
        <span className="h-2 w-14 rounded-full bg-[#A14B92]" />
        <span className="h-2 w-6 rounded-full border border-[#A14B92]/35 bg-[#F8EFF6]" />
        <span className="h-2 w-4 rounded-full bg-[#513D49]" />
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`} aria-hidden="true">
      <span className="h-6 w-2.5 rounded-full bg-[#E2E7E7]" />
      <span className="h-11 w-2.5 rounded-full bg-[#B3BFBF]" />
      <span className="h-20 w-2.5 rounded-full bg-[#A14B92]" />
      <span className="h-9 w-2.5 rounded-full border border-[#A14B92]/35 bg-[#F8EFF6]" />
      <span className="h-5 w-2.5 rounded-full bg-[#513D49]" />
    </div>
  );
}

export function DentalToothMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.5 3.5C6.5 3.5 4 7 4 11.4C4 15.2 5.7 18.2 6.8 21.5C7.8 24.7 8.4 30.5 11.2 31.8C13.3 32.8 14.3 29.8 15.1 26.8C15.5 25.4 16.5 25.4 16.9 26.8C17.7 29.8 18.7 32.8 20.8 31.8C23.6 30.5 24.2 24.7 25.2 21.5C26.3 18.2 28 15.2 28 11.4C28 7 25.5 3.5 21.5 3.5C19 3.5 17.5 4.8 16 4.8C14.5 4.8 13 3.5 10.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.2 8.8C9.4 9.3 8.3 10.8 8.3 12.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

export function BrandShieldMotif({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 68" fill="none" className={className} aria-hidden="true">
      <path d="M32 3L43 10L32 16L21 10L32 3Z" fill="#513D49" />
      <path d="M7 22C7 17 11 13 17 12L31 19V63C19 62 7 49 7 22Z" fill="#B3BFBF" />
      <path d="M57 22C57 17 53 13 47 12L33 19V63C45 62 57 49 57 22Z" fill="#A14B92" />
      <path d="M32 21L46 28.5L32 36L18 28.5L32 21Z" fill="#FFFFFF" />
      <path d="M18 28.5L32 36V51L18 43.5V28.5Z" fill="#A14B92" />
      <path d="M46 28.5L32 36V51L46 43.5V28.5Z" fill="#B3BFBF" />
    </svg>
  );
}
