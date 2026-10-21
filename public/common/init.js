import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD90DIARI8JjLQEgfrIj8NsBd5rhvKDDLE",
  authDomain: "lab2-2e559.firebaseapp.com",
  projectId: "lab2-2e559",
  storageBucket: "lab2-2e559.firebasestorage.app",
  messagingSenderId: "1079078394628",
  appId: "1:1079078394628:web:c5242d0c4943867f7a4e51"
};

export default function init() {
  const app  = initializeApp(firebaseConfig);
  const auth = getAuth();
  const db = getFirestore(app);

  return { auth, db };
}

/* Petit utilitaire : la configuration a-t-elle bien été collée ?
   Sans cela, une configuration oubliée donne une page silencieuse. */
export function configurationManquante() {
  return firebaseConfig.projectId.includes("À_REMPLACER");
}
