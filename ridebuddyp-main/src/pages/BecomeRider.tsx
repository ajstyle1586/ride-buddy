import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike,
  ArrowLeft,
  Upload,
  FileText,
  Car,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface RiderApplication {
  id: string;
  license_number: string;
  license_image_url: string;
  vehicle_type: string;
  vehicle_number: string;
  vehicle_image_url: string;
  status: string;
  rejection_reason: string | null;
  created_at: string;
}

const BecomeRider = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [application, setApplication] = useState<RiderApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [vehicleFile, setVehicleFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    license_number: "",
    vehicle_type: "",
    vehicle_number: "",
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchApplication = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("rider_applications")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        toast({
          title: "Error",
          description: "Failed to load application status",
          variant: "destructive",
        });
      }

      if (data) {
        setApplication(data);
      }
      setLoading(false);
    };

    fetchApplication();
  }, [user, toast]);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "license" | "vehicle"
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload a file smaller than 5MB",
          variant: "destructive",
        });
        return;
      }
      if (type === "license") {
        setLicenseFile(file);
      } else {
        setVehicleFile(file);
      }
    }
  };

  const uploadFile = async (file: File, path: string) => {
    const { data, error } = await supabase.storage
      .from("rider-documents")
      .upload(path, file, { upsert: true });

    if (error) throw error;
    return data.path;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !licenseFile || !vehicleFile) {
      toast({
        title: "Missing files",
        description: "Please upload both license and vehicle documents",
        variant: "destructive",
      });
      return;
    }

    if (!formData.license_number || !formData.vehicle_type || !formData.vehicle_number) {
      toast({
        title: "Missing information",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const licenseExt = licenseFile.name.split(".").pop();
      const vehicleExt = vehicleFile.name.split(".").pop();
      
      const licensePath = `${user.id}/license-${Date.now()}.${licenseExt}`;
      const vehiclePath = `${user.id}/vehicle-${Date.now()}.${vehicleExt}`;

      await uploadFile(licenseFile, licensePath);
      await uploadFile(vehicleFile, vehiclePath);

      const { data, error } = await supabase.from("rider_applications").insert({
        user_id: user.id,
        license_number: formData.license_number,
        license_image_url: licensePath,
        vehicle_type: formData.vehicle_type,
        vehicle_number: formData.vehicle_number,
        vehicle_image_url: vehiclePath,
      }).select().single();

      if (error) throw error;

      setApplication(data);
      toast({
        title: "Application submitted!",
        description: "We'll review your application and get back to you soon.",
      });
    } catch (error: any) {
      toast({
        title: "Submission failed",
        description: error.message || "Failed to submit application",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const getStatusDisplay = () => {
    if (!application) return null;

    const statusConfig = {
      pending: {
        icon: Clock,
        color: "text-yellow-500",
        bg: "bg-yellow-500/10",
        text: "Under Review",
        description: "Your application is being reviewed. We'll notify you once it's processed.",
      },
      approved: {
        icon: CheckCircle,
        color: "text-green-500",
        bg: "bg-green-500/10",
        text: "Approved",
        description: "Congratulations! You're now a verified rider. Start accepting rides!",
      },
      rejected: {
        icon: XCircle,
        color: "text-red-500",
        bg: "bg-red-500/10",
        text: "Rejected",
        description: application.rejection_reason || "Your application was rejected. Please contact support for more details.",
      },
    };

    const config = statusConfig[application.status as keyof typeof statusConfig];
    const Icon = config.icon;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-2xl shadow-elevated overflow-hidden"
      >
        <div className="p-8 text-center">
          <div className={`w-20 h-20 ${config.bg} rounded-full flex items-center justify-center mx-auto mb-6`}>
            <Icon className={`w-10 h-10 ${config.color}`} />
          </div>
          <h2 className="text-2xl font-display font-bold text-foreground mb-2">
            Application {config.text}
          </h2>
          <p className="text-muted-foreground mb-6">{config.description}</p>

          <div className="bg-secondary/50 rounded-xl p-4 text-left space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">License Number</span>
              <span className="font-medium">{application.license_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vehicle Type</span>
              <span className="font-medium capitalize">{application.vehicle_type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vehicle Number</span>
              <span className="font-medium">{application.vehicle_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Submitted</span>
              <span className="font-medium">
                {new Date(application.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>

          {application.status === "approved" && (
            <Button
              onClick={() => navigate("/profile")}
              variant="hero"
              size="lg"
              className="mt-6"
            >
              Go to Profile
            </Button>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen gradient-hero py-8 px-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-2xl mx-auto relative z-10">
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

        {application ? (
          getStatusDisplay()
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl shadow-elevated overflow-hidden"
          >
            <div className="gradient-primary p-8 text-center">
              <div className="w-16 h-16 bg-primary-foreground/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bike className="w-8 h-8 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-display font-bold text-primary-foreground">
                Become a Rider
              </h1>
              <p className="text-primary-foreground/80 mt-2">
                Join our community and start earning
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  License Number
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="DL-1234567890"
                    value={formData.license_number}
                    onChange={(e) =>
                      setFormData({ ...formData, license_number: e.target.value })
                    }
                    className="pl-11 h-12 bg-secondary/50 border-0"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Upload License Image
                </label>
                <label className="flex items-center gap-3 p-4 border-2 border-dashed border-muted rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Upload className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {licenseFile ? licenseFile.name : "Click to upload"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      JPG, PNG or PDF (max 5MB)
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => handleFileChange(e, "license")}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Vehicle Type
                </label>
                <Select
                  value={formData.vehicle_type}
                  onValueChange={(value) =>
                    setFormData({ ...formData, vehicle_type: value })
                  }
                >
                  <SelectTrigger className="h-12 bg-secondary/50 border-0">
                    <div className="flex items-center gap-3">
                      <Car className="w-5 h-5 text-muted-foreground" />
                      <SelectValue placeholder="Select vehicle type" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bike">Bike / Motorcycle</SelectItem>
                    <SelectItem value="scooter">Scooter / Scooty</SelectItem>
                    <SelectItem value="bicycle">Bicycle</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Vehicle Number
                </label>
                <div className="relative">
                  <Car className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="GJ-01-AB-1234"
                    value={formData.vehicle_number}
                    onChange={(e) =>
                      setFormData({ ...formData, vehicle_number: e.target.value })
                    }
                    className="pl-11 h-12 bg-secondary/50 border-0"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Upload Vehicle Image
                </label>
                <label className="flex items-center gap-3 p-4 border-2 border-dashed border-muted rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Upload className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {vehicleFile ? vehicleFile.name : "Click to upload"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      JPG, PNG (max 5MB)
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, "vehicle")}
                    className="hidden"
                  />
                </label>
              </div>

              <Button
                type="submit"
                variant="hero"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Submitting...
                  </>
                ) : (
                  "Submit Application"
                )}
              </Button>
            </form>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default BecomeRider;
