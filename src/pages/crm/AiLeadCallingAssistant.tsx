import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Bot, Phone, CheckCircle, Clock, Edit, X, 
  AlertCircle, Heart, Headphones, ChevronRight, Zap,
  MessageSquare, Send, HelpCircle, User, BarChart2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

interface Lead {
  id: string;
  client_name: string;
  contact: string;
  lead_type?: string | null;
  lead_existing_plan?: string | null;
  lead_status: string;
  remark?: string | null;
  follow_up_date?: string | null;
  assigned_to?: string;
  [key: string]: any;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  suggestions?: string[];
}

interface AiLeadCallingAssistantProps {
  leads: Lead[];
  onUpdateStatus: (leadId: string, status: string) => Promise<void>;
  onUpdateField: (leadId: string, field: string, value: any) => Promise<void>;
  onEditLead: (lead: Lead) => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function AiLeadCallingAssistant({
  leads,
  onUpdateStatus,
  onUpdateField,
  onEditLead,
  isOpen,
  onToggle,
  onClose
}: AiLeadCallingAssistantProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"reminders" | "chat">("reminders");
  const [filterMode, setFilterMode] = useState<"all" | "today" | "overdue">("all");

  const todayStr = new Date().toISOString().split("T")[0];

  // Filter pending reminders (not Deal Done and not Dead)
  const pendingLeads = leads.filter(
    l => l.follow_up_date && 
         l.follow_up_date <= todayStr && 
         l.lead_status !== "Deal Done" && 
         l.lead_status !== "Dead"
  );

  const overdueLeads = pendingLeads.filter(l => l.follow_up_date && l.follow_up_date < todayStr);
  const todayLeads = pendingLeads.filter(l => l.follow_up_date === todayStr);

  const displayLeads = filterMode === "all" 
    ? pendingLeads 
    : filterMode === "overdue" 
      ? overdueLeads 
      : todayLeads;

  const pendingCount = pendingLeads.length;

  // AI Advice Generator based on lead attributes
  const getAiTip = (lead: Lead) => {
    if (lead.lead_status === "Follow Up") {
      return `💡 Tip: Acknowledge their interest in ${lead.lead_type || "our programs"} and ask if they have any lingering questions!`;
    }
    if (lead.lead_existing_plan) {
      return `💡 Tip: Refer to their experience with "${lead.lead_existing_plan}" to suggest a seamless membership upgrade!`;
    }
    return `💡 Tip: Keep the tone warm, empathetic, and focus on health & wellness benefits!`;
  };

  // Chat Q&A State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      sender: "ai",
      text: "Hello! 🤖✨ I'm your **Sneha Yoga AI Sales Coach**! Ask me anything about your live lead queue, yoga sales scripts, or objection handling strategies!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestions: [
        "🔥 Who should I call first today?",
        "📞 Give me a pitch script for SY 365",
        "📊 Summarize my live CRM lead stats",
        "💡 How to handle 'I am too busy' objection?"
      ]
    }
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === "chat" && chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab]);

  const handleSendMessage = (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInputQuery("");

    // Generate intelligent AI response based on live CRM leads
    setTimeout(() => {
      const lower = textToSend.toLowerCase();
      let aiResponseText = "";
      let nextSuggestions: string[] | undefined = undefined;

      if (lower.includes("first") || lower.includes("priority") || lower.includes("who to call")) {
        const topLead = overdueLeads[0] || todayLeads[0] || pendingLeads[0];
        if (topLead) {
          aiResponseText = `🚀 **Your #1 Priority Call:**\n\n**Client:** ${topLead.client_name}\n**Contact:** ${topLead.contact}\n**Plan Interest:** ${topLead.lead_type || "General"}\n**Status:** ${topLead.lead_status}\n**Remark:** "${topLead.remark || 'No remark'}"\n\n💡 **Action:** Dial ${topLead.contact} right away or switch to your Reminders tab to click 'Call Now'!`;
        } else {
          aiResponseText = `🎉 You have **0 pending calls** remaining! You can spend this time reviewing your 'Deal Done' clients for referrals or reaching out to older follow-ups.`;
        }
        nextSuggestions = ["📞 Give me a pitch script for SY 365", "📊 Summarize my live CRM lead stats"];
      } else if (lower.includes("script") || lower.includes("pitch") || lower.includes("say") || lower.includes("sy 365") || lower.includes("faceyoga") || lower.includes("365")) {
        if (lower.includes("face")) {
          aiResponseText = `✨ **FACEYOGA Pitch Script:**\n\n*"Hi [Client Name]! This is [Your Name] from Sneha Yoga. Notice you were looking into our natural FaceYoga mastery techniques! Our upcoming batch focuses on glowing facial health, anti-aging, and stress relief in just 15 mins a day. Do you have a quick moment to see which slot works best for you?"*`;
        } else {
          aiResponseText = `🔥 **SNEHYOGA 365 Winning Script:**\n\n*"Namaste [Client Name]! This is [Your Name] from Sneha Yoga! We saw your interest in SnehaYoga 365 – our comprehensive daily wellness and yoga transformation program. Our members see incredible boosts in daily energy and flexibility. Would morning or evening live sessions suit your schedule better?"*`;
        }
        nextSuggestions = ["💡 How to handle 'I am too busy' objection?", "💡 How to handle 'It is too expensive'?"];
      } else if (lower.includes("stat") || lower.includes("count") || lower.includes("summar") || lower.includes("many") || lower.includes("total")) {
        const total = leads.length;
        const dealDone = leads.filter(l => l.lead_status === "Deal Done").length;
        const followUp = leads.filter(l => l.lead_status === "Follow Up").length;
        const dead = leads.filter(l => l.lead_status === "Dead").length;
        aiResponseText = `📊 **Live CRM Data Summary:**\n\n• **Total CRM Leads:** ${total}\n• **✅ Deal Done (Converted):** ${dealDone}\n• **🕒 In Follow Up:** ${followUp}\n• **🎧 Pending Today/Overdue:** ${pendingLeads.length}\n• **❌ Dead / Inactive:** ${dead}\n\n*Your conversion rate is currently around ${total > 0 ? Math.round((dealDone / total) * 100) : 0}%! Keep going!*`;
        nextSuggestions = ["🔥 Who should I call first today?", "💡 Give me tips to convert follow-ups"];
      } else if (lower.includes("objection") || lower.includes("busy") || lower.includes("time") || lower.includes("expensive") || lower.includes("price") || lower.includes("cost")) {
        if (lower.includes("expensive") || lower.includes("price") || lower.includes("cost")) {
          aiResponseText = `💡 **Handling Price / Cost Objections:**\n\n1. **Value Re-framing:** *"I completely understand budgeting is important. But when you break down SnehaYoga 365, it's less than a cup of coffee per day for a complete health, mental peace, and physical fitness transformation!"*\n2. **Offer Options:** Mention flexible EMI or trial periods if available!`;
        } else {
          aiResponseText = `🕒 **Handling 'Too Busy / No Time' Objection:**\n\n1. **Micro-commitments:** *"That is exactly why you need yoga! Even just 20 minutes of our calming breathing exercises will actually give you MORE focus and save you hours of fatigue during your workday."*\n2. **Recording Flexibility:** Remind them that live batch recordings are accessible anytime!`;
        }
        nextSuggestions = ["📞 Give me a pitch script for SY 365", "🔥 Who should I call first today?"];
      } else {
        aiResponseText = `🤖 I analyzed your question against your **${leads.length} live CRM leads**! Here is my sales advice:\n\nTo maximize conversions today, focus first on your **${overdueLeads.length} overdue follow-ups**, then move to today's scheduled calls. Always highlight the personalized health benefits of **${leads[0]?.lead_type || 'Sneha Yoga'}** when speaking with clients!\n\nHow else can I assist your sales calls today?`;
        nextSuggestions = ["🔥 Who should I call first today?", "📞 Give me a pitch script for SY 365", "📊 Summarize my live CRM lead stats"];
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: aiResponseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: nextSuggestions
      };

      setMessages(prev => [...prev, aiMsg]);
    }, 450);
  };

  // Helper to format bold markdown in AI text
  const renderFormattedText = (text: string) => {
    return text.split('\n').map((line, idx) => (
      <p key={idx} className={`${line.trim().startsWith('•') || line.trim().startsWith('1.') || line.trim().startsWith('2.') ? 'ml-2' : ''} ${line === '' ? 'h-2' : ''}`}>
        {line.split(/(\*\*.*?\*\*)/g).map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="font-extrabold text-indigo-950">{part.slice(2, -2)}</strong>;
          }
          return part;
        })}
      </p>
    ));
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Notification Popup Card */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 24, originX: 1, originY: 1 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 24 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            className="mb-4 w-[350px] sm:w-[420px] bg-white rounded-3xl shadow-2xl border border-indigo-100 overflow-hidden z-50 flex flex-col h-[560px] sm:h-[600px] ring-1 ring-black/5"
          >
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-3.5 text-white flex items-center justify-between relative overflow-hidden shrink-0">
              <div className="flex items-center gap-2.5 z-10">
                <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 text-2xl shadow-inner relative group">
                  <span className="transform group-hover:scale-110 transition-transform">
                    {activeTab === "chat" ? "💬" : pendingCount === 0 ? "😍" : overdueLeads.length > 0 ? "🤖" : "🎧"}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300 absolute -top-1 -right-1 animate-spin" style={{ animationDuration: '4s' }} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-1.5 tracking-tight">
                    AI Lead Assistant <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Active</span>
                  </h3>
                  <p className="text-[11px] text-indigo-100 font-medium opacity-90">Smart Reminders & Q&A Coach</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition-colors z-10"
                title="Close Assistant"
              >
                <X className="w-5 h-5" />
              </button>
              {/* Background decorative glows */}
              <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-pink-500/30 rounded-full blur-xl pointer-events-none"></div>
              <div className="absolute left-1/3 -top-6 w-24 h-24 bg-indigo-400/20 rounded-full blur-lg pointer-events-none"></div>
            </div>

            {/* Navigation Tabs (Reminders vs Ask AI Q&A) */}
            <div className="flex border-b border-indigo-100 bg-indigo-50/40 shrink-0">
              <button
                onClick={() => setActiveTab("reminders")}
                className={`flex-1 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 border-b-2 transition-all ${activeTab === "reminders" ? "border-pink-600 text-indigo-900 bg-white shadow-sm" : "border-transparent text-gray-600 hover:text-gray-900"}`}
              >
                <Headphones className="w-3.5 h-3.5 text-indigo-600" />
                Calling Queue ({pendingCount})
              </button>
              <button
                onClick={() => setActiveTab("chat")}
                className={`flex-1 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 border-b-2 transition-all ${activeTab === "chat" ? "border-pink-600 text-indigo-900 bg-white shadow-sm" : "border-transparent text-gray-600 hover:text-gray-900"}`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-pink-600" />
                Ask AI Coach ✨
              </button>
            </div>

            {/* TAB 1: CALLING REMINDERS QUEUE */}
            {activeTab === "reminders" && (
              <div className="flex-1 flex flex-col min-h-0">
                {/* AI Speech Bubble Message */}
                <div className="bg-gradient-to-b from-indigo-50/90 to-purple-50/50 p-3.5 border-b border-indigo-100/80 flex items-start gap-3 relative shrink-0">
                  <div className="text-2xl pt-0.5 select-none animate-bounce">
                    {pendingCount === 0 ? "🎉" : "⚡"}
                  </div>
                  <div className="flex-1 text-xs sm:text-sm text-gray-800">
                    {pendingCount > 0 ? (
                      <div>
                        <p className="font-black text-indigo-950 leading-snug">
                          Hey there! 👋 You have <span className="text-pink-600 underline decoration-pink-400 decoration-2 font-black">{pendingCount} call{pendingCount === 1 ? '' : 's'}</span> remaining today!
                        </p>
                        <p className="text-[11px] text-gray-600 mt-0.5 font-medium flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-500 fill-amber-500 inline" /> Let's connect and close those deals!
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-black text-emerald-900 leading-snug">
                          Woohoo! 🎉 You're all caught up!
                        </p>
                        <p className="text-[11px] text-gray-600 mt-0.5 font-medium flex items-center gap-1">
                          <Heart className="w-3 h-3 text-red-500 fill-red-500 inline" /> 0 pending follow-up calls scheduled for today. Great job!
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sub-navigation Filters */}
                {pendingCount > 0 && (
                  <div className="flex items-center gap-1.5 p-2 bg-gray-100/80 border-b border-gray-200/60 px-3 text-xs font-bold shrink-0">
                    <button
                      onClick={() => setFilterMode("all")}
                      className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${filterMode === "all" ? "bg-white text-indigo-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
                    >
                      All ({pendingCount})
                    </button>
                    <button
                      onClick={() => setFilterMode("today")}
                      className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${filterMode === "today" ? "bg-white text-emerald-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
                    >
                      Today ({todayLeads.length})
                    </button>
                    <button
                      onClick={() => setFilterMode("overdue")}
                      className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${filterMode === "overdue" ? "bg-white text-red-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
                    >
                      Overdue ({overdueLeads.length})
                    </button>
                  </div>
                )}

                {/* Reminders Scrollable List */}
                <div className="overflow-y-auto p-3 space-y-3 flex-1 bg-gray-50/60 min-h-0">
                  {displayLeads.length > 0 ? (
                    displayLeads.map(lead => {
                      const isOverdue = lead.follow_up_date && lead.follow_up_date < todayStr;
                      const aiTip = getAiTip(lead);

                      return (
                        <motion.div
                          key={lead.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="bg-white p-3 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-all space-y-2 relative group"
                        >
                          {/* Top Row: Name, Contact & Status Badge */}
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-extrabold text-gray-900 text-sm truncate">
                                  {lead.client_name}
                                </h4>
                                {isOverdue ? (
                                  <span className="bg-red-100 text-red-700 text-[10px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5 animate-pulse">
                                    <AlertCircle className="w-2.5 h-2.5" /> Overdue
                                  </span>
                                ) : (
                                  <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                                    <Clock className="w-2.5 h-2.5" /> Today
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-indigo-600 mt-0.5 flex items-center gap-1">
                                <Phone className="w-3 h-3 inline" /> {lead.contact}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100 shrink-0">
                              {lead.lead_type || "General"}
                            </span>
                          </div>

                          {/* Remark box */}
                          {lead.remark && (
                            <p className="text-xs text-gray-600 bg-amber-50/80 border border-amber-200/60 p-1.5 rounded-xl italic line-clamp-2">
                              "{lead.remark}"
                            </p>
                          )}

                          {/* AI Coaching Tip Box */}
                          <div className="bg-indigo-50/50 border border-indigo-100/60 p-2 rounded-xl text-[11px] text-indigo-900 font-medium leading-relaxed">
                            {aiTip}
                          </div>

                          {/* Quick Action Bar */}
                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-gray-100 flex-wrap">
                            <a
                              href={`tel:${lead.contact}`}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black shadow-sm transition-transform active:scale-95 flex-1 sm:flex-initial"
                            >
                              <Phone className="w-3 h-3 fill-white" /> Call Now
                            </a>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={async () => {
                                  await onUpdateStatus(lead.id, "Deal Done");
                                  toast({ 
                                    title: "Awesome! 🎉 Deal Closed!", 
                                    description: `Marked ${lead.client_name} as Deal Done!` 
                                  });
                                }}
                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1"
                                title="Mark Deal Done"
                              >
                                ✅ <span className="hidden sm:inline">Done</span>
                              </button>
                              <button
                                onClick={async () => {
                                  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
                                  await onUpdateField(lead.id, "follow_up_date", tomorrow);
                                  toast({ 
                                    title: "Snoozed 🕒", 
                                    description: `Rescheduled ${lead.client_name} call to tomorrow.` 
                                  });
                                }}
                                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
                                title="Snooze to Tomorrow"
                              >
                                🕒 <span className="hidden sm:inline">+1 Day</span>
                              </button>
                              <button
                                onClick={() => {
                                  onClose();
                                  onEditLead(lead);
                                }}
                                className="p-1 text-gray-400 hover:text-blue-600 rounded-xl hover:bg-blue-50 transition-colors"
                                title="Edit Lead Details"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="text-center py-10 px-4 bg-white/50 rounded-2xl border border-dashed border-gray-200 my-auto">
                      <div className="w-14 h-14 bg-gradient-to-tr from-emerald-100 to-teal-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl shadow-inner">
                        ⭐
                      </div>
                      <p className="text-sm font-extrabold text-gray-900">No calls in this view!</p>
                      <p className="text-xs text-gray-500 mt-1 max-w-[220px] mx-auto">
                        You've cleared all reminders for this category. Keep up the momentum!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: ASK AI COACH (INTERACTIVE Q&A) */}
            {activeTab === "chat" && (
              <div className="flex-1 flex flex-col min-h-0 bg-gray-50/50">
                {/* Chat Messages List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
                  {messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                    >
                      <div className="flex items-start gap-2 max-w-[90%]">
                        {msg.sender === "ai" && (
                          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-600 to-pink-600 text-white flex items-center justify-center text-xs shrink-0 shadow-sm mt-0.5">
                            🤖
                          </div>
                        )}
                        <div
                          className={`p-3 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                            msg.sender === "user"
                              ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-tr-none font-medium"
                              : "bg-white text-gray-800 border border-gray-200/80 rounded-tl-none space-y-1"
                          }`}
                        >
                          {msg.sender === "ai" ? renderFormattedText(msg.text) : msg.text}
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 mt-1 px-1">
                        {msg.timestamp}
                      </span>

                      {/* Render prompt chips if AI suggested next questions */}
                      {msg.suggestions && msg.suggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2 ml-9">
                          {msg.suggestions.map((sug, i) => (
                            <button
                              key={i}
                              onClick={() => handleSendMessage(sug)}
                              className="text-[11px] font-bold bg-indigo-50/80 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 px-2.5 py-1 rounded-full transition-all text-left flex items-center gap-1 active:scale-95 shadow-2xs"
                            >
                              <Sparkles className="w-3 h-3 text-pink-500 shrink-0" />
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={chatBottomRef} />
                </div>

                {/* Input Bar */}
                <div className="p-3 bg-white border-t border-gray-200/80 shrink-0">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex items-center gap-2"
                  >
                    <Input
                      placeholder="Ask AI about leads, scripts, objections..."
                      value={inputQuery}
                      onChange={(e) => setInputQuery(e.target.value)}
                      className="text-xs sm:text-sm bg-gray-50 border-gray-200 focus-visible:ring-indigo-500 h-9 rounded-xl"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!inputQuery.trim()}
                      className="bg-gradient-to-r from-indigo-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white rounded-xl h-9 px-3 shrink-0 shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </Button>
                  </form>
                  <div className="flex items-center justify-between mt-1.5 px-1 text-[10px] text-gray-400">
                    <span>💡 Analyzes your {leads.length} live leads & scripts</span>
                    <span className="font-bold text-indigo-500">Sneha Yoga AI ✨</span>
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="py-2 px-4 bg-white border-t border-gray-100 flex justify-between items-center text-[11px] text-gray-500 shrink-0">
              <span className="flex items-center gap-1.5 font-bold text-gray-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                🤖 Sneha Yoga AI Coach
              </span>
              <button
                onClick={onClose}
                className="text-indigo-600 font-extrabold hover:underline"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The Floating Robot Button Widget */}
      <button
        onClick={onToggle}
        className="relative group flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white shadow-xl hover:shadow-2xl hover:scale-110 transition-all duration-300 focus:outline-none border-2 border-white/90"
        title="AI Lead Calling Assistant"
      >
        {/* Cute Robot Emoji Avatar */}
        <span className="text-2xl transform group-hover:rotate-12 transition-transform duration-300 select-none">
          🤖
        </span>
        
        {/* Animated Sparkle icon badge */}
        <Sparkles className="w-4 h-4 text-yellow-300 absolute top-1 left-1 animate-pulse" />

        {/* Pending Count Badge */}
        {pendingCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs font-black min-w-[24px] h-6 px-1 rounded-full flex items-center justify-center border-2 border-white shadow-md animate-bounce">
            {pendingCount}
          </span>
        )}

        {/* Outer Glow Pulse Animation */}
        <span className="absolute inset-0 rounded-full bg-pink-500/40 animate-ping -z-10 pointer-events-none"></span>
      </button>
    </div>
  );
}
