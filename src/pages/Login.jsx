import { useState } from 'react';
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { auth, db } from '../firebase-config';
import { doc, getDoc } from "firebase/firestore";

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.type === "master") {
          navigate("/master-dashboard");
        } else if (userData.type === "common") {
          navigate("/employees");
        }
      }
    } catch (error) {
      alert("Erro ao realizar login: " + error.message);
    }
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="h-1/5 flex items-center justify-center text-4xl font-bold text-[#257738] ">
        <h1 className='font-sans'>SSESMT</h1>
      </div>

      <div className="flex flex-col items-center justify-center h-3/5 w-full max-w-sm p-6 bg-white rounded-lg shadow-lg">

      
        <h2 className="text-center text-xl  font-semibold mb-4 text-gray-700">
          Seja bem-vindo ao SSESMT
        </h2>
        <p className="text-center text-sm mb-6 text-gray-500 ">
          Faça login para continuar
        </p>

        <form onSubmit={handleLogin} className="w-full">
          <div className="mb-4">
            <label htmlFor="email" className="block font-medium text-sm mb-2">Email</label>
            <input
              type="email"
              id="email"
              className="flex items-center justify-between transition-colors shadow-sm text-base py-2 px-4 bg-transparent border-input border rounded-md w-full h-9 md:text-sm focus:outline-none"
              placeholder="Digite seu email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="password" className="block font-medium text-sm mb-2">Senha</label>
            <input
              type="password"
              id="password"
              className="flex items-center justify-between transition-colors shadow-sm text-base py-2 px-4 bg-transparent border-input border rounded-md w-full h-9 md:text-sm focus:outline-none"
              placeholder="Digite sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mt-4 hover:bg-[#257738] hover:text-white"

          >
            Entrar
          </button>
        </form>

        <div className="flex items-center justify-center mt-6">
          <a href="https://w.app/f4Tct1" target="_blank" rel="noopener noreferrer" className="text-sm  hover:underline">
            Esqueci minha senha
          </a>
        </div>
      </div>

      <div className="h-1/5 w-full flex flex-col items-center justify-end">
        <p className="text-xs font-light text-gray-500">SSESMT&reg; - 2024</p>
        <p className="text-xs font-light text-gray-500 pb-6">contato@ssesmt.com.br</p>
      </div>
    </div>
  );
};

export default Login;
