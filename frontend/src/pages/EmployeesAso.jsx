import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getEmployeeById } from "../services/employee.service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, User, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";

const EmployeesAso = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  // Buscar dados do colaborador
  const fetchEmployeeData = async () => {
    try {
      const employeeData = await getEmployeeById(id);
      setEmployee(employeeData);
      console.log("Dados do colaborador carregados:", employeeData);
    } catch (error) {
      console.error("Erro ao buscar dados do colaborador:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeData();
  }, [id, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Carregando dados do colaborador...</p>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Colaborador não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header com informações do colaborador - Mesmo layout da página EPI */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Stethoscope className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                ASOs do Colaborador
              </h1>
              <p className="text-sm font-medium text-muted-foreground">
                {employee?.name || 'Colaborador'}
              </p>
            </div>
          </div>

          {/* Botão de voltar posicionado ao lado do título */}
          <Link to={`/employees-epi-history/${id}`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para Ficha de EPI
            </Button>
          </Link>
        </div>
        {employee && (
          <div className="flex items-center space-x-4 ml-11">
            <Badge variant="outline" className="font-medium">
              Mat: {employee.matricula}
            </Badge>
            <Badge variant={employee.status === 'ativo' ? 'default' : 'secondary'} className="font-medium">
              {employee.status === 'ativo' ? 'Ativo' : 'Inativo'}
            </Badge>
          </div>
        )}
      </div>



      {/* Card principal com conteúdo dos ASOs */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Atestados de Saúde Ocupacional (ASO)</span>
          </CardTitle>
          <CardDescription>
            Histórico completo dos exames ocupacionais realizados por {employee.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Stethoscope className="mx-auto h-12 w-12" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
            <p className="text-gray-500 mb-4">
              A funcionalidade de ASOs estará disponível em breve.
            </p>
            <div className="flex items-center justify-center space-x-2">
              <Badge variant="secondary">
                Colaborador: {employee.name}
              </Badge>
              <Badge variant="outline">
                Mat: {employee.matricula}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeesAso;
