// Bundled into js/vendor/firebase.js: npx esbuild tools/firebase-entry.js --bundle --minify --format=esm --outfile=js/vendor/firebase.js
export { initializeApp } from "firebase/app";
export { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithCredential, signOut, connectAuthEmulator } from "firebase/auth";
export { getFirestore, collection, doc, getDocs, runTransaction, connectFirestoreEmulator } from "firebase/firestore/lite";
