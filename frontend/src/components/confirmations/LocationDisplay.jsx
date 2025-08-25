import React from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  MapPin,
  ExternalLink,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2
} from 'lucide-react';

const LocationDisplay = ({ 
  coordinates, 
  geocodedAddress, 
  geocodingStatus, 
  mapsUrl 
}) => {
  // Se não há coordenadas, não exibir nada
  if (!coordinates || (!coordinates.latitude || !coordinates.longitude)) {
    return null;
  }

  const formatCoordinates = () => {
    const { latitude, longitude, accuracy } = coordinates;
    const accuracyText = accuracy ? ` (±${Math.round(accuracy)}m)` : '';
    return `Lat: ${latitude}, Lng: ${longitude}${accuracyText}`;
  };

  const getGeocodingStatusBadge = () => {
    switch (geocodingStatus) {
      case 'success':
        return (
          <Badge variant="default" className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Processado
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Processando
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" />
            Falha
          </Badge>
        );
      default:
        return null;
    }
  };

  const openInMaps = () => {
    if (mapsUrl) {
      window.open(mapsUrl, '_blank');
    } else {
      // Fallback para Google Maps com coordenadas
      const url = `https://maps.google.com/?q=${coordinates.latitude},${coordinates.longitude}`;
      window.open(url, '_blank');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <span className="font-medium text-muted-foreground">Localização:</span>
        {getGeocodingStatusBadge()}
      </div>

      {/* Endereço Amigável */}
      {geocodedAddress && geocodingStatus === 'success' && (
        <div className="bg-background/50 p-3 rounded-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-1">
                📍 {geocodedAddress}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatCoordinates()}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={openInMaps}
              className="flex-shrink-0"
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              Ver no mapa
            </Button>
          </div>
        </div>
      )}

      {/* Coordenadas Técnicas (quando não há endereço ou falha na geocodificação) */}
      {(!geocodedAddress || geocodingStatus !== 'success') && (
        <div className="bg-background/50 p-3 rounded-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground mb-1">
                Coordenadas: {formatCoordinates()}
              </p>
              {geocodingStatus === 'pending' && (
                <p className="text-xs text-blue-600">
                  Processando endereço...
                </p>
              )}
              {geocodingStatus === 'failed' && (
                <p className="text-xs text-red-600">
                  Não foi possível obter o endereço
                </p>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={openInMaps}
              className="flex-shrink-0"
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              Ver no mapa
            </Button>
          </div>
        </div>
      )}

      {/* Alerta para geocodificação pendente */}
      {geocodingStatus === 'pending' && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription className="text-sm">
            O endereço está sendo processado. As coordenadas técnicas são exibidas temporariamente.
          </AlertDescription>
        </Alert>
      )}

      {/* Alerta para falha na geocodificação */}
      {geocodingStatus === 'failed' && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            Não foi possível converter as coordenadas em endereço. As coordenadas técnicas são mantidas para auditoria.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default LocationDisplay;
