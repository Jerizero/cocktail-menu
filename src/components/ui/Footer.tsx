const FOOTER_DOT_TOKENS = [
  "var(--amber)",
  "var(--gold)",
  "var(--forest)",
  "var(--warm-brown)",
  "var(--coral)",
  "var(--slate-spirit)",
];

export const Footer = () => (
  <footer className="border-t border-border/50 bg-surface-elevated/40 py-10 px-4">
    <div className="max-w-7xl mx-auto text-center">
      <p className="font-serif text-xl text-text-primary mb-2">
        Dominican-Inspired Cocktail Menu
      </p>
      <p className="text-sm text-text-muted mb-4">
        R&amp;D collaboration &middot; Family roots: Samaná &amp; Tenares
      </p>
      <div className="flex items-center justify-center gap-1">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: FOOTER_DOT_TOKENS[i % FOOTER_DOT_TOKENS.length],
              opacity: 0.45,
            }}
          />
        ))}
      </div>
    </div>
  </footer>
);
