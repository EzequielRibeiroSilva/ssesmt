import { useState, useEffect } from "react";
import { createUserWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase-config";

//components
import Header from "../components/Header";

const MasterDashboard = () => {
  const [showModal, setShowModal] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formData, setFormData] = useState({
    empresa: "",
    cnpj: "",
    email: "",
    senha: "",
    status: "ativo",
  });
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch companies from Firestore
  const fetchCompanies = async () => {
    const querySnapshot = await getDocs(collection(db, "users"));
    const fetchedCompanies = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    setCompanies(fetchedCompanies);
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.senha
      );
      const uid = userCredential.user.uid;

      const companyDoc = {
        empresa: formData.empresa,
        cnpj: formData.cnpj,
        email: formData.email,
        status: formData.status,
        type: "common",
      };
      await setDoc(doc(db, "users", uid), companyDoc);

      await fetchCompanies();

      setFormData({
        empresa: "",
        cnpj: "",
        email: "",
        senha: "",
        status: "ativo",
      });
      setShowModal(false);
      setSuccessMessage("Empresa criada com sucesso!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      console.error("Erro ao criar empresa:", error.message);
      alert("Erro ao criar empresa. Verifique os dados e tente novamente.");
    }
  };

  const handleResetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
      alert("E-mail de redefinição de senha enviado com sucesso!");
    } catch (error) {
      console.error("Erro ao enviar e-mail de redefinição de senha:", error.message);
      alert("Erro ao enviar e-mail de redefinição de senha. Tente novamente.");
    }
  };

  return (
    <div className="max-w-[1366px] h-screen mx-auto">

      {/* header */}
      <Header/>

      <div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#E7F8F4] text-[#257738] px-4 py-2 rounded font-semibold mt-10"
        >
          Cadastrar Nova Empresa
        </button>
      </div>

      {successMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mt-4">
          <p>{successMessage}</p>
        </div>
      )}

      <div>
        {companies.length === 0 ? (
          <div className="text-center my-4">
            <p>Não há empresas cadastradas.</p>
          </div>
        ) : (
          <div className="max-w-[1366px] mt-[20px] rounded-lg border border-gray-200">
            <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm overflow-x-auto rounded-lg">
              <thead className="ltr:text-left rtl:text-right">
                <tr>
                  <th className="py-4 pl-2 font-medium text-gray-900">Empresa</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">CNPJ</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Email</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Status</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Tipo de Usuário</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Ações</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => (
                  <tr key={company.id}>
                    <td className="py-4 pl-2 text-gray-900">{company.empresa}</td>
                    <td className="py-4 pl-2 text-gray-900">{company.cnpj}</td>
                    <td className="py-4 pl-2 text-gray-900">{company.email}</td>
                    <td className="py-4 pl-2 text-gray-900">{company.status}</td>
                    <td className="py-4 pl-2 text-gray-900">{company.type}</td>
                    <td className="py-4 pl-2">
                      <button
                        onClick={() => handleResetPassword(company.email)}
                        className="bg-blue-500 text-white px-2 py-1 rounded"
                      >
                        Redefinir Senha
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center">
          <div className="bg-white p-8 rounded-lg">
            <form onSubmit={handleSave}>
              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="empresa">
                  Empresa:
                </label>
                <input
                  type="text"
                  id="empresa"
                  name="empresa"
                  value={formData.empresa}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="cnpj">
                  CNPJ:
                </label>
                <input
                  type="text"
                  id="cnpj"
                  name="cnpj"
                  value={formData.cnpj}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="email">
                  Email:
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="senha">
                  Senha:
                </label>
                <input
                  type="password"
                  id="senha"
                  name="senha"
                  value={formData.senha}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="status">
                  Status:
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Bloqueado</option>
                </select>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-gray-200 px-4 py-2 rounded-md mr-2"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 text-white px-4 py-2 rounded-md"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterDashboard;
