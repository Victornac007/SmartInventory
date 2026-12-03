import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs, doc, getDoc, signInWithEmailAndPassword } from 'firebase/firestore';
// Need auth to test rules! But we don't have password.
