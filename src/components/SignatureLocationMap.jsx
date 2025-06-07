import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Ruler, ExternalLink, AlertTriangle } from 'lucide-react';

const SignatureLocationMap = ({ 
  geolocationData, 
  workLocation = null,
  className = '',
  height = '300px' 
}) => {
  const [mapError, setMapError] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Verificar se há dados de localização
  if (!geolocationData || !geolocationData.coordinates) {
    return (
      <div className={`bg-gray-100 rounded-lg flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-center text-gray-500">
          <MapPin className="w-8 h-8 mx-auto mb-2" />
          <p>Localização não disponível</p>
        </div>
      </div>
    );
  }

  const { latitude, longitude, accuracy } = geolocationData.coordinates;
  const address = geolocationData.address;
  const validation = geolocationData.validation;

  // URLs para diferentes provedores de mapas
  const getMapUrls = () => {
    const coords = `${latitude},${longitude}`;
    return {
      google: `https://maps.google.com/?q=${coords}&z=16`,
      openstreet: `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}&zoom=16`,
      apple: `https://maps.apple.com/?q=${coords}&z=16`
    };
  };

  const mapUrls = getMapUrls();

  // Calcular distância se há local de trabalho
  const calculateDistance = () => {
    if (!workLocation || !workLocation.latitude || !workLocation.longitude) {
      return null;
    }

    const R = 6371000; // Raio da Terra em metros
    const φ1 = latitude * Math.PI / 180;
    const φ2 = workLocation.latitude * Math.PI / 180;
    const Δφ = (workLocation.latitude - latitude) * Math.PI / 180;
    const Δλ = (workLocation.longitude - longitude) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return Math.round(R * c); // Distância em metros
  };

  const distance = calculateDistance();

  // Determinar qualidade da localização
  const getLocationQuality = () => {
    if (!accuracy) return { level: 'unknown', color: 'gray', description: 'Precisão desconhecida' };
    
    if (accuracy <= 5) return { level: 'excellent', color: 'green', description: 'Excelente precisão' };
    if (accuracy <= 20) return { level: 'good', color: 'blue', description: 'Boa precisão' };
    if (accuracy <= 100) return { level: 'fair', color: 'yellow', description: 'Precisão razoável' };
    return { level: 'poor', color: 'red', description: 'Precisão baixa' };
  };

  const quality = getLocationQuality();

  // Componente de mapa estático (usando Google Static Maps como fallback)
  const StaticMap = () => {
    const zoom = accuracy <= 20 ? 16 : accuracy <= 100 ? 14 : 12;
    const size = '400x300';
    const markers = `color:red|${latitude},${longitude}`;

    // Adicionar marcador do local de trabalho se disponível
    const workMarker = workLocation ? `|color:blue|${workLocation.latitude},${workLocation.longitude}` : '';

    const staticMapUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${latitude},${longitude}&zoom=${zoom}&size=${size}&markers=${markers}${workMarker}&key=YOUR_API_KEY`;

    // Extrair dados de endereço
    const address = geolocationData.address || {};
    const hasRealAddress = address.geocoding_source === 'nominatim' && address.formatted_address && !address.coordinates_only;

    return (
      <div className="relative">
        {/* Placeholder para mapa estático */}
        <div
          className="w-full bg-gradient-to-br from-blue-100 to-green-100 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-300 p-4"
          style={{ height }}
        >
          <div className="text-center">
            <MapPin className="w-12 h-12 mx-auto text-blue-600 mb-3" />
            <p className="text-sm font-medium text-gray-700 mb-2">Localização da Assinatura</p>

            {/* Exibir endereço se disponível */}
            {hasRealAddress ? (
              <div className="mb-3">
                <p className="text-sm font-medium text-gray-800 mb-1">{address.formatted_address}</p>
                <div className="text-xs text-gray-600 space-y-1">
                  {address.confidence && (
                    <p>Confiança: <span className="capitalize">{address.confidence}</span></p>
                  )}
                  <p>Fonte: OpenStreetMap</p>
                </div>
              </div>
            ) : (
              <div className="mb-3">
                <p className="text-xs text-gray-500">Endereço não identificado</p>
                {address.error && (
                  <p className="text-xs text-red-500 mt-1">{address.error}</p>
                )}
              </div>
            )}

            {/* Coordenadas sempre visíveis */}
            <div className="text-xs text-gray-500 border-t pt-2">
              <p>Coordenadas: {latitude.toFixed(6)}, {longitude.toFixed(6)}</p>
              <p>Precisão: ±{accuracy}m</p>
            </div>
          </div>
        </div>
        
        {/* Indicador de precisão */}
        <div className="absolute top-2 right-2">
          <div className={`px-2 py-1 rounded text-xs font-medium bg-${quality.color}-100 text-${quality.color}-700`}>
            {quality.description}
          </div>
        </div>

        {/* Indicador de validação de área */}
        {validation && (
          <div className="absolute top-2 left-2">
            <div className={`px-2 py-1 rounded text-xs font-medium ${
              validation.within_work_area 
                ? 'bg-green-100 text-green-700' 
                : 'bg-red-100 text-red-700'
            }`}>
              {validation.within_work_area ? '✓ Área válida' : '✗ Fora da área'}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Mapa */}
      <StaticMap />

      {/* Informações da localização */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Coordenadas e precisão */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2 flex items-center">
            <Navigation className="w-4 h-4 mr-2" />
            Coordenadas
          </h4>
          <div className="space-y-1 text-sm">
            <div>
              <span className="text-gray-600">Latitude:</span>
              <span className="ml-2 font-mono">{latitude.toFixed(6)}</span>
            </div>
            <div>
              <span className="text-gray-600">Longitude:</span>
              <span className="ml-2 font-mono">{longitude.toFixed(6)}</span>
            </div>
            <div>
              <span className="text-gray-600">Precisão:</span>
              <span className="ml-2">±{accuracy}m</span>
            </div>
          </div>
        </div>

        {/* Validação de área */}
        {validation && (
          <div className="bg-gray-50 p-3 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2 flex items-center">
              <Ruler className="w-4 h-4 mr-2" />
              Validação de Área
            </h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center">
                <span className="text-gray-600">Status:</span>
                <span className={`ml-2 font-medium ${
                  validation.within_work_area ? 'text-green-600' : 'text-red-600'
                }`}>
                  {validation.within_work_area ? 'Dentro da área' : 'Fora da área'}
                </span>
              </div>
              {distance !== null && (
                <div>
                  <span className="text-gray-600">Distância:</span>
                  <span className="ml-2">{distance}m do local de trabalho</span>
                </div>
              )}
              <div>
                <span className="text-gray-600">Raio permitido:</span>
                <span className="ml-2">{validation.allowed_radius || 500}m</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Endereço (se disponível) */}
      {address && address.formatted_address && (
        <div className="bg-gray-50 p-3 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Endereço</h4>
          <p className="text-sm text-gray-700">{address.formatted_address}</p>
          {address.confidence && (
            <p className="text-xs text-gray-500 mt-1">
              Confiança do geocoding: {address.confidence}
            </p>
          )}
        </div>
      )}

      {/* Links para mapas externos */}
      <div className="flex flex-wrap gap-2">
        <a
          href={mapUrls.google}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
        >
          <ExternalLink className="w-3 h-3 mr-1" />
          Google Maps
        </a>
        <a
          href={mapUrls.openstreet}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
        >
          <ExternalLink className="w-3 h-3 mr-1" />
          OpenStreetMap
        </a>
        <a
          href={mapUrls.apple}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
        >
          <ExternalLink className="w-3 h-3 mr-1" />
          Apple Maps
        </a>
      </div>

      {/* Avisos */}
      {accuracy > 100 && (
        <div className="flex items-start p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-amber-600 mr-2 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="text-amber-800 font-medium">Precisão baixa detectada</p>
            <p className="text-amber-700">
              A precisão da localização é de ±{accuracy}m, o que pode afetar a confiabilidade da validação de área.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SignatureLocationMap;
