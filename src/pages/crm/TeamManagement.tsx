import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, 
  UserPlus, 
  Power, 
  Trash2, 
  Edit, 
  Shield, 
  Search, 
  UserCheck, 
  UserX, 
  Briefcase,
  Key
} from "lucide-react";

export interface TeamUser {
  id: string;
  client_id: string;
  name: string;
  username: string;
  password?: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export function TeamManagement() {
  const { toast } = useToast();
  const clientId = sessionStorage.getItem("crm_client_id");

  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Dialog State
  const [isOpenDialog, setIsOpenDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<TeamUser | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("agent");

  useEffect(() => {
    if (clientId) {
      fetchUsers();
    }
  }, [clientId]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("crm_users" as any)
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUsers((data as any) || []);
    } catch (err: any) {
      console.error("Error fetching team members:", err);
      toast({
        title: "Error fetching team members",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingUser(null);
    setName("");
    setUsername("");
    setPassword("");
    setRole("agent");
    setIsOpenDialog(true);
  };

  const handleOpenEdit = (user: TeamUser) => {
    setEditingUser(user);
    setName(user.name);
    setUsername(user.username);
    setPassword(user.password || "");
    setRole(user.role || "agent");
    setIsOpenDialog(true);
  };

  const handleSaveUser = async () => {
    if (!name || !username || (!editingUser && !password)) {
      toast({
        title: "Validation Error",
        description: "Name, username and password are required.",
        variant: "destructive"
      });
      return;
    }

    try {
      if (editingUser) {
        const updateData: any = {
          name,
          username,
          role,
          updated_at: new Date().toISOString()
        };
        if (password) updateData.password = password;

        const { error } = await supabase
          .from("crm_users" as any)
          .update(updateData)
          .eq("id", editingUser.id);

        if (error) throw error;
        toast({ title: "Success", description: "Team member updated successfully." });
      } else {
        const { error } = await supabase
          .from("crm_users" as any)
          .insert([{
            client_id: clientId,
            name,
            username,
            password,
            role,
            is_active: true
          }]);

        if (error) throw error;
        toast({ title: "User Created", description: `Successfully added ${name} to your team.` });
      }

      setIsOpenDialog(false);
      fetchUsers();
    } catch (err: any) {
      console.error("Error saving user:", err);
      toast({
        title: "Error saving user",
        description: err.message,
        variant: "destructive"
      });
    }
  };

  const handleToggleStatus = async (user: TeamUser) => {
    try {
      const { error } = await supabase
        .from("crm_users" as any)
        .update({ is_active: !user.is_active })
        .eq("id", user.id);

      if (error) throw error;
      
      toast({
        title: "Status Updated",
        description: `${user.name} is now ${!user.is_active ? "Active" : "Suspended"}.`
      });
      fetchUsers();
    } catch (err: any) {
      console.error("Error updating status:", err);
      toast({
        title: "Error updating status",
        description: err.message,
        variant: "destructive"
      });
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete ${userName} from the team?`)) return;

    try {
      const { error } = await supabase
        .from("crm_users" as any)
        .delete()
        .eq("id", userId);

      if (error) throw error;
      setUsers(prev => prev.filter(u => u.id !== userId));
      toast({ title: "Deleted", description: "Team member removed." });
    } catch (err: any) {
      console.error("Error deleting user:", err);
      toast({
        title: "Error deleting user",
        description: err.message,
        variant: "destructive"
      });
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = !searchQuery ||
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.username.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === "all" || user.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const activeCount = users.filter(u => u.is_active).length;
  const suspendedCount = users.filter(u => !u.is_active).length;
  const agentCount = users.filter(u => u.role === "agent" || u.role === "caller").length;

  const getRoleBadge = (r: string) => {
    switch (r.toLowerCase()) {
      case "admin":
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1 w-fit"><Shield className="w-3 h-3" /> Admin</span>;
      case "manager":
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1 w-fit"><Briefcase className="w-3 h-3" /> Manager</span>;
      case "agent":
      case "caller":
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-fit"><Users className="w-3 h-3" /> Caller / Agent</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="text-[#2e5a44]" /> Team & User Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Create callers and team members in your panel. They will be available for auto-assigning leads and can log into their portal.
          </p>
        </div>
        <div>
          <Button 
            onClick={handleOpenAdd}
            className="bg-[#2e5a44] hover:bg-[#203f2f] text-white shadow-lg shadow-[#2e5a44]/20 transition-all font-medium px-5 h-11"
          >
            <UserPlus className="w-4 h-4 mr-2" /> Add Team Member
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-none shadow-sm bg-white overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-[#2e5a44]"></div>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Members</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">{users.length}</h3>
            </div>
            <div className="w-12 h-12 bg-[#2e5a44]/10 rounded-xl flex items-center justify-center text-[#2e5a44]">
              <Users className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active Callers / Agents</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">{agentCount}</h3>
            </div>
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-600">
              <UserCheck className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500"></div>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active Status</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">
                <span className="text-emerald-600">{activeCount}</span>
                <span className="text-xs font-normal text-gray-400 ml-1.5">({suspendedCount} suspended)</span>
              </h3>
            </div>
            <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-600">
              <UserX className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Card */}
      <Card className="border-none shadow-sm bg-white">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative col-span-1 sm:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by member name or login username..."
                className="pl-10 h-10 bg-gray-50/50 border-gray-200 focus:bg-white"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="bg-gray-50/50 border-gray-200 h-10">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="agent">Caller / Agent</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table Card */}
      <Card className="border-none shadow-md overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50/80 border-b border-gray-100">
              <TableRow>
                <TableHead className="w-[220px] font-semibold text-gray-700">Team Member</TableHead>
                <TableHead className="font-semibold text-gray-700">Login Username</TableHead>
                <TableHead className="font-semibold text-gray-700">Role & Access</TableHead>
                <TableHead className="font-semibold text-gray-700">Status</TableHead>
                <TableHead className="font-semibold text-gray-700">Created Date</TableHead>
                <TableHead className="text-right font-semibold text-gray-700">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2e5a44]"></div>
                      <span>Loading team members...</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              {!loading && filteredUsers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-14 text-gray-400">
                    <Users className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                    <p className="text-base font-medium text-gray-600">No team members found</p>
                    <p className="text-sm text-gray-400 mt-1">Click "Add Team Member" above to create sub-users for your CRM.</p>
                  </TableCell>
                </TableRow>
              )}
              {!loading && filteredUsers.map((user) => (
                <TableRow key={user.id} className="hover:bg-gray-50/60 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#2e5a44]/10 text-[#2e5a44] font-bold flex items-center justify-center text-sm uppercase shrink-0">
                        {user.name.substring(0, 2)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{user.name}</p>
                        <p className="text-xs text-gray-400 font-mono">ID: {user.id.substring(0, 8)}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                      <Key className="w-3.5 h-3.5 text-gray-400" />
                      {user.username}
                    </div>
                  </TableCell>
                  <TableCell>
                    {getRoleBadge(user.role)}
                  </TableCell>
                  <TableCell>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                      user.is_active ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? "bg-emerald-500" : "bg-red-500"}`}></span>
                      {user.is_active ? "Active" : "Suspended"}
                    </span>
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">
                    {new Date(user.created_at).toLocaleDateString("en-IN", {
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
                        onClick={() => handleToggleStatus(user)}
                        className={`h-8 px-2.5 text-xs font-medium ${
                          user.is_active ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50" : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                        }`}
                        title={user.is_active ? "Suspend User" : "Activate User"}
                      >
                        <Power className="w-3.5 h-3.5 mr-1" />
                        {user.is_active ? "Suspend" : "Activate"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(user)}
                        className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        title="Edit User"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteUser(user.id, user.name)}
                        className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                        title="Delete User"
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

      {/* Add / Edit Dialog */}
      <Dialog open={isOpenDialog} onOpenChange={setIsOpenDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="w-5 h-5 text-[#2e5a44]" />
              {editingUser ? "Edit Team Member" : "Add New Team Member"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Full Name / Display Name</label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Mayuri K or Rahul Sharma"
                className="h-10"
              />
              <p className="text-xs text-gray-500">This name will appear in the "Assigned To" dropdowns.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Login Username</label>
              <Input
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="e.g. mayuri_caller or agent@company.com"
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">
                {editingUser ? "New Password (leave blank to keep current)" : "Login Password"}
              </label>
              <Input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={editingUser ? "••••••••" : "Enter a secure password"}
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Role & Permissions</label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="agent">Caller / Agent (Standard Access)</SelectItem>
                  <SelectItem value="manager">Manager (Can oversee leads)</SelectItem>
                  <SelectItem value="admin">Admin (Full Access including team)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="pt-2 text-xs text-gray-600 bg-emerald-50/70 p-3.5 rounded-lg border border-emerald-100 flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-emerald-900">How Team Login Works:</p>
                <p className="mt-0.5">Team members can log in at the main Leads Portal URL using their Username and Password created here.</p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpenDialog(false)}>
              Cancel
            </Button>
            <Button className="bg-[#2e5a44] hover:bg-[#203f2f] text-white font-medium" onClick={handleSaveUser}>
              {editingUser ? "Save Changes" : "Create Team Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
