# 📊 TEMPLATES PARA IMPORTAÇÃO DE COLABORADORES

## 📁 ARQUIVOS DISPONÍVEIS

### 📋 Templates com Exemplos
- **`template_importacao_colaboradores.csv`** - Arquivo CSV com 5 exemplos de colaboradores
- **`template_importacao_colaboradores.xlsx`** - Arquivo Excel com 5 exemplos de colaboradores

### 📄 Templates Vazios
- **`template_importacao_colaboradores_vazio.xlsx`** - Arquivo Excel vazio, pronto para preenchimento

---

## 🔧 COMO USAR

### 1️⃣ **Para Usuários Iniciantes**
1. Baixe o arquivo `template_importacao_colaboradores.xlsx`
2. Veja os exemplos nas primeiras linhas
3. Substitua os dados de exemplo pelos seus dados reais
4. Mantenha o cabeçalho (primeira linha) intacto

### 2️⃣ **Para Usuários Experientes**
1. Baixe o arquivo `template_importacao_colaboradores_vazio.xlsx`
2. Preencha diretamente com seus dados
3. Siga as validações descritas nos comentários das células

### 3️⃣ **Para Sistemas Automatizados**
1. Use o arquivo `template_importacao_colaboradores.csv` como referência
2. Gere arquivos CSV seguindo exatamente a mesma estrutura
3. Certifique-se de usar codificação UTF-8

---

## 📋 ESTRUTURA DAS COLUNAS

| # | Coluna | Obrigatório | Tipo | Exemplo |
|---|--------|-------------|------|---------|
| 1 | **nome** | ✅ Sim | Texto | João Silva Santos |
| 2 | **matricula** | ✅ Sim | Texto | EMP001 |
| 3 | **cpf** | ❌ Não | Texto | 123.456.789-00 |
| 4 | **telefone** | ✅ Sim | Texto | +5511999991234 |
| 5 | **setor** | ✅ Sim | Texto | Produção |
| 6 | **funcao** | ✅ Sim | Texto | Operador |
| 7 | **admissao** | ✅ Sim | Data | 2025-01-15 |
| 8 | **status** | ❌ Não | Lista | ativo |
| 9 | **pcd** | ❌ Não | Booleano | false |

---

## ✅ VALIDAÇÕES IMPORTANTES

### 🔒 **Campos Obrigatórios**
- **nome**: Nome completo (2-100 caracteres)
- **matricula**: Código único na unidade (1-50 caracteres)
- **telefone**: Número de WhatsApp com código do país
- **setor**: Deve existir na sua unidade
- **funcao**: Deve existir no sistema
- **admissao**: Data válida de admissão

### 📝 **Formatos Aceitos**

#### **Data de Admissão**
- ✅ `2025-01-15` (formato ISO)
- ✅ `15/01/2025` (formato brasileiro)
- ❌ `15-01-2025` (não aceito)

#### **Telefone (WhatsApp)**
- ✅ `+5511999999999` (com código do país)
- ✅ `5511999999999` (sem o sinal +)
- ❌ `11999999999` (sem código do país)

#### **CPF**
- ✅ `123.456.789-00` (com pontos e hífen)
- ✅ `12345678900` (apenas números)
- ❌ `123.456.789-99` (CPF inválido)

#### **Status**
- ✅ `ativo` (padrão)
- ✅ `afastado`
- ✅ `desligado`

#### **isPcd (Pessoa com Deficiência)**
- ✅ `true` / `false`
- ✅ `sim` / `não`
- ✅ `1` / `0`

---

## ⚠️ REGRAS IMPORTANTES

### 🚫 **Não Permitido**
- Matrícula duplicada na mesma unidade
- Nome duplicado na mesma unidade
- CPF inválido (se fornecido)
- WhatsApp inválido (formato incorreto)
- Setor que não existe na unidade
- Função que não existe no sistema

### ✅ **Permitido**
- Deixar campos opcionais vazios
- Usar diferentes formatos de data
- Usar diferentes formatos de CPF
- Usar diferentes formatos de WhatsApp

---

## 🔧 DICAS DE PREENCHIMENTO

### 📊 **Excel/XLSX**
1. Use as validações automáticas nas colunas `status` e `pcd`
2. Leia os comentários nas células do cabeçalho
3. Mantenha a formatação das colunas
4. Não adicione colunas extras

### 📄 **CSV**
1. Use codificação UTF-8
2. Mantenha as vírgulas como separador
3. Use aspas duplas para textos com vírgulas
4. Não inclua linhas vazias

### 🎯 **Boas Práticas**
1. **Teste primeiro**: Importe poucos registros para testar
2. **Backup**: Mantenha uma cópia dos dados originais
3. **Validação**: Confira os dados antes de importar
4. **Gradual**: Para muitos registros, divida em lotes menores

---

## 🆘 SOLUÇÃO DE PROBLEMAS

### ❌ **Erro: "Arquivo inválido"**
- Verifique se o arquivo é CSV ou XLSX
- Confirme se o cabeçalho está correto
- Verifique a codificação (deve ser UTF-8)

### ❌ **Erro: "Muitos registros"**
- Máximo de 1000 registros por arquivo
- Divida em arquivos menores se necessário

### ❌ **Erro: "Coluna obrigatória ausente"**
- Verifique se todas as colunas obrigatórias estão presentes
- Confirme se os nomes das colunas estão exatos

### ❌ **Erro: "Setor não encontrado"**
- Verifique se o setor existe na sua unidade
- Confira a grafia exata (maiúsculas/minúsculas)

---

## 📞 SUPORTE

Para dúvidas sobre os templates:
- **Email**: sistemassesmt@gmail.com
- **Documentação**: Consulte `docs/TEMPLATE_IMPORTACAO_COLABORADORES.md`
- **Suporte**: Use o chat interno do sistema

---

## 🔄 ATUALIZAÇÕES

- **v1.0** (Janeiro 2025): Versão inicial com validações básicas
- **Próximas versões**: Validações avançadas e novos campos

---

**💡 Dica**: Sempre use o template mais recente disponível no sistema!
