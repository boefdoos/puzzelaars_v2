import { initializeApp, getApps } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: 'AIzaSyDbDBDthwZiqRJNtCjhhfPV28ijoRDjlvU',
  authDomain: 'de-puzzel.firebaseapp.com',
  projectId: 'de-puzzel',
  storageBucket: 'de-puzzel.firebasestorage.app',
  messagingSenderId: '995719179078',
  appId: '1:995719179078:web:5d33b215d15ac57f72d347',
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
export const db = getFirestore(app)
export const auth = getAuth(app)
