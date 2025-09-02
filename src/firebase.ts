// Imports from the firebase SDK
import { initializeApp } from "firebase/app"; // core library 
import { getFirestore } from "firebase/firestore";  // firestore for readin and writing 
import { getAuth } from "firebase/auth"; // account management
// Note: Storage removed to avoid costs - using Firestore for audio storage

// firebase config object from the console (has all the credentials)
const firebaseConfig = {
  apiKey: "AIzaSyBUqKbc-Jxi1-g-3cCQEvP59OMqz-YVmW4",
  authDomain: "edouniverse-c0b2c.firebaseapp.com",
  projectId: "edouniverse-c0b2c",
  storageBucket: "edouniverse-c0b2c.firebasestorage.app",
  messagingSenderId: "585473942837",
  appId: "1:585473942837:web:8c4b01f69339199c4c987c",
  measurementId: "G-FHRZ9EHPTE"
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Export the services so other files can use them
export const db = getFirestore(app);       // Firestore database
export const auth = getAuth(app);          // Authentication
// export const storage = getStorage(app); // Removed to avoid costs