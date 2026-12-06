# Zael Pastéis — protótipo em desenvolvimento

Cardápio digital e painel demonstrativo com identidade visual preto e branco.

## O que já funciona nesta etapa
- Navegação por categorias e exibição de produtos ativos.
- Carrinho com ajuste de quantidades e total calculado.
- Formulário de pedido com entrega ou retirada, nome, telefone, endereço quando for entrega, forma de pagamento e observação.
- Criação de pedidos de demonstração na sessão atual do navegador.
- Painel de produtos para cadastrar, editar e ativar/desativar itens.
- Painel de pedidos com detalhes e alteração de status.
- Prévia de comanda para impressão pelo navegador.
- Resumo financeiro calculado a partir dos pedidos marcados como entregues/retirados.

## Limitações importantes
- Todos os produtos e valores iniciais são fictícios.
- Pedidos e alterações ficam somente na memória da página e desaparecem ao recarregar.
- Não há banco de dados, login, permissões de funcionários, sincronização entre dispositivos ou envio real de pedidos.
- A impressão é uma prévia de comanda do navegador, não uma integração com impressora térmica.
- Não publicar nem usar para receber pedidos reais nesta fase.

## Próximas etapas
1. Confirmar cardápio real, preços, horários, taxa/área de entrega e formas de pagamento.
2. Definir os perfis de acesso e o fluxo operacional.
3. Preparar o banco independente na segunda conta Supabase, somente após autorização.
4. Implementar autenticação, políticas de segurança e sincronização.
5. Testar o sistema antes de qualquer publicação.

O projeto Zael Pastéis é independente do Sabor do Chef.
