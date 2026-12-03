import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { initializeFirestore } from 'firebase/firestore';

const app = initializeApp({
  projectId: "nutri-a0344",
  appId: "1:436981469347:web:9f16b294d096a77a736f16",
  apiKey: "AIzaSyBtcwGOJG4xfjJsqoUdEjdAFeEgO5yf8Q4",
  authDomain: "nutri-a0344.firebaseapp.com",
  databaseURL: "(default)"
});

const db = initializeFirestore(app, {
  localCache: undefined
}, "ai-studio-ec05cf46-a8aa-4bcb-a33c-fd8e9aa9c5b6");

async function run() {
  const q = query(collection(db, 'users'), where('email', '==', 'carmenvherrera01@gmail.com'));
  const snap = await getDocs(q);
  snap.forEach(d => console.log(d.id, d.data()));
  process.exit(0);
}
run();
