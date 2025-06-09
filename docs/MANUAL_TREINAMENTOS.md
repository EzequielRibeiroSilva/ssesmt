# 📚 Manual do Sistema de Treinamentos - SSESMT

## Índice
1. [Visão Geral](#visão-geral)
2. [Acesso ao Sistema](#acesso-ao-sistema)
3. [Gestão de Treinamentos](#gestão-de-treinamentos)
4. [Realizações de Treinamento](#realizações-de-treinamento)
5. [Sistema de Alertas](#sistema-de-alertas)
6. [Dashboard e Relatórios](#dashboard-e-relatórios)
7. [Casos de Uso Práticos](#casos-de-uso-práticos)
8. [Perguntas Frequentes](#perguntas-frequentes)
9. [Suporte](#suporte)

---

## 🎯 Visão Geral

O Sistema de Treinamentos do SSESMT permite o controle completo dos treinamentos de segurança e saúde ocupacional da sua empresa, incluindo:

- **Cadastro de Treinamentos**: Criação e gestão de tipos de treinamento
- **Registro de Realizações**: Controle de quem fez qual treinamento e quando
- **Controle de Validade**: Alertas automáticos para reciclagens
- **Certificados Digitais**: Upload e download de certificados
- **Assinaturas Digitais**: Confirmação eletrônica dos funcionários
- **Relatórios e Dashboards**: Visão completa da situação dos treinamentos

### 🏆 Benefícios
- ✅ **Compliance com NRs**: Atendimento às normas regulamentadoras
- ✅ **Controle Automático**: Alertas de vencimento automáticos
- ✅ **Histórico Completo**: Rastreabilidade total dos treinamentos
- ✅ **Certificação Digital**: Armazenamento seguro de certificados
- ✅ **Relatórios Gerenciais**: Dashboards para tomada de decisão

---

## 🔐 Acesso ao Sistema

### 1. Login no Sistema
1. Acesse o sistema SSESMT através do seu navegador
2. Faça login com suas credenciais
3. Na sidebar esquerda, clique em **"Treinamentos"** (ícone 🎓)

### 2. Permissões de Usuário
- **Usuário Comum**: Visualiza treinamentos e realizações
- **Administrador**: Todas as funcionalidades (criar, editar, excluir)
- **Master**: Gerenciamento completo do sistema

---

## 📚 Gestão de Treinamentos

### Acessando a Página de Treinamentos
1. Na sidebar, clique em **"Treinamentos"**
2. Você verá a lista de todos os treinamentos cadastrados

### Criando um Novo Treinamento

#### Passo a Passo:
1. Clique no botão **"Novo Treinamento"** (canto superior direito)
2. Preencha as informações obrigatórias:
   - **Nome**: Ex: "Uso Seguro de EPIs"
   - **Categoria**: Selecione entre EPI, Segurança, Saúde, Ambiental, Operacional ou Outros
   - **Validade Padrão**: Quantos meses o treinamento é válido (ex: 12 meses)

3. Informações opcionais:
   - **Descrição**: Detalhes sobre o conteúdo do treinamento
   - **Referência Normativa**: Ex: "NR-6", "NR-35", "ISO 45001"
   - **Requer Certificado**: Marque se é obrigatório anexar certificado
   - **Requer Assinatura**: Marque se o funcionário deve assinar digitalmente

4. Clique em **"Criar"**

#### Exemplo Prático:
```
Nome: Treinamento de Altura - NR-35
Categoria: Segurança
Descrição: Treinamento obrigatório para trabalhos em altura conforme NR-35
Validade: 24 meses
Referência Normativa: NR-35
Requer Certificado: ✓ Sim
Requer Assinatura: ✓ Sim
```

### Editando um Treinamento
1. Na lista de treinamentos, clique em **"Editar"** no card do treinamento
2. Modifique as informações necessárias
3. Clique em **"Atualizar"**

### Excluindo um Treinamento
1. Clique no ícone de **lixeira** no card do treinamento
2. Confirme a exclusão
3. ⚠️ **Atenção**: Só é possível excluir treinamentos sem realizações registradas

### Filtros e Busca
- **Busca por texto**: Digite no campo de busca para encontrar treinamentos
- **Filtro por categoria**: Use o dropdown para filtrar por tipo
- **Busca funciona em**: Nome, descrição e referência normativa

---

## 📝 Realizações de Treinamento

### Acessando Realizações
1. Na página de Treinamentos, clique em **"Realizações"**
2. Ou navegue diretamente para a aba de realizações

### Registrando uma Nova Realização

#### Passo a Passo:
1. Clique em **"Nova Realização"**
2. Preencha os dados obrigatórios:
   - **Funcionário**: Selecione da lista de funcionários ativos
   - **Treinamento**: Escolha o treinamento realizado
   - **Data do Treinamento**: Quando foi realizado (não pode ser futura)
   - **Nome do Instrutor**: Quem ministrou o treinamento

3. Informações adicionais:
   - **Entidade/Empresa**: Empresa do instrutor (opcional)
   - **Validade**: Será preenchida automaticamente, mas pode ser alterada
   - **Certificado**: Faça upload do certificado (PDF, imagens, DOC)
   - **Confirmação do Funcionário**: Marque se o funcionário confirmou
   - **Observações**: Notas adicionais sobre o treinamento

4. Clique em **"Registrar"**

#### Exemplo Prático:
```
Funcionário: João Silva (Matrícula: 001)
Treinamento: Uso Seguro de EPIs
Data: 15/06/2024
Instrutor: Maria Santos
Entidade: Centro de Treinamentos LTDA
Validade: 12 meses (vence em 15/06/2025)
Certificado: certificado_joao_epis.pdf
Confirmação: ✓ Funcionário confirmou
Observações: Treinamento realizado com aproveitamento total
```

### Editando uma Realização
1. Na tabela de realizações, clique em **"Editar"**
2. Modifique as informações necessárias
3. Pode alterar instrutor, validade, certificado, etc.
4. Clique em **"Atualizar"**

### Download de Certificados
1. Na tabela de realizações, clique no ícone de **download** 📥
2. O certificado será baixado automaticamente
3. Funciona apenas para realizações que têm certificado anexado

### Filtros na Página de Realizações
- **Busca**: Por funcionário, matrícula, treinamento ou instrutor
- **Status**: Ativo, Vencido ou Cancelado
- **Unidade**: Se sua empresa tem múltiplas unidades

---

## 🚨 Sistema de Alertas

### Como Funcionam os Alertas
O sistema gera alertas automaticamente baseado nas datas de vencimento:

#### Tipos de Alerta:
- 🔴 **Crítico**: Treinamentos vencidos ou que vencem em até 7 dias
- 🟡 **Médio**: Treinamentos que vencem entre 8-30 dias
- 🟢 **Baixo**: Treinamentos que vencem em mais de 30 dias

### Visualizando Alertas
1. **Dashboard Principal**: Veja resumo de alertas críticos
2. **Card de Alertas**: Mostra EPIs e Treinamentos juntos
3. **Breakdown**: Separação entre alertas de EPIs e Treinamentos

### Resolvendo Alertas
1. Quando um funcionário faz a reciclagem do treinamento
2. Registre a nova realização no sistema
3. O alerta será automaticamente resolvido

---

## 📊 Dashboard e Relatórios

### Estatísticas Disponíveis
No dashboard principal, você encontra:

#### Cards de Métricas:
- **Colaboradores Ativos**: Total de funcionários
- **Conformidade de EPIs**: Percentual de compliance
- **Alertas Críticos**: EPIs + Treinamentos que precisam de atenção
- **Treinamentos**: Total cadastrados e realizações recentes

#### Informações Detalhadas:
- Realizações de treinamento hoje/semana/mês
- Treinamentos vencidos
- Treinamentos vencendo em 7 dias
- Treinamentos vencendo em 30 dias

### Interpretando os Dados
- **Verde**: Situação boa, dentro do prazo
- **Amarelo**: Atenção necessária, próximo do vencimento
- **Vermelho**: Ação urgente, vencido ou crítico

---

## 💼 Casos de Uso Práticos

### Caso 1: Implementação da NR-35 (Trabalho em Altura)

#### Cenário:
Sua empresa precisa implementar treinamentos de NR-35 para funcionários que trabalham em altura.

#### Passo a Passo:
1. **Criar o Treinamento**:
   ```
   Nome: Trabalho em Altura - NR-35
   Categoria: Segurança
   Descrição: Treinamento obrigatório conforme NR-35 para trabalhos acima de 2 metros
   Validade: 24 meses
   Referência: NR-35
   Requer Certificado: Sim
   Requer Assinatura: Sim
   ```

2. **Identificar Funcionários**: Liste todos que trabalham em altura

3. **Agendar Treinamentos**: Contrate empresa especializada

4. **Registrar Realizações**: Para cada funcionário treinado:
   ```
   Funcionário: [Nome do funcionário]
   Data: [Data do treinamento]
   Instrutor: [Nome do instrutor certificado]
   Entidade: [Empresa de treinamento]
   Certificado: [Upload do certificado]
   ```

5. **Monitorar Vencimentos**: Acompanhe alertas para reciclagens

### Caso 2: Controle de EPIs com Treinamento

#### Cenário:
Implementar treinamento de uso correto de EPIs antes da entrega.

#### Processo:
1. **Criar Treinamento de EPIs**:
   ```
   Nome: Uso Correto de EPIs
   Categoria: EPI
   Validade: 12 meses
   Descrição: Treinamento sobre uso, conservação e limitações dos EPIs
   ```

2. **Fluxo de Trabalho**:
   - Funcionário novo → Treinamento de EPIs → Entrega de EPIs
   - Funcionário antigo → Verificar validade → Reciclagem se necessário

3. **Integração com Entregas**:
   - Verificar se funcionário tem treinamento válido antes de entregar EPI
   - Registrar na observação da entrega: "Funcionário treinado em [data]"

### Caso 3: Auditoria e Fiscalização

#### Preparação para Auditoria:
1. **Relatório de Compliance**:
   - Acesse Dashboard → Veja percentual de conformidade
   - Liste funcionários com treinamentos vencidos
   - Gere relatório de realizações por período

2. **Documentação**:
   - Baixe certificados de todos os treinamentos
   - Exporte histórico de realizações
   - Compile evidências de assinaturas digitais

3. **Ações Corretivas**:
   - Identifique gaps de treinamento
   - Agende reciclagens urgentes
   - Implemente plano de ação

---

## ❓ Perguntas Frequentes

### 1. **Posso alterar a validade de um treinamento já realizado?**
Sim, edite a realização e altere o campo "Validade". As datas de vencimento serão recalculadas automaticamente.

### 2. **O que acontece se eu excluir um treinamento?**
Só é possível excluir treinamentos sem realizações. Se houver realizações, você deve primeiro cancelá-las ou transferi-las.

### 3. **Como funciona a assinatura digital?**
O funcionário pode assinar digitalmente usando dispositivos touch (tablet, smartphone) durante o registro da realização.

### 4. **Posso fazer upload de qualquer tipo de arquivo como certificado?**
Aceitos: PDF, JPEG, PNG, WebP, DOC, DOCX. Tamanho máximo: 10MB.

### 5. **Os alertas são enviados por email?**
Atualmente os alertas aparecem no dashboard. Notificações por email podem ser implementadas como melhoria futura.

### 6. **Como controlar treinamentos por função?**
O sistema permite associar treinamentos a funções específicas, mostrando apenas os relevantes para cada cargo.

### 7. **Posso importar dados de treinamentos em lote?**
Atualmente não há importação em lote. Cada realização deve ser registrada individualmente para garantir qualidade dos dados.

### 8. **O sistema funciona offline?**
Não, é necessária conexão com internet para acessar e sincronizar dados.

---

## 🆘 Suporte

### Contatos para Suporte:
- **Email**: suporte@ssesmt.com.br
- **Telefone**: (11) 9999-9999
- **WhatsApp**: (11) 99999-9999

### Horário de Atendimento:
- Segunda a Sexta: 8h às 18h
- Sábado: 8h às 12h
- Emergências: 24h (apenas casos críticos)

### Documentação Adicional:
- Manual Geral do Sistema SSESMT
- Guia de Primeiros Passos
- Vídeos Tutoriais (em desenvolvimento)

---

## 📋 Checklist de Implementação

### Para Administradores:
- [ ] Cadastrar todos os tipos de treinamento obrigatórios
- [ ] Definir validades conforme normas aplicáveis
- [ ] Configurar requisitos (certificado/assinatura) por treinamento
- [ ] Treinar usuários no sistema
- [ ] Estabelecer rotina de monitoramento de alertas

### Para Usuários:
- [ ] Fazer login e acessar página de treinamentos
- [ ] Registrar primeira realização de teste
- [ ] Praticar upload de certificado
- [ ] Entender sistema de alertas
- [ ] Conhecer filtros e buscas disponíveis

---

**📚 Sistema de Treinamentos SSESMT - Versão 1.0**  
*Desenvolvido para garantir compliance e segurança no trabalho*

---

*Este manual foi criado para facilitar o uso do sistema. Para dúvidas ou sugestões, entre em contato com nossa equipe de suporte.*
