import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike,
  ArrowLeft,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Navigation,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import SafeLeafletMap from "@/components/Map/SafeLeafletMap";

interface Ride {
  id: string;
  pickup_location: string;
  drop_location: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  drop_lat: number | null;
  drop_lng: number | null;
  rider_current_lat: number | null;
  rider_current_lng: number | null;
  status: string;
  fare: number | null;
  created_at: string;
  completed_at: string | null;
}

const MyRides = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchRides();
      const cleanup = setupRealtimeSubscription();
      return cleanup;
    }
  }, [user]);

  // Re-subscribe when selectedRide changes to ensure we get updates
  // Uses exponential backoff on errors
  useEffect(() => {
    if (!selectedRide || !["accepted", "in_progress"].includes(selectedRide.status)) {
      return;
    }

    let pollInterval = 3000; // Start with 3 seconds
    const maxInterval = 30000; // Max 30 seconds on repeated errors
    let consecutiveErrors = 0;
    let timeoutId: NodeJS.Timeout;

    const pollRideLocation = async () => {
      try {
        const { data, error } = await supabase
          .from("rides")
          .select("*")
          .eq("id", selectedRide.id)
          .single();

        if (error) throw error;

        if (data) {
          setSelectedRide(data as Ride);
          setRides((prev) =>
            prev.map((ride) => (ride.id === data.id ? (data as Ride) : ride))
          );
        }
        
        // Reset on success
        consecutiveErrors = 0;
        pollInterval = 3000;
      } catch {
        // Exponential backoff on error
        consecutiveErrors++;
        pollInterval = Math.min(pollInterval * 2, maxInterval);
      }

      // Schedule next poll
      timeoutId = setTimeout(pollRideLocation, pollInterval);
    };

    // Start polling
    timeoutId = setTimeout(pollRideLocation, pollInterval);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [selectedRide?.id, selectedRide?.status]);

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel("my-rides-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rides",
          filter: `user_id=eq.${user?.id}`,
        },
        (payload) => {
          console.log("Realtime update received:", payload);
          if (payload.eventType === "UPDATE") {
            const updatedRide = payload.new as Ride;
            setRides((prev) =>
              prev.map((ride) =>
                ride.id === updatedRide.id ? updatedRide : ride
              )
            );
            setSelectedRide((prev) => 
              prev?.id === updatedRide.id ? updatedRide : prev
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const fetchRides = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("rides")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load rides",
        variant: "destructive",
      });
    } else {
      setRides(data || []);
    }
    setLoading(false);
  };

  const cancelRide = async (rideId: string) => {
    const { error } = await supabase
      .from("rides")
      .update({ status: "cancelled" })
      .eq("id", rideId)
      .eq("status", "pending");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to cancel ride",
        variant: "destructive",
      });
    } else {
      toast({ title: "Success", description: "Ride cancelled" });
      fetchRides();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-500/10 text-yellow-500";
      case "accepted":
        return "bg-blue-500/10 text-blue-500";
      case "in_progress":
        return "bg-primary/10 text-primary";
      case "completed":
        return "bg-green-500/10 text-green-500";
      case "cancelled":
        return "bg-red-500/10 text-red-500";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4" />;
      case "accepted":
      case "in_progress":
        return <Navigation className="w-4 h-4" />;
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "cancelled":
        return <XCircle className="w-4 h-4" />;
      default:
        return null;
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeRides = rides.filter((r) => ["pending", "accepted", "in_progress"].includes(r.status));
  const pastRides = rides.filter((r) => ["completed", "cancelled"].includes(r.status));

  return (
    <div className="min-h-screen gradient-hero py-8 px-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          <a href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-md">
              <Bike className="w-6 h-6 text-primary-foreground" />
            </div>
          </a>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Selected Ride Map */}
          {selectedRide && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="shadow-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Navigation className="w-5 h-5 text-primary" />
                      Live Tracking
                    </div>
                    {["accepted", "in_progress"].includes(selectedRide.status) && selectedRide.rider_current_lat && (
                      <span className="text-xs font-normal text-muted-foreground flex items-center gap-1">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        Rider is on the way
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <SafeLeafletMap
                    pickupLat={selectedRide.pickup_lat || undefined}
                    pickupLng={selectedRide.pickup_lng || undefined}
                    dropLat={selectedRide.drop_lat || undefined}
                    dropLng={selectedRide.drop_lng || undefined}
                    riderLat={selectedRide.rider_current_lat || undefined}
                    riderLng={selectedRide.rider_current_lng || undefined}
                    className="h-[400px] mb-4"
                  />

                  <div className="bg-secondary/50 rounded-xl p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
                      <div>
                        <p className="text-xs text-muted-foreground">Pickup</p>
                        <p className="font-medium">{selectedRide.pickup_location}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
                      <div>
                        <p className="text-xs text-muted-foreground">Drop</p>
                        <p className="font-medium">{selectedRide.drop_location}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-border">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(
                          selectedRide.status
                        )}`}
                      >
                        {getStatusIcon(selectedRide.status)}
                        {selectedRide.status.replace("_", " ")}
                      </span>
                      {selectedRide.status === "pending" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => cancelRide(selectedRide.id)}
                        >
                          Cancel Ride
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Rides List */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className={selectedRide ? "" : "lg:col-span-2"}
          >
            {/* Active Rides */}
            {activeRides.length > 0 && (
              <Card className="shadow-elevated mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-accent" />
                    Active Rides ({activeRides.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {activeRides.map((ride) => (
                      <div
                        key={ride.id}
                        className={`bg-secondary/50 rounded-xl p-4 cursor-pointer transition-colors ${
                          selectedRide?.id === ride.id
                            ? "ring-2 ring-primary"
                            : "hover:bg-secondary"
                        }`}
                        onClick={() => setSelectedRide(ride)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-start gap-2">
                              <MapPin className="w-4 h-4 text-green-500 mt-0.5" />
                              <p className="text-sm">{ride.pickup_location}</p>
                            </div>
                            <div className="flex items-start gap-2">
                              <MapPin className="w-4 h-4 text-red-500 mt-0.5" />
                              <p className="text-sm">{ride.drop_location}</p>
                            </div>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(
                              ride.status
                            )}`}
                          >
                            {getStatusIcon(ride.status)}
                            {ride.status.replace("_", " ")}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                          <span className="text-xs text-muted-foreground">
                            {new Date(ride.created_at).toLocaleString()}
                          </span>
                          {ride.status === "pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                cancelRide(ride.id);
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Past Rides */}
            <Card className="shadow-elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  Past Rides ({pastRides.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pastRides.length === 0 ? (
                  <div className="text-center py-8">
                    <Bike className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No past rides yet</p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => navigate("/")}
                    >
                      Book Your First Ride
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[500px] overflow-y-auto">
                    {pastRides.map((ride) => (
                      <div
                        key={ride.id}
                        className="bg-secondary/50 rounded-xl p-4"
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-start gap-2">
                              <MapPin className="w-4 h-4 text-green-500 mt-0.5" />
                              <p className="text-sm">{ride.pickup_location}</p>
                            </div>
                            <div className="flex items-start gap-2">
                              <MapPin className="w-4 h-4 text-red-500 mt-0.5" />
                              <p className="text-sm">{ride.drop_location}</p>
                            </div>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(
                              ride.status
                            )}`}
                          >
                            {getStatusIcon(ride.status)}
                            {ride.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                          <span className="text-xs text-muted-foreground">
                            {new Date(ride.created_at).toLocaleDateString()}
                          </span>
                          {ride.fare && (
                            <span className="font-semibold text-primary">
                              ₹{ride.fare}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default MyRides;
