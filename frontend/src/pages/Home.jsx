import "../styles/landing.css";
import AuctionPreview from "../components/landing/AuctionPreview";
import BenefitsSection from "../components/landing/BenefitsSection";
import FeaturesSection from "../components/landing/FeaturesSection";
import FinalCTA from "../components/landing/FinalCTA";
import Footer from "../components/landing/Footer";
import HeroSection from "../components/landing/HeroSection";
import HowItWorks from "../components/landing/HowItWorks";
import Navbar from "../components/landing/Navbar";
import ValueStrip from "../components/landing/ValueStrip";

export default function Home() {
  return (
    <div className="landing-page">
      <Navbar />
      <main>
        <HeroSection />
        <ValueStrip />
        <HowItWorks />
        <FeaturesSection />
        <AuctionPreview />
        <BenefitsSection />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
