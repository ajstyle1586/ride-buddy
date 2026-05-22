import { Bike, Instagram, Twitter, Linkedin, Mail } from "lucide-react";
import ScrollReveal, { StaggerContainer, StaggerItem } from "./ScrollReveal";

const Footer = () => {
  const links = {
    product: [{ name: "How it Works", href: "#how-it-works" }, { name: "Safety", href: "#safety" }, { name: "Pricing", href: "#" }, { name: "FAQ", href: "#" }],
    company: [{ name: "About Us", href: "#" }, { name: "Careers", href: "#" }, { name: "Blog", href: "#" }, { name: "Contact", href: "#" }],
    legal: [{ name: "Privacy Policy", href: "#" }, { name: "Terms of Service", href: "#" }, { name: "Cookie Policy", href: "#" }],
  };
  const socials = [{ icon: Instagram, href: "#" }, { icon: Twitter, href: "#" }, { icon: Linkedin, href: "#" }, { icon: Mail, href: "#" }];

  const linkSections = [
    { title: "Product", items: links.product },
    { title: "Company", items: links.company },
    { title: "Legal", items: links.legal },
  ];

  return (
    <footer className="bg-foreground text-background py-16">
      <div className="container mx-auto px-4">
        <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12" staggerDelay={0.1}>
          {/* Brand */}
          <StaggerItem className="lg:col-span-2">
            <a href="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Bike className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-display font-bold">RideBuddy</span>
            </a>
            <p className="text-background/70 mb-6 max-w-sm">
              India's first student-only ride-sharing platform. By students, for students.
            </p>
            <div className="flex gap-3">
              {socials.map((social, index) => (
                <a key={index} href={social.href} className="w-10 h-10 rounded-lg bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors">
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </StaggerItem>

          {linkSections.map((section) => (
            <StaggerItem key={section.title}>
              <h4 className="font-semibold mb-4">{section.title}</h4>
              <ul className="space-y-3">
                {section.items.map((link) => (
                  <li key={link.name}>
                    <a href={link.href} className="text-background/70 hover:text-background transition-colors">
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <ScrollReveal direction="up" distance={20}>
          <div className="pt-8 border-t border-background/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-background/60">© 2026 RideBuddy. Made with ❤️ by students.</p>
            <p className="text-sm text-background/60">Available in 50+ colleges across India</p>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
};

export default Footer;
