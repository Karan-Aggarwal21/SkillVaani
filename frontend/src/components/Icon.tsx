'use client';

export function Icon({
  name,
  className = '',
  fill = false,
}: {
  name: string;
  className?: string;
  fill?: boolean;
}) {
  return (
    <span
      className={`material-symbols-outlined ${className}${fill ? ' icon-fill' : ''}`}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
