export function isPlaceholder(value: string | undefined | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("[ADD") ||
    trimmed.startsWith("[EDIT") ||
    trimmed.includes("[EDIT")
  );
}

export function formatEmailPlaceholder(email: string): {
  isPlaceholder: boolean;
  display: string;
  href: string | null;
} {
  if (isPlaceholder(email)) {
    return {
      isPlaceholder: true,
      display: "[critheesh@gmail.com]",
      href: null,
    };
  }
  return {
    isPlaceholder: false,
    display: email,
    href: `mailto:${email}`,
  };
}

export function formatGenericPlaceholder(
  value: string,
  fallbackDisplay: string
): {
  isPlaceholder: boolean;
  display: string;
  href: string | null;
} {
  if (isPlaceholder(value)) {
    return {
      isPlaceholder: true,
      display: fallbackDisplay,
      href: null,
    };
  }
  return {
    isPlaceholder: false,
    display: value,
    href: value,
  };
}
