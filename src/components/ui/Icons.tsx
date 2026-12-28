import type { ComponentType, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & {
  strokeWidth?: number | string;
};

export type IconComponent = ComponentType<IconProps>;

/**
 * Shared 24x24 UI icons using standard Lucide icon geometry (ISC License).
 * Keeps UI icons on a uniform 24x24 grid without adding an external dependency.
 */
function createIcon(paths: readonly string[]): IconComponent {
  const Icon = ({
    strokeWidth = 1.75,
    ...props
  }: IconProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
  return Icon;
}

export const ArrowRight = createIcon(["M5 12h14", "m12 5 7 7-7 7"]);

export const ChevronDown = createIcon(["m6 9 6 6 6-6"]);

export const ChevronLeft = createIcon(["m15 18-6-6 6-6"]);

export const ChevronRight = createIcon(["m9 18 6-6-6-6"]);

export const Droplets = createIcon([
  "M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05",
  "M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97",
]);

export const FlaskConical = createIcon([
  "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2",
  "M6.453 15h11.094",
  "M8.5 2h7",
]);

export const Menu = createIcon(["M4 5h16", "M4 12h16", "M4 19h16"]);

export const SlidersHorizontal = createIcon([
  "M10 5H3",
  "M12 19H3",
  "M14 3v4",
  "M16 17v4",
  "M21 12h-9",
  "M21 19h-5",
  "M21 5h-7",
  "M8 10v4",
  "M8 12H3",
]);

export const X = createIcon(["M18 6 6 18", "m6 6 12 12"]);
