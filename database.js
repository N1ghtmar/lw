// js/database.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBGVUI5kzXjxuJmuxrjbmSaOg8_xC-XJfM",
  authDomain: "loss-n-war.firebaseapp.com",
  projectId: "loss-n-war",
  storageBucket: "loss-n-war.firebasestorage.app",
  messagingSenderId: "8335014059",
  appId: "1:8335014059:web:3622d2ac6447c4254edfee"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);