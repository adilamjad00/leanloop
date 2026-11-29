import Link from "next/link";

export function Logomark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M13.6 3.5 4.2 15.9l9.4 12.4"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M18.4 3.5l9.4 12.4-9.4 12.4"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function Brand({
  href = "/dashboard",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="group flex items-center gap-2.5">
      <span className="text-foreground transition-colors group-hover:text-white">
        <Logomark className="h-6 w-6" />
      </span>
      {!compact && (
        <span className="font-sans text-[17px] font-semibold tracking-[-0.02em] text-foreground">
          LeanLoop
        </span>
      )}
    </Link>
  );
}
