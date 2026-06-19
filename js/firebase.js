// js/firebase.js
// Conexión principal con Firebase para Street Studio

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDr9eoKlE0hy6hJaztTgDtQ5LZQwoPoytY",
  authDomain: "street-studio-f99e2.firebaseapp.com",
  projectId: "street-studio-f99e2",
  storageBucket: "street-studio-f99e2.firebasestorage.app",
  messagingSenderId: "295963638097",
  appId: "1:295963638097:web:1d3e79975285770ff0bb70"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

console.log("Firebase conectado correctamente");
