import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Stethoscope, ClipboardList } from "lucide-react";

const ProgramasSst = () => {
  const [activeTab, setActiveTab] = useState('pgr');

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Programas SST</h1>
          <p className="text-muted-foreground">
            Gestão integrada de PGR, PCMSO e ASO para compliance em Segurança e Saúde do Trabalho
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pgr">PGR</TabsTrigger>
          <TabsTrigger value="pcmso">PCMSO</TabsTrigger>
        </TabsList>

        {/* Aba PGR */}
        <TabsContent value="pgr" className="space-y-6">
          {/* Header da aba */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold">Programa de Gerenciamento de Riscos</h2>
              <p className="text-sm text-muted-foreground">
                Gerencie os documentos PGR e associe riscos às funções da empresa
              </p>
            </div>
          </div>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>PGR - Programa de Gerenciamento de Riscos</span>
              </CardTitle>
              <CardDescription>
                Documentos normativos que estabelecem diretrizes para identificação e controle de riscos ocupacionais
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <ClipboardList className="mx-auto h-12 w-12" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
                <p className="text-gray-500">
                  A funcionalidade de PGR estará disponível em breve.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba PCMSO */}
        <TabsContent value="pcmso" className="space-y-6">
          {/* Header da aba */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold">Programa de Controle Médico de Saúde Ocupacional</h2>
              <p className="text-sm text-muted-foreground">
                Gerencie os documentos PCMSO e controle os exames médicos ocupacionais
              </p>
            </div>
          </div>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Stethoscope className="h-5 w-5" />
                <span>PCMSO - Programa de Controle Médico de Saúde Ocupacional</span>
              </CardTitle>
              <CardDescription>
                Documentos que estabelecem diretrizes para controle médico e exames ocupacionais dos colaboradores
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Stethoscope className="mx-auto h-12 w-12" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
                <p className="text-gray-500">
                  A funcionalidade de PCMSO estará disponível em breve.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProgramasSst;
