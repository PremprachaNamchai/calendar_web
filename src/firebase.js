// Import the functions you need from the SDKs you need
import { getAuth} from 'firebase/auth';
import { getFirestore } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBMq4tEOGUtqHi-8K5w_Y5qRuWzNt48xyE",
  authDomain: "my-calendar-app-4561a.firebaseapp.com",
  projectId: "my-calendar-app-4561a",
  storageBucket: "my-calendar-app-4561a.firebasestorage.app",
  messagingSenderId: "1041020897013",
  appId: "1:1041020897013:web:5f9c0916178d1150daa7bc",
  measurementId: "G-SMYBH8KR66"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;