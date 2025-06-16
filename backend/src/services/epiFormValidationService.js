/**
 * Serviço de validação para geração de fichas de EPI
 * Garante que todos os dados obrigatórios estejam presentes antes da geração
 */
class EPIFormValidationService {
  
  /**
   * Valida os dados completos da ficha de EPI
   */
  validateFormData(formData) {
    const errors = [];
    const warnings = [];

    // Validar dados do colaborador
    const employeeValidation = this.validateEmployee(formData.employee);
    errors.push(...employeeValidation.errors);
    warnings.push(...employeeValidation.warnings);

    // Validar dados da empresa
    const companyValidation = this.validateCompany(formData.company);
    errors.push(...companyValidation.errors);
    warnings.push(...companyValidation.warnings);

    // Validar dados da unidade
    const unitValidation = this.validateUnit(formData.unit);
    errors.push(...unitValidation.errors);
    warnings.push(...unitValidation.warnings);

    // Validar entregas de EPI
    const deliveriesValidation = this.validateDeliveries(formData.deliveries);
    errors.push(...deliveriesValidation.errors);
    warnings.push(...deliveriesValidation.warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      summary: {
        totalErrors: errors.length,
        totalWarnings: warnings.length,
        employeeName: formData.employee?.name || 'Não informado',
        deliveriesCount: formData.deliveries?.length || 0
      }
    };
  }

  /**
   * Valida dados do colaborador
   */
  validateEmployee(employee) {
    const errors = [];
    const warnings = [];

    if (!employee) {
      errors.push('Dados do colaborador não fornecidos');
      return { errors, warnings };
    }

    // Campos obrigatórios
    if (!employee.name || employee.name.trim() === '') {
      errors.push('Nome do colaborador é obrigatório');
    }

    if (!employee.matricula || employee.matricula.trim() === '') {
      errors.push('Matrícula do colaborador é obrigatória');
    }

    // Campos recomendados
    if (!employee.setor || employee.setor.trim() === '') {
      warnings.push('Setor do colaborador não informado');
    }

    if (!employee.funcao || employee.funcao.trim() === '') {
      warnings.push('Função do colaborador não informada');
    }

    if (!employee.admissao) {
      warnings.push('Data de admissão não informada');
    }

    if (!employee.status || employee.status.trim() === '') {
      warnings.push('Status do colaborador não informado');
    }

    // Validações de formato
    if (employee.matricula && employee.matricula.length < 2) {
      warnings.push('Matrícula muito curta (recomendado: mínimo 2 caracteres)');
    }

    if (employee.name && employee.name.length < 3) {
      warnings.push('Nome muito curto (recomendado: mínimo 3 caracteres)');
    }

    return { errors, warnings };
  }

  /**
   * Valida dados da empresa
   */
  validateCompany(company) {
    const errors = [];
    const warnings = [];

    if (!company) {
      errors.push('Dados da empresa não fornecidos');
      return { errors, warnings };
    }

    // Campos obrigatórios
    if (!company.name || company.name.trim() === '') {
      errors.push('Nome da empresa é obrigatório');
    }

    // Campos recomendados
    if (!company.cnpj || company.cnpj.trim() === '') {
      warnings.push('CNPJ da empresa não informado');
    }

    return { errors, warnings };
  }

  /**
   * Valida dados da unidade
   */
  validateUnit(unit) {
    const errors = [];
    const warnings = [];

    if (!unit) {
      warnings.push('Dados da unidade não fornecidos');
      return { errors, warnings };
    }

    // Campos recomendados
    if (!unit.name || unit.name.trim() === '') {
      warnings.push('Nome da unidade não informado');
    }

    if (!unit.cnpj || unit.cnpj.trim() === '') {
      warnings.push('CNPJ da unidade não informado');
    }

    return { errors, warnings };
  }

  /**
   * Valida entregas de EPI
   */
  validateDeliveries(deliveries) {
    const errors = [];
    const warnings = [];

    if (!deliveries || !Array.isArray(deliveries)) {
      warnings.push('Nenhuma entrega de EPI encontrada');
      return { errors, warnings };
    }

    if (deliveries.length === 0) {
      warnings.push('Colaborador não possui histórico de EPIs');
      return { errors, warnings };
    }

    // Validar cada entrega
    deliveries.forEach((delivery, index) => {
      const deliveryValidation = this.validateSingleDelivery(delivery, index + 1);
      errors.push(...deliveryValidation.errors);
      warnings.push(...deliveryValidation.warnings);
    });

    return { errors, warnings };
  }

  /**
   * Valida uma entrega individual
   */
  validateSingleDelivery(delivery, position) {
    const errors = [];
    const warnings = [];

    if (!delivery) {
      errors.push(`Entrega ${position}: dados não fornecidos`);
      return { errors, warnings };
    }

    // Campos recomendados
    if (!delivery.description || delivery.description.trim() === '') {
      warnings.push(`Entrega ${position}: descrição do EPI não informada`);
    }

    if (!delivery.equipmentCA || delivery.equipmentCA.trim() === '') {
      warnings.push(`Entrega ${position}: C.A. do equipamento não informado`);
    }

    if (!delivery.deliveryDate) {
      warnings.push(`Entrega ${position}: data de entrega não informada`);
    }

    if (!delivery.quantity || delivery.quantity <= 0) {
      warnings.push(`Entrega ${position}: quantidade não informada ou inválida`);
    }

    return { errors, warnings };
  }

  /**
   * Gera relatório de validação formatado
   */
  generateValidationReport(validation) {
    let report = `📋 RELATÓRIO DE VALIDAÇÃO DA FICHA DE EPI\n`;
    report += `==========================================\n\n`;
    
    report += `👤 Colaborador: ${validation.summary.employeeName}\n`;
    report += `📦 Total de EPIs: ${validation.summary.deliveriesCount}\n`;
    report += `❌ Erros: ${validation.summary.totalErrors}\n`;
    report += `⚠️  Avisos: ${validation.summary.totalWarnings}\n\n`;

    if (validation.errors.length > 0) {
      report += `❌ ERROS CRÍTICOS:\n`;
      validation.errors.forEach((error, index) => {
        report += `   ${index + 1}. ${error}\n`;
      });
      report += `\n`;
    }

    if (validation.warnings.length > 0) {
      report += `⚠️  AVISOS:\n`;
      validation.warnings.forEach((warning, index) => {
        report += `   ${index + 1}. ${warning}\n`;
      });
      report += `\n`;
    }

    if (validation.isValid) {
      report += `✅ RESULTADO: Ficha válida para geração\n`;
    } else {
      report += `❌ RESULTADO: Ficha NÃO pode ser gerada devido aos erros críticos\n`;
    }

    return report;
  }

  /**
   * Valida e corrige dados automaticamente quando possível
   */
  validateAndSanitize(formData) {
    // Fazer uma cópia dos dados para não modificar o original
    const sanitizedData = JSON.parse(JSON.stringify(formData));

    // Sanitizar dados do colaborador
    if (sanitizedData.employee) {
      sanitizedData.employee.name = (sanitizedData.employee.name || '').trim();
      sanitizedData.employee.matricula = (sanitizedData.employee.matricula || '').trim();
      sanitizedData.employee.setor = (sanitizedData.employee.setor || '').trim();
      sanitizedData.employee.funcao = (sanitizedData.employee.funcao || '').trim();
      sanitizedData.employee.status = (sanitizedData.employee.status || '').trim();
    }

    // Sanitizar dados da empresa
    if (sanitizedData.company) {
      sanitizedData.company.name = (sanitizedData.company.name || '').trim();
      sanitizedData.company.cnpj = (sanitizedData.company.cnpj || '').trim();
    }

    // Sanitizar dados da unidade
    if (sanitizedData.unit) {
      sanitizedData.unit.name = (sanitizedData.unit.name || '').trim();
      sanitizedData.unit.cnpj = (sanitizedData.unit.cnpj || '').trim();
    }

    // Sanitizar entregas
    if (sanitizedData.deliveries && Array.isArray(sanitizedData.deliveries)) {
      sanitizedData.deliveries = sanitizedData.deliveries.map(delivery => ({
        ...delivery,
        description: (delivery.description || '').trim(),
        equipmentCA: (delivery.equipmentCA || '').trim(),
        protectionType: (delivery.protectionType || '').trim()
      }));
    }

    // Validar dados sanitizados
    const validation = this.validateFormData(sanitizedData);

    return {
      sanitizedData,
      validation,
      report: this.generateValidationReport(validation)
    };
  }
}

module.exports = new EPIFormValidationService();
