export function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M12 7H2M6 3 2 7l4 4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function WhatsappIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M3.2 14.8l.8-2.9A6.5 6.5 0 1 1 6.6 14.3z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="in-aria-expanded:rotate-180"
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path d="M5 5l12 12M17 5 5 17" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.5 7.5 5.5 10.5 11.5 4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CopyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect
        x="6.25"
        y="6.25"
        width="9"
        height="9"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M11.75 3.75v-.5a1 1 0 0 0-1-1h-7.5a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ErrorIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="mt-0.5 flex-none"
    >
      <circle cx="9" cy="9" r="7.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 5v5M9 12.5v.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SuccessIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12.5 20.5 17.5 25.5 28 15" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

export function SidebarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect
        x="2.75"
        y="3.75"
        width="14.5"
        height="12.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M7.75 4v12" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function EditIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M11.5 3.5l3 3L6 15H3v-3l8.5-8.5zM10 5l3 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowUpIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M9 15V3M4 8l5-5 5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowDownIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M9 3v12M4 10l5 5 5-5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M3 4.75h12M7 4.5V2.75h4V4.5M4.5 4.75l.75 10.5h7.5l.75-10.5M7.5 7.5v5M10.5 7.5v5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ToolIcon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const BoldIcon = () => <ToolIcon d="M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z" />;
export const ItalicIcon = () => <ToolIcon d="M9 4h6M5 16h6M12 4 8 16" />;
export const HeadingIcon = () => (
  <ToolIcon d="M3 4v12M10 4v12M3 10h7M13.5 10.5a2 2 0 0 1 4 0c0 1.5-1.5 2.5-4 5.5h4" />
);
export const SubheadingIcon = () => (
  <ToolIcon d="M3 4v12M10 4v12M3 10h7M13.5 9h4l-2 2.5a2.25 2.25 0 1 1-2 3.25" />
);
export const OrderedListIcon = () => (
  <ToolIcon d="M8.5 5h8.5M8.5 10h8.5M8.5 15h8.5M3.5 3.5h1v3.5M3 13a1 1 0 1 1 1.7.7L3 16h2" />
);
export const BulletListIcon = () => (
  <ToolIcon d="M8.5 5h8.5M8.5 10h8.5M8.5 15h8.5M4 5h.01M4 10h.01M4 15h.01" />
);
export const LinkIcon = () => (
  <ToolIcon d="M8.5 11.5a3.5 3.5 0 0 0 5 0L16 9a3.5 3.5 0 0 0-5-5l-1 1M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1" />
);
export const UnlinkIcon = () => (
  <ToolIcon d="M13 12l3-3a3.5 3.5 0 0 0-5-5l-1 1M7 8l-3 3a3.5 3.5 0 0 0 5 5l1-1M3 3l14 14" />
);
export const ClearFormatIcon = () => (
  <ToolIcon d="M8.5 16.5H17M11.5 3.5l5 5-8 8H6l-2.5-2.5a1.4 1.4 0 0 1 0-2zM7.5 7.5l5 5" />
);
export const UndoIcon = () => <ToolIcon d="M7 4 3.5 7.5 7 11M3.5 7.5H12a4.5 4.5 0 0 1 0 9H9" />;
export const RedoIcon = () => <ToolIcon d="M13 4l3.5 3.5L13 11M16.5 7.5H8a4.5 4.5 0 0 0 0 9h3" />;

export function ProgressIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M8 1.75A6.25 6.25 0 0 1 14.25 8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
