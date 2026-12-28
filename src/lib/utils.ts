// Plain class joiner (no tailwind-merge); custom text-* font-size tokens (e.g. text-eyebrow, text-subheading, text-card-title) are preserved alongside text-* colors.
export const cn = (...classes: (string | false | undefined | null)[]): string =>
  classes.filter(Boolean).join(" ");

export const slugify = (name: string): string =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
