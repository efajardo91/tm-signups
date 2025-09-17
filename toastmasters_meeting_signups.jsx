import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Calendar as CalendarIcon, ClipboardList, Download, Plus, RotateCcw, Trash2, Users, UserPlus, CheckCheck, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

// =============================
// Toastmasters Meeting Signups — React App
// =============================

const DEFAULT_ROLES = [
  { key: "toastmaster", name: "Toastmaster of the Day", slots: 1 },
  { key: "tableTopics", name: "Table Topics Master", slots: 1 },
  { key: "generalEvaluator", name: "General Evaluator", slots: 1 },
  { key: "timer", name: "Timer", slots: 1 },
  { key: "ahCounter", name: "Ah-Counter", slots: 1 },
  { key: "grammarian", name: "Grammarian", slots: 1 },
  { key: "speaker", name: "Speaker", slots: 2 },
  { key: "evaluator", name: "Evaluator", slots: 2 },
  { key: "voteCounter", name: "Vote Counter", slots: 1 },
];

const STORAGE_KEY = "tm-signups-v1";

function useLocalState(key, initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // ignore write errors
    }
  }, [key, state]);
  return [state, setState];
}

export default function ToastmastersApp() {
  const [clubName, setClubName] = useLocalState("tm-club-name", "Verbal Ninjas Toastmasters");
  const [roster, setRoster] = useLocalState("tm-roster", ["Alex", "Bailey", "Chris", "Dana"]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const [meetingDate, setMeetingDate] = useLocalState("tm-meeting-date", todayStr);
  const [roles, setRoles] = useLocalState("tm-roles", DEFAULT_ROLES);
  const [meetings, setMeetings] = useLocalState(STORAGE_KEY, {});
  const [notes, setNotes] = useState("");

  const meeting = useMemo(
    () => meetings[meetingDate] || { signups: {}, notes: "" },
    [meetings, meetingDate]
  );

  useEffect(() => {
    setNotes(meeting.notes || "");
  }, [meetingDate, meeting.notes]);

  const saveMeeting = (next) => {
    setMeetings((m) => ({ ...m, [meetingDate]: { ...meeting, ...next } }));
  };

  const roleFilled = (roleKey) => {
    const list = meeting.signups[roleKey] || [];
    const role = roles.find((r) => r.key === roleKey);
    return list.length >= (role?.slots || 1);
  };

  const signUp = (roleKey, name) => {
    if (!name) return;
    const role = roles.find((r) => r.key === roleKey);
    const list = meeting.signups[roleKey] || [];
    if (list.find((s) => s.name === name)) return;
    if (list.length >= (role?.slots || 1)) return;
    const next = { ...meeting.signups, [roleKey]: [...list, { name, confirmed: false }] };
    saveMeeting({ signups: next });
  };

  const withdraw = (roleKey, name) => {
    const list = meeting.signups[roleKey] || [];
    const next = { ...meeting.signups, [roleKey]: list.filter((s) => s.name !== name) };
    saveMeeting({ signups: next });
  };

  const toggleConfirm = (roleKey, name) => {
    const list = meeting.signups[roleKey] || [];
    const next = list.map((s) => (s.name === name ? { ...s, confirmed: !s.confirmed } : s));
    saveMeeting({ signups: { ...meeting.signups, [roleKey]: next } });
  };

  const exportJSON = () => {
    const payload = { clubName, meetingDate, roles, meeting };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toastmasters-${meetingDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printAgenda = () => window.print();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <CardTitle className="text-2xl md:text-3xl">{clubName}</CardTitle>
                <CardDescription>Meeting role sign-ups & attendance</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Input value={clubName} onChange={(e) => setClubName(e.target.value)} placeholder="Club name" />
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2">
                  <CalendarIcon className="h-4 w-4" />
                  <input
                    id="date"
                    type="date"
                    className="bg-transparent outline-none"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardFooter className="flex flex-wrap gap-2">
              <Button onClick={exportJSON}><Download className="h-4 w-4 mr-2"/>Export</Button>
              <Button onClick={printAgenda}><Printer className="h-4 w-4 mr-2"/>Print</Button>
              <Button variant="outline" onClick={() => saveMeeting({ signups: {}, notes: "" })}><RotateCcw className="h-4 w-4 mr-2"/>Reset</Button>
            </CardFooter>
          </Card>
        </motion.div>

        {/* Roles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role) => {
            const assigned = meeting.signups[role.key] || [];
            return (
              <Card key={role.key}>
                <CardHeader>
                  <CardTitle>{role.name}</CardTitle>
                  <CardDescription>{assigned.length}/{role.slots} filled</CardDescription>
                </CardHeader>
                <CardContent>
                  {assigned.map((s) => (
                    <div key={s.name} className="flex justify-between">
                      <span>{s.name}</span>
                      <Button size="sm" variant="outline" onClick={() => withdraw(role.key, s.name)}>Withdraw</Button>
                    </div>
                  ))}
                  {assigned.length < role.slots && (
                    <Button size="sm" onClick={() => signUp(role.key, roster[0])}>Sign up (demo)</Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
