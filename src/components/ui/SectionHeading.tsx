import { Eyebrow } from "./Eyebrow";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
}

export const SectionHeading = ({ title, subtitle, eyebrow }: SectionHeadingProps) => (
  <div className="mb-10">
    {eyebrow && <Eyebrow as="p" tone="amber" className="mb-2">{eyebrow}</Eyebrow>}
    <h2 className="font-serif text-section-title text-text-primary tracking-tight leading-tight">
      {title}
    </h2>
    {subtitle && (
      <p className="mt-3 text-text-secondary text-lg">{subtitle}</p>
    )}
  </div>
);
