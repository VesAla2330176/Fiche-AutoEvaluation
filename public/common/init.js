import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.1/+esm";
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

const SUPABASE_URL = "https://olmfahsgnbkjqqhzwwbv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_79tfM2putmX5xK86RXiCPw_u5hqkG5b";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const bucket = supabase.storage.from("collection");

export function nomDeFichierSur(nom) {
  return nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]/g, "_");
}

/* Petit utilitaire : la configuration a-t-elle bien été collée ?
   Sans cela, une configuration oubliée donne une page silencieuse. */
export function configurationManquante() {
  return firebaseConfig.projectId.includes("À_REMPLACER");
}
