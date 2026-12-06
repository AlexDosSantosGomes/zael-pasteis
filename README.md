# Zael Pastéis — desenvolvimento

Sistema independente de delivery para a Zael Pastéis. O projeto Sabor do Chef serve somente como referência de experiência: não compartilhar código de produção, banco, credenciais ou configurações.

## Infraestrutura
- GitHub: `AlexDosSantosGomes/zael-pasteis`
- Branch de trabalho: `develop/zael-delivery-foundation`
- Supabase exclusivo: `yjvpzifbcejqwlikmykq`
- O projeto não usa o Supabase do Sabor do Chef.
- O site ainda não foi publicado. A publicação e a ativação dos endpoints públicos aguardam autorização específica.
- A loja permanece fechada por padrão.

## Implementado na branch
- Cardápio responsivo com categorias, busca, produtos e imagens.
- Catálogo público e painel de produtos conectados ao Supabase.
- Login administrativo por Supabase Auth e verificação de funcionário ativo com papel admin.
- CRUD básico de produtos (criar, editar, disponibilidade).
- Carrinho com quantidades.
- Checkout preparado para enviar dados de cliente, endereço, pagamento e itens à função server-side.
- Painel preparado para listar pedidos persistidos e alterar status sem polling, usando Realtime.
- Migration SQL para cálculo de preços no servidor, validação de produtos ativos, taxa/mínimo de entrega e gravação transacional do pedido.
- Código da Edge Function `create-delivery-order` preparado para receber o checkout e chamar a RPC com credencial exclusivamente no servidor.

## Ainda não ativado
- A migration de checkout ainda não foi aplicada no Supabase.
- A Edge Function ainda não foi implantada.
- Portanto, o checkout não deve ser usado para vendas reais.
- GitHub Pages não foi ativado e não há URL pública de teste neste momento.
- A loja não deve ser aberta até concluir implantação, testes e configuração comercial.

## Próximas etapas técnicas
1. Revisar e validar migration e Edge Function no projeto Zael.
2. Implantar backend somente após autorização para ativar o endpoint público.
3. Completar módulos de gestão de pedidos, categorias, funcionários, estoque, fichas técnicas, despesas e fechamento de caixa.
4. Adicionar impressão de comandas e validar comportamento em celular/computador.
5. Preparar preview no GitHub Pages sem domínio próprio, publicar somente após autorização.
6. Executar testes integrados antes de qualquer operação real.

## Dados comerciais pendentes
Os produtos, preços, fotos, telefone/WhatsApp, endereço, horários, áreas/taxa de entrega e regras finais de pagamento devem ser confirmados pelo responsável. Não preencher esses dados com exemplos fictícios.

## Segurança
- Nunca colocar chave `service_role` no navegador.
- Não permitir inserção anônima direta nas tabelas operacionais.
- O checkout público deve passar pela Edge Function e pela RPC transacional.
- RLS permanece habilitado nas tabelas operacionais.
- Não habilitar logs, polling ou monitoramentos periódicos sem necessidade.
