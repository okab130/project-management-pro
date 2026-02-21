import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// TODO: Firebaseコンソールから取得した設定情報に置き換えてください
const firebaseConfig = {
  apiKey: "AIzaSyCsQ5HTfRTKS9_0asghtXtt68E-X1FDD2g",
  authDomain: "fir-prjmng.firebaseapp.com",
  projectId: "fir-prjmng",
  storageBucket: "fir-prjmng.firebasestorage.app",
  messagingSenderId: "40900523713",
  appId: "1:40900523713:web:4665d2433e6440bc37c640",
  measurementId: "G-4RZ759J9N0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;
