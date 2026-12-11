"use client";

import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { InspirationCard } from "@/components/ui/InspirationCard";
import { inspirations } from "@/data/inspirations";

export const InspirationSection = () => {
  return (
    <SectionWrapper id="inspiration" padding="md">
      <SectionHeading
        title="The Influences"
        subtitle="Bars, creators, and philosophies that shaped this menu"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
        {inspirations.map((inspiration, i) => (
          <InspirationCard
            key={inspiration.name}
            inspiration={inspiration}
            index={i}
          />
        ))}
      </div>
    </SectionWrapper>
  );
};
