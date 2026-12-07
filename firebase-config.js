import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBqB3Pz_x_28IZQpdqlHaiTBVNUbr3d-Nk",
  authDomain: "jeudelire-90412.firebaseapp.com",
  projectId: "jeudelire-90412",
  storageBucket: "jeudelire-90412.firebasestorage.app",
  messagingSenderId: "493818269077",
  appId: "1:493818269077:web:e72b674e74669498153a9c"
};

export const ADMIN_EMAIL = "quentwax76@gmail.com";
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
