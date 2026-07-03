import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Plus, Power, Users, LogOut, Key, Edit, Trash2, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

// Define the shape of a Client (Tenant)
interface Client {
  id: string;
  company_name: string;
  username: string;
  password?: string;
  is_active: boolean;
  created_at: string;
}

export default function SuperAdminDashboard() {
  const { toast } = useToast();

  // Auth State for Super Admin
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");

  // Data State
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  // Dialog State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCompany, setNewCompany] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Edit Dialog State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editCompany, setEditCompany] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");

  useEffect(() => {
    const isAuth = sessionStorage.getItem("super_admin_auth") === "true";
    if (isAuth) {
      setIsAuthenticated(true);
      fetchClients();
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Master password for the Super Admin
    if (password === "SUPER_MASTER_2026") {
      sessionStorage.setItem("super_admin_auth", "true");
      setIsAuthenticated(true);
      fetchClients();
      toast({ title: "Access Granted", description: "Welcome to the Super Admin Dashboard." });
    } else {
      toast({ title: "Access Denied", description: "Invalid master password.", variant: "destructive" });
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("super_admin_auth");
    setIsAuthenticated(false);
    toast({ title: "Logged Out", description: "Super Admin session ended." });
  };

  const fetchClients = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("clients")
        .select("id, company_name, username, password, is_active, created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setClients(data || []);
    } catch (err: any) {
      console.error("Error fetching clients:", err);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClient = async () => {
    if (!newCompany || !newUsername || !newPassword) {
      toast({ title: "Validation Error", description: "All fields are required.", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase.from("clients").insert([{
        company_name: newCompany,
        username: newUsername,
        password: newPassword,
        is_active: true
      }]);

      if (error) throw error;

      toast({ title: "Client Created", description: `Successfully created CRM for ${newCompany}` });
      setIsAddOpen(false);
      setNewCompany("");
      setNewUsername("");
      setNewPassword("");
      fetchClients();
    } catch (err: any) {
      console.error("Error creating client:", err);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleOpenEdit = (client: Client) => {
    setEditingClient(client);
    setEditCompany(client.company_name);
    setEditUsername(client.username);
    setEditPassword(client.password || "");
    setIsEditOpen(true);
  };

  const handleUpdateClient = async () => {
    if (!editingClient || !editCompany || !editUsername || !editPassword) {
      toast({ title: "Validation Error", description: "All fields are required.", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from("clients")
        .update({
          company_name: editCompany,
          username: editUsername,
          password: editPassword
        })
        .eq("id", editingClient.id);

      if (error) throw error;

      toast({ title: "Client Updated", description: `Updated credentials and ID for ${editCompany}` });
      setIsEditOpen(false);
      fetchClients();
    } catch (err: any) {
      console.error("Error updating client:", err);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleToggleStatus = async (client: Client) => {
    try {
      const { error } = await supabase
        .from("clients")
        .update({ is_active: !client.is_active })
        .eq("id", client.id);

      if (error) throw error;
      
      toast({ title: "Status Updated", description: `${client.company_name} is now ${!client.is_active ? 'Active' : 'Suspended'}` });
      fetchClients();
    } catch (err: any) {
      console.error("Error updating status:", err);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleDeleteClient = async (clientId: string, companyName: string) => {
    if (!confirm(`Are you sure you want to permanently delete CRM instance "${companyName}" and all its data?`)) return;

    try {
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", clientId);

      if (error) throw error;
      toast({ title: "Client Deleted", description: `Removed ${companyName}.` });
      fetchClients();
    } catch (err: any) {
      console.error("Error deleting client:", err);
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm bg-gray-900 rounded-xl shadow-2xl p-8 border border-gray-800">
          <div className="text-center mb-8">
            <Key className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white">Super Admin</h1>
            <p className="text-gray-400 mt-2">Restricted SaaS Management</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500 transition-all text-center placeholder:text-gray-500"
                placeholder="Enter Master Key"
              />
            </div>
            <Button type="submit" className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-bold text-lg">
              Unlock Terminal
            </Button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Navbar */}
      <div className="bg-gray-900 text-white p-4 flex justify-between items-center shadow-md">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-red-500 w-6 h-6" />
          <h1 className="text-xl font-bold">SaaS Super Admin Dashboard</h1>
        </div>
        <Button variant="ghost" onClick={handleLogout} className="text-gray-300 hover:text-white hover:bg-gray-800">
          <LogOut className="w-4 h-4 mr-2" /> Exit
        </Button>
      </div>

      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Manage Clients & Credentials</h2>
            <p className="text-gray-500">Provision new CRM instances, view admin passwords, and change login IDs.</p>
          </div>
          <Button onClick={() => setIsAddOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md font-medium px-5 h-11">
            <Plus className="w-4 h-4 mr-2" /> Provision New Client
          </Button>
        </div>

        <Card className="shadow-sm border-gray-200 bg-white overflow-hidden">
          <div className="p-0 overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-700">Client UUID</TableHead>
                  <TableHead className="font-semibold text-gray-700">Company Name</TableHead>
                  <TableHead className="font-semibold text-gray-700">Admin Login ID</TableHead>
                  <TableHead className="font-semibold text-gray-700">Admin Password</TableHead>
                  <TableHead className="font-semibold text-gray-700">Status</TableHead>
                  <TableHead className="font-semibold text-gray-700">Created At</TableHead>
                  <TableHead className="text-right font-semibold text-gray-700">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                      No clients provisioned yet.
                    </TableCell>
                  </TableRow>
                )}
                {clients.map((client) => (
                  <TableRow key={client.id} className="hover:bg-gray-50/70 transition-colors">
                    <TableCell className="font-mono text-xs text-gray-400">{client.id.substring(0, 8)}...</TableCell>
                    <TableCell className="font-bold text-gray-900">{client.company_name}</TableCell>
                    <TableCell>
                      <span className="text-indigo-600 font-semibold font-mono bg-indigo-50 px-2.5 py-1 rounded border border-indigo-100">
                        {client.username}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm text-gray-800 bg-gray-100 px-2.5 py-1 rounded border border-gray-200">
                        {client.password || "••••••••"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                        client.is_active ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${client.is_active ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                        {client.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm">
                      {new Date(client.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleToggleStatus(client)}
                          className={`h-8 px-2.5 text-xs font-medium ${
                            !client.is_active ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50' : 'text-amber-600 hover:text-amber-700 hover:bg-amber-50'
                          }`}
                          title={client.is_active ? 'Suspend Client' : 'Activate Client'}
                        >
                          <Power className="w-3.5 h-3.5 mr-1" />
                          {client.is_active ? 'Suspend' : 'Activate'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(client)}
                          className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          title="Edit ID & Password"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteClient(client.id, client.company_name)}
                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Delete Client Instance"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </main>

      {/* Add Client Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-600" /> Provision New CRM Instance
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Company / Client Name</label>
              <Input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="e.g. Acme Corp" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Admin Login ID / Username</label>
              <Input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="e.g. acme_admin" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Admin Password</label>
              <Input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter a secure password" className="h-10 font-mono" />
            </div>
            <div className="pt-2 text-xs text-gray-600 bg-indigo-50/70 p-3.5 rounded-lg border border-indigo-100">
              <p className="font-semibold text-indigo-900">How Authentication Works:</p>
              <p className="mt-0.5">They can log in at the main URL using the Admin Login ID and Password above to access their isolated CRM.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button className="bg-indigo-600 hover:bg-indigo-700 font-medium" onClick={handleCreateClient}>Provision Client</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-blue-600" /> Edit Admin Credentials & ID
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Company / Client Name</label>
              <Input value={editCompany} onChange={(e) => setEditCompany(e.target.value)} placeholder="e.g. Acme Corp" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Admin Login ID / Username</label>
              <Input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} placeholder="e.g. acme_admin" className="h-10" />
              <p className="text-xs text-gray-500">Changing this ID will update what the admin enters when logging in.</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Admin Password</label>
              <Input type="text" value={editPassword} onChange={(e) => setEditPassword(e.target.value)} placeholder="Enter a secure password" className="h-10 font-mono" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-medium" onClick={handleUpdateClient}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
