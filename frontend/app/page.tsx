import HeroSection from "@/components/sections/HeroSection";
import TimelineSection from "@/components/sections/TimelineSection";
import ProductsShipped from "@/components/sections/ProductsShipped";
import Services from "@/components/sections/Services";
import CaseStudies from "@/components/sections/CaseStudies";
import Strategy from "@/components/sections/Strategy";
import Initiative from "@/components/sections/Initiative";
import CtaEnding from "@/components/sections/CtaEnding";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <TimelineSection />
      <ProductsShipped />
      <Services />
      <CaseStudies />
      <Strategy />
      <Initiative />
      <CtaEnding />
    </main>
  );
}
