import { useState } from 'react';
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { auth, db } from '../firebase-config'; // Certifique-se de que o caminho está correto
import { doc, getDoc } from "firebase/firestore";

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault(); // Prevenir o comportamento padrão do formulário

    try {
      console.log("Tentando login com credenciais:", { email, password });

      // Realiza a autenticação
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log("UID do usuário autenticado:", user.uid);

      // Busca o documento no Firestore pelo UID
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        console.log("Documento do Firestore encontrado:", userData);

        // Redirecionar com base no tipo do usuário
        if (userData.type === "master") {
          console.log("Redirecionando para /master-dashboard");
          navigate("/master-dashboard");
        } else if (userData.type === "common") {
          console.log("Redirecionando para /employees");
          navigate("/employees");
        } else {
          console.error("Tipo de usuário desconhecido:", userData.type);
          alert("Tipo de usuário desconhecido.");
        }
      } else {
        console.error("Usuário não encontrado no Firestore:", user.uid);
        alert("Usuário não encontrado no Firestore.");
      }
    } catch (error) {
      console.error("Erro durante o login:", error.message);
      alert("Erro ao realizar login: " + error.message);
    }
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-[#EFEFEF]">
      {/* Logo */}
      <div className="h-1/5 flex items-center justify-center text-5xl font-bold text-[#257738]">
        <h1>SSESMT</h1>
      </div>

      {/* Formulário */}
      <div className="flex flex-col items-center justify-center h-3/5">
        <div className="bg-white p-8 shadow-md w-[400px] rounded-xl">
          <h2 className="text-center text-lg font-semibold mb-2 text-gray-500">
            Seja bem-vindo ao SSESMT
          </h2>
          <p className="text-center text-sm mb-8 text-gray-500">
            Faça login para continuar
          </p>

          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label htmlFor="email" className="block text-gray-500 text-sm">
                Email<span className="text-red-500 text-lg">*</span>
              </label>
              <input
                type="email"
                id="email"
                className="border w-full p-3 rounded-xl text-sm cursor-pointer"
                placeholder="Digite seu email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="mb-4 relative">
              <label htmlFor="password" className="block text-gray-500 text-sm">
                Senha<span className="text-red-500 text-lg">*</span>
              </label>
              <input
                type="password"
                id="password"
                className="border w-full p-3 rounded-xl text-sm cursor-pointer"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#E7F8F4] text-[#257738] text-sm py-3 px-4 rounded-xl"
            >
              Entrar
            </button>
          </form>

          <div className="flex items-center justify-center mt-6">
            <a
              href="https://w.app/f4Tct1"
              target="blank"
              rel="noopener noreferrer"
            >
              <span className="text-sm text-[#257738]">
                Esqueci minha senha
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="h-1/5 w-96 flex flex-col items-center justify-end">
        <p className="text-xs font-light text-gray-500">SSESMT&reg; - 2024</p>
        <p className="text-xs font-light text-gray-500 pb-6">
          contato@ssesmt.com.br
        </p>
      </div>
    </div>
  );
};

export default Login;
