import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { HardHat, TrendingUp, ExternalLink, Award } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const EpiRanking = ({ data }) => {
  const navigate = useNavigate();
  
  // Dados padrão caso não haja dados
  const defaultData = {
    ranking: [],
    totalEpis: 0,
    totalDeliveries: 0,
    period: 30
  };

  const stats = data?.data || defaultData;
  const ranking = stats.ranking || [];

  // Função para obter cor baseada na posição
  const getRankingColor = (position) => {
    switch (position) {
      case 1:
        return { color: 'text-yellow-600', bgColor: 'bg-yellow-100', medal: '🥇' };
      case 2:
        return { color: 'text-gray-600', bgColor: 'bg-gray-100', medal: '🥈' };
      case 3:
        return { color: 'text-orange-600', bgColor: 'bg-orange-100', medal: '🥉' };
      default:
        return { color: 'text-blue-600', bgColor: 'bg-blue-100', medal: null };
    }
  };

  // Função para calcular porcentagem baseada no maior valor
  const calculatePercentage = (value, maxValue) => {
    if (!maxValue || maxValue === 0) return 0;
    return Math.round((value / maxValue) * 100);
  };

  // Encontrar o maior valor para calcular porcentagens
  const maxDeliveries = Math.max(...ranking.map(item => item.totalDeliveries || 0), 1);

  // Navegar para página de EPIs
  const handleViewEquipment = () => {
    navigate('/equipment');
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center space-x-2">
              <Award className="h-5 w-5 text-yellow-600" />
              <span>Ranking de EPIs</span>
            </CardTitle>
            <CardDescription>
              EPIs mais utilizados nos últimos {stats.period || 30} dias
            </CardDescription>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleViewEquipment}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Ver EPIs
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Resumo geral */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-lg font-bold text-blue-600">{stats.totalEpis || 0}</div>
            <div className="text-xs text-blue-600">EPIs Cadastrados</div>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-lg font-bold text-green-600">{stats.totalDeliveries || 0}</div>
            <div className="text-xs text-green-600">Entregas no Período</div>
          </div>
        </div>

        {/* Ranking de EPIs */}
        {ranking.length === 0 ? (
          <div className="text-center py-8">
            <HardHat className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-muted-foreground">Nenhuma entrega registrada</p>
            <p className="text-xs text-muted-foreground mt-1">O ranking aparecerá após as primeiras entregas</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ranking.slice(0, 8).map((item, index) => {
              const position = index + 1;
              const rankingStyle = getRankingColor(position);
              const percentage = calculatePercentage(item.totalDeliveries, maxDeliveries);
              
              return (
                <div 
                  key={index} 
                  className="border border-border rounded-lg p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    {/* Posição e medalha */}
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${rankingStyle.bgColor}`}>
                      {rankingStyle.medal ? (
                        <span className="text-lg">{rankingStyle.medal}</span>
                      ) : (
                        <span className={`text-sm font-bold ${rankingStyle.color}`}>
                          {position}
                        </span>
                      )}
                    </div>

                    {/* Informações do EPI */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <HardHat className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium truncate">
                          {item.description || 'EPI não especificado'}
                        </span>
                        {position <= 3 && (
                          <Badge variant="secondary" className="text-xs">
                            Top {position}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-muted-foreground mt-1">
                        CA: {item.ca || 'N/A'} • {item.protectionType || 'Tipo não especificado'}
                      </div>

                      {/* Barra de progresso */}
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Entregas</span>
                          <span className="font-medium">{item.totalDeliveries || 0}</span>
                        </div>
                        <Progress value={percentage} className="h-2" />
                      </div>

                      {/* Estatísticas adicionais */}
                      <div className="grid grid-cols-2 gap-4 mt-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Colaboradores: </span>
                          <span className="font-medium">{item.uniqueEmployees || 0}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Última entrega: </span>
                          <span className="font-medium">
                            {item.lastDelivery 
                              ? new Date(item.lastDelivery).toLocaleDateString('pt-BR')
                              : 'N/A'
                            }
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Indicador de tendência */}
                    <div className="text-right">
                      <div className={`text-lg font-bold ${rankingStyle.color}`}>
                        {item.totalDeliveries || 0}
                      </div>
                      {item.trend && (
                        <div className="flex items-center space-x-1">
                          <TrendingUp className={`h-3 w-3 ${
                            item.trend === 'up' ? 'text-green-600' : 
                            item.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                          }`} />
                          <span className={`text-xs ${
                            item.trend === 'up' ? 'text-green-600' : 
                            item.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                          }`}>
                            {item.trendPercentage ? `${item.trendPercentage}%` : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Mostrar mais EPIs se houver */}
            {ranking.length > 8 && (
              <div className="text-center pt-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleViewEquipment}
                  className="text-muted-foreground"
                >
                  Ver mais {ranking.length - 8} EPI{ranking.length - 8 > 1 ? 's' : ''}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Insights do ranking */}
        {ranking.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border">
            <h4 className="text-sm font-medium mb-2">Insights</h4>
            <div className="space-y-1 text-xs text-muted-foreground">
              {ranking[0] && (
                <div>• EPI mais utilizado: {ranking[0].description} ({ranking[0].totalDeliveries} entregas)</div>
              )}
              {stats.totalDeliveries > 0 && ranking[0] && (
                <div>
                  • Representa {Math.round((ranking[0].totalDeliveries / stats.totalDeliveries) * 100)}% 
                  de todas as entregas do período
                </div>
              )}
              {ranking.length >= 3 && (
                <div>
                  • Top 3 EPIs representam {Math.round(
                    (ranking.slice(0, 3).reduce((sum, item) => sum + (item.totalDeliveries || 0), 0) / stats.totalDeliveries) * 100
                  )}% das entregas
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EpiRanking;
