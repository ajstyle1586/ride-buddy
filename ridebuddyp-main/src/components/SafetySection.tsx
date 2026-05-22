import { motion } from "framer-motion";
import { Shield, UserCheck, Phone, MapPinned, Bell, Lock } from "lucide-react";
import ScrollReveal, { StaggerContainer, StaggerItem } from "./ScrollReveal";

const SafetySection = () => {
  const features = [
    { icon: UserCheck, title: "Verified Students Only", description: "Every rider and passenger is verified through their college ID and email" },
    { icon: MapPinned, title: "Live Trip Tracking", description: "Share your live location with friends and family during every ride" },
    { icon: Phone, title: "SOS Button", description: "One-tap emergency button connects you instantly to campus security" },
    { icon: Bell, title: "Real-time Alerts", description: "Get notifications about your ride status and any route changes" },
    { icon: Lock, title: "Secure Payments", description: "Encrypted transactions with multiple payment options including UPI" },
    { icon: Shield, title: "Insurance Coverage", description: "All rides are covered with basic accident insurance for peace of mind" },
  ];

  return (
    <section id="safety" className="py-20 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Content */}
          <div>
            <ScrollReveal direction="left" blur>
              <span className="inline-block px-4 py-1.5 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
                Your Safety First
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
                Ride with <span className="text-gradient">Confidence</span>
              </h2>
              <p className="text-muted-foreground mb-8 max-w-lg">
                Built by students, for students. We understand campus life and have
                designed multiple safety features to ensure every ride is secure.
              </p>
            </ScrollReveal>

            <StaggerContainer className="grid sm:grid-cols-2 gap-4" staggerDelay={0.08}>
              {features.map((feature) => (
                <StaggerItem key={feature.title}>
                  <div className="flex gap-3 p-3 rounded-xl hover:bg-card transition-colors">
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <feature.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm mb-1">{feature.title}</h4>
                      <p className="text-xs text-muted-foreground">{feature.description}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>

          {/* Right - Visual */}
          <ScrollReveal direction="right" scale delay={0.2}>
            <div className="relative bg-gradient-to-br from-primary/20 to-accent/20 rounded-3xl p-8 aspect-square max-w-md mx-auto">
              <div className="absolute inset-4 border-2 border-dashed border-primary/20 rounded-2xl" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="w-24 h-24 rounded-full gradient-primary flex items-center justify-center shadow-elevated">
                  <Shield className="w-12 h-12 text-primary-foreground" />
                </div>
              </div>

              <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="absolute top-8 right-8 bg-card rounded-xl p-3 shadow-card">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium">Verified</span>
                </div>
              </motion.div>

              <motion.div animate={{ y: [0, 10, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }} className="absolute bottom-8 left-8 bg-card rounded-xl p-3 shadow-card">
                <div className="flex items-center gap-2">
                  <MapPinned className="w-5 h-5 text-accent" />
                  <span className="text-sm font-medium">Live Tracking</span>
                </div>
              </motion.div>

              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 0.5 }} className="absolute bottom-20 right-12 bg-card rounded-xl p-3 shadow-card">
                <div className="flex items-center gap-2">
                  <Lock className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium">Secure</span>
                </div>
              </motion.div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};

export default SafetySection;
