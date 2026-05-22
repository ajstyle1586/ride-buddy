import { Smartphone, MapPin, Bike, Star } from "lucide-react";
import ScrollReveal, { StaggerContainer, StaggerItem } from "./ScrollReveal";

const HowItWorks = () => {
  const steps = [{
    icon: Smartphone,
    title: "Open the App",
    description: "Sign up with your college email and get verified instantly",
    color: "bg-primary/10 text-primary"
  }, {
    icon: MapPin,
    title: "Enter Destination",
    description: "Pick your drop location - hostels, classes, or anywhere nearby",
    color: "bg-accent/10 text-accent"
  }, {
    icon: Bike,
    title: "Match with Rider",
    description: "Get paired with a verified student rider heading your way",
    color: "bg-primary/10 text-primary"
  }, {
    icon: Star,
    title: "Ride & Rate",
    description: "Enjoy your ride and help the community with your rating",
    color: "bg-accent/10 text-accent"
  }];

  return (
    <section id="how-it-works" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <ScrollReveal direction="up" blur>
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
              Simple Process
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              How <span className="text-gradient">RideBuddy</span> Works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Getting around campus has never been easier. Here's how you can start
              riding in minutes.
            </p>
          </div>
        </ScrollReveal>

        <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-4 gap-6" staggerDelay={0.15}>
          {steps.map((step, index) => (
            <StaggerItem key={step.title} className="relative">
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-border to-transparent" />
              )}

              <div className="bg-card rounded-2xl p-6 shadow-card hover:shadow-elevated transition-shadow duration-300 h-full">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-sm font-bold text-muted-foreground">
                      {index + 1}
                    </div>
                  </div>
                  <div>
                    <div className={`w-12 h-12 rounded-xl ${step.color} flex items-center justify-center mb-4`}>
                      <step.icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-display font-semibold text-lg mb-2">
                      {step.title}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
};

export default HowItWorks;
