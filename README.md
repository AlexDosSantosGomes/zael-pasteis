# Zael Pastéis — sistema em desenvolvimento

Projeto independente para operação de uma pastelaria, com identidade visual preto e branco. O Sabor do Chef é usado apenas como referência de experiência e funcionalidades; nenhum código, banco ou configuração dele deve ser conectado ao Zael sem decisão explícita.

## Módulos planejados

1. **Cardápio público:** categorias, fotos, sabores, adicionais, carrinho e checkout.
2. **Pedidos:** entrega, retirada e salão; fila de pedidos, status, observações e histórico.
3. **Impressão:** comandas formatadas e integração futura com impressora térmica.
4. **Produtos:** cadastro, preço, disponibilidade, categorias e adicionais.
5. **Funcionários e acessos:** administrador, atendimento/caixa e produção, com permissões distintas.
6. **Estoque:** ingredientes, fichas técnicas, entradas, saídas, baixa por venda, alertas e desperdícios.
7. **Financeiro:** fechamento de caixa, formas de pagamento, totais por modalidade e relatórios.
8. **Configurações:** dados da loja, horários, entrega, pagamento e preferências operacionais.

## O que já está implementado no protótipo

- Cardápio responsivo em preto e branco.
- Sete sabores iniciais cadastrados a R$ 20,00, conforme lista enviada.
- Busca por nome e descrição e categorias dinâmicas.
- Carrinho com alteração de quantidades e cálculo do total.
- Checkout demonstrativo com entrega/retirada, dados do cliente e forma de pagamento.
- Painel demonstrativo de produtos, pedidos, estoque, financeiro e configurações.
- Alteração de status dos pedidos e prévia de comanda para impressão.
- Persistência local no navegador (localStorage) para produtos, pedidos e status, no mesmo dispositivo e navegador.

## Limitações atuais — não usar para vendas reais

- A persistência atual é somente local no navegador. Não sincroniza celulares, computadores ou funcionários.
- Não existe banco de dados conectado, autenticação real ou controle seguro de permissões.
- Pedidos não são enviados para a loja nem recebidos em tempo real.
- Estoque e financeiro ainda são demonstrativos; não há baixa real por ingrediente nem fechamento contábil confiável.
- A impressão abre a caixa de impressão do navegador; não é integração direta com impressora térmica.
- Os ícones dos produtos são ilustrativos; faltam fotos reais, preços e confirmações finais do cardápio.
- O site não foi publicado e não deve ser usado para receber pedidos reais.

## Plano de desenvolvimento

### Etapa A — estrutura e experiência
- Consolidar navegação pública e painel.
- Finalizar fluxo de carrinho e checkout.
- Refinar telas de pedidos, produtos, caixa e estoque.

### Etapa B — regras da operação
- Confirmar entrega, retirada e eventual salão.
- Definir status, impressão, horários, taxas, pagamentos e perfis de funcionários.
- Cadastrar produtos, adicionais, ingredientes e fichas técnicas reais.

### Etapa C — infraestrutura independente
- Conectar ao projeto Supabase da segunda conta, somente com autorização explícita.
- Criar tabelas, autenticação, permissões e políticas RLS.
- Substituir armazenamento local por dados persistentes e sincronizados.
- Implementar atualizações em tempo real sem consultas de polling desnecessárias.

### Etapa D — operação e validação
- Integrar impressão térmica e testar recuperação de falhas.
- Validar estoque, fechamento de caixa e relatórios.
- Testar em celular e computador antes de solicitar aprovação para publicar.

## Regras de segurança do projeto

- Nunca usar o projeto Supabase do Sabor do Chef.
- Não conectar a segunda conta, publicar, contratar serviço pago ou alterar domínio sem autorização explícita.
- Não usar dados fictícios como se fossem pedidos ou movimentações reais.
