export function formatCpf(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);

  return digitos
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function cpfValido(valor: string): boolean {
  const digitos = valor.replace(/\D/g, '');
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) {
    return false;
  }

  const calcularDigito = (quantidade: number): number => {
    let soma = 0;
    for (let i = 0; i < quantidade; i += 1) {
      soma += Number(digitos[i]) * (quantidade + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  return calcularDigito(9) === Number(digitos[9]) && calcularDigito(10) === Number(digitos[10]);
}

export function maskCpf(valor: string): string {
  const digitos = valor.replace(/\D/g, '').padStart(11, '0').slice(0, 11);
  const chars = ['•', '•', '•', '•', '•', '•', '•', '•', '•', digitos[9], digitos[10]];

  return `${chars.slice(0, 3).join('')}.${chars.slice(3, 6).join('')}.${chars
    .slice(6, 9)
    .join('')}-${chars.slice(9, 11).join('')}`;
}
