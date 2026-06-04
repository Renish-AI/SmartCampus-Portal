import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, CheckCircle2, Trash2, Clock, Terminal, Activity, Copy, Check, 
  Search, BookOpen, ChevronRight, Heart, User, GraduationCap, AlertCircle, 
  Send, LogOut, Bell, Calendar, UserCheck, ShieldAlert, RefreshCw, LayoutDashboard, BookmarkCheck, Loader2
} from "lucide-react";
import { auth, db } from "./firebase";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { ref, set, get } from "firebase/database";

// Robust TypeScript Interfaces
interface UserProfile {
  userId: string;
  username: string;
  fullName: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  department: string;
  semester: string;
  studentId: string;
}

interface ClassSlot {
  day: string;
  start: string;
  end: string;
  subject: string;
  lecturer: string;
  room: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  timestamp: string;
}

interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  copies: number;
  available: number;
  link: string;
}

interface StudentSubmission {
  timestamp: string;
  note: string;
  fileName?: string;
  studentName: string;
  studentEmail: string;
  studentId: string;
  grade?: string;
  comment?: string;
}

interface Assignment {
  id: string;
  title: string;
  subject: string;
  description: string;
  due: string;
  marks: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  submissions: Record<string, any>; // userId -> StudentSubmission
}

interface Complaint {
  id: string;
  studentId: string;
  studentName: string;
  category: string;
  description: string;
  status: "PENDING" | "REVIEWING" | "RESOLVED";
  remark: string;
  timestamp: string;
}

interface Reminder {
  id: string;
  title: string;
  category: string;
  datetime: string;
  note: string;
  fired: boolean;
}

interface ChatMessage {
  role: "user" | "model";
  text: string;
  time: string;
}

export default function App() {
  // Session & Authentication
  const [session, setSession] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Register Fields
  const [regFullName, setRegFullName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDept, setRegDept] = useState("Computer Science");
  const [regSem, setRegSem] = useState("4");
  const [regPass, setRegPass] = useState("");

  // Firebase Auth State Listener — auto-restores session on refresh
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profileDoc = await get(ref(db, `users/${firebaseUser.uid}`));
          if (profileDoc.exists()) {
            setSession(profileDoc.val() as UserProfile);
          } else {
            // Profile not found in Realtime Database — fallback
            setSession({
              userId: firebaseUser.uid,
              username: firebaseUser.email?.split("@")[0] || "user",
              fullName: firebaseUser.displayName || "User",
              email: firebaseUser.email || "",
              role: "STUDENT",
              department: "Unknown",
              semester: "1",
              studentId: `STU-${firebaseUser.uid.slice(0, 6).toUpperCase()}`
            });
          }
        } catch (error) {
          console.error("Error fetching user profile from Firestore:", error);
          setSession(null);
        }
      } else {
        setSession(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Global State (Recreates Java Database Storage in React LocalState + LocalStorage)
  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem("sc_users");
    return saved ? JSON.parse(saved) : [
      { userId: "USR-001", username: "admin", fullName: "Campus Admin", email: "admin@campus.edu", role: "ADMIN", department: "IT Support", semester: "N/A", studentId: "ADM-999" },
      { userId: "USR-002", username: "student", fullName: "Renish Patel", email: "renish@campus.edu", role: "STUDENT", department: "Computer Science", semester: "4", studentId: "STU-2024-001" }
    ];
  });

  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem("sc_books");
    return saved ? JSON.parse(saved) : [
      { id: "BK001", title: "Introduction to Java OOP", author: "James Gosling", isbn: "978-0134685", category: "Programming", copies: 5, available: 4, link: "https://www.oracle.com/java/" },
      { id: "BK002", title: "Clean Code Handbook", author: "Robert C. Martin", isbn: "978-0132350", category: "Software Engineering", copies: 3, available: 3, link: "https://www.amazon.com/Clean-Code" },
      { id: "BK003", title: "Data Structures & Algorithms", author: "Thomas Cormen", isbn: "978-026203", category: "Computer Science", copies: 4, available: 2, link: "https://mitpress.mit.edu" }
    ];
  });

  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem("sc_announcements");
    return saved ? JSON.parse(saved) : [
      { id: "ANN-001", title: "Mid-Semester Examinations March 20", content: "Mid-Semester computer science assessments begin soon. Please double-check schedules and arrive 15 minutes early.", author: "Academic Office", priority: "HIGH", timestamp: "2026-05-30" },
      { id: "ANN-002", title: "Library Extended Curfew hours", content: "The student library is open till 10 PM. Make sure to retain silent code guidelines within study zones.", author: "Library Dept", priority: "MEDIUM", timestamp: "2026-05-31" }
    ];
  });

  const [assignments, setAssignments] = useState<Assignment[]>(() => {
    const saved = localStorage.getItem("sc_assignments");
    return saved ? JSON.parse(saved) : [
      { id: "ASG-001", title: "Vite React App Builder", subject: "OOP with Java", description: "Design a complete interface model leveraging dynamic variables and clean structures.", due: "2026-06-10", marks: "100", priority: "HIGH", submissions: {} },
      { id: "ASG-002", title: "Database ER Schema Diagrams", subject: "Database Systems", description: "Map out fully normalized hospital database relations to 3rd normal form.", due: "2026-06-12", marks: "50", priority: "MEDIUM", submissions: {} }
    ];
  });

  const [complaints, setComplaints] = useState<Complaint[]>(() => {
    const saved = localStorage.getItem("sc_complaints");
    return saved ? JSON.parse(saved) : [
      { id: "CMP-001", studentId: "USR-002", studentName: "Renish Patel", category: "IT Support", description: "WiFi connection limit is too low on Android devices in Block B.", status: "PENDING", remark: "", timestamp: "2026-06-01" }
    ];
  });

  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem("sc_reminders");
    return saved ? JSON.parse(saved) : [];
  });

  // Save changes automatically
  useEffect(() => { localStorage.setItem("sc_users", JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem("sc_books", JSON.stringify(books)); }, [books]);
  useEffect(() => { localStorage.setItem("sc_announcements", JSON.stringify(announcements)); }, [announcements]);
  useEffect(() => { localStorage.setItem("sc_assignments", JSON.stringify(assignments)); }, [assignments]);
  useEffect(() => { localStorage.setItem("sc_complaints", JSON.stringify(complaints)); }, [complaints]);
  useEffect(() => { localStorage.setItem("sc_reminders", JSON.stringify(reminders)); }, [reminders]);

  // Timetable Stateful DB (Supports edit, add and save)
  const [timetable, setTimetable] = useState<ClassSlot[]>(() => {
    const saved = localStorage.getItem("sc_timetable");
    return saved ? JSON.parse(saved) : [
      { day: "Monday", start: "09:00", end: "10:30", subject: "OOP with Java", lecturer: "Dr. Patel", room: "Room 204" },
      { day: "Monday", start: "11:00", end: "12:30", subject: "Data Structures", lecturer: "Dr. Smith", room: "Lab 3" },
      { day: "Tuesday", start: "09:00", end: "10:30", subject: "Database Systems", lecturer: "Dr. Lee", room: "Room 101" },
      { day: "Wednesday", start: "14:00", end: "17:00", subject: "Software Engineering Lab", lecturer: "Dr. Johnson", room: "Lab 1" },
      { day: "Thursday", start: "11:00", end: "12:30", subject: "Computer Network Protocols", lecturer: "Dr. Kim", room: "Room 305" },
      { day: "Friday", start: "09:00", end: "10:30", subject: "Algorithms Design", lecturer: "Dr. Johnson", room: "Lab 3" }
    ];
  });

  useEffect(() => {
    localStorage.setItem("sc_timetable", JSON.stringify(timetable));
  }, [timetable]);

  // UI state
  const [activeTab, setActiveTab] = useState<string>("dashboard");

  // Timetable Add Slot Fields
  const [newSlotStart, setNewSlotStart] = useState("09:00");
  const [newSlotEnd, setNewSlotEnd] = useState("10:30");
  const [newSlotSubject, setNewSlotSubject] = useState("");
  const [newSlotLecturer, setNewSlotLecturer] = useState("");
  const [newSlotRoom, setNewSlotRoom] = useState("");
  const [editingSlotIdx, setEditingSlotIdx] = useState<number | null>(null);

  // Stateful tracking of student assignment uploads and textnotes
  const [submissionNotes, setSubmissionNotes] = useState<Record<string, string>>({});
  const [submissionFiles, setSubmissionFiles] = useState<Record<string, string>>({});

  // Administrative grading input trackers (keyed by "asgId_studentId")
  const [adminGrades, setAdminGrades] = useState<Record<string, string>>({});
  const [adminFeedback, setAdminFeedback] = useState<Record<string, string>>({});

  // Render-time safe details parser
  const getSubmissionDetails = (sub: any) => {
    if (!sub) return null;
    if (typeof sub === 'string') {
      return {
        timestamp: sub,
        note: "Submitted via default checklist confirmation.",
        fileName: "solution_code.java",
        studentName: "Verified Active Student",
        studentEmail: "student@campus.edu",
        studentId: "STU-2024-001"
      };
    }
    return sub;
  };
  const [toasts, setToasts] = useState<{ id: string; msg: string; type: "success" | "info" | "error" }[]>([]);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  // Dynamic values
  const [bookSearch, setBookSearch] = useState("");
  const [bookCatFilter, setBookCatFilter] = useState("all");
  const [timetableDay, setTimetableDay] = useState("Monday");

  // Chat state
  const [chatLog, setChatLog] = useState<ChatMessage[]>([
    { role: "model", text: "👋 Hello! I'm CampusBot, your Smart Campus AI Assistant. Ask me anything about WiFi, library schedules, course credits, or complaints!", time: "09:00" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Administrative Forms
  const [newAnnTitle, setNewAnnTitle] = useState("");
  const [newAnnContent, setNewAnnContent] = useState("");
  const [newAnnPriority, setNewAnnPriority] = useState<"HIGH" | "MEDIUM" | "LOW">("MEDIUM");

  const [newAsgTitle, setNewAsgTitle] = useState("");
  const [newAsgSub, setNewAsgSub] = useState("OOP with Java");
  const [newAsgDue, setNewAsgDue] = useState("");
  const [newAsgMarks, setNewAsgMarks] = useState("100");
  const [newAsgPriority, setNewAsgPriority] = useState<"HIGH" | "MEDIUM" | "LOW">("MEDIUM");
  const [newAsgDesc, setNewAsgDesc] = useState("");

  const [newCompCat, setNewCompCat] = useState("Infrastructure");
  const [newCompDesc, setNewCompDesc] = useState("");

  const [newRemTitle, setNewRemTitle] = useState("");
  const [newRemCat, setNewRemCat] = useState("Exam");
  const [newRemTime, setNewRemTime] = useState("");
  const [newRemNote, setNewRemNote] = useState("");

  const [adminCopiedLog, setAdminCopiedLog] = useState<string | null>(null);

  // Global Time Sync Event
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog, chatLoading]);

  const addToast = (msg: string, type: "success" | "info" | "error" = "success") => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  // Auth Operations — Firebase
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPass) {
      setAuthError("Please fill in all security fields.");
      return;
    }
    setAuthSubmitting(true);
    setAuthError("");
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPass);
      // onAuthStateChanged will auto-set the session
      setLoginPass("");
      addToast("Successfully logged in!", "success");
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/user-not-found" || code === "auth/invalid-credential") {
        setAuthError("Invalid email or password. Please try again or register a new account.");
      } else if (code === "auth/wrong-password") {
        setAuthError("Incorrect password. Please try again.");
      } else if (code === "auth/too-many-requests") {
        setAuthError("Too many failed attempts. Please wait and try again later.");
      } else {
        setAuthError(err?.message || "Login failed. Please try again.");
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName || !regUsername || !regEmail || !regPass) {
      setAuthError("All registration criteria are mandatory.");
      return;
    }
    if (regPass.length < 6) {
      setAuthError("Password must be at least 6 characters long.");
      return;
    }
    setAuthSubmitting(true);
    setAuthError("");
    try {
      // 1. Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail, regPass);
      const firebaseUser = userCredential.user;

      // 2. Build user profile
      const newUser: UserProfile = {
        userId: firebaseUser.uid,
        username: regUsername.toLowerCase(),
        fullName: regFullName,
        email: regEmail,
        role: regEmail.toLowerCase().includes("admin") ? "ADMIN" : "STUDENT",
        department: regDept,
        semester: regSem,
        studentId: regEmail.toLowerCase().includes("admin") ? "ADM-2026-999" : `STU-2026-${Math.floor(100 + Math.random() * 900)}`
      };

      // 3. Store profile in Realtime Database
      await set(ref(db, `users/${firebaseUser.uid}`), newUser);

      // 4. Also add to local users list
      setUsers(prev => [...prev, newUser]);

      // 5. Reset form fields
      setRegFullName("");
      setRegUsername("");
      setRegEmail("");
      setRegPass("");
      setAuthError("");

      // onAuthStateChanged will auto-set the session
      addToast("Registered successfully! You are now logged in.", "success");
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/email-already-in-use") {
        setAuthError("This email is already registered. Please login instead.");
      } else if (code === "auth/weak-password") {
        setAuthError("Password is too weak. Use at least 6 characters.");
      } else if (code === "auth/invalid-email") {
        setAuthError("Please enter a valid email address.");
      } else {
        setAuthError(err?.message || "Registration failed. Please try again.");
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      // onAuthStateChanged will auto-clear the session
      setActiveTab("dashboard");
      addToast("Logged out of SmartCampus Portal.", "info");
    } catch {
      addToast("Error signing out. Please try again.", "error");
    }
  };

  // Student Borrow/Return operations
  const toggleBorrowBook = (bookId: string) => {
    if (!session) return;
    setBooks(prev => prev.map(b => {
      if (b.id === bookId) {
        const isBorrowed = b.available < b.copies;
        // Simple mock rule: Click "Rent" or "Return"
        const nextAvail = isBorrowed ? b.available + 1 : b.available - 1;
        addToast(isBorrowed ? `Returned "${b.title}"` : `Successfully checked out "${b.title}"`, "success");
        return { ...b, available: Math.max(0, Math.min(b.copies, nextAvail)) };
      }
      return b;
    }));
  };

  // Add Alert / Reminder from generic page context
  const setQuickReminder = (title: string, category: string, datetm: string) => {
    const id = `REM-${Date.now().toString().slice(-4)}`;
    const newRem: Reminder = { id, title, category, datetime: datetm, note: "Auto-generated deadline reminder", fired: false };
    setReminders(prev => [newRem, ...prev]);
    addToast(`Set reminder alert for "${title}"`, "success");
  };

  // Save Admin Complaint Response
  const updateComplaintStatus = (compId: string, status: Complaint["status"], remark: string) => {
    setComplaints(prev => prev.map(c => c.id === compId ? { ...c, status, remark } : c));
    addToast(`Complaint ticket #${compId} updated to ${status}`, "info");
  };

  // Delete generic items
  const removeComplaint = (compId: string) => {
    setComplaints(prev => prev.filter(c => c.id !== compId));
    addToast("Complaint removed.", "success");
  };

  // Post new Announcement
  const makeAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle || !newAnnContent) return alert("Please fill announcement title and body.");
    const ann: Announcement = {
      id: `ANN-${Date.now().toString().slice(-4)}`,
      title: newAnnTitle,
      content: newAnnContent,
      author: session?.fullName || "Professor",
      priority: newAnnPriority,
      timestamp: new Date().toISOString().slice(0, 10)
    };
    setAnnouncements(prev => [ann, ...prev]);
    setNewAnnTitle("");
    setNewAnnContent("");
    addToast(`Published announcement: ${newAnnTitle.substring(0, 20)}...`, "success");
  };

  // Student Rich Homework Submissions
  const submitAssignmentRich = (asgId: string) => {
    if (!session) return;
    const noteText = submissionNotes[asgId]?.trim() || "";
    if (!noteText) {
      addToast("Please write your homework solution notes/contents before submitting.", "error");
      return;
    }
    const uploadedFile = submissionFiles[asgId] || "solution_code.java";

    setAssignments(prev => prev.map(a => {
      if (a.id === asgId) {
        const nextSubs = { ...a.submissions };
        nextSubs[session.userId] = {
          timestamp: new Date().toLocaleString(),
          note: noteText,
          fileName: uploadedFile,
          studentName: session.fullName,
          studentEmail: session.email,
          studentId: session.studentId
        };
        return { ...a, submissions: nextSubs };
      }
      return a;
    }));

    // Reset local inputs
    setSubmissionNotes(prev => {
      const copy = { ...prev };
      delete copy[asgId];
      return copy;
    });
    setSubmissionFiles(prev => {
      const copy = { ...prev };
      delete copy[asgId];
      return copy;
    });

    addToast("Assignment submitted successfully to faculty dashboard!", "success");
  };

  // Admin submits a grade and comment for a student's submission
  const submitGradeForStudent = (asgId: string, studentId: string) => {
    const key = `${asgId}_${studentId}`;
    const gradeVal = adminGrades[key]?.trim();
    const commentVal = adminFeedback[key]?.trim() || "Good work.";

    if (!gradeVal) {
      addToast("Please provide a numerical grade calculation.", "error");
      return;
    }

    setAssignments(prev => prev.map(a => {
      if (a.id === asgId) {
        const nextSubs = { ...a.submissions };
        if (nextSubs[studentId]) {
          const currentSub = getSubmissionDetails(nextSubs[studentId]);

          nextSubs[studentId] = {
            ...currentSub,
            grade: gradeVal,
            comment: commentVal
          };
        }
        return { ...a, submissions: nextSubs };
      }
      return a;
    }));

    addToast("Feedback and grades recorded securely.", "success");
  };

  // Timetable Operations
  const handleAddTimetableSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlotSubject || !newSlotLecturer || !newSlotRoom) {
      addToast("Please fill in the subject, lecturer and room values.", "error");
      return;
    }
    const newSlot: ClassSlot = {
      day: timetableDay,
      start: newSlotStart,
      end: newSlotEnd,
      subject: newSlotSubject,
      lecturer: newSlotLecturer,
      room: newSlotRoom
    };
    
    if (editingSlotIdx !== null) {
      // Modify original item
      setTimetable(prev => prev.map((s, idx) => idx === editingSlotIdx ? newSlot : s));
      setEditingSlotIdx(null);
      addToast(`Updated timetable entry for ${newSlotSubject}!`, "success");
    } else {
      // Create new
      setTimetable(prev => [...prev, newSlot]);
      addToast(`Added slot for ${newSlotSubject} to ${timetableDay}'s timetable!`, "success");
    }

    setNewSlotSubject("");
    setNewSlotLecturer("");
    setNewSlotRoom("");
  };

  const handleDeleteTimetableSlot = (day: string, start: string, subject: string) => {
    setTimetable(prev => prev.filter(s => !(s.day === day && s.start === start && s.subject === subject)));
    addToast("Class slot removed from the academic schedule.", "info");
  };

  // Post dynamic assignment
  const publishAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsgTitle) return alert("Assignment title is required.");
    const asg: Assignment = {
      id: `ASG-${Date.now().toString().slice(-4)}`,
      title: newAsgTitle,
      subject: newAsgSub,
      description: newAsgDesc || "Review criteria checklist.",
      due: newAsgDue || "2026-06-15",
      marks: newAsgMarks,
      priority: newAsgPriority,
      submissions: {}
    };
    setAssignments(prev => [asg, ...prev]);
    setNewAsgTitle("");
    setNewAsgDesc("");
    addToast("New assignment posted to classroom.", "success");
  };

  // Submit Complaint
  const fileComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompDesc || newCompDesc.length < 5) return alert("Please specify full problem details.");
    const cmp: Complaint = {
      id: `CMP-${Date.now().toString().slice(-4)}`,
      studentId: session?.userId || "STUDENT",
      studentName: session?.fullName || "Student",
      category: newCompCat,
      description: newCompDesc,
      status: "PENDING",
      remark: "",
      timestamp: new Date().toISOString().slice(0, 10)
    };
    setComplaints(prev => [cmp, ...prev]);
    setNewCompDesc("");
    addToast("Your complaint has been submitted. Review and track status below.", "success");
  };

  // Add individual task blocker
  const createReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemTitle || !newRemTime) return;
    const rem: Reminder = {
      id: `REM-${Date.now().toString().slice(-4)}`,
      title: newRemTitle,
      category: newRemCat,
      datetime: newRemTime,
      note: newRemNote,
      fired: false
    };
    setReminders(prev => [rem, ...prev]);
    setNewRemTitle("");
    setNewRemTime("");
    setNewRemNote("");
    addToast("Reminder registered successfully.", "success");
  };

  // Remove reminder
  const deleteReminder = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
    addToast("Reminder removed.", "info");
  };

  // AI Chat Agent Proxy Call
  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const userText = chatInput.trim();
    setChatInput("");

    // Setup active message list
    const userMsg: ChatMessage = { role: "user", text: userText, time: currentTime.toTimeString().slice(0, 5) };
    const tempLog = [...chatLog, userMsg];
    setChatLog(tempLog);
    setChatLoading(true);

    try {
      // Fetch dynamic proxy from Vite config server endpoint
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          history: chatLog.slice(-5) // Send small window history context
        })
      });

      const data = await response.json();
      setChatLog(prev => [...prev, {
        role: "model",
        text: data.reply || "I am here to help. What details do you need?",
        time: new Date().toTimeString().slice(0, 5)
      }]);
    } catch {
      // Fallback rule matched replies
      const botText = simulateCampusFAQ(userText);
      setChatLog(prev => [...prev, { role: "model", text: botText, time: new Date().toTimeString().slice(0, 5) }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Clever fallback rule-based system for completely working experience
  const simulateCampusFAQ = (q: string): string => {
    const l = q.toLowerCase();
    if (l.includes("wifi") || l.includes("internet")) return "📶 Campus WiFi SSID is 'SmartCampus_Secure'. To connect, login using your student ID and default registration password. Technical support is always available in Block B.";
    if (l.includes("library") || l.includes("book")) return "📚 The library operates Mon-Sat 8:00 AM – 8:00 PM. Book checkouts are valid for a maximum of 14 days, and overdue fees are simple — $0.50 per day.";
    if (l.includes("curfew") || l.includes("hostel")) return "🏠 All on-campus residence halls strictly secure outer security gates starting at 10:00 PM. Late check-ins require administrative signatures from warden and department desks.";
    if (l.includes("cafeteria") || l.includes("food") || l.includes("lunch")) return "🍽️ The Main Cafeteria is open 7:30 AM to 7:00 PM on weekdays. Highlight courses: Monday Specials feature delicious vegetarian lunch platters.";
    if (l.includes("exam") || l.includes("test")) return "🗓️ Term papers and standard mid-sem testing are listed under Announcements & Timetables. Check dates to configure alert reminders.";
    return "🤖 I hear you! I'm operating in Campus Assistant Mode. Let me know if you need guidelines on Course assignments, Book lending policies, WiFi connections, or filing complaint reports.";
  };

  // Convert raw state structures to Java-style .txt file records representation
  const renderMockFileContent = (fileType: string): string => {
    if (fileType === "books") {
      return books.map(b => `${b.id}|${b.title}|${b.author}|${b.isbn}|${b.category}|${b.copies}|${b.available}`).join("\n");
    }
    if (fileType === "complaints") {
      return complaints.map(c => `${c.id}|${c.studentId}|${c.studentName}|${c.category}|${c.status}|${c.remark || "No Remark"}|${c.timestamp}`).join("\n");
    }
    if (fileType === "announcements") {
      return announcements.map(a => `${a.id}|${a.title}|${a.priority}|${a.author}|${a.timestamp}`).join("\n");
    }
    if (fileType === "users") {
      return users.map(u => `${u.userId}|${u.username}|[PASSWORD_HASH]|${u.fullName}|${u.email}|${u.role}|${u.department}`).join("\n");
    }
    return "";
  };

  // Priority badge helper
  const priorityBadge = (priority: string) => {
    const cls = priority === "HIGH" ? "badge-high" : priority === "MEDIUM" ? "badge-medium" : "badge-low";
    return `text-[9px] font-mono px-2 py-0.5 rounded-full font-bold ${cls}`;
  };

  // Status badge helper
  const statusBadge = (status: string) => {
    const cls = status === "PENDING" ? "badge-pending" : status === "REVIEWING" ? "badge-reviewing" : "badge-resolved";
    return `text-[9px] px-2.5 py-0.5 rounded-full font-bold font-mono ${cls}`;
  };

  // ═══════════════════════════════════════════════
  // LOADING SCREEN (while Firebase checks auth state)
  // ═══════════════════════════════════════════════
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="text-center animate-fadeIn z-10">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 animate-float" style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))',
            border: '1px solid rgba(99,102,241,0.15)'
          }}>🏛️</div>
          <h2 className="text-xl font-bold gradient-text mb-2">SmartCampus</h2>
          <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            <span>Loading your session...</span>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════
  // AUTH SCREEN (LOGIN / REGISTER)
  // ═══════════════════════════════════════════════
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        {/* Animated background orbs */}
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>

        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}></div>

        <div className="max-w-4xl w-full rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 relative z-10 animate-scaleIn" style={{
          background: 'rgba(255,255,255,0.03)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.06)',
          boxShadow: '0 25px 80px rgba(0,0,0,0.5), 0 0 80px rgba(99,102,241,0.05)'
        }}>
          {/* Logo Frame */}
          <div className="relative p-8 flex flex-col justify-between overflow-hidden" style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.08))'
          }}>
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 rounded-full animate-float" style={{
              background: 'radial-gradient(circle, rgba(99,102,241,0.2), transparent 70%)',
              filter: 'blur(40px)'
            }}></div>
            <div className="absolute bottom-10 left-10 w-32 h-32 rounded-full animate-float-delayed" style={{
              background: 'radial-gradient(circle, rgba(139,92,246,0.15), transparent 70%)',
              filter: 'blur(30px)'
            }}></div>

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-12">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl font-bold" style={{
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.2))',
                  border: '1px solid rgba(255,255,255,0.1)',
                  backdropFilter: 'blur(10px)'
                }}>🏛️</div>
                <span className="text-xl font-bold tracking-tight gradient-text">SmartCampus</span>
              </div>
              <h1 className="text-3xl font-extrabold leading-tight mb-4 text-white">Your Intelligent<br/>College Hub.</h1>
              <p className="text-slate-400 text-sm leading-relaxed mb-8">One elegant dashboard for student timetables, library book tracking, notifications and direct assistant chatbot guidance.</p>
            </div>
            
            <div className="space-y-3 relative z-10 stagger-children">
              <div className="flex items-center gap-3 p-3 rounded-lg text-xs text-slate-300 animate-fadeInUp" style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)'
              }}>
                <span className="text-lg">📚</span>
                <span>Active Library and Reserve Books Ledger</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg text-xs text-slate-300 animate-fadeInUp" style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)'
              }}>
                <span className="text-lg">🤖</span>
                <span>CampusBot AI conversational assistant</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg text-xs text-slate-300 animate-fadeInUp" style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)'
              }}>
                <span className="text-lg">📅</span>
                <span>Smart timetable and reminder system</span>
              </div>
            </div>
          </div>

          {/* Form Action */}
          <div className="p-8 flex flex-col justify-center" style={{ background: 'rgba(10,14,26,0.6)' }}>
            <h2 className="text-2xl font-bold text-white mb-2">Welcome Students & Admins</h2>
            <p className="text-slate-500 text-sm mb-6">Sign in to access secure academy panels</p>

            {/* Auth Tabs */}
            <div className="flex mb-6 rounded-lg p-1" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <button onClick={() => { setAuthTab("login"); setAuthError(""); }} className={`flex-1 py-2.5 text-sm font-semibold rounded-md transition-all duration-300 ${authTab === "login" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20" : "text-slate-400 hover:text-slate-300"}`}>Log In</button>
              <button onClick={() => { setAuthTab("register"); setAuthError(""); }} className={`flex-1 py-2.5 text-sm font-semibold rounded-md transition-all duration-300 ${authTab === "register" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20" : "text-slate-400 hover:text-slate-300"}`}>Create Account</button>
            </div>

            {authError && (
              <div className="p-3 rounded-lg text-xs mb-4 flex items-center gap-2 animate-fadeInUp" style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.2)',
                color: '#fca5a5'
              }}>
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authTab === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4 animate-fadeIn">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                  <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required placeholder="e.g. student@campus.edu" className="w-full px-4 py-3 rounded-lg text-sm glass-input" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password</label>
                  <input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} required placeholder="Enter your password" className="w-full px-4 py-3 rounded-lg text-sm glass-input" />
                </div>
                <button type="submit" disabled={authSubmitting} className="w-full py-3 rounded-lg font-semibold text-sm text-white btn-glow mt-2 flex items-center justify-center gap-2 disabled:opacity-60">
                  {authSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</> : "Access Dashboard"}
                </button>

                <div className="p-3 rounded-lg text-xs space-y-1 mt-4" style={{
                  background: 'rgba(99,102,241,0.06)',
                  border: '1px solid rgba(99,102,241,0.12)',
                  color: '#a5b4fc'
                }}>
                  <div className="font-semibold flex items-center gap-1">💡 Getting Started</div>
                  <div className="text-indigo-300/70">Register a new account to get started, or sign in with your existing credentials.</div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3 animate-fadeIn">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                  <input type="text" value={regFullName} onChange={(e) => setRegFullName(e.target.value)} placeholder="e.g. John Doe" required className="w-full px-3 py-2.5 rounded-lg text-xs glass-input" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Username</label>
                    <input type="text" value={regUsername} onChange={(e) => setRegUsername(e.target.value)} placeholder="Username" required className="w-full px-3 py-2.5 rounded-lg text-xs glass-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Email</label>
                    <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="student@email.com" required className="w-full px-3 py-2.5 rounded-lg text-xs glass-input" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Department</label>
                    <select value={regDept} onChange={(e) => setRegDept(e.target.value)} className="w-full px-2 py-2.5 rounded-lg text-xs glass-input">
                      <option>Computer Science</option>
                      <option>Electrical Eng.</option>
                      <option>Mechanical Eng.</option>
                      <option>Business Admin.</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Semester</label>
                    <select value={regSem} onChange={(e) => setRegSem(e.target.value)} className="w-full px-2 py-2.5 rounded-lg text-xs glass-input">
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                      <option value="3">Semester 3</option>
                      <option value="4">Semester 4</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Password</label>
                  <input type="password" value={regPass} onChange={(e) => setRegPass(e.target.value)} placeholder="Minimum 6 characters" required className="w-full px-3 py-2.5 rounded-lg text-xs glass-input" />
                </div>
                <button type="submit" disabled={authSubmitting} className="w-full py-2.5 rounded-lg text-xs font-semibold text-white btn-glow mt-2 flex items-center justify-center gap-2 disabled:opacity-60">
                  {authSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account...</> : "Create Account"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Active Main UI Dashboard Panel
  const pendingAssignments = assignments.filter(a => !a.submissions[session.userId]).length;
  const overdueAlertsList = reminders.filter(r => !r.fired).length;

  return (
    <div className="min-h-screen text-slate-200 flex flex-col font-sans">
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* ═══════════════════════════════════════════════
            NAVIGATION SIDEBAR
            ═══════════════════════════════════════════════ */}
        <aside className="w-full md:w-64 glass-sidebar flex flex-col md:sticky md:top-0 md:h-screen shrink-0 select-none">
          {/* Logo */}
          <div className="p-5 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="flex items-center gap-3">
              <span className="text-2xl animate-float-slow">🏛️</span>
              <div>
                <span className="font-bold tracking-tight text-white block text-sm gradient-text">SmartCampus</span>
                <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-400/70">Assistant System</span>
              </div>
            </div>
          </div>

          {/* User Profile */}
          <div className="p-4 flex items-center gap-3" style={{ 
            background: 'rgba(255,255,255,0.02)',
            borderBottom: '1px solid rgba(255,255,255,0.03)'
          }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white uppercase shadow-lg relative" style={{
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)'
            }}>
              {session.fullName.substring(0, 1)}
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#080b14] animate-glow-pulse"></span>
            </div>
            <div className="overflow-hidden">
              <div className="font-semibold text-slate-100 text-xs truncate max-w-[130px]">{session.fullName}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-bold text-indigo-400/70 font-mono tracking-wide">{session.role}</span>
              </div>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 overflow-y-auto py-4 space-y-0.5 font-medium text-xs">
            <div className="px-5 pb-2 text-[9px] uppercase tracking-widest font-bold text-slate-600 font-mono">Main Dashboard</div>
            {[
              { id: "dashboard", icon: <LayoutDashboard className="w-4 h-4" />, label: "General Dashboard" },
              { id: "timetable", icon: <Calendar className="w-4 h-4" />, label: "Weekly Timetable" },
              { id: "announcements", icon: <Bell className="w-4 h-4" />, label: "Announcements" },
            ].map(item => (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === item.id ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

            <div className="px-5 pt-4 pb-2 text-[9px] uppercase tracking-widest font-bold text-slate-600 font-mono">Campus Services</div>
            <button onClick={() => setActiveTab("library")} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === "library" ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
              <BookOpen className="w-4 h-4" />
              <span>Smart Library</span>
            </button>
            <button onClick={() => setActiveTab("assignments")} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === "assignments" ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
              <BookmarkCheck className="w-4 h-4" />
              <span>Active Assignments</span>
              {session.role === "STUDENT" && pendingAssignments > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full text-[9px] font-bold animate-bounce-subtle" style={{
                  background: 'rgba(245,158,11,0.15)',
                  color: '#fcd34d',
                  border: '1px solid rgba(245,158,11,0.25)'
                }}>{pendingAssignments}</span>
              )}
            </button>
            {session.role === "STUDENT" && (
              <button onClick={() => setActiveTab("reminders")} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === "reminders" ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
                <Clock className="w-4 h-4" />
                <span>My Reminders</span>
                {overdueAlertsList > 0 && <span className="ml-auto px-2 py-0.5 rounded-full text-[9px] font-bold" style={{
                  background: 'rgba(99,102,241,0.15)',
                  color: '#a5b4fc',
                  border: '1px solid rgba(99,102,241,0.25)'
                }}>{overdueAlertsList}</span>}
              </button>
            )}
            <button onClick={() => setActiveTab("complaints")} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === "complaints" ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
              <RefreshCw className="w-4 h-4" />
              <span>Complaints Desk</span>
            </button>
            <button onClick={() => setActiveTab("assistant")} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === "assistant" ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
              <Terminal className="w-4 h-4" />
              <span>AI Campus BOT</span>
            </button>

            {session.role === "ADMIN" && (
              <>
                <div className="px-5 pt-4 pb-2 text-[9px] uppercase tracking-widest font-bold text-slate-600 font-mono">System Console</div>
                <button onClick={() => setActiveTab("datafiles")} className={`w-full flex items-center gap-3 px-5 py-3 ${activeTab === "datafiles" ? "nav-active font-semibold" : "nav-item text-slate-500 hover:text-slate-300"}`}>
                  <Activity className="w-4 h-4" />
                  <span>Interactive SQL / Files</span>
                </button>
              </>
            )}
          </nav>

          <div className="p-4" style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
            <button onClick={logout} className="w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] group" style={{
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.15)',
              color: '#fca5a5'
            }}>
              <LogOut className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
              <span>Sign Out Account</span>
            </button>
          </div>
        </aside>

        {/* ═══════════════════════════════════════════════
            CONTENT CONTAINER
            ═══════════════════════════════════════════════ */}
        <section className="flex-1 flex flex-col min-w-0">
          
          {/* Header */}
          <header className="h-16 glass-header sticky top-0 z-20 flex items-center justify-between px-6 select-none">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-white capitalize">{activeTab} <span className="text-slate-500">Panel</span></span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex flex-col text-right">
                <span className="font-mono text-xs font-semibold text-slate-300 tracking-wider">
                  {currentTime.toLocaleTimeString()}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {currentTime.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" })}
                </span>
              </div>
              <div className="w-px h-8" style={{ background: 'linear-gradient(180deg, transparent, rgba(99,102,241,0.3), transparent)' }}></div>
              <button onClick={() => setActiveTab("profile")} className="flex items-center gap-2 hover:opacity-85 text-slate-300">
                <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-md animate-border-glow" style={{
                  background: 'rgba(99,102,241,0.1)',
                  border: '1px solid rgba(99,102,241,0.2)',
                  color: '#a5b4fc'
                }}>
                  ID: {session.studentId || "ADM-9"}
                </span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-6 md:p-8 overflow-y-auto">
            
            {/* ═══════════════════════════════════════════════
                1. GENERAL DASHBOARD
                ═══════════════════════════════════════════════ */}
            {activeTab === "dashboard" && (
              <div className="space-y-6 animate-fadeInUp">
                {/* Hero Banner */}
                <div className="rounded-2xl p-6 md:p-8 text-white relative overflow-hidden" style={{
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.12), rgba(6,182,212,0.08))',
                  border: '1px solid rgba(99,102,241,0.15)'
                }}>
                  <div className="absolute top-0 right-0 w-80 h-full rounded-l-full pointer-events-none animate-float" style={{
                    background: 'radial-gradient(circle at 70% 50%, rgba(139,92,246,0.1), transparent 70%)',
                    filter: 'blur(40px)'
                  }}></div>
                  <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full pointer-events-none animate-float-delayed" style={{
                    background: 'radial-gradient(circle, rgba(6,182,212,0.1), transparent 70%)',
                    filter: 'blur(30px)'
                  }}></div>
                  <span className="text-[10px] uppercase font-bold tracking-widest px-3 rounded-full py-1 select-none" style={{
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: '#c7d2fe'
                  }}>University Sandbox Access Live</span>
                  <h1 className="text-2xl md:text-3xl font-extrabold mt-3 tracking-tight">Welcome, {session.fullName}!</h1>
                  <p className="text-slate-400 text-sm mt-1 max-w-xl">Intelligent campus assistance dashboard is healthy and online. Register course alerts, manage assignments, checkout library books, or chat live with CampusBot.</p>
                </div>

                {/* Dashboard Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
                  {[
                    { label: "Library Catalog", value: books.length, sub: "Available checkouts", icon: "📚", color: "indigo" },
                    { label: "Class Timings", value: timetable.length, sub: "Lecture slots / week", icon: "🗓️", color: "violet" },
                    { label: "My Alert Reminders", value: reminders.length, sub: "Alarms defined", icon: "🔔", color: "cyan" },
                  ].map((stat, idx) => (
                    <div key={idx} className="glass-card accent-line-top rounded-xl p-5 flex items-center justify-between animate-fadeInUp">
                      <div>
                        <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block mb-1">{stat.label}</span>
                        <span className="text-2xl font-black font-mono text-white">{stat.value}</span>
                        <span className="text-slate-500 text-[11px] block mt-1">{stat.sub}</span>
                      </div>
                      <div className="p-3.5 rounded-xl text-xl animate-float-slow" style={{
                        background: 'rgba(99,102,241,0.08)',
                        border: '1px solid rgba(99,102,241,0.1)'
                      }}>{stat.icon}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  
                  {/* Today's Lectures */}
                  <div className="glass-card-static rounded-xl p-5">
                    <h4 className="font-bold text-slate-200 text-sm mb-4 pb-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <span>🗓️ Weekly Class Outline</span>
                      <button onClick={() => setActiveTab("timetable")} className="text-xs text-indigo-400 hover:text-indigo-300 select-none transition-colors">View full grid</button>
                    </h4>
                    <div className="space-y-3 stagger-children">
                      {timetable.slice(0, 3).map((t, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3.5 rounded-lg transition-all duration-300 hover:translate-x-1 animate-fadeInUp" style={{
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid rgba(255,255,255,0.04)'
                        }}>
                          <div>
                            <span className="text-xs font-bold text-slate-200 block">{t.subject}</span>
                            <span className="text-[10px] text-slate-500 block mt-0.5">{t.lecturer} · {t.room}</span>
                          </div>
                          <span className="text-xs font-mono font-bold tracking-wider px-2.5 py-1 rounded-md" style={{
                            background: 'rgba(99,102,241,0.1)',
                            color: '#a5b4fc',
                            border: '1px solid rgba(99,102,241,0.15)'
                          }}>{t.day} {t.start}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Active Announcements */}
                  <div className="glass-card-static rounded-xl p-5">
                    <h4 className="font-bold text-slate-200 text-sm mb-4 pb-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <span>📢 Academic Highlights &amp; Curfews</span>
                      <button onClick={() => setActiveTab("announcements")} className="text-xs text-indigo-400 hover:text-indigo-300 select-none transition-colors">All alerts</button>
                    </h4>
                    <div className="space-y-3 stagger-children">
                      {announcements.slice(0, 2).map((a) => (
                        <div key={a.id} className="p-3 rounded-r-lg animate-fadeInUp" style={{
                          borderLeft: `3px solid ${a.priority === "HIGH" ? 'rgba(239,68,68,0.6)' : 'rgba(245,158,11,0.5)'}`,
                          background: 'rgba(255,255,255,0.02)'
                        }}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-200 block">{a.title}</span>
                            <span className={priorityBadge(a.priority)}>{a.priority}</span>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed mb-1">{a.content}</p>
                          <span className="text-[9px] text-slate-600 block font-mono">{a.author} · {a.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                2. WEEKLY TIMETABLE
                ═══════════════════════════════════════════════ */}
            {activeTab === "timetable" && (
              <div className="space-y-6 animate-fadeInUp">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <div>
                    <h3 className="font-bold text-white text-lg">Classroom Schedule Manager</h3>
                    <p className="text-slate-500 text-xs">Direct dynamic hours sync index</p>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(d => (
                      <button key={d} onClick={() => {
                        setTimetableDay(d);
                        setEditingSlotIdx(null);
                      }} className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${timetableDay === d 
                        ? "text-white shadow-lg shadow-indigo-500/20" 
                        : "text-slate-500 hover:text-slate-300"}`} style={timetableDay === d ? {
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                      } : {
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.06)'
                      }}>{d}</button>
                    ))}
                  </div>
                </div>

                {/* Admin Add / Change Slot Controls */}
                {session?.role === "ADMIN" && (
                  <form onSubmit={handleAddTimetableSlot} className="glass-card-static rounded-xl p-5 space-y-4 animate-fadeInUp">
                    <h4 className="font-bold text-slate-200 text-sm pb-2 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <div className="flex items-center gap-2">
                        <span>📅 {editingSlotIdx !== null ? "Edit Timetable Class Period" : "Inject Class Schedule Period"}</span>
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded font-bold font-mono" style={{
                          background: 'rgba(99,102,241,0.1)',
                          color: '#a5b4fc'
                        }}>Academic Master Controls</span>
                      </div>
                      <span className="text-xs text-slate-500">Day: <b className="text-indigo-400">{timetableDay}</b></span>
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {[
                        { label: "Subject Title", value: newSlotSubject, setter: setNewSlotSubject, placeholder: "e.g. Adv. Java Algorithms", type: "text" },
                        { label: "Lecturer/Faculty", value: newSlotLecturer, setter: setNewSlotLecturer, placeholder: "e.g. Dr. Roberts", type: "text" },
                        { label: "Room or Lab", value: newSlotRoom, setter: setNewSlotRoom, placeholder: "e.g. Lab 4B / Room 102", type: "text" },
                        { label: "Start Time", value: newSlotStart, setter: setNewSlotStart, placeholder: "", type: "time" },
                        { label: "End Time", value: newSlotEnd, setter: setNewSlotEnd, placeholder: "", type: "time" },
                      ].map((field, idx) => (
                        <div key={idx}>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">{field.label}</label>
                          <input type={field.type} value={field.value} onChange={(e) => field.setter(e.target.value)} required placeholder={field.placeholder} className="w-full px-3 py-2 rounded-lg text-xs glass-input" />
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 justify-end">
                      {editingSlotIdx !== null && (
                        <button type="button" onClick={() => {
                          setEditingSlotIdx(null);
                          setNewSlotSubject("");
                          setNewSlotLecturer("");
                          setNewSlotRoom("");
                        }} className="px-4 py-2 text-xs font-semibold rounded-lg transition-colors" style={{
                          background: 'rgba(255,255,255,0.04)',
                          color: '#94a3b8',
                          border: '1px solid rgba(255,255,255,0.06)'
                        }}>
                          Cancel
                        </button>
                      )}
                      <button type="submit" className="px-5 py-2 text-white text-xs font-semibold rounded-lg btn-glow">
                        {editingSlotIdx !== null ? "Save Timetable Changes" : "Inject Slot to Schedule"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="glass-card-static rounded-xl overflow-hidden">
                  <table className="w-full text-left dark-table">
                    <thead>
                      <tr>
                        <th>Period times</th>
                        <th>Subject</th>
                        <th>Lecturer</th>
                        <th>Room/Lab</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timetable.filter(t => t.day === timetableDay).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500 font-sans">
                            No active classes scheduled for {timetableDay}.
                          </td>
                        </tr>
                      ) : (
                        timetable.filter(t => t.day === timetableDay).map((t, idx) => {
                          const originalIdx = timetable.findIndex(orig => orig.day === t.day && orig.start === t.start && orig.subject === t.subject);
                          return (
                            <tr key={idx}>
                              <td className="font-mono font-bold text-indigo-400">{t.start} – {t.end}</td>
                              <td className="font-semibold text-slate-200">{t.subject}</td>
                              <td className="text-slate-400">{t.lecturer}</td>
                              <td>
                                <span className="px-2 py-1 rounded font-mono font-bold text-[10px]" style={{
                                  background: 'rgba(99,102,241,0.08)',
                                  color: '#a5b4fc',
                                  border: '1px solid rgba(99,102,241,0.15)'
                                }}>{t.room}</span>
                              </td>
                              <td className="text-right">
                                <div className="inline-flex gap-2">
                                  <button onClick={() => setQuickReminder(`Class: ${t.subject}`, "Exam", `2026-06-08T${t.start}`)} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">Set Alert</button>
                                  {session?.role === "ADMIN" && (
                                    <>
                                      <span className="text-slate-700">|</span>
                                      <button onClick={() => {
                                        setEditingSlotIdx(originalIdx);
                                        setNewSlotSubject(t.subject);
                                        setNewSlotLecturer(t.lecturer);
                                        setNewSlotRoom(t.room);
                                        setNewSlotStart(t.start);
                                        setNewSlotEnd(t.end);
                                      }} className="text-xs text-amber-400 hover:text-amber-300 transition-colors">Edit</button>
                                      <span className="text-slate-700">|</span>
                                      <button onClick={() => handleDeleteTimetableSlot(t.day, t.start, t.subject)} className="text-xs text-rose-400 hover:text-rose-300 font-semibold transition-colors">Delete</button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 rounded-xl text-xs leading-relaxed flex items-center justify-between" style={{
                  background: 'rgba(99,102,241,0.05)',
                  border: '1px solid rgba(99,102,241,0.1)',
                  color: '#a5b4fc'
                }}>
                  <span>💡 This timetable index covers your main academic semester profile. Active labs and lectures are displayed under default curriculum guidelines.</span>
                  {session?.role === "ADMIN" && <span className="text-[10px] font-bold font-mono text-indigo-400">ADMIN PRIVILEGES ACTIVE</span>}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                3. ANNOUNCEMENTS
                ═══════════════════════════════════════════════ */}
            {activeTab === "announcements" && (
              <div className="space-y-6 animate-fadeInUp">
                {session.role === "ADMIN" && (
                  <form onSubmit={makeAnnouncement} className="glass-card-static rounded-xl p-5 space-y-4">
                    <h4 className="font-bold text-slate-200 text-sm pb-2 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <span>⚡ Post New Announcement</span>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-indigo-400 font-mono">Admin Action</span>
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-8">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Announcement Title</label>
                        <input type="text" value={newAnnTitle} onChange={(e) => setNewAnnTitle(e.target.value)} required placeholder="e.g. Lab Session Rescheduled" className="w-full px-3 py-2 rounded-lg text-xs glass-input" />
                      </div>
                      <div className="md:col-span-4">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Priority level</label>
                        <select value={newAnnPriority} onChange={(e) => setNewAnnPriority(e.target.value as any)} className="w-full px-2 py-2 rounded-lg text-xs glass-input">
                          <option value="HIGH">High (Alert Block)</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="LOW">Low</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Alert Content Details</label>
                      <textarea value={newAnnContent} onChange={(e) => setNewAnnContent(e.target.value)} required placeholder="Describe full academic instructions..." rows={3} className="w-full p-3 rounded-lg text-xs glass-input resize-none" />
                    </div>

                    <button type="submit" className="px-5 py-2.5 text-white text-xs font-semibold rounded-lg btn-glow">Publish Announcement</button>
                  </form>
                )}

                <div className="space-y-4 stagger-children">
                  {announcements.map(a => {
                    const savedRem = reminders.some(r => r.title.includes(a.title));
                    return (
                      <div key={a.id} className="glass-card rounded-xl p-5 flex items-start gap-4 animate-fadeInUp">
                        <div className={`p-2.5 rounded-lg shrink-0 font-bold text-sm`} style={{
                          background: a.priority === "HIGH" ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.08)',
                          border: `1px solid ${a.priority === "HIGH" ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.15)'}`
                        }}>🔔</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h4 className="font-bold text-slate-200 text-sm">{a.title}</h4>
                            <span className={priorityBadge(a.priority)}>{a.priority} Priority</span>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed mb-3 pr-4">{a.content}</p>
                          <div className="flex items-center justify-between flex-wrap gap-2 text-[10px] text-slate-600 font-mono">
                            <span>Author: {a.author} · {a.timestamp}</span>
                            {session.role === "STUDENT" && (
                              <button onClick={() => setQuickReminder(`Alert: ${a.title}`, "Event", "2026-06-08T09:00")} disabled={savedRem} className={`px-2.5 py-1 font-sans rounded transition-all font-semibold text-[10px] ${savedRem ? "opacity-40 cursor-not-allowed" : "hover:scale-105"}`} style={{
                                background: savedRem ? 'rgba(255,255,255,0.03)' : 'rgba(99,102,241,0.1)',
                                color: savedRem ? '#64748b' : '#a5b4fc',
                                border: `1px solid ${savedRem ? 'rgba(255,255,255,0.04)' : 'rgba(99,102,241,0.2)'}`
                              }}>
                                {savedRem ? "✓ Pin Reminder Active" : "🔔 Set Reminder Alert"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                4. SMART LIBRARY
                ═══════════════════════════════════════════════ */}
            {activeTab === "library" && (
              <div className="space-y-6 animate-fadeInUp">
                <div className="flex flex-col sm:flex-row items-center gap-4 glass-card-static p-4 rounded-xl">
                  <div className="relative flex-1 w-full text-xs">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">🔍</span>
                    <input type="text" value={bookSearch} onChange={(e) => setBookSearch(e.target.value)} placeholder="Search catalog by title, author, category..." className="w-full pl-9 pr-4 py-2.5 rounded-lg glass-input" />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {["all", "Programming", "Software Engineering", "Computer Science"].map(cat => (
                      <button key={cat} onClick={() => setBookCatFilter(cat)} className={`px-3 py-2 rounded-lg text-[11px] font-semibold capitalize transition-all duration-300 ${bookCatFilter === cat ? "text-white shadow-lg shadow-indigo-500/20" : "text-slate-500 hover:text-slate-300"}`} style={bookCatFilter === cat ? {
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                      } : {
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.06)'
                      }}>{cat}</button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 stagger-children">
                  {books.filter(b => {
                    const matchQ = b.title.toLowerCase().includes(bookSearch.toLowerCase()) || b.author.toLowerCase().includes(bookSearch.toLowerCase());
                    const matchC = bookCatFilter === "all" || b.category === bookCatFilter;
                    return matchQ && matchC;
                  }).map(b => {
                    const isAvailable = b.available > 0;
                    return (
                      <div key={b.id} className="glass-card accent-line-top rounded-xl p-5 flex flex-col justify-between animate-fadeInUp">
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold font-mono uppercase" style={{
                              background: 'rgba(99,102,241,0.08)',
                              color: '#a5b4fc',
                              border: '1px solid rgba(99,102,241,0.15)'
                            }}>{b.category}</span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold font-mono ${isAvailable ? "" : ""}`} style={{
                              background: isAvailable ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                              color: isAvailable ? '#86efac' : '#fca5a5',
                              border: `1px solid ${isAvailable ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`
                            }}>
                              {isAvailable ? `${b.available}/${b.copies} Available` : "Checked Out"}
                            </span>
                          </div>
                          
                          <h4 className="font-extrabold text-slate-200 tracking-tight text-sm mb-1 leading-tight">{b.title}</h4>
                          <span className="text-slate-500 text-xs block mb-1">Author: {b.author}</span>
                          <span className="text-slate-600 text-[10px] block font-mono">ISBN: {b.isbn}</span>
                        </div>

                        <div className="pt-4 mt-5 flex items-center justify-between" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                          <a href={b.link} target="_blank" rel="noopener noreferrer" className="text-indigo-400 text-xs font-semibold hover:text-indigo-300 transition-colors">Reference Guide</a>
                          {session.role === "STUDENT" && (
                            <button onClick={() => toggleBorrowBook(b.id)} className={`px-4 py-2 text-xs font-bold rounded-lg transition-all duration-300 hover:scale-105 cursor-pointer`} style={{
                              background: b.available < b.copies ? 'rgba(245,158,11,0.1)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                              color: b.available < b.copies ? '#fcd34d' : '#ffffff',
                              border: b.available < b.copies ? '1px solid rgba(245,158,11,0.2)' : 'none'
                            }}>
                              {b.available < b.copies ? "Return Book" : "Rent / Borrow"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                5. ACTIVE ASSIGNMENTS
                ═══════════════════════════════════════════════ */}
            {activeTab === "assignments" && (
              <div className="space-y-6 animate-fadeInUp">
                {session.role === "ADMIN" && (
                  <form onSubmit={publishAssignment} className="glass-card-static rounded-xl p-5 space-y-4">
                    <h4 className="font-bold text-slate-200 text-sm pb-2 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <span>📋 Publish New Student Assignment</span>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-indigo-400 font-mono">Admin Action</span>
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-6">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Assignment Title</label>
                        <input type="text" value={newAsgTitle} onChange={(e) => setNewAsgTitle(e.target.value)} required placeholder="e.g. Binary Tree Operations" className="w-full px-3 py-2 rounded-lg text-xs glass-input" />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Subject course</label>
                        <select value={newAsgSub} onChange={(e) => setNewAsgSub(e.target.value)} className="w-full px-2 py-2 rounded-lg text-xs glass-input">
                          <option>OOP with Java</option>
                          <option>Database Systems</option>
                          <option>Algorithms Design</option>
                          <option>Computer Science</option>
                        </select>
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Submission Deadline</label>
                        <input type="date" value={newAsgDue} onChange={(e) => setNewAsgDue(e.target.value)} required className="w-full px-2 py-2 rounded-lg text-xs glass-input" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Max Marks</label>
                        <input type="number" value={newAsgMarks} onChange={(e) => setNewAsgMarks(e.target.value)} className="w-full px-2 py-2 rounded-lg text-xs glass-input" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Priority level</label>
                        <select value={newAsgPriority} onChange={(e) => setNewAsgPriority(e.target.value as any)} className="w-full px-2 py-2 rounded-lg text-xs glass-input">
                          <option value="HIGH">High Priority</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="LOW">Low</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Detailed Task Guidelines</label>
                      <textarea value={newAsgDesc} onChange={(e) => setNewAsgDesc(e.target.value)} placeholder="Guidelines..." rows={2} className="w-full p-2 rounded-lg text-xs glass-input resize-none" />
                    </div>

                    <button type="submit" className="px-5 py-2 text-white text-xs font-semibold rounded-lg btn-glow">Post Classroom Assignment</button>
                  </form>
                )}

                <div className="space-y-4 stagger-children">
                  {assignments.map(a => {
                    const submission = a.submissions[session.userId];
                    const isSubmitted = !!submission;
                    const parsedSub = isSubmitted ? getSubmissionDetails(submission) : null;
                    return (
                      <div key={a.id} className="glass-card rounded-xl p-5 animate-fadeInUp">
                        <div className="flex items-start justify-between flex-wrap gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold" style={{
                                background: 'rgba(99,102,241,0.08)',
                                color: '#a5b4fc',
                                border: '1px solid rgba(99,102,241,0.15)'
                              }}>{a.subject}</span>
                              <span className={priorityBadge(a.priority)}>{a.priority} Priority</span>
                            </div>
                            <h4 className="font-extrabold text-slate-200 tracking-tight text-sm mb-1">{a.title}</h4>
                            <p className="text-xs text-slate-500 max-w-xl pr-4">{a.description}</p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-bold text-slate-500 block mb-1">Max Marks: {a.marks}</span>
                            <span className="text-xs font-mono font-bold text-indigo-400 block">Due Date: {a.due}</span>
                          </div>
                        </div>

                        {/* ADMIN VISIBILITY PANEL: SHOW ACTUAL SUBMITTED WORK */}
                        {session.role === "ADMIN" && (
                          <div className="p-3 rounded-lg mt-3 text-xs space-y-2" style={{
                            background: 'rgba(255,255,255,0.02)',
                            border: '1px solid rgba(255,255,255,0.04)'
                          }}>
                            <div className="font-bold text-slate-400 flex items-center justify-between pb-1 mb-1.5 text-[11px]" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                              <span>📋 Submissions Dashboard ({Object.keys(a.submissions).length} Students Submitted)</span>
                              <span className="text-[8px] uppercase tracking-wider font-mono font-bold badge-medium px-1.5 py-0.5 rounded">Action Log</span>
                            </div>
                            {Object.keys(a.submissions).length === 0 ? (
                              <span className="text-slate-600 text-[10px] block py-1">No student submissions listed in database yet.</span>
                            ) : (
                              Object.entries(a.submissions).map(([uid, subObject]) => {
                                const details = getSubmissionDetails(subObject);
                                return (
                                  <div key={uid} className="rounded-md p-2.5 space-y-1 text-slate-400" style={{
                                    background: 'rgba(255,255,255,0.02)',
                                    border: '1px solid rgba(255,255,255,0.04)'
                                  }}>
                                    <div className="flex justify-between items-center p-1 rounded text-[10px] font-mono" style={{ background: 'rgba(255,255,255,0.02)' }}>
                                      <div className="font-bold text-indigo-400">
                                        👩‍🎓 {details.studentName} <span className="text-slate-600 font-normal">({details.studentId})</span>
                                      </div>
                                      <div className="text-slate-600">
                                        Submitted: {details.timestamp}
                                      </div>
                                    </div>
                                    <div className="py-0.5">
                                      <span className="block text-[9px] font-bold text-slate-600 uppercase tracking-widest mb-0.5">Submitted Solution Text / Note:</span>
                                      <div className="rounded p-1.5 text-[11px] font-mono text-slate-400 whitespace-pre-wrap" style={{
                                        background: 'rgba(255,255,255,0.01)',
                                        borderLeft: '2px solid rgba(99,102,241,0.3)'
                                      }}>
                                        {details.note}
                                      </div>
                                    </div>
                                    {details.fileName && (
                                      <div className="flex items-center gap-1 text-[9px] text-slate-500 font-mono mt-0.5">
                                        <span className="text-xs">📎</span>
                                        <span>Attached simulated archive: <b className="text-slate-400">{details.fileName}</b></span>
                                        <button onClick={() => addToast(`Downloaded project attachment "${details.fileName}"`, "info")} className="text-[8px] text-indigo-400 font-bold hover:text-indigo-300 transition-colors">Download Archive</button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}

                        {/* STUDENT RETROSPECTIVE: INLINE WORKSPACE FORM & STATE */}
                        {session.role === "STUDENT" && !isSubmitted && (
                          <div className="p-4 rounded-lg mt-4 space-y-3" style={{
                            background: 'rgba(99,102,241,0.04)',
                            border: '1px solid rgba(99,102,241,0.1)'
                          }}>
                            <div className="font-bold text-slate-300 text-xs flex items-center gap-2">
                              <span>✍️ Open Homework Workspace</span>
                              <span className="text-[9px] px-1.5 rounded py-0.5" style={{
                                background: 'rgba(99,102,241,0.1)',
                                color: '#a5b4fc'
                              }}>Drafting Solutions</span>
                            </div>
                            
                            <div>
                              <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Solution Notes, Descriptions, or URLs</label>
                              <textarea rows={3} placeholder="Provide your answer description, solution algorithms, or links here..." value={submissionNotes[a.id] || ""} onChange={(e) => setSubmissionNotes({...submissionNotes, [a.id]: e.target.value})} className="w-full p-2 rounded-lg text-xs glass-input resize-none font-mono" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                              <div onClick={() => setSubmissionFiles({...submissionFiles, [a.id]: `${session.username}_${a.id}.zip`})} className="rounded-lg p-2.5 text-center cursor-pointer text-[11px] text-slate-500 transition-all duration-300 hover:scale-[1.01]" style={{
                                background: 'rgba(255,255,255,0.02)',
                                border: '1px dashed rgba(255,255,255,0.08)'
                              }}>
                                📂 {submissionFiles[a.id] ? `📎 Mounted: ${submissionFiles[a.id]}` : "Add Simulated Workspace Archive (.zip)"}
                              </div>
                              <button onClick={() => submitAssignmentRich(a.id)} className="w-full py-2 text-white text-xs font-bold rounded-lg btn-glow">
                                Submit Task Solutions
                              </button>
                            </div>
                          </div>
                        )}

                        {/* STUDENT VIEW AFTER SUBMISSION */}
                        {session.role === "STUDENT" && isSubmitted && (
                          <div className="p-4 rounded-lg mt-4 text-xs space-y-2" style={{
                            background: 'rgba(34,197,94,0.04)',
                            border: '1px solid rgba(34,197,94,0.1)'
                          }}>
                            <div className="flex justify-between items-center font-bold" style={{ color: '#86efac' }}>
                              <span className="flex items-center gap-1">✓ Your Homework Task is Submitted</span>
                              <span className="font-mono text-[10px] px-2 rounded-full py-0.5 badge-resolved">Pending Review</span>
                            </div>
                            
                            <div className="text-slate-500 text-[11px]">
                              Submitted: <b className="font-mono text-slate-400">{parsedSub?.timestamp}</b>
                            </div>

                            <div className="rounded p-2 text-[11px] font-mono text-slate-400 whitespace-pre-wrap" style={{
                              background: 'rgba(255,255,255,0.02)',
                              border: '1px solid rgba(255,255,255,0.04)'
                            }}>
                              {parsedSub?.note}
                            </div>

                            {parsedSub?.fileName && (
                              <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5">
                                📎 Mounted Solution: <b className="text-slate-400">{parsedSub.fileName}</b>
                              </div>
                            )}

                            {/* FEEDBACK STATUS INDICATOR FOR STUDENTS */}
                            <div className="pt-2 mt-2" style={{ borderTop: '1px solid rgba(34,197,94,0.08)' }}>
                              {parsedSub?.grade ? (
                                <div className="rounded p-2.5 space-y-1" style={{
                                  background: 'rgba(99,102,241,0.06)',
                                  border: '1px solid rgba(99,102,241,0.12)',
                                  color: '#c7d2fe'
                                }}>
                                  <div className="font-bold flex justify-between">
                                    <span>🧾 Grade Score Awarded:</span>
                                    <span className="font-mono text-xs font-black px-2 rounded" style={{
                                      background: 'rgba(255,255,255,0.05)',
                                      color: '#a5b4fc'
                                    }}>{parsedSub.grade} / {a.marks}</span>
                                  </div>
                                  <span className="block text-[11px] font-sans italic text-slate-400">Faculty Comments: "{parsedSub.comment || "Great efforts!"}"</span>
                                </div>
                              ) : (
                                <div className="text-slate-500 text-[11px] flex items-center gap-1.5 font-mono">
                                  <span className="text-xs">🕒</span>
                                  <span>Instructors are examining scripts. Grade notification will show up here.</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="pt-3 mt-4 flex items-center justify-between" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                          <button onClick={() => setQuickReminder(`Due: ${a.title}`, "Assignment", `${a.due}T09:00`)} className="text-xs text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">Add Alert Calendar</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                6. REMINDERS VIEW (STUDENT-ONLY)
                ═══════════════════════════════════════════════ */}
            {activeTab === "reminders" && session.role === "STUDENT" && (
              <div className="space-y-6 animate-fadeInUp">
                <form onSubmit={createReminder} className="glass-card-static rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Reminder Title</label>
                    <input type="text" value={newRemTitle} onChange={(e) => setNewRemTitle(e.target.value)} required placeholder="e.g. Return Library Book" className="w-full px-3 py-2.5 rounded-lg text-xs glass-input" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Category</label>
                    <select value={newRemCat} onChange={(e) => setNewRemCat(e.target.value)} className="w-full px-2 py-2.5 rounded-lg text-xs glass-input">
                      <option value="Exam">Exam / Tests</option>
                      <option value="Assignment">Assignment</option>
                      <option value="Fees">Tuition Fees</option>
                      <option value="Event">Event</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Target Datetime</label>
                    <input type="datetime-local" value={newRemTime} onChange={(e) => setNewRemTime(e.target.value)} required className="w-full px-2 py-2.5 rounded-lg text-xs glass-input" />
                  </div>
                  <button type="submit" className="w-full py-2.5 text-white rounded-lg text-xs font-bold btn-glow">🔔 Set Task Reminder</button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
                  {reminders.length === 0 ? (
                    <div className="col-span-2 text-center p-8 rounded-xl text-slate-500 animate-fadeIn" style={{
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px dashed rgba(255,255,255,0.06)'
                    }}>
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No alarm reminders defined. Set alerts instantly from announcements or using forms above!</p>
                    </div>
                  ) : (
                    reminders.map(r => (
                      <div key={r.id} className="glass-card rounded-xl p-4 flex items-center justify-between animate-fadeInUp">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-200 block">{r.title}</span>
                            <span className="text-[8px] px-1.5 rounded font-mono font-bold badge-medium">{r.category}</span>
                          </div>
                          <span className="font-mono text-[10px] text-indigo-400 block">{r.datetime.replace("T", " ")}</span>
                          {r.note && <span className="text-[10px] text-slate-500 block mt-1">Note: {r.note}</span>}
                        </div>
                        <button onClick={() => deleteReminder(r.id)} className="text-xs px-2 py-1.5 rounded transition-all hover:scale-105" style={{
                          color: '#fca5a5',
                          background: 'rgba(239,68,68,0.06)',
                          border: '1px solid rgba(239,68,68,0.1)'
                        }}>🗑 Delete</button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                7. COMPLAINTS TICKETING
                ═══════════════════════════════════════════════ */}
            {activeTab === "complaints" && (
              <div className="space-y-6 animate-fadeInUp">
                {session.role === "STUDENT" ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <form onSubmit={fileComplaint} className="lg:col-span-5 glass-card-static rounded-xl p-5 space-y-4">
                      <h4 className="font-bold text-slate-200 text-sm pb-2 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <span>📝 Submit Campus Complaint ticket</span>
                      </h4>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Problem Category</label>
                        <select value={newCompCat} onChange={(e) => setNewCompCat(e.target.value)} className="w-full px-2 py-2.5 rounded-lg text-xs glass-input">
                          <option>Infrastructure</option>
                          <option>Academic</option>
                          <option>Cafeteria Food</option>
                          <option>Hostel Curfew</option>
                          <option>Lecturers</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Detailed Description</label>
                        <textarea value={newCompDesc} onChange={(e) => setNewCompDesc(e.target.value)} required placeholder="State exact room, date, block details..." rows={4} className="w-full p-2 rounded-lg text-xs glass-input resize-none" />
                      </div>
                      <button type="submit" className="w-full py-2.5 text-white rounded-lg text-xs font-semibold btn-glow">Submit Complaint Ticket</button>
                    </form>

                    <div className="lg:col-span-7 space-y-4">
                      <h4 className="font-extrabold text-slate-300 text-sm mb-2">Track Submitted Complaints Desk</h4>
                      {complaints.filter(c => c.studentId === session.userId).map(c => (
                        <div key={c.id} className="glass-card rounded-xl p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-200">{c.category}</span>
                            <span className={statusBadge(c.status)}>
                              {c.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed">{c.description}</p>
                          {c.remark && (
                            <div className="p-2.5 rounded text-xs" style={{
                              background: 'rgba(99,102,241,0.04)',
                              borderLeft: '2px solid rgba(99,102,241,0.3)',
                              color: '#c7d2fe'
                            }}>
                              💬 Academic Administration response: {c.remark}
                            </div>
                          )}
                          <span className="text-[9px] text-slate-600 block font-mono">Date submitted: {c.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  // ADM COMPLAINTS MANAGER
                  <div className="glass-card-static rounded-xl overflow-hidden p-5 space-y-4">
                    <h3 className="font-bold text-slate-200 text-sm pb-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>📋 Student Complaint Management Systems</h3>
                    <div className="space-y-4 stagger-children">
                      {complaints.length === 0 ? (
                        <span className="text-slate-500 text-xs">No complaints filed currently.</span>
                      ) : (
                        complaints.map(c => (
                          <div key={c.id} className="p-4 rounded-xl space-y-3 animate-fadeInUp" style={{
                            background: 'rgba(255,255,255,0.02)',
                            border: '1px solid rgba(255,255,255,0.04)'
                          }}>
                            <div className="flex justify-between items-center flex-wrap gap-2 text-xs">
                              <div>
                                <span className="font-bold text-slate-200 block">Student: {c.studentName} ({c.studentId})</span>
                                <span className="text-[10px] text-slate-600 font-mono">Submitted: {c.timestamp} · category: {c.category}</span>
                              </div>
                              <span className={statusBadge(c.status)}>{c.status}</span>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed italic">"{c.description}"</p>
                            
                            <div className="flex gap-2 items-center flex-wrap">
                              <input type="text" id={`remarks-${c.id}`} placeholder="Type administrative response remarks..." className="flex-1 text-xs px-3 py-2 rounded-lg glass-input min-w-[200px]" defaultValue={c.remark} />
                              <button onClick={() => {
                                const remarkVal = (document.getElementById(`remarks-${c.id}`) as HTMLInputElement)?.value || "";
                                updateComplaintStatus(c.id, "REVIEWING", remarkVal);
                              }} className="px-3 py-2 rounded text-[11px] font-bold text-white btn-glow">Set Reviewing</button>
                              <button onClick={() => {
                                const remarkVal = (document.getElementById(`remarks-${c.id}`) as HTMLInputElement)?.value || "";
                                updateComplaintStatus(c.id, "RESOLVED", remarkVal);
                              }} className="px-3 py-2 rounded text-[11px] font-bold text-white transition-all" style={{
                                background: 'linear-gradient(135deg, #059669, #10b981)'
                              }}>Mark Resolved</button>
                              <button onClick={() => removeComplaint(c.id)} className="px-3 py-2 rounded text-[11px] font-bold transition-all hover:scale-105" style={{
                                background: 'rgba(239,68,68,0.08)',
                                color: '#fca5a5',
                                border: '1px solid rgba(239,68,68,0.15)'
                              }}>Delete</button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                8. AI ASSISTANT
                ═══════════════════════════════════════════════ */}
            {activeTab === "assistant" && (
              <div className="max-w-4xl mx-auto rounded-xl overflow-hidden flex flex-col h-[520px] justify-between animate-scaleIn" style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
              }}>
                <div className="p-4 flex items-center justify-between" style={{
                  background: 'rgba(10,14,26,0.8)',
                  borderBottom: '1px solid rgba(255,255,255,0.04)'
                }}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white uppercase shadow-lg relative" style={{
                      background: 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                    }}>
                      🤖
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#0a0e1a] animate-glow-pulse"></span>
                    </div>
                    <div>
                      <span className="font-bold text-sm tracking-tight text-white block">CampusBot</span>
                      <span className="text-[10px] font-bold block font-mono text-glow-emerald" style={{ color: '#34d399' }}>Live Gemini AI Assist Active</span>
                    </div>
                  </div>
                  <button onClick={() => {
                    setChatLog([{ role: "model", text: "Reset completed! How can I assist you with your campus schedule, WiFi connections, or library queries?", time: "09:00" }]);
                  }} className="text-xs font-semibold transition-colors" style={{ color: '#fca5a5' }}>Reset Chat</button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{
                  background: 'rgba(8,11,20,0.4)'
                }}>
                  {chatLog.map((c, idx) => (
                    <div key={idx} className={`flex ${c.role === "user" ? "justify-end" : "justify-start"} items-end gap-2.5 animate-chatBubble`}>
                      <div className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed font-sans ${c.role === "user" ? "rounded-br-none" : "rounded-bl-none"}`} style={c.role === "user" ? {
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        color: '#ffffff',
                        boxShadow: '0 4px 15px rgba(99,102,241,0.2)'
                      } : {
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.06)',
                        color: '#e2e8f0'
                      }}>
                        <div className="whitespace-pre-line">{c.text}</div>
                        <span className={`text-[9px] block text-right mt-1.5 ${c.role === "user" ? "text-indigo-200" : "text-slate-600"}`}>{c.time}</span>
                      </div>
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="flex justify-start animate-chatBubble">
                      <div className="p-3.5 rounded-2xl rounded-bl-none flex items-center gap-2 text-xs" style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.06)',
                        color: '#94a3b8'
                      }}>
                        <div className="flex gap-1">
                          <span className="w-2 h-2 rounded-full bg-indigo-500 typing-dot"></span>
                          <span className="w-2 h-2 rounded-full bg-indigo-500 typing-dot"></span>
                          <span className="w-2 h-2 rounded-full bg-indigo-500 typing-dot"></span>
                        </div>
                        <span>CampusBot is thinking...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="p-3 space-y-2" style={{
                  borderTop: '1px solid rgba(255,255,255,0.04)',
                  background: 'rgba(10,14,26,0.5)'
                }}>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "SSID & WiFi Connection", msg: "What is the WiFi password?" },
                      { label: "Library operates hours", msg: "When does the library close?" },
                      { label: "Residences night curfew", msg: "What are the hostel curfew hours?" },
                    ].map((q, idx) => (
                      <button key={idx} onClick={() => setChatInput(q.msg)} className="rounded px-2.5 py-1 text-[11px] text-slate-500 font-semibold transition-all duration-300 hover:text-slate-300 hover:scale-[1.03]" style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.06)'
                      }}>{q.label}</button>
                    ))}
                  </div>
                  <div className="flex gap-2 text-xs">
                    <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleChat()} placeholder="Ask CampusBot about curfew, courses, Wi-Fi password..." className="flex-1 px-4 py-2.5 rounded-full glass-input" />
                    <button onClick={handleChat} className="p-3 rounded-full flex items-center justify-center shrink-0 btn-glow text-white"><Send className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                9. MOCK DATAFILES DATABASE (ADMIN ONLY)
                ═══════════════════════════════════════════════ */}
            {activeTab === "datafiles" && session.role === "ADMIN" && (
              <div className="space-y-6 animate-fadeInUp">
                <div className="p-5 rounded-2xl text-white flex flex-col md:flex-row md:items-center justify-between gap-4" style={{
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.08))',
                  border: '1px solid rgba(99,102,241,0.15)'
                }}>
                  <div>
                    <h3 className="font-extrabold text-white text-lg tracking-tight">Virtual Class Database Console</h3>
                    <p className="text-slate-400 text-xs mt-1">This panel shows the exact structured delimiter format (`|`) of academic data lists currently synced into local memory tables.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 stagger-children">
                  {["users", "books", "complaints", "announcements"].map(ft => (
                    <div key={ft} className="glass-card-static rounded-xl overflow-hidden flex flex-col justify-between animate-fadeInUp">
                      <div className="p-4 flex justify-between items-center" style={{
                        background: 'rgba(10,14,26,0.8)',
                        borderBottom: '1px solid rgba(255,255,255,0.04)'
                      }}>
                        <span className="font-mono text-xs font-bold text-slate-300 uppercase tracking-widest">{ft}.txt database</span>
                        <button onClick={() => {
                          navigator.clipboard.writeText(renderMockFileContent(ft));
                          setAdminCopiedLog(ft);
                          setTimeout(() => setAdminCopiedLog(null), 2000);
                        }} className="px-3 py-1 rounded text-[10px] font-mono transition-all hover:scale-105" style={{
                          background: 'rgba(255,255,255,0.05)',
                          color: '#a5b4fc',
                          border: '1px solid rgba(99,102,241,0.15)'
                        }}>
                          {adminCopiedLog === ft ? "✓ Copied!" : "Copy data"}
                        </button>
                      </div>
                      <pre className="p-4 font-mono text-[10px] overflow-auto h-36 font-medium whitespace-pre-wrap leading-relaxed select-all" style={{
                        background: 'rgba(8,11,20,0.6)',
                        color: '#34d399'
                      }}>
                        {renderMockFileContent(ft)}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════
                10. PROFILE
                ═══════════════════════════════════════════════ */}
            {activeTab === "profile" && (
              <div className="max-w-xl mx-auto glass-card rounded-xl p-6 space-y-6 animate-scaleIn">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-black text-white mx-auto mb-3 relative" style={{
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    boxShadow: '0 0 30px rgba(99,102,241,0.3)'
                  }}>
                    {session.fullName.substring(0,1).toUpperCase()}
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#0a0e1a] animate-glow-pulse"></span>
                  </div>
                  <h4 className="font-bold text-white text-base leading-tight">{session.fullName}</h4>
                  <span className="text-indigo-400 text-xs font-mono font-bold block mt-1">{session.userId} · {session.role}</span>
                </div>

                <div className="pt-4 space-y-0 text-xs" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  {[
                    { label: "Academic Id", value: session.studentId },
                    { label: "Username handle", value: `@${session.username}` },
                    { label: "Email Contact", value: session.email },
                    { label: "Department Desk", value: session.department },
                    ...(session.role === "STUDENT" ? [{ label: "Current Semester", value: `${session.semester}th Semester` }] : []),
                  ].map((row, idx) => (
                    <div key={idx} className="flex justify-between py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">{row.label}</span>
                      <span className="font-semibold text-slate-300">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </main>

          <footer className="py-4 text-center text-slate-600 text-[10px] select-none" style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
            <p>SmartCampus Assistant System Platform · Designed with <Heart className="w-3 h-3 inline text-red-500" /> for Academic Excellence</p>
          </footer>

        </section>

      </div>

      {/* ═══════════════════════════════════════════════
          GLOBAL TOAST STACK
          ═══════════════════════════════════════════════ */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto rounded-xl shadow-2xl p-3.5 text-xs flex items-center gap-2.5 animate-slideIn" style={{
            background: 'rgba(15,18,30,0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.06)',
            boxShadow: `0 10px 40px rgba(0,0,0,0.5), 0 0 0 1px ${t.type === 'success' ? 'rgba(34,197,94,0.15)' : t.type === 'error' ? 'rgba(239,68,68,0.15)' : 'rgba(99,102,241,0.15)'}`,
            color: '#e2e8f0'
          }}>
            <span className="w-2 h-2 rounded-full shrink-0 animate-glow-pulse" style={{
              background: t.type === 'success' ? '#34d399' : t.type === 'error' ? '#f87171' : '#818cf8'
            }}></span>
            <span>{t.msg}</span>
          </div>
        ))}
      </div>

    </div>
  );
}
