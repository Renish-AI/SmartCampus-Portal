import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAYUpipNqciLHEjLeoP7I3mjskYfnwMxSM",
  authDomain: "lms-ai-c0b60.firebaseapp.com",
  databaseURL: "https://lms-ai-c0b60-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "lms-ai-c0b60",
  storageBucket: "lms-ai-c0b60.firebasestorage.app",
  messagingSenderId: "726047488978",
  appId: "1:726047488978:web:3fa1a7ec80effbcb0d660b"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
