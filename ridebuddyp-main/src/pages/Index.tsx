import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import SafetySection from "@/components/SafetySection";
import BecomeRider from "@/components/BecomeRider";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <HowItWorks />
      <SafetySection />
      <BecomeRider />
      <Footer />
    </div>
  );
};

export default Index;
