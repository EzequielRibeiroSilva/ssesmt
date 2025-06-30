// Teste da função formatCNPJ CORRIGIDA
const formatCNPJ = (cnpj) => {
  if (!cnpj) return '';

  // Remove todos os caracteres não numéricos
  const cleanCNPJ = cnpj.toString().replace(/\D/g, '');

  // Se tem exatamente 14 dígitos, formatar normalmente
  if (cleanCNPJ.length === 14) {
    return cleanCNPJ.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }

  // Se tem mais de 14 dígitos, pegar os últimos 14 dígitos
  if (cleanCNPJ.length > 14) {
    const last14Digits = cleanCNPJ.slice(-14);
    return last14Digits.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }

  // Se tem menos de 14 dígitos, retornar sem formatação
  return cnpj;
};

// Testes com dados reais do banco
console.log('=== TESTES COM DADOS REAIS DO BANCO ===');
console.log('Teste 1 - CNPJ 14 dígitos:', formatCNPJ('01741852000196'));
console.log('Teste 2 - CNPJ 18 dígitos:', formatCNPJ('000000000000000001'));
console.log('Teste 3 - CNPJ empresa behringer:', formatCNPJ('72209944273019'));
console.log('Teste 4 - CNPJ amazon:', formatCNPJ('84766119000187'));
console.log('Teste 5 - CNPJ apple:', formatCNPJ('09001002000100'));

console.log('\n=== TESTES GERAIS ===');
console.log('Teste 6 - CNPJ já formatado:', formatCNPJ('01.741.852/0001-96'));
console.log('Teste 7 - CNPJ inválido:', formatCNPJ('123456'));
console.log('Teste 8 - CNPJ vazio:', formatCNPJ(''));
console.log('Teste 9 - CNPJ null:', formatCNPJ(null));
console.log('Teste 10 - CNPJ undefined:', formatCNPJ(undefined));
