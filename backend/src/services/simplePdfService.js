const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class SimplePDFService {
  
  /**
   * Gera PDF simples da ficha de EPI usando PDFKit
   */
  async generateSimpleEPIFormPDF(formData) {
    try {
      console.log('📄 Gerando PDF simples da ficha de EPI...');
      
      const { employee, unit, company, deliveries } = formData;
      
      // Criar novo documento PDF
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50
      });
      
      // Buffer para armazenar o PDF
      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      
      // Promise para aguardar a conclusão
      const pdfPromise = new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });
      
      // CABEÇALHO
      doc.fontSize(16)
         .font('Helvetica-Bold')
         .text('FICHA DE ENTREGA DE E.P.I. - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL', {
           align: 'center'
         });
      
      doc.moveDown(0.5);
      
      doc.fontSize(12)
         .font('Helvetica')
         .text('SETOR SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I.', {
           align: 'center'
         });
      
      doc.moveDown(1);
      
      // INFORMAÇÕES DA EMPRESA
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .text('INFORMAÇÕES DA EMPRESA', { underline: true });
      
      doc.moveDown(0.5);
      
      doc.fontSize(10)
         .font('Helvetica');
      
      doc.text(`EMPRESA: ${company.name || 'Não informado'}`);
      doc.text(`CNPJ: ${unit.cnpj || company.cnpj || 'Não informado'}`);
      doc.text(`UNIDADE: ${unit.name || 'Unidade Principal'}`);
      
      if (unit.address || company.address) {
        doc.text(`ENDEREÇO: ${unit.address || company.address}`);
      }
      
      doc.moveDown(1);
      
      // DADOS DO COLABORADOR
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .text('DADOS DO COLABORADOR', { underline: true });
      
      doc.moveDown(0.5);
      
      doc.fontSize(10)
         .font('Helvetica');
      
      doc.text(`NOME: ${employee.name || 'Não informado'}`);
      doc.text(`MATRÍCULA: ${employee.matricula || 'Não informado'}`);
      doc.text(`SETOR: ${employee.setor || 'Não informado'}`);
      doc.text(`FUNÇÃO: ${employee.funcao || 'Não informado'}`);
      
      if (employee.admissao) {
        const admissaoDate = new Date(employee.admissao).toLocaleDateString('pt-BR');
        doc.text(`ADMISSÃO: ${admissaoDate}`);
      }
      
      doc.moveDown(1);
      
      // HISTÓRICO DE EPIs
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .text('HISTÓRICO DE EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL', { underline: true });
      
      doc.moveDown(0.5);
      
      if (!deliveries || deliveries.length === 0) {
        doc.fontSize(10)
           .font('Helvetica-Oblique')
           .text('Nenhum histórico de EPI encontrado.');
      } else {
        deliveries.forEach((delivery, index) => {
          if (index > 0) doc.moveDown(0.5);
          
          doc.fontSize(10)
             .font('Helvetica-Bold')
             .text(`${index + 1}. ${delivery.description || 'EPI não informado'}`);
          
          doc.font('Helvetica')
             .text(`   C.A.: ${delivery.equipmentCA || '-'}`);
          
          if (delivery.protectionType) {
            doc.text(`   Tipo de Proteção: ${delivery.protectionType}`);
          }
          
          doc.text(`   Quantidade: ${delivery.quantity || '-'}`);
          
          if (delivery.deliveryDate) {
            const deliveryDate = new Date(delivery.deliveryDate).toLocaleDateString('pt-BR');
            doc.text(`   Data Entrega: ${deliveryDate}`);
          }
          
          if (delivery.returnDate) {
            const returnDate = new Date(delivery.returnDate).toLocaleDateString('pt-BR');
            doc.text(`   Data Devolução: ${returnDate}`);
          } else {
            doc.text(`   Status: Em uso`);
          }
          
          if (delivery.expirationDate) {
            const expirationDate = new Date(delivery.expirationDate).toLocaleDateString('pt-BR');
            doc.text(`   Validade: ${expirationDate}`);
          }
          
          if (delivery.nextReplacement) {
            const nextReplacement = new Date(delivery.nextReplacement).toLocaleDateString('pt-BR');
            doc.text(`   Próxima Reposição: ${nextReplacement}`);
          }
          
          // Status da confirmação
          if (delivery.employeeConfirmation === 'confirmed') {
            doc.text(`   ✓ Confirmado digitalmente`);
          } else {
            doc.text(`   ⏳ Aguardando confirmação`);
          }
        });
      }
      
      // ASSINATURAS
      doc.moveDown(2);
      
      const pageHeight = doc.page.height;
      const currentY = doc.y;
      const remainingSpace = pageHeight - currentY - 100; // 100 para margem inferior
      
      if (remainingSpace < 100) {
        doc.addPage();
      }
      
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('ASSINATURAS', { underline: true });
      
      doc.moveDown(2);
      
      // Linha para assinatura do colaborador
      const signatureY = doc.y;
      doc.moveTo(50, signatureY)
         .lineTo(250, signatureY)
         .stroke();
      
      doc.y = signatureY + 10;
      doc.fontSize(10)
         .font('Helvetica')
         .text('ASSINATURA DO COLABORADOR', 50);
      
      // Linha para assinatura do técnico
      doc.moveTo(300, signatureY)
         .lineTo(500, signatureY)
         .stroke();
      
      doc.y = signatureY + 10;
      doc.text('TÉCNICO DE SEGURANÇA', 300);
      
      // RODAPÉ
      doc.moveDown(2);
      
      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');
      
      doc.fontSize(8)
         .font('Helvetica-Oblique')
         .text(`Documento gerado automaticamente pelo Sistema SSESMT em ${dateStr} às ${timeStr}`, {
           align: 'center'
         });
      
      // Finalizar documento
      doc.end();
      
      // Aguardar conclusão
      const pdfBuffer = await pdfPromise;
      
      console.log('✅ PDF simples gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');
      
      return pdfBuffer;
      
    } catch (error) {
      console.error('❌ Erro ao gerar PDF simples:', error);
      throw error;
    }
  }
}

// Instância singleton
const simplePdfService = new SimplePDFService();

module.exports = simplePdfService;
