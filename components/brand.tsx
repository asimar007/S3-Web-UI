import Link from "next/link";

export function Brand({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 text-xl font-medium tracking-[-.055em]"
    >
      <svg
        aria-hidden="true"
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M1 6a13 4.5 0 1 1 26 0l-.6 3a14 5 0 0 1-24.8 0zm3 0a10 2.45 0 1 0 20 0A10 2.45 0 1 0 4 6"
        />
        <path d="M2 11Q14 17.5 26 11L25 16Q14 22.5 3 16zM3.5 18.5Q14 24 24.5 18.5L23.5 23Q14 29 4.5 23z" />
      </svg>
      S3 Buddy
    </Link>
  );
}
