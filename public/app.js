import init, { configurationManquante, supabase, bucket, nomDeFichierSur } from "./common/init.js";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

// Ajout des imports Firestore
import {
  doc,
  setDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

/* -------------------------------------------------------------------------
   Les éléments de la page
------------------------------------------------------------------------- */
const ecranConnexion = document.getElementById("ecran-connexion");
const ecranAccueil = document.getElementById("ecran-accueil");
const ecranAttente = document.getElementById("ecran-attente");

const courriel = document.getElementById("courriel");
const motdepasse = document.getElementById("motdepasse");
const message = document.getElementById("message");
const identite = document.getElementById("identite");

const boutonConnexion = document.getElementById("connexion");
const boutonInscription = document.getElementById("inscription");
const boutonDeconnexion = document.getElementById("deconnexion");

// Éléments du formulaire Firestore & Supabase Avatar
const evaluationForm = document.getElementById("evaluationForm");
const messageSauvegarde = document.getElementById("message-sauvegarde");
const avatarInput = document.getElementById("avatarInput");
const avatarPreview = document.getElementById("avatarPreview");

// Variable temporaire pour stocker le fichier image sélectionné
let fichierSelectionne = null;

/* -------------------------------------------------------------------------
   Démarrage
------------------------------------------------------------------------- */
if (configurationManquante()) {
  ecranAttente.innerHTML = "<p>Configuration Firebase manquante.</p>";
} else {
  demarrer();
}

function demarrer() {
  const { auth, db } = init();

  onAuthStateChanged(auth, async (utilisateur) => {
    ecranAttente.hidden = true;

    if (utilisateur) {
      identite.textContent = utilisateur.email;
      ecranConnexion.hidden = true;
      ecranAccueil.hidden = false;

      // Charger les données Firestore de l'utilisateur (incluant l'avatar)
      await chargerDonnees(utilisateur.uid, db);
    } else {
      ecranAccueil.hidden = true;
      ecranConnexion.hidden = false;
      motdepasse.value = "";
      fichierSelectionne = null;
      if (avatarPreview) avatarPreview.src = "https://via.placeholder.com/100";
      if (evaluationForm) evaluationForm.reset();
    }
  });

  /* ---------- GESTION DE L'APERÇU DE L'AVATAR ---------- */
  if (avatarInput) {
    avatarInput.addEventListener("change", (e) => {
      const fichier = e.target.files[0];
      if (fichier) {
        fichierSelectionne = fichier;
        const lecteur = new FileReader();
        lecteur.onload = (event) => {
          avatarPreview.src = event.target.result;
        };
        lecteur.readAsDataURL(fichier);
      }
    });
  }

  /* ---------- CONNEXION ---------- */
  boutonConnexion.addEventListener("click", () => {
    if (!champsRemplis()) return;
    afficherMessage("Connexion en cours…");
    boutonConnexion.disabled = true;

    signInWithEmailAndPassword(auth, courriel.value.trim(), motdepasse.value)
      .then((identifiants) => console.log("Connecté :", identifiants.user.email))
      .catch((erreur) => afficherMessage(traduire(erreur.code), "erreur"))
      .finally(() => boutonConnexion.disabled = false);
  });

  /* ---------- INSCRIPTION ---------- */
  boutonInscription.addEventListener("click", () => {
    if (!champsRemplis()) return;
    afficherMessage("Création du compte…");
    boutonInscription.disabled = true;

    createUserWithEmailAndPassword(auth, courriel.value.trim(), motdepasse.value)
      .then((identifiants) => console.log("Compte créé :", identifiants.user.email))
      .catch((erreur) => afficherMessage(traduire(erreur.code), "erreur"))
      .finally(() => boutonInscription.disabled = false);
  });

  /* ---------- DÉCONNEXION ---------- */
  boutonDeconnexion.addEventListener("click", () => {
    signOut(auth)
      .then(() => {
        console.log("Déconnecté");
        afficherMessage("");
      })
      .catch((erreur) => console.error(erreur));
  });

  /* ---------- SAUVEGARDE FIRESTORE & SUPABASE STORAGE ---------- */
  if (evaluationForm) {
    evaluationForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const utilisateur = auth.currentUser;
      if (!utilisateur) return;

      try {
        afficherMessageSauvegarde("Sauvegarde en cours...", "neutre");

        let avatarUrl = avatarPreview.src; // Conserve l'URL existante par défaut

        // 1. Si une nouvelle image a été sélectionnée, on l'uploade sur Supabase
        if (fichierSelectionne) {
          const nomFichierUnique = `objets/${utilisateur.uid}_${nomDeFichierSur(fichierSelectionne.name)}`;
          
          const { data: uploadData, error: uploadError } = await bucket.upload(nomFichierUnique, fichierSelectionne, {
            upsert: true
          });

          if (uploadError) throw uploadError;

          // Récupération de l'URL publique de l'image Supabase
          const { data: urlData } = bucket.getPublicUrl(nomFichierUnique);
          avatarUrl = urlData.publicUrl;
        }

        // 2. Construction des blocs de données
        const rigueur = {};
        for (let i = 1; i <= 8; i++) {
          rigueur[`rig${i}`] = evaluationForm.elements[`rig${i}`]?.value || "";
        }

        const autonomie = {};
        for (let i = 1; i <= 8; i++) {
          autonomie[`aut${i}`] = evaluationForm.elements[`aut${i}`]?.value || "";
        }

        const data = {
          nom: document.getElementById('nomComplet')?.value || "",
          session: document.getElementById('sessionActuelle')?.value || "Automne 2026",
          defis: document.getElementById('defisSession')?.value || "",
          avatarUrl: avatarUrl, // Stockage de l'URL Supabase dans Firestore
          rigueur: rigueur,
          autonomie: autonomie,
          derniereMiseAJour: new Date().toISOString()
        };

        // 3. Sauvegarde globale dans Firestore
        await setDoc(doc(db, "evaluations", utilisateur.uid), data);
        
        // Réinitialisation de la variable de sélection temporaire après succès
        fichierSelectionne = null;
        afficherMessageSauvegarde("Fiche et image enregistrées avec succès !", "succes");

      } catch (erreur) {
        console.error(erreur);
        afficherMessageSauvegarde("Erreur lors de la sauvegarde.", "erreur");
      }
    });
  }

  /* ---------- CHARGEMENT DES DONNÉES DEPUIS FIRESTORE ---------- */
  async function chargerDonnees(uid, db) {
    try {
      const docSnap = await getDoc(doc(db, "evaluations", uid));
      if (docSnap.exists()) {
        const data = docSnap.data();

        if (document.getElementById('nomComplet')) document.getElementById('nomComplet').value = data.nom || "";
        if (document.getElementById('sessionActuelle')) document.getElementById('sessionActuelle').value = data.session || "Automne 2026";
        if (document.getElementById('defisSession')) document.getElementById('defisSession').value = data.defis || "";
        
        // Affichage de l'image de profil enregistrée s'il y en a une
        if (data.avatarUrl && avatarPreview) {
          avatarPreview.src = data.avatarUrl;
        }

        if (data.rigueur && evaluationForm) {
          for (let i = 1; i <= 8; i++) {
            if (data.rigueur[`rig${i}`] && evaluationForm.elements[`rig${i}`]) {
              evaluationForm.elements[`rig${i}`].value = data.rigueur[`rig${i}`];
            }
          }
        }

        if (data.autonomie && evaluationForm) {
          for (let i = 1; i <= 8; i++) {
            if (data.autonomie[`aut${i}`] && evaluationForm.elements[`aut${i}`]) {
              evaluationForm.elements[`aut${i}`].value = data.autonomie[`aut${i}`];
            }
          }
        }
      }
    } catch (erreur) {
      console.error("Erreur de chargement Firestore :", erreur);
    }
  }

  /* ---------- FONCTIONS UTILITAIRES ---------- */
  function champsRemplis() {
    if (courriel.value.trim() === "" || motdepasse.value === "") {
      afficherMessage("Remplissez les deux champs.", "erreur");
      return false;
    }
    return true;
  }

  function afficherMessage(texte, type) {
    message.textContent = texte;
    message.className = "message" + (type ? " " + type : "");
  }

  function afficherMessageSauvegarde(texte, type) {
    if (!messageSauvegarde) return;
    messageSauvegarde.textContent = texte;
    messageSauvegarde.className = "message " + (type || "");
    if (type === "succes") {
      setTimeout(() => { messageSauvegarde.textContent = ""; }, 3000);
    }
  }

  function traduire(code) {
    const messages = {
      "auth/invalid-email": "Cette adresse courriel n'est pas valide.",
      "auth/invalid-credential": "Courriel ou mot de passe incorrect.",
      "auth/wrong-password": "Courriel ou mot de passe incorrect.",
      "auth/user-not-found": "Aucun compte ne correspond à ce courriel.",
      "auth/email-already-in-use": "Un compte existe déjà avec ce courriel.",
      "auth/weak-password": "Le mot de passe doit faire au moins 6 caractères.",
      "auth/too-many-requests": "Trop de tentatives. Réessayez dans quelques minutes.",
      "auth/network-request-failed": "Connexion au réseau impossible.",
      "auth/operation-not-allowed": "Le fournisseur « Adresse e-mail/Mot de passe » n'est pas activé dans la console Firebase.",
    };

    return messages[code] || ("Erreur : " + code);
  }
}