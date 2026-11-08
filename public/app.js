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

// Sections de la fiche : clé Firestore, préfixe des boutons radio, nombre de critères, zone « Défis »
const SECTIONS = [
  { cle: "rigueur", prefixe: "rig", nb: 8, defisId: "defisSessionRigueurScientifique" },
  { cle: "autonomie", prefixe: "aut", nb: 8, defisId: "defisSessionAutonomie" },
  { cle: "sensCritique", prefixe: "crit", nb: 6, defisId: "defisSessionSensCritique" },
  { cle: "collaboration", prefixe: "col", nb: 7, defisId: "defisSessionCollaboration" }
];

// Variable temporaire pour stocker le fichier image sélectionné
let fichierSelectionne = null;
// Dernière URL d'avatar réellement enregistrée (jamais l'aperçu local en base64)
let avatarUrlEnregistree = "";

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
      avatarUrlEnregistree = "";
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

      afficherMessageSauvegarde("Sauvegarde en cours...", "neutre");

      // Conserve l'URL déjà enregistrée par défaut
      let avatarUrl = avatarUrlEnregistree;
      let imageEchouee = false;

      // 1. Si une nouvelle image a été sélectionnée, on tente de l'uploader sur Supabase.
      //    Un échec ici n'empêche PAS la sauvegarde de la fiche.
      if (fichierSelectionne) {
        try {
          const nomFichierUnique = `objets/${utilisateur.uid}_${nomDeFichierSur(fichierSelectionne.name)}`;

          const { error: uploadError } = await bucket.upload(nomFichierUnique, fichierSelectionne, {
            upsert: true
          });
          if (uploadError) throw uploadError;

          // Récupération de l'URL publique de l'image Supabase
          const { data: urlData } = bucket.getPublicUrl(nomFichierUnique);
          avatarUrl = urlData.publicUrl;
        } catch (erreurImage) {
          console.error("Échec de l'envoi de l'image :", erreurImage);
          imageEchouee = true;
        }
      }

      try {
        // 2. Construction des blocs de données
        const data = {
          nomCompletEleve : document.getElementById('nomCompletEleve')?.value || "",
          nomProfesseur: document.getElementById('nomProfesseur')?.value.trim() || "",
          session: document.getElementById('sessionActuelle')?.value || "Automne 2026",
          cours: evaluationForm.elements['cours1']?.value || "",
          avatarUrl: avatarUrl, // Stockage de l'URL Supabase dans Firestore
          defis: {},
          derniereMiseAJour: new Date().toISOString()
        };

        for (const section of SECTIONS) {
          const reponses = {};
          for (let i = 1; i <= section.nb; i++) {
            reponses[`${section.prefixe}${i}`] = evaluationForm.elements[`${section.prefixe}${i}`]?.value || "";
          }
          data[section.cle] = reponses;
          data.defis[section.cle] = document.getElementById(section.defisId)?.value || "";
        }

        // 3. Sauvegarde globale dans Firestore
        await setDoc(doc(db, "evaluations", utilisateur.uid), data);
        
        avatarUrlEnregistree = avatarUrl;

        if (imageEchouee) {
          // On garde fichierSelectionne pour retenter l'envoi à la prochaine sauvegarde
          afficherMessageSauvegarde("Fiche enregistrée, mais l'image n'a pas pu être envoyée. Réessayez plus tard.", "erreur");
        } else {
          fichierSelectionne = null;
          afficherMessageSauvegarde("Fiche enregistrée avec succès !", "succes");
        }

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

        if (document.getElementById('nomCompletEleve')) document.getElementById('nomCompletEleve').value = data.nomCompletEleve || "";
        if (document.getElementById('nomProfesseur')) document.getElementById('nomProfesseur').value = data.nomProfesseur || "";
        if (document.getElementById('sessionActuelle')) document.getElementById('sessionActuelle').value = data.session || "Automne 2026";
        if (data.cours && evaluationForm?.elements['cours1']) {
          evaluationForm.elements['cours1'].value = data.cours;
        }

        // Affichage de l'image de profil enregistrée s'il y en a une
        // (on ignore une ancienne image base64 qui aurait pu être enregistrée par erreur)
        if (data.avatarUrl && data.avatarUrl.startsWith("http")) {
          avatarUrlEnregistree = data.avatarUrl;
          if (avatarPreview) avatarPreview.src = data.avatarUrl;
        }

        for (const section of SECTIONS) {
          const reponses = data[section.cle];
          if (reponses && evaluationForm) {
            for (let i = 1; i <= section.nb; i++) {
              const nom = `${section.prefixe}${i}`;
              if (reponses[nom] && evaluationForm.elements[nom]) {
                evaluationForm.elements[nom].value = reponses[nom];
              }
            }
          }
          const zoneDefis = document.getElementById(section.defisId);
          if (zoneDefis && data.defis && typeof data.defis === "object") {
            zoneDefis.value = data.defis[section.cle] || "";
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