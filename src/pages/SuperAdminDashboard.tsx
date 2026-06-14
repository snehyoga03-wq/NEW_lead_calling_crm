import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Plus, Power, Users, LogOut, Key } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

// Define the shape of a Client (Tenant)
interface Client {
  id: string;
  company_name: string;
  username: string;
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
      // NOTE: RLS must allow this query, or if RLS is off, it will succeed.
      const { data, error } = await supabase
        .from("clients")
        .select("id, company_name, username, is_active, created_at")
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
        password: newPassword, // In a real app, hash this password or use Supabase Auth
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
          <Key className="text-red-500" />
          <h1 className="text-xl font-bold">SaaS Super Admin Dashboard</h1>
        </div>
        <Button variant="ghost" onClick={handleLogout} className="text-gray-300 hover:text-white hover:bg-gray-800">
          <LogOut className="w-4 h-4 mr-2" /> Exit
        </Button>
      </div>

      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Manage Clients</h2>
            <p className="text-gray-500">Provision new CRM instances and manage subscriptions.</p>
          </div>
          <Button onClick={() => setIsAddOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md">
            <Plus className="w-4 h-4 mr-2" /> Provision New Client
          </Button>
        </div>

        <Card className="shadow-sm border-gray-200">
          <div className="p-0 overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Client ID</TableHead>
                  <TableHead>Company Name</TableHead>
                  <TableHead>Admin Username</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No clients provisioned yet.
                    </TableCell>
                  </TableRow>
                )}
                {clients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-mono text-xs text-gray-500">{client.id.substring(0, 8)}...</TableCell>
                    <TableCell className="font-semibold text-gray-900">{client.company_name}</TableCell>
                    <TableCell className="text-indigo-600 font-medium">{client.username}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${client.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {client.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm">{new Date(client.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant={client.is_active ? "destructive" : "default"} 
                        size="sm" 
                        onClick={() => handleToggleStatus(client)}
                        className={!client.is_active ? 'bg-green-600 hover:bg-green-700' : ''}
                      >
                        <Power className="w-4 h-4 mr-2" />
                        {client.is_active ? 'Suspend' : 'Activate'}
                      </Button>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Provision New CRM Instance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Company / Client Name</label>
              <Input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="e.g. Acme Corp" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Admin Username</label>
              <Input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="e.g. acme_admin" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Admin Password</label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter a secure password" />
            </div>
            <div className="pt-2 text-xs text-gray-500 bg-blue-50 p-3 rounded border border-blue-100">
              <p>Creating a client will generate a unique <strong>client_id</strong>.</p>
              <p>They can log in at the main URL using the credentials above to access their isolated CRM.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={handleCreateClient}>Provision Client</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
