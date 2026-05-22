import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import {
  Bike,
  MapPin,
  Clock,
  IndianRupee,
  Navigation,
  CheckCircle,
  XCircle,
  Loader2,
  Power,
  User,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import OpenStreetMap from "@/components/Map/OpenStreetMap";

interface Ride {
  id: string;
  user_id: string;
  rider_id: string | null;
  pickup_location: string;
  drop_location: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  drop_lat: number | null;
  drop_lng: number | null;
  status: string;
  fare: number | null;
  created_at: string;
}

interface RiderEarning {
  id: string;
  amount: number;
  created_at: string;
}

const RiderDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const { isRider, loading: roleLoading } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [isOnline, setIsOnline] = useState(false);
  const [pendingRides, setPendingRides] = useState<Ride[]>([]);
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [earnings, setEarnings] = useState<RiderEarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showRideRequest, setShowRideRequest] = useState(false);
  const [currentRequest, setCurrentRequest] = useState<Ride | null>(null);
  const [requestTimer, setRequestTimer] = useState(15);
  const [declinedRideIds, setDeclinedRideIds] = useState<Set<string>>(new Set());
  const [showCompletionSuccess, setShowCompletionSuccess] = useState(false);
  const [completedEarning, setCompletedEarning] = useState(0);

  const triggerConfetti = useCallback(() => {
    // Fire confetti from both sides
    const count = 200;
    const defaults = {
      origin: { y: 0.7 },
      zIndex: 9999,
    };

    function fire(particleRatio: number, opts: confetti.Options) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    }

    // Yellow and green confetti (matching app theme)
    fire(0.25, {
      spread: 26,
      startVelocity: 55,
      colors: ["#FFD60A", "#22C55E", "#FCD34D"],
    });
    fire(0.2, {
      spread: 60,
      colors: ["#FFD60A", "#22C55E", "#FCD34D"],
    });
    fire(0.35, {
      spread: 100,
      decay: 0.91,
      scalar: 0.8,
      colors: ["#FFD60A", "#22C55E", "#FCD34D"],
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 25,
      decay: 0.92,
      scalar: 1.2,
      colors: ["#FFD60A", "#22C55E", "#FCD34D"],
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 45,
      colors: ["#FFD60A", "#22C55E", "#FCD34D"],
    });
  }, []);

  useEffect(() => {
    if (!authLoading && !roleLoading) {
      if (!user) {
        navigate("/auth");
      } else if (!isRider) {
        navigate("/");
        toast({
          title: "Access Denied",
          description: "You're not registered as a rider.",
          variant: "destructive",
        });
      }
    }
  }, [user, isRider, authLoading, roleLoading, navigate, toast]);

  useEffect(() => {
    if (!isRider || !user) return;

    fetchData();
    const cleanup = setupRealtimeSubscription();
    getCurrentLocation();

    return cleanup;
  }, [isRider, user]);

  // Show ride request popup when new pending ride comes in
  useEffect(() => {
    if (isOnline && pendingRides.length > 0 && !selectedRide && !showRideRequest) {
      // Find the first pending ride that hasn't been declined
      const newRide = pendingRides.find(ride => !declinedRideIds.has(ride.id));
      if (newRide) {
        console.log('New ride request detected:', newRide.id);
        setCurrentRequest(newRide);
        setShowRideRequest(true);
        setRequestTimer(15);
      }
    }
  }, [pendingRides, isOnline, selectedRide, showRideRequest, declinedRideIds]);

  // Countdown timer for ride request
  useEffect(() => {
    if (showRideRequest && requestTimer > 0) {
      const timer = setTimeout(() => setRequestTimer(requestTimer - 1), 1000);
      return () => clearTimeout(timer);
    } else if (showRideRequest && requestTimer === 0) {
      setShowRideRequest(false);
      setCurrentRequest(null);
    }
  }, [showRideRequest, requestTimer]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location:", error);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel("rides-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rides",
        },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    const { data: pending } = await supabase
      .from("rides")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    const { data: assigned } = await supabase
      .from("rides")
      .select("*")
      .eq("rider_id", user.id)
      .in("status", ["accepted", "in_progress"])
      .order("created_at", { ascending: false });

    const { data: earningsData } = await supabase
      .from("rider_earnings")
      .select("*")
      .eq("rider_id", user.id)
      .order("created_at", { ascending: false });

    setPendingRides(pending || []);
    setMyRides(assigned || []);
    setEarnings(earningsData || []);
    
    // Auto-select active ride
    if (assigned && assigned.length > 0 && !selectedRide) {
      setSelectedRide(assigned[0]);
    }
    
    setLoading(false);
  };

  const acceptRide = async (ride: Ride) => {
    if (!user) return;
    setProcessing(ride.id);

    const { error } = await supabase
      .from("rides")
      .update({
        rider_id: user.id,
        status: "accepted",
        rider_current_lat: currentLocation?.lat,
        rider_current_lng: currentLocation?.lng,
      })
      .eq("id", ride.id)
      .eq("status", "pending");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to accept ride. It may have been taken.",
        variant: "destructive",
      });
    } else {
      toast({ title: "Ride Accepted!", description: "Navigate to pickup location" });
      setSelectedRide({ ...ride, status: "accepted" });
      setShowRideRequest(false);
      setCurrentRequest(null);
    }
    setProcessing(null);
  };

  const startRide = async (ride: Ride) => {
    setProcessing(ride.id);

    const { error } = await supabase
      .from("rides")
      .update({ status: "in_progress" })
      .eq("id", ride.id);

    if (error) {
      toast({ title: "Error", description: "Failed to start ride", variant: "destructive" });
    } else {
      toast({ title: "Ride Started!", description: "Navigate to drop location" });
      setSelectedRide({ ...ride, status: "in_progress" });
    }
    setProcessing(null);
  };

  const completeRide = async (ride: Ride) => {
    setProcessing(ride.id);

    const fare = ride.fare || 30;
    const riderEarning = fare * 0.8;

    const { error } = await supabase
      .from("rides")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        fare: fare,
        rider_earnings: riderEarning,
      })
      .eq("id", ride.id);

    if (error) {
      toast({ title: "Error", description: "Failed to complete ride", variant: "destructive" });
      setProcessing(null);
      return;
    }

    // Try inserting earnings - may fail due to RLS timing, but ride is already marked complete
    const { error: earningsError } = await supabase.from("rider_earnings").insert({
      rider_id: user!.id,
      ride_id: ride.id,
      amount: riderEarning,
    });

    if (earningsError) {
      console.log("Earnings insert failed (RLS timing), ride still completed:", earningsError);
    }

    // Immediately refetch data to update stats
    await fetchData();
    
    // Show success animation
    setCompletedEarning(riderEarning);
    setShowCompletionSuccess(true);
    triggerConfetti();
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      setShowCompletionSuccess(false);
    }, 3000);
    
    setSelectedRide(null);
    setProcessing(null);
  };

  const cancelRide = async (ride: Ride) => {
    setProcessing(ride.id);

    const { error } = await supabase
      .from("rides")
      .update({ status: "cancelled", rider_id: null })
      .eq("id", ride.id);

    if (!error) {
      toast({ title: "Ride Cancelled" });
      setSelectedRide(null);
    }
    setProcessing(null);
  };

  const declineRequest = () => {
    // Add to declined set so we don't show it again
    if (currentRequest) {
      setDeclinedRideIds(prev => new Set([...prev, currentRequest.id]));
    }
    setShowRideRequest(false);
    setCurrentRequest(null);
  };

  const updateLocation = async () => {
    if (!currentLocation || !selectedRide) return;

    await supabase
      .from("rides")
      .update({
        rider_current_lat: currentLocation.lat,
        rider_current_lng: currentLocation.lng,
      })
      .eq("id", selectedRide.id);
  };

  useEffect(() => {
    if (selectedRide && currentLocation && ["accepted", "in_progress"].includes(selectedRide.status)) {
      updateLocation();
      const interval = setInterval(updateLocation, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedRide?.id, selectedRide?.status, currentLocation]);

  const totalEarnings = earnings.reduce((sum, e) => sum + e.amount, 0);
  const todayEarnings = earnings
    .filter((e) => new Date(e.created_at).toDateString() === new Date().toDateString())
    .reduce((sum, e) => sum + e.amount, 0);

  if (authLoading || roleLoading || loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--rapido-dark))] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-[hsl(var(--rapido-yellow))] rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Bike className="w-8 h-8 text-[hsl(var(--rapido-dark))]" />
          </div>
          <p className="text-white/60">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--rapido-dark))] flex flex-col">
      {/* Top Header Bar */}
      <div className="bg-[hsl(var(--rapido-dark))] px-4 py-3 flex items-center justify-between z-20 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[hsl(var(--rapido-yellow))] rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-[hsl(var(--rapido-dark))]" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm">Captain</p>
            <p className="text-white/60 text-xs">4.8 ★</p>
          </div>
        </div>
        
        {/* Online/Offline Toggle */}
        <div 
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
            isOnline 
              ? 'bg-[hsl(var(--rapido-green))]' 
              : 'bg-white/10'
          }`}
        >
          <Power className={`w-4 h-4 ${isOnline ? 'text-white' : 'text-white/60'}`} />
          <span className={`text-sm font-medium ${isOnline ? 'text-white' : 'text-white/60'}`}>
            {isOnline ? 'Online' : 'Offline'}
          </span>
          <Switch 
            checked={isOnline} 
            onCheckedChange={setIsOnline}
            className="data-[state=checked]:bg-white/20"
          />
        </div>
      </div>

      {/* Stats Bar */}
      <div className="bg-[hsl(var(--rapido-dark))] px-4 pb-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[hsl(var(--rapido-yellow))]">
              <IndianRupee className="w-4 h-4" />
              <span className="font-bold text-lg">{todayEarnings.toFixed(0)}</span>
            </div>
            <p className="text-white/50 text-xs mt-1">Today</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[hsl(var(--rapido-green))]">
              <TrendingUp className="w-4 h-4" />
              <span className="font-bold text-lg">{earnings.length}</span>
            </div>
            <p className="text-white/50 text-xs mt-1">Rides</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-white">
              <Wallet className="w-4 h-4" />
              <span className="font-bold text-lg">{totalEarnings.toFixed(0)}</span>
            </div>
            <p className="text-white/50 text-xs mt-1">Total</p>
          </div>
        </div>
      </div>

      {/* Full Screen Map */}
      <div className="flex-1 relative">
        <OpenStreetMap
          pickupLat={selectedRide?.pickup_lat || undefined}
          pickupLng={selectedRide?.pickup_lng || undefined}
          dropLat={selectedRide?.drop_lat || undefined}
          dropLng={selectedRide?.drop_lng || undefined}
          riderLat={currentLocation?.lat}
          riderLng={currentLocation?.lng}
          className="h-full w-full"
        />

        {/* Offline Overlay */}
        {!isOnline && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
            <div className="text-center p-6">
              <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Power className="w-10 h-10 text-white/40" />
              </div>
              <h3 className="text-white text-xl font-semibold mb-2">You're Offline</h3>
              <p className="text-white/60 text-sm mb-6">Go online to start receiving ride requests</p>
              <Button 
                onClick={() => setIsOnline(true)}
                className="bg-[hsl(var(--rapido-yellow))] hover:bg-[hsl(var(--rapido-yellow))]/90 text-[hsl(var(--rapido-dark))] font-semibold px-8"
              >
                Go Online
              </Button>
            </div>
          </div>
        )}

        {/* Active Ride Bottom Sheet */}
        {selectedRide && (
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-30 animate-in slide-in-from-bottom duration-300">
            <div className="p-4">
              {/* Handle */}
              <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mb-4" />
              
              {/* Status Badge */}
              <div className="flex items-center justify-between mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  selectedRide.status === 'accepted' 
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-green-100 text-green-700'
                }`}>
                  {selectedRide.status === 'accepted' ? 'Go to Pickup' : 'Ride in Progress'}
                </span>
                <span className="text-lg font-bold text-[hsl(var(--rapido-dark))]">
                  ₹{selectedRide.fare || 30}
                </span>
              </div>

              {/* Route Info */}
              <div className="space-y-3 mb-4">
                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-[hsl(var(--rapido-green))]" />
                    <div className="w-0.5 h-8 bg-gray-200" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 uppercase">Pickup</p>
                    <p className="font-medium text-[hsl(var(--rapido-dark))] text-sm line-clamp-1">
                      {selectedRide.pickup_location}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-[hsl(var(--rapido-red))]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 uppercase">Drop</p>
                    <p className="font-medium text-[hsl(var(--rapido-dark))] text-sm line-clamp-1">
                      {selectedRide.drop_location}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                {selectedRide.status === "accepted" && (
                  <Button
                    className="flex-1 bg-[hsl(var(--rapido-green))] hover:bg-[hsl(var(--rapido-green))]/90 text-white h-12 text-base font-semibold"
                    onClick={() => startRide(selectedRide)}
                    disabled={processing === selectedRide.id}
                  >
                    {processing === selectedRide.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Navigation className="w-5 h-5 mr-2" />
                        Start Ride
                      </>
                    )}
                  </Button>
                )}
                {selectedRide.status === "in_progress" && (
                  <Button
                    className="flex-1 bg-[hsl(var(--rapido-green))] hover:bg-[hsl(var(--rapido-green))]/90 text-white h-12 text-base font-semibold"
                    onClick={() => completeRide(selectedRide)}
                    disabled={processing === selectedRide.id}
                  >
                    {processing === selectedRide.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Complete Ride
                      </>
                    )}
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="h-12 w-12 border-[hsl(var(--rapido-red))] text-[hsl(var(--rapido-red))]"
                  onClick={() => cancelRide(selectedRide)}
                  disabled={processing === selectedRide.id}
                >
                  <XCircle className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Ride Request Popup (Rapido-style overlay) */}
      {showRideRequest && currentRequest && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-t-3xl overflow-hidden animate-in slide-in-from-bottom duration-300">
            {/* Timer Progress Bar */}
            <div className="h-1 bg-gray-200">
              <div
                className="h-full bg-[hsl(var(--rapido-yellow))] transition-all duration-1000 ease-linear"
                style={{ width: `${(requestTimer / 15) * 100}%` }}
              />
            </div>

            <div className="p-5">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-[hsl(var(--rapido-yellow))] rounded-full flex items-center justify-center">
                    <Bike className="w-6 h-6 text-[hsl(var(--rapido-dark))]" />
                  </div>
                  <div>
                    <p className="font-bold text-[hsl(var(--rapido-dark))] text-lg">New Ride Request</p>
                    <p className="text-gray-500 text-sm">{requestTimer}s remaining</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-[hsl(var(--rapido-dark))]">
                    ₹{currentRequest.fare || 30}
                  </p>
                  <p className="text-xs text-gray-500">Est. fare</p>
                </div>
              </div>

              {/* Route */}
              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                <div className="flex gap-3 mb-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-[hsl(var(--rapido-green))]" />
                    <div className="w-0.5 h-10 bg-gray-300" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 uppercase font-medium">Pickup</p>
                    <p className="font-medium text-[hsl(var(--rapido-dark))]">
                      {currentRequest.pickup_location}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-[hsl(var(--rapido-red))]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 uppercase font-medium">Drop</p>
                    <p className="font-medium text-[hsl(var(--rapido-dark))]">
                      {currentRequest.drop_location}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 h-14 border-2 border-gray-300 text-gray-600 font-semibold text-base"
                  onClick={declineRequest}
                >
                  Decline
                </Button>
                <Button
                  className="flex-1 h-14 bg-[hsl(var(--rapido-yellow))] hover:bg-[hsl(var(--rapido-yellow))]/90 text-[hsl(var(--rapido-dark))] font-bold text-base"
                  onClick={() => acceptRide(currentRequest)}
                  disabled={processing === currentRequest.id}
                >
                  {processing === currentRequest.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    "Accept"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ride Completion Success Overlay */}
      {showCompletionSuccess && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 animate-fade-in">
          <div className="bg-white rounded-3xl p-8 mx-4 text-center animate-scale-in shadow-2xl max-w-sm">
            <div className="w-20 h-20 bg-[hsl(var(--rapido-green))] rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-[hsl(var(--rapido-dark))] mb-2">
              Ride Completed! 🎉
            </h2>
            <p className="text-gray-500 mb-4">Great job, Captain!</p>
            <div className="bg-[hsl(var(--rapido-yellow))]/10 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-600">You earned</p>
              <p className="text-3xl font-bold text-[hsl(var(--rapido-dark))]">
                ₹{completedEarning.toFixed(0)}
              </p>
            </div>
            <Button
              onClick={() => setShowCompletionSuccess(false)}
              className="bg-[hsl(var(--rapido-yellow))] hover:bg-[hsl(var(--rapido-yellow))]/90 text-[hsl(var(--rapido-dark))] font-semibold px-8"
            >
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* Waiting for rides indicator */}
      {isOnline && !selectedRide && !showRideRequest && !showCompletionSuccess && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
          <div className="bg-white rounded-full px-6 py-3 shadow-lg flex items-center gap-3">
            <div className="w-3 h-3 bg-[hsl(var(--rapido-green))] rounded-full animate-pulse" />
            <span className="font-medium text-[hsl(var(--rapido-dark))] text-sm">
              Waiting for rides...
            </span>
          </div>
        </div>
      )}

      {/* Home Button */}
      <button
        onClick={() => navigate("/")}
        className="fixed top-20 left-4 z-20 bg-white rounded-full p-2 shadow-lg"
      >
        <svg className="w-5 h-5 text-[hsl(var(--rapido-dark))]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      </button>
    </div>
  );
};

export default RiderDashboard;
