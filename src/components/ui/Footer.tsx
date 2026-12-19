import { Fragment } from "react";
import { drinks } from "@/data/drinks";

const FOOTER_LINKS = [
  { href: "#menu", label: "The Menu" },
  { href: "#philosophy", label: "Philosophy" },
  { href: "#roots", label: "Our Roots" },
  { href: "#rnd", label: "R&D Lab" },
  { href: "#inspiration", label: "The Influences" },
];

export const Footer = () => (
  <footer className="border-t border-border/30 bg-cream-dark/30 py-10 px-4">
    <div className="max-w-7xl mx-auto text-center">
      <p className="font-serif text-subheading text-text-primary mb-1.5">El Campo</p>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-text-secondary mb-4">
        <span>{drinks.length}-Drink R&amp;D Collection</span>
        <span aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border" />
        <span>Family roots: Samaná &amp; Tenares</span>
      </div>
      <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-text-secondary mb-5">
        {FOOTER_LINKS.map((link, index) => (
          <Fragment key={link.href}>
            {index > 0 && <span aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border" />}
            <a href={link.href} className="inline-flex items-center px-1.5 py-1 rounded hover:text-amber transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber">
              {link.label}
            </a>
          </Fragment>
        ))}
      </nav>
      <div aria-hidden="true" className="flex items-center justify-center gap-1">
        {drinks.map((drink, i) => {
          const ratio = i / Math.max(drinks.length - 1, 1);
          return (
            <div
              key={drink.id}
              data-footer-dot
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: `hsl(${30 + Math.round(ratio * 88)}, 70%, ${45 + Math.round(ratio * 33)}%)`,
                opacity: 0.4,
              }}
            />
          );
        })}
      </div>
    </div>
  </footer>
);
