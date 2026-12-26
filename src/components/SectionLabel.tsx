interface SectionLabelProps {
  onNight?: boolean;
  children: string;
}

export function SectionLabel({ onNight = false, children }: SectionLabelProps) {
  return (
    <p
      className={`text-section-label font-semibold uppercase ${onNight ? 'text-white' : 'text-ink-600'}`}
    >
      <span
        aria-hidden="true"
        className={`mr-2.5 inline-block size-2 rounded-full align-[2px] ${onNight ? 'bg-white' : 'bg-accent-600'}`}
      />
      {children}
    </p>
  );
}
