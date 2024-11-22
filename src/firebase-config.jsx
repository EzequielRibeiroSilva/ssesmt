// firebase-config.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // Para usar o Firestore Database
import { getAuth } from "firebase/auth"; // Para usar a autenticação do Firebase

// Configuração do Firebase que você recebeu
const firebaseConfig = {
  apiKey: "AIzaSyCk3cVH-UiI8CU0YqdOxq0lH3Pkift2P9U",
  authDomain: "ssesmt-2817e.firebaseapp.com",
  projectId: "ssesmt-2817e",
  storageBucket: "ssesmt-2817e.firebasestorage.app",
  messagingSenderId: "373503267421",
  appId: "1:373503267421:web:72ad19a503072a025673b4"
};

// Inicialização do Firebase
const app = initializeApp(firebaseConfig);

// Inicialização dos serviços do Firebase
const db = getFirestore(app); // Inicializa e exporta o Firestore
const auth = getAuth(app); // Inicializa e exporta a autenticação

// Exportação dos módulos para uso em outros arquivos
export { app, db, auth };

