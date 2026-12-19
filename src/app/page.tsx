import { SiteHeader } from "@/components/ui/SiteHeader";
import { Footer } from "@/components/ui/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { NarrativeSection } from "@/components/sections/NarrativeSection";
import { PhilosophySection } from "@/components/sections/PhilosophySection";
import { MenuSection } from "@/components/sections/MenuSection";
import { DimensionalSection } from "@/components/sections/DimensionalSection";
import { FlavorMapSection } from "@/components/sections/FlavorMapSection";
import { SpiritSection } from "@/components/sections/SpiritSection";
import { RegionalSection } from "@/components/sections/RegionalSection";
import { TechniqueSection } from "@/components/sections/TechniqueSection";
import { RnDSection } from "@/components/sections/RnDSection";
import { InspirationSection } from "@/components/sections/InspirationSection";
import { ClientProviders } from "./ClientProviders";

export default function Home() {
  return (
    <ClientProviders>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="relative pt-[calc(3rem+1px+env(safe-area-inset-top,0px))] lg:pt-[calc(3.5rem+1px+env(safe-area-inset-top,0px))] overflow-x-clip focus:outline-none">
        {/* Act I: The Hook */}
        <HeroSection />
        <NarrativeSection />
        <PhilosophySection />
        <div className="px-6 sm:px-8 py-4 md:py-6">
          <hr className="border-t border-border/50 max-w-5xl mx-auto" aria-hidden="true" />
        </div>

        <div className="relative overflow-x-clip">
          {/* Act II: The Menu */}
          <MenuSection />

          <div className="px-6 sm:px-8 py-4 md:py-6">
            <hr className="border-t border-border/50 max-w-5xl mx-auto" aria-hidden="true" />
          </div>

          {/* Act III: The Story — why these drinks exist */}
          <RegionalSection />

          {/* Editorial bridge: Regional → Dimensional */}
          <p className="max-w-2xl mx-auto text-center text-text-muted italic text-sm py-6 sm:py-8 px-4">
            The land shapes the ingredient. Now see what those ingredients taste like.
          </p>

          <div className="px-6 sm:px-8 py-4 md:py-6">
            <hr className="border-t border-border/50 max-w-5xl mx-auto" aria-hidden="true" />
          </div>

          {/* Act IV: The Craft — analysis and depth */}
          <DimensionalSection />

          {/* Editorial bridge: Dimensional → Flavor Map */}
          <p className="max-w-2xl mx-auto text-center text-text-muted italic text-sm py-6 sm:py-8 px-4">
            Eight dimensions condensed to two axes — where each drink lives.
          </p>

          <FlavorMapSection />

          {/* Editorial bridge: Flavor Map → Spirit */}
          <p className="max-w-2xl mx-auto text-center text-text-muted italic text-sm py-6 sm:py-8 px-4">
            Each dot is a drink. What holds them together? The spirits.
          </p>

          <SpiritSection />

          {/* Editorial bridge: Spirit → Technique */}
          <p className="max-w-2xl mx-auto text-center text-text-muted italic text-sm py-6 sm:py-8 px-4">
            Spirits provide the foundation. Technique turns ingredients into cocktails.
          </p>

          {/* Act V: The Method */}
          <TechniqueSection />
          <RnDSection />
        </div>

        <div className="px-6 sm:px-8 py-4 md:py-6">
          <hr className="border-t border-border/50 max-w-5xl mx-auto" aria-hidden="true" />
        </div>

        {/* Act VI: The Credits */}
        <InspirationSection />
      </main>
      <Footer />
    </ClientProviders>
  );
}
