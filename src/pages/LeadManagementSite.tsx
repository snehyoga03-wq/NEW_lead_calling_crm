import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ClipboardList, 
  MessageCircle, 
  Workflow, 
  LogOut, 
  Menu, 
  X,
  Users
} from "lucide-react";
import { cn } from "@/lib/utils";

// Import Lead Management specific components
import { LeadsManagement } from "./crm/LeadsManagement";
import { WhatsAppChat } from "./crm/WhatsAppChat";
import WhatsAppFlowManager from "./crm/flow-builder/WhatsAppFlowManager";
import { TeamManagement } from "./crm/TeamManagement";

type Section = 'followup' | 'chats' | 'whatsapp-flow' | 'team';

const allMenuItems = [
  { id: 'followup', label: 'Leads Management', icon: ClipboardList, allowed: ['admin', 'manager', 'agent', 'caller'] },
  { id: 'chats', label: 'WhatsApp Chats', icon: MessageCircle, allowed: ['admin', 'manager', 'agent', 'caller'] },
  { id: 'whatsapp-flow', label: 'WhatsApp Flow', icon: Workflow, allowed: ['admin', 'manager'] },
  { id: 'team', label: 'Team Management', icon: Users, allowed: ['admin', 'manager'] },
];

export default function LeadManagementSite() {
  const navigate = useNavigate();
  const { toast } = useToast();

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [userRole, setUserRole] = useState(sessionStorage.getItem("crm_role") || "admin");
  const [userName, setUserName] = useState(sessionStorage.getItem("crm_user_name") || "");

  // Layout State
  const [currentSection, setCurrentSection] = useState<Section>('followup');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const isAuth = sessionStorage.getItem("leads_portal_auth") === "true";
    if (isAuth) {
      setIsAuthenticated(true);
      setUserRole(sessionStorage.getItem("crm_role") || "admin");
      setUserName(sessionStorage.getItem("crm_user_name") || "");
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({ title: "Validation", description: "Username and password required.", variant: "destructive" });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("clients")
        .select("id, company_name, is_active")
        .eq("username", username)
        .eq("password", password)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        if (!data.is_active) {
          toast({ title: "Account Suspended", description: "Please contact the Super Admin.", variant: "destructive" });
          return;
        }

        sessionStorage.setItem("leads_portal_auth", "true");
        sessionStorage.setItem("crm_client_id", data.id);
        sessionStorage.setItem("crm_company_name", data.company_name);
        sessionStorage.setItem("crm_username", username);
        sessionStorage.setItem("crm_role", "admin");
        sessionStorage.setItem("crm_user_name", data.company_name);
        
        setUserRole("admin");
        setUserName(data.company_name);
        setIsAuthenticated(true);
        toast({ title: "Login Successful", description: `Welcome, ${data.company_name}` });
      } else {
        // Check crm_users (team members / callers created by admin)
        const { data: userData, error: userError } = await supabase
          .from("crm_users" as any)
          .select("id, client_id, name, username, role, is_active, clients(company_name)")
          .eq("username", username)
          .eq("password", password)
          .maybeSingle();

        if (userError) throw userError;

        if (userData) {
          if (!userData.is_active) {
            toast({ title: "Account Suspended", description: "Your access has been suspended by your team admin.", variant: "destructive" });
            return;
          }

          const compName = (userData.clients as any)?.company_name || "CRM Panel";
          sessionStorage.setItem("leads_portal_auth", "true");
          sessionStorage.setItem("crm_client_id", userData.client_id);
          sessionStorage.setItem("crm_company_name", compName);
          sessionStorage.setItem("crm_username", username);
          sessionStorage.setItem("crm_role", userData.role || "agent");
          sessionStorage.setItem("crm_user_name", userData.name);

          setUserRole(userData.role || "agent");
          setUserName(userData.name);
          setIsAuthenticated(true);
          toast({ title: "Login Successful", description: `Welcome back, ${userData.name} (${compName})` });
        } else {
          toast({ title: "Invalid Credentials", description: "Please try again", variant: "destructive" });
        }
      }
    } catch (err: any) {
      console.error("Login error:", err);
      toast({ title: "Login Error", description: err.message, variant: "destructive" });
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("leads_portal_auth");
    sessionStorage.removeItem("crm_client_id");
    sessionStorage.removeItem("crm_company_name");
    sessionStorage.removeItem("crm_username");
    sessionStorage.removeItem("crm_role");
    sessionStorage.removeItem("crm_user_name");
    setIsAuthenticated(false);
    toast({ title: "Logged Out", description: "See you soon!" });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8"
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Leads Portal</h1>
            <p className="text-gray-500 mt-2">Dedicated Lead Management Access</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Username</label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-11 bg-gray-50 border-gray-200 focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="Enter username"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 bg-gray-50 border-gray-200 focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="Enter password"
              />
            </div>
            <Button type="submit" className="w-full h-11 bg-[#2e5a44] hover:bg-[#203f2f] text-white font-medium text-lg shadow-lg shadow-[#2e5a44]/20">
              Sign In
            </Button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-hidden">
      {/* Inline Sidebar for Leads Portal */}
      <motion.div
        className={cn(
          "fixed left-0 top-0 h-full bg-[#1e293b] text-white z-50 flex flex-col shadow-xl"
        )}
        animate={{ width: sidebarOpen ? 260 : 80 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-700/50">
          <motion.div
            className="flex items-center gap-2 overflow-hidden"
            animate={{ opacity: sidebarOpen ? 1 : 0 }}
          >
            <div className="w-8 h-8 bg-[#2e5a44] rounded-lg flex items-center justify-center shrink-0">
              <ClipboardList size={18} className="text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold whitespace-nowrap leading-tight">Leads Portal</span>
              {userName && (
                <span className="text-[11px] text-emerald-400 font-medium truncate max-w-[150px]">
                  {userName} ({userRole})
                </span>
              )}
            </div>
          </motion.div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:bg-gray-700 rounded-md transition-colors"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <div className="flex-1 py-4 overflow-y-auto space-y-1 px-2">
          {allMenuItems.filter(item => item.allowed.includes(userRole)).map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentSection(item.id as Section)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-lg transition-all duration-200 group relative",
                currentSection === item.id
                  ? "bg-[#2e5a44] text-white shadow-lg shadow-[#2e5a44]/20"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              )}
            >
              <item.icon size={22} strokeWidth={1.5} className="shrink-0" />
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="font-medium whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {!sidebarOpen && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-sm rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-gray-700/50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors group"
          >
            <LogOut size={22} strokeWidth={1.5} className="shrink-0" />
            <AnimatePresence>
              {sidebarOpen && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="font-medium whitespace-nowrap"
                >
                  Logout
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.div>

      {/* Main Content Area */}
      <motion.div
        layout
        className={cn(
          "flex-1 flex flex-col h-full bg-gray-50 overflow-hidden transition-all duration-300",
          sidebarOpen ? 'ml-[260px]' : 'ml-[80px]'
        )}
      >
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <AnimatePresence mode="wait">
            {currentSection === 'followup' && (
              <motion.div
                key="leads-management"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <LeadsManagement />
              </motion.div>
            )}

            {currentSection === 'chats' && (
              <motion.div
                key="whatsapp-chats"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="h-[calc(100vh-6rem)]" // Fill available height for chat layout
              >
                <WhatsAppChat />
              </motion.div>
            )}

            {currentSection === 'whatsapp-flow' && (
              <motion.div
                key="whatsapp-flow"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <WhatsAppFlowManager />
              </motion.div>
            )}

            {currentSection === 'team' && (
              <motion.div
                key="team-management"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <TeamManagement />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </motion.div>
    </div>
  );
}
