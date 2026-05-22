import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike,
  Users,
  FileCheck,
  ArrowLeft,
  Check,
  X,
  Eye,
  Loader2,
  Shield,
  UserCheck,
  UserX,
  Crown,
  ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  college_email: string;
  phone: string | null;
  is_verified: boolean;
  is_rider: boolean;
  created_at: string;
}

interface RiderApplication {
  id: string;
  user_id: string;
  license_number: string;
  license_image_url: string;
  vehicle_type: string;
  vehicle_number: string;
  vehicle_image_url: string;
  status: string;
  rejection_reason: string | null;
  created_at: string;
}

interface UserRole {
  user_id: string;
  role: "admin" | "rider" | "user";
}

const AdminPanel = () => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [users, setUsers] = useState<Profile[]>([]);
  const [applications, setApplications] = useState<RiderApplication[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState<RiderApplication | null>(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [currentImage, setCurrentImage] = useState<string>("");
  const [imageType, setImageType] = useState<"license" | "vehicle">("license");
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [confirmAdminModal, setConfirmAdminModal] = useState<Profile | null>(null);
  const [confirmRemoveAdmin, setConfirmRemoveAdmin] = useState<Profile | null>(null);

  useEffect(() => {
    if (!authLoading && !roleLoading) {
      if (!user) {
        navigate("/auth");
      } else if (!isAdmin) {
        navigate("/");
        toast({
          title: "Access Denied",
          description: "You don't have admin privileges.",
          variant: "destructive",
        });
      }
    }
  }, [user, isAdmin, authLoading, roleLoading, navigate, toast]);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin]);

  const fetchData = async () => {
    setLoading(true);

    // Fetch all users
    const { data: usersData } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    // Fetch all rider applications
    const { data: applicationsData } = await supabase
      .from("rider_applications")
      .select("*")
      .order("created_at", { ascending: false });

    // Fetch all user roles
    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("user_id, role");

    setUsers(usersData || []);
    setApplications(applicationsData || []);
    setUserRoles((rolesData as UserRole[]) || []);
    setLoading(false);
  };

  const isUserAdmin = (userId: string) => {
    return userRoles.some((r) => r.user_id === userId && r.role === "admin");
  };

  const promoteToAdmin = async (profile: Profile) => {
    setProcessing(true);
    try {
      const { error } = await supabase.from("user_roles").insert({
        user_id: profile.user_id,
        role: "admin",
      });

      if (error) throw error;

      toast({ title: "Success", description: `${profile.full_name || profile.college_email} is now an admin!` });
      fetchData();
    } catch (error: any) {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to promote user", 
        variant: "destructive" 
      });
    }
    setProcessing(false);
    setConfirmAdminModal(null);
  };

  const removeAdmin = async (profile: Profile) => {
    // Don't allow removing your own admin role
    if (profile.user_id === user?.id) {
      toast({ 
        title: "Error", 
        description: "You cannot remove your own admin role", 
        variant: "destructive" 
      });
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", profile.user_id)
        .eq("role", "admin");

      if (error) throw error;

      toast({ title: "Success", description: `Admin role removed from ${profile.full_name || profile.college_email}` });
      fetchData();
    } catch (error: any) {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to remove admin role", 
        variant: "destructive" 
      });
    }
    setProcessing(false);
    setConfirmRemoveAdmin(null);
  };

  const getSignedUrl = async (path: string) => {
    const { data } = await supabase.storage
      .from("rider-documents")
      .createSignedUrl(path, 3600);
    return data?.signedUrl || "";
  };

  const viewImage = async (application: RiderApplication, type: "license" | "vehicle") => {
    const path = type === "license" ? application.license_image_url : application.vehicle_image_url;
    const url = await getSignedUrl(path);
    setCurrentImage(url);
    setImageType(type);
    setImageModalOpen(true);
  };

  const handleApprove = async (application: RiderApplication) => {
    setProcessing(true);
    try {
      // Update application status
      await supabase
        .from("rider_applications")
        .update({ status: "approved" })
        .eq("id", application.id);

      // Update user profile to mark as rider
      await supabase
        .from("profiles")
        .update({ is_rider: true, is_verified: true })
        .eq("user_id", application.user_id);

      // Add rider role
      await supabase.from("user_roles").insert({
        user_id: application.user_id,
        role: "rider",
      });

      toast({ title: "Success", description: "Rider application approved!" });
      fetchData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to approve application", variant: "destructive" });
    }
    setProcessing(false);
    setSelectedApplication(null);
  };

  const handleReject = async (application: RiderApplication) => {
    if (!rejectionReason.trim()) {
      toast({ title: "Error", description: "Please provide a rejection reason", variant: "destructive" });
      return;
    }

    setProcessing(true);
    try {
      await supabase
        .from("rider_applications")
        .update({ status: "rejected", rejection_reason: rejectionReason })
        .eq("id", application.id);

      toast({ title: "Success", description: "Application rejected" });
      setRejectionReason("");
      fetchData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to reject application", variant: "destructive" });
    }
    setProcessing(false);
    setSelectedApplication(null);
  };

  const toggleUserVerification = async (profile: Profile) => {
    await supabase
      .from("profiles")
      .update({ is_verified: !profile.is_verified })
      .eq("id", profile.id);
    fetchData();
  };

  if (authLoading || roleLoading || loading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const pendingApplications = applications.filter((a) => a.status === "pending");
  const processedApplications = applications.filter((a) => a.status !== "pending");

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
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 bg-primary/10 rounded-full flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Admin</span>
            </div>
            <a href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-md">
                <Bike className="w-6 h-6 text-primary-foreground" />
              </div>
            </a>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-xl p-6 shadow-card"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{users.length}</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card rounded-xl p-6 shadow-card"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <Bike className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {users.filter((u) => u.is_rider).length}
                </p>
                <p className="text-sm text-muted-foreground">Active Riders</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-xl p-6 shadow-card"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                <FileCheck className="w-6 h-6 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{pendingApplications.length}</p>
                <p className="text-sm text-muted-foreground">Pending Applications</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card rounded-2xl shadow-elevated overflow-hidden"
        >
          <Tabs defaultValue="applications" className="w-full">
            <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent p-0">
              <TabsTrigger
                value="applications"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <FileCheck className="w-4 h-4 mr-2" />
                Rider Applications
              </TabsTrigger>
              <TabsTrigger
                value="users"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                <Users className="w-4 h-4 mr-2" />
                Manage Users
              </TabsTrigger>
            </TabsList>

            <TabsContent value="applications" className="p-6">
              <h3 className="text-lg font-semibold mb-4">Pending Applications ({pendingApplications.length})</h3>
              {pendingApplications.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No pending applications</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>License No.</TableHead>
                        <TableHead>Vehicle Type</TableHead>
                        <TableHead>Vehicle No.</TableHead>
                        <TableHead>Documents</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingApplications.map((app) => (
                        <TableRow key={app.id}>
                          <TableCell className="font-medium">{app.license_number}</TableCell>
                          <TableCell className="capitalize">{app.vehicle_type}</TableCell>
                          <TableCell>{app.vehicle_number}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => viewImage(app, "license")}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                License
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => viewImage(app, "vehicle")}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                Vehicle
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>{new Date(app.created_at).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleApprove(app)}
                                disabled={processing}
                                className="bg-green-500 hover:bg-green-600"
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => setSelectedApplication(app)}
                                disabled={processing}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {processedApplications.length > 0 && (
                <>
                  <h3 className="text-lg font-semibold mb-4 mt-8">Processed Applications</h3>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>License No.</TableHead>
                          <TableHead>Vehicle Type</TableHead>
                          <TableHead>Vehicle No.</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {processedApplications.map((app) => (
                          <TableRow key={app.id}>
                            <TableCell className="font-medium">{app.license_number}</TableCell>
                            <TableCell className="capitalize">{app.vehicle_type}</TableCell>
                            <TableCell>{app.vehicle_number}</TableCell>
                            <TableCell>
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  app.status === "approved"
                                    ? "bg-green-500/10 text-green-500"
                                    : "bg-red-500/10 text-red-500"
                                }`}
                              >
                                {app.status}
                              </span>
                            </TableCell>
                            <TableCell>{new Date(app.created_at).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="users" className="p-6">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((profile) => (
                      <TableRow key={profile.id}>
                        <TableCell className="font-medium">{profile.full_name || "N/A"}</TableCell>
                        <TableCell>{profile.college_email}</TableCell>
                        <TableCell>{profile.phone || "N/A"}</TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              profile.is_rider
                                ? "bg-primary/10 text-primary"
                                : "bg-secondary text-secondary-foreground"
                            }`}
                          >
                            {profile.is_rider ? "Rider" : "User"}
                          </span>
                        </TableCell>
                        <TableCell>
                          {isUserAdmin(profile.user_id) ? (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 flex items-center gap-1 w-fit">
                              <Crown className="w-3 h-3" />
                              Admin
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                              User
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              profile.is_verified
                                ? "bg-green-500/10 text-green-500"
                                : "bg-yellow-500/10 text-yellow-500"
                            }`}
                          >
                            {profile.is_verified ? "Verified" : "Pending"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant={profile.is_verified ? "outline" : "default"}
                              size="sm"
                              onClick={() => toggleUserVerification(profile)}
                              className={profile.is_verified ? "" : "bg-green-500 hover:bg-green-600"}
                            >
                              {profile.is_verified ? (
                                <>
                                  <UserX className="w-4 h-4 mr-1" />
                                  Unverify
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-4 h-4 mr-1" />
                                  Verify
                                </>
                              )}
                            </Button>
                            {isUserAdmin(profile.user_id) ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmRemoveAdmin(profile)}
                                disabled={profile.user_id === user?.id}
                                title={profile.user_id === user?.id ? "Cannot remove your own admin role" : "Remove admin role"}
                                className="text-red-500 hover:text-red-600 hover:bg-red-50"
                              >
                                <ShieldOff className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmAdminModal(profile)}
                                title="Promote to admin"
                                className="text-amber-500 hover:text-amber-600 hover:bg-amber-50"
                              >
                                <Crown className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>

      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="capitalize">{imageType} Document</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {currentImage ? (
              <img src={currentImage} alt={imageType} className="w-full rounded-lg" />
            ) : (
              <div className="h-64 flex items-center justify-center bg-secondary rounded-lg">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Rejection Modal */}
      <Dialog open={!!selectedApplication} onOpenChange={() => setSelectedApplication(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setSelectedApplication(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => selectedApplication && handleReject(selectedApplication)}
                disabled={processing}
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Reject"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Promote to Admin Confirmation Modal */}
      <Dialog open={!!confirmAdminModal} onOpenChange={() => setConfirmAdminModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Promote to Admin</DialogTitle>
            <DialogDescription>
              Are you sure you want to make <strong>{confirmAdminModal?.full_name || confirmAdminModal?.college_email}</strong> an admin? 
              They will have full access to the admin panel.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end mt-4">
            <Button variant="outline" onClick={() => setConfirmAdminModal(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => confirmAdminModal && promoteToAdmin(confirmAdminModal)}
              disabled={processing}
              className="bg-amber-500 hover:bg-amber-600"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Crown className="w-4 h-4 mr-2" />}
              Promote
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Admin Confirmation Modal */}
      <Dialog open={!!confirmRemoveAdmin} onOpenChange={() => setConfirmRemoveAdmin(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Admin Role</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove admin privileges from <strong>{confirmRemoveAdmin?.full_name || confirmRemoveAdmin?.college_email}</strong>?
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end mt-4">
            <Button variant="outline" onClick={() => setConfirmRemoveAdmin(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmRemoveAdmin && removeAdmin(confirmRemoveAdmin)}
              disabled={processing}
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ShieldOff className="w-4 h-4 mr-2" />}
              Remove Admin
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
