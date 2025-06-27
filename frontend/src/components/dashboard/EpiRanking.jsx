import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { HardHat, TrendingUp, ExternalLink, Award } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { limitDescription } from '@/utils/textUtils';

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
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold flex items-center space-x-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Award className="h-4 w-4 text-primary" />
              </div>
              <span>Ranking EPIs</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {stats.totalEpis || 0} EPIs • {stats.totalDeliveries || 0} entregas
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleViewEquipment}
            className="font-medium"
          >
            <ExternalLink className="h-4 w-4 mr-1" />
            Ver Todos
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">

        {/* Ranking de EPIs - Compacto */}
        {ranking.length === 0 ? (
          <div className="text-center py-6">
            <div className="p-3 rounded-full bg-primary/10 w-fit mx-auto mb-3">
              <HardHat className="h-6 w-6 text-primary/60" />
            </div>
            <p className="text-sm font-medium text-foreground">Nenhuma entrega registrada</p>
            <p className="text-xs text-muted-foreground mt-1">Ranking aparecerá após entregas</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ranking.slice(0, 5).map((item, index) => {
              const position = index + 1;
              const rankingStyle = getRankingColor(position);
              const percentage = calculatePercentage(item.totalDeliveries, maxDeliveries);

              return (
                <div
                  key={index}
                  className="flex items-center space-x-3 p-3 border border-border/50 rounded-xl hover:shadow-sm transition-all duration-200"
                >
                  {/* Posição e medalha */}
                  <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${rankingStyle.bgColor}`}>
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
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {limitDescription(item.description) || 'EPI não especificado'}
                      </span>
                      {position <= 3 && (
                        <Badge variant="secondary" className="text-xs font-medium">
                          Top {position}
                        </Badge>
                      )}
                    </div>

                    <div className="text-xs font-medium text-muted-foreground">
                      {item.totalDeliveries || 0} entregas
                    </div>
                  </div>

                  {/* Valor */}
                  <div className="text-right">
                    <div className={`text-lg font-bold ${rankingStyle.color}`}>
                      #{position}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Mostrar mais EPIs se houver */}
            {ranking.length > 5 && (
              <div className="text-center pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleViewEquipment}
                  className="text-muted-foreground font-medium"
                >
                  Ver mais {ranking.length - 5} EPI{ranking.length - 5 > 1 ? 's' : ''}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EpiRanking;
