import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Bike, Users, Clock, Shield, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import OpenStreetMap from "@/components/Map/OpenStreetMap";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface Route {
  id: string;
  name: string;
  destination: string;
  fare: string;
  eta: string;
  dropLat: number;
  dropLng: number;
}

const AVAILABLE_ROUTES: Route[] = [
  { id: "1", name: "Waghodia Road", destination: "Waghodia Rd, Vadodara", fare: "₹15", eta: "5 min", dropLat: 22.3100, dropLng: 73.2200 },
  { id: "2", name: "Vadodara Station", destination: "Vadodara Railway Station", fare: "₹40", eta: "15 min", dropLat: 22.3106, dropLng: 73.1812 },
  { id: "3", name: "Alkapuri", destination: "Alkapuri, Vadodara", fare: "₹50", eta: "20 min", dropLat: 22.3118, dropLng: 73.1723 },
  { id: "4", name: "Manjalpur", destination: "Manjalpur, Vadodara", fare: "₹35", eta: "12 min", dropLat: 22.2750, dropLng: 73.1940 },
  { id: "5", name: "Sayajigunj", destination: "Sayajigunj, Vadodara", fare: "₹45", eta: "18 min", dropLat: 22.3173, dropLng: 73.1877 },
  { id: "6", name: "Gotri", destination: "Gotri, Vadodara", fare: "₹30", eta: "10 min", dropLat: 22.3280, dropLng: 73.1530 },
];

const HeroSection = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookingRouteId, setBookingRouteId] = useState<string | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [pickedPickup, setPickedPickup] = useState<{ lat: number; lng: number; address?: string } | null>(null);

  const pickupCoords = { lat: 22.2946, lng: 73.2270 };

  const stats = [
    { icon: Users, value: "10K+", label: "Students" },
    { icon: Bike, value: "1K+", label: "Riders" },
    { icon: Clock, value: "5 min", label: "Avg Wait" },
  ];

  // Open map modal to confirm pickup location before booking
  const handleBookRoute = (route: Route) => {
    if (!user) {
      toast.error("Please login to book a ride");
      navigate("/auth");
      return;
    }

    setSelectedRoute(route);
    setShowMapModal(true);
  };

  const confirmPickupAndBook = async () => {
    if (!user || !selectedRoute || !pickedPickup) return;
    setBookingRouteId(selectedRoute.id);
    try {
      const { error } = await supabase.from("rides").insert({
        user_id: user.id,
        pickup_location: pickedPickup.address || "Selected Location",
        drop_location: selectedRoute.destination,
        pickup_lat: pickedPickup.lat,
        pickup_lng: pickedPickup.lng,
        drop_lat: selectedRoute.dropLat,
        drop_lng: selectedRoute.dropLng,
        status: "pending",
      });

      if (error) throw error;

      toast.success("Ride booked! A rider will accept your request soon.");
      setShowMapModal(false);
      navigate("/my-rides");
    } catch (error: any) {
      toast.error(error.message || "Failed to book ride");
    } finally {
      setBookingRouteId(null);
      setSelectedRoute(null);
      setPickedPickup(null);
    }
  };

  return (
    <>
    <section className="relative min-h-screen gradient-hero pt-24 pb-16 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -left-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full"
              >
                <Shield className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">
                  Trusted by 50+ Colleges
                </span>
              </motion.div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold leading-tight">
                Your Campus,{" "}
                <span className="text-gradient">Your Ride,</span>
                <br />
                Your Community
              </h1>

              <p className="text-lg text-muted-foreground max-w-lg">
                Skip the wait, split the cost. Get quick, affordable rides from
                fellow students who know your campus inside out.
              </p>
            </div>

            {/* Stats */}
            <div className="flex gap-8">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="text-center"
                >
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <stat.icon className="w-5 h-5 text-primary" />
                    <span className="text-2xl font-bold">{stat.value}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {stat.label}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right - Available Routes Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="w-full max-w-md mx-auto lg:ml-auto"
          >
            <div className="bg-card rounded-2xl shadow-elevated p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center">
                  <Bike className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-lg">
                    Available Rides
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    From Parul University
                  </p>
                </div>
              </div>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {AVAILABLE_ROUTES.map((route, index) => (
                  <motion.div
                    key={route.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.08 }}
                  >
                    <button
                      onClick={() => handleBookRoute(route)}
                      disabled={bookingRouteId !== null}
                      className="w-full flex items-center gap-3 p-3 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-all group disabled:opacity-60"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-semibold text-sm">{route.name}</p>
                        <p className="text-xs text-muted-foreground">{route.eta} • {route.fare}</p>
                      </div>
                      {bookingRouteId === route.id ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      ) : (
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      )}
                    </button>
                  </motion.div>
                ))}
              </div>

              <p className="text-center text-xs text-muted-foreground pt-2">
                Rides start at just ₹15 • No surge pricing
              </p>
            </div>

            {/* Trust badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-6 flex items-center justify-center gap-4 text-sm text-muted-foreground"
            >
              <div className="flex items-center gap-1">
                <Shield className="w-4 h-4 text-primary" />
                Verified Students
              </div>
              <div className="w-1 h-1 rounded-full bg-muted-foreground" />
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-primary" />
                24/7 Support
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
    
    {/* Map Modal for confirming pickup */}
    {showMapModal && selectedRoute && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
        <div className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden">
          <div className="p-4 flex items-center justify-between">
            <h3 className="font-semibold">Select Pickup Location</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setShowMapModal(false); setSelectedRoute(null); setPickedPickup(null); }}
                className="text-sm text-muted-foreground"
              >
                Cancel
              </button>
              <Button
                onClick={confirmPickupAndBook}
                disabled={!pickedPickup}
              >
                {bookingRouteId === selectedRoute.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm & Book'}
              </Button>
            </div>
          </div>
          <div className="h-[480px]">
            <div className="h-full">
              <OpenStreetMap
                mode="select-pickup"
                pickupLat={pickedPickup?.lat}
                pickupLng={pickedPickup?.lng}
                onPickupSelect={(lat, lng, address) => setPickedPickup({ lat, lng, address })}
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default HeroSection;
