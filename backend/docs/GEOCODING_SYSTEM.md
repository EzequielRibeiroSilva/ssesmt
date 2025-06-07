# 🌍 Sistema de Geocoding - OpenStreetMap Nominatim

## 📋 Visão Geral

O sistema SSESMT agora utiliza o **OpenStreetMap Nominatim** para converter coordenadas GPS em endereços legíveis durante as entregas de EPIs. Esta implementação oferece geocoding **100% gratuito** com excelente qualidade para endereços brasileiros.

## 🎯 Funcionalidades

### ✅ **Geocoding Reverso Automático**
- **Conversão automática** de coordenadas em endereços
- **Cache permanente** no banco de dados
- **Fallback gracioso** quando endereço não disponível
- **Rate limiting** respeitando políticas do Nominatim

### ✅ **Qualidade dos Dados**
- **Endereços brasileiros** com alta precisão
- **Componentes estruturados**: rua, número, bairro, cidade, estado, CEP
- **Avaliação de confiança** baseada na qualidade dos dados
- **Validação de coordenadas** retornadas

### ✅ **Performance e Confiabilidade**
- **Uma requisição por coordenada** (cache permanente)
- **Timeout configurável** para requisições
- **Retry logic** para falhas temporárias
- **Logs detalhados** para monitoramento

## 🔧 Configuração

### **Variáveis de Ambiente**

```bash
# Configurações do Nominatim
NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
NOMINATIM_USER_AGENT=SSESMT/1.0 (Sistema de Segurança e Saúde no Trabalho)
GEOCODING_TIMEOUT=10000
GEOCODING_RATE_LIMIT=1000
```

### **Configurações Padrão**
- **Rate Limit**: 1 requisição por segundo
- **Timeout**: 10 segundos
- **Idioma**: Português brasileiro (pt-BR)
- **Zoom**: 18 (máximo detalhamento)

## 📊 Estrutura de Dados

### **Entrada (Coordenadas)**
```json
{
  "latitude": -3.7327,
  "longitude": -38.5267,
  "accuracy": 10
}
```

### **Saída (Endereço Completo)**
```json
{
  "street": "Avenida Senador Fernandes Távora",
  "house_number": "3545",
  "neighborhood": "Parque Genibau",
  "city": "Fortaleza",
  "state": "Ceará",
  "postcode": "60534-281",
  "country": "Brasil",
  "formatted_address": "Avenida Senador Fernandes Távora, 3545, Parque Genibau, Fortaleza - CE, 60534-281",
  "geocoding_source": "nominatim",
  "confidence": "high",
  "coordinates_verified": {
    "latitude": -3.7327,
    "longitude": -38.5267,
    "matches_input": true
  }
}
```

### **Níveis de Confiança**
- **high**: Endereço completo com rua, número e bairro
- **medium**: Endereço com rua e cidade
- **low**: Apenas cidade e estado
- **very_low**: Dados limitados
- **none**: Fallback (apenas coordenadas)

## 🚀 Como Usar

### **1. Automático (Entregas de EPI)**
O geocoding é executado automaticamente durante entregas de EPI quando:
- Geolocalização está disponível
- Coordenadas são válidas
- Sistema tem conectividade

### **2. Migração de Dados Existentes**
```bash
# Reprocessar assinaturas existentes
npm run migrate:geocoding
```

### **3. API Manual**
```javascript
const geolocationService = require('./services/geolocationService');

const address = await geolocationService.reverseGeocode(-3.7327, -38.5267);
console.log(address.formatted_address);
```

## 📈 Monitoramento

### **Logs de Geocoding**
```
🌍 Iniciando geocoding reverso para: -3.7327, -38.5267
⏳ Aguardando 1000ms para respeitar rate limit...
🌐 Fazendo requisição para Nominatim: https://nominatim.openstreetmap.org/reverse
✅ Geocoding concluído: Avenida Senador Fernandes Távora, 3545, Parque Genibau, Fortaleza - CE
```

### **Métricas Importantes**
- **Taxa de sucesso** do geocoding
- **Tempo de resposta** do Nominatim
- **Qualidade dos endereços** obtidos
- **Uso do cache** vs novas requisições

## 🔄 Migração de Dados

### **Script de Migração**
O script `migrate-geocoding.js` reprocessa assinaturas existentes:

```bash
npm run migrate:geocoding
```

**Características:**
- **Processamento em lotes** (10 assinaturas por vez)
- **Rate limiting** respeitado (10s entre lotes)
- **Skip automático** de assinaturas já processadas
- **Relatório detalhado** de progresso

### **Exemplo de Execução**
```
🌍 Iniciando migração de geocoding...
📊 Encontradas 150 assinaturas com dados de geolocalização

📦 Processando lote 1 (assinaturas 1-10)
🌍 Processando a1b2c3d4: -3.7327, -38.5267
✅ Endereço obtido: Avenida Senador Fernandes Távora, 3545, Parque Genibau, Fortaleza - CE

📊 RESUMO DA MIGRAÇÃO:
Total de assinaturas: 150
✅ Processadas com sucesso: 142
⏭️  Ignoradas (já tinham endereço): 5
❌ Erros: 3
📈 Taxa de sucesso: 94.7%
```

## 🛡️ Tratamento de Erros

### **Cenários de Fallback**
1. **API indisponível**: Retorna coordenadas com erro
2. **Timeout**: Retry automático com timeout maior
3. **Rate limit excedido**: Aguarda e tenta novamente
4. **Coordenadas inválidas**: Retorna erro específico
5. **Endereço não encontrado**: Retorna coordenadas formatadas

### **Exemplo de Fallback**
```json
{
  "street": null,
  "formatted_address": "Coordenadas: -3.7327, -38.5267",
  "geocoding_source": "fallback",
  "confidence": "none",
  "error": "Timeout na requisição para Nominatim",
  "coordinates_only": true
}
```

## 🎯 Benefícios

### **Para o Sistema**
- **Zero custo** operacional
- **Cache permanente** de endereços
- **Performance superior** na interface
- **Dados históricos** preservados

### **Para os Usuários**
- **Endereços legíveis** em todas as entregas
- **Compliance legal** aprimorado
- **Relatórios geográficos** mais informativos
- **Experiência** mais profissional

### **Para Auditoria**
- **Rastreabilidade** completa de localizações
- **Validação** de área de trabalho
- **Histórico** imutável de entregas
- **Conformidade** com normas trabalhistas

## 📞 Suporte

### **Troubleshooting**
1. **Verificar conectividade** com Nominatim
2. **Conferir rate limiting** nos logs
3. **Validar coordenadas** de entrada
4. **Executar migração** se necessário

### **Logs Úteis**
- Sucesso: `✅ Geocoding concluído`
- Rate limit: `⏳ Aguardando para respeitar rate limit`
- Erro: `❌ Erro no geocoding reverso`
- Cache: `📋 Usando endereço do cache temporário`
