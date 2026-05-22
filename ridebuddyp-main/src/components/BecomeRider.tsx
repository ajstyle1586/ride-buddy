import { motion } from "framer-motion";
import { Bike, Wallet, Clock, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import ScrollReveal, { StaggerContainer, StaggerItem } from "./ScrollReveal";

const BecomeRider = () => {
  const benefits = [
    { icon: Wallet, title: "Earn While You Learn", description: "Make money between classes on your own schedule" },
    { icon: Clock, title: "Flexible Hours", description: "Ride when you want, as much as you want" },
    { icon: Users, title: "Build Your Network", description: "Connect with students from across your campus" },
  ];

  return (
    <section id="become-rider" className="py-20 bg-background relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Visual */}
          <ScrollReveal direction="left" scale className="order-2 lg:order-1">
            <div className="relative">
              <div className="bg-gradient-to-br from-accent/20 to-primary/20 rounded-3xl p-8 aspect-[4/3]">
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="w-64 h-64 border-2 border-dashed border-primary/20 rounded-full"
                  />
                </div>

                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="w-32 h-32 rounded-full gradient-accent flex items-center justify-center shadow-elevated">
                    <Bike className="w-16 h-16 text-accent-foreground" />
                  </div>
                </div>

                <ScrollReveal direction="up" delay={0.4} distance={20} className="absolute bottom-6 right-6">
                  <div className="bg-card rounded-xl p-4 shadow-elevated">
                    <p className="text-xs text-muted-foreground mb-1">Avg. Weekly Earnings</p>
                    <p className="text-2xl font-bold text-gradient">₹3,500+</p>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </ScrollReveal>

          {/* Right - Content */}
          <div className="order-1 lg:order-2">
            <ScrollReveal direction="right" blur>
              <span className="inline-block px-4 py-1.5 gradient-accent text-accent-foreground rounded-full text-sm font-medium mb-4">
                Become a Rider
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
                Turn Your Bike Into a{" "}
                <span className="text-gradient">Money Machine</span>
              </h2>
              <p className="text-muted-foreground mb-8">
                Join thousands of student riders who are earning extra income while
                helping their fellow students get around campus. No boss, no
                pressure – just ride and earn.
              </p>
            </ScrollReveal>

            <StaggerContainer className="space-y-4 mb-8" staggerDelay={0.12}>
              {benefits.map((benefit) => (
                <StaggerItem key={benefit.title} direction="right" distance={20}>
                  <div className="flex gap-4 items-start">
                    <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                      <benefit.icon className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1">{benefit.title}</h4>
                      <p className="text-sm text-muted-foreground">{benefit.description}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>

            <ScrollReveal direction="up" delay={0.3}>
              <Button variant="accent" size="xl" className="group" asChild>
                <Link to="/become-rider">
                  Start Riding Today
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BecomeRider;
