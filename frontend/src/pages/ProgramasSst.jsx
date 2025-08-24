import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const ProgramasSst = () => {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Programas SST</h1>
        <p className="text-gray-600 mt-2">
          Gestão integrada de PGR, PCMSO e ASO para compliance em Segurança e Saúde do Trabalho
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Programas SST</CardTitle>
          <CardDescription>
            Esta funcionalidade está em desenvolvimento. Em breve você poderá gerenciar todos os programas de SST da sua empresa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
            <p className="text-gray-500">
              A funcionalidade de Programas SST estará disponível em breve.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProgramasSst;
