# Zael Pastéis

Sistema independente de pedidos e gestão para uma pastelaria com operação exclusivamente de delivery.

## Projeto e ambiente
- Repositório: `AlexDosSantosGomes/zael-pasteis`
- Branch de desenvolvimento: `develop/zael-delivery-foundation`
- Supabase exclusivo: `yjvpzifbcejqwlikmykq`
- O banco e as credenciais não são compartilhados com o Sabor do Chef.
- A loja está fechada por padrão (`is_open = false`).
- O catálogo ainda não tem produtos reais cadastrados.

## Recursos implementados
- Cardápio público responsivo com categorias, busca, produtos, preços e fotos.
- Painel administrativo protegido por Supabase Auth.
- Cadastro, edição e ativação/desativação de produtos.
- Checkout de delivery com nome, telefone, endereço, pagamento, troco e observações.
- Validação server-side dos produtos, disponibilidade, taxa e pedido mínimo.
- Limite básico de pedidos repetidos por telefone e campo honeypot.
- Painel de pedidos com atualização em tempo real (sem polling).
- Fluxo de status: novo, aceito, em preparo, saiu para entrega, entregue e cancelado.
- Acesso de equipe por função: atendimento e entregador; entregador pode concluir entregas, atendimento conduz o preparo.
- Impressão de comanda pelo navegador.
- Cadastro de ingredientes, entradas, saídas, desperdício e alertas de estoque mínimo.
- Fichas técnicas e baixa automática de ingredientes ao aceitar pedidos; estorno em cancelamentos antes da entrega.
- Financeiro com vendas, despesas, abertura/fechamento de caixa e lançamentos automáticos quando existe caixa aberto.
- Configurações de loja, taxa de entrega, pedido mínimo, telefone/WhatsApp e controle de abertura.

## Backend já preparado e ativado no Supabase
- Migrations 001 a 007 aplicadas no projeto Zael.
- RPC segura para criar pedidos; apenas a Edge Function com credencial de servidor pode executá-la.
- Edge Function `create-delivery-order` implantada.
- Edge Function `invite-employee` implantada; valida sessão e papel de administrador.
- RLS habilitado nas tabelas operacionais.
- Realtime habilitado para a tabela de pedidos.
- A função pública de status expõe apenas nome da loja, abertura, mensagem, taxa e mínimo.
- A chave de serviço nunca deve ser colocada no navegador.

## Publicação
- Workflow de GitHub Pages criado para a branch de desenvolvimento.
- Endereço esperado do preview sem domínio próprio: `https://alexdossantosgomes.github.io/zael-pasteis/`.
- O build do site já conclui, mas o deploy está bloqueado pela regra de ambiente do GitHub que permite somente a branch `main`.\n- Para liberar o preview, em Settings → Environments → `zael-preview`, permitir a branch `develop/zael-delivery-foundation` (ou todas as branches) em Deployment branches and tags. Depois disso, reexecutar o workflow.\n- A URL só deve ser considerada disponível depois que o workflow do GitHub Pages concluir com sucesso.
- A loja continua fechada; não pode receber pedidos enquanto estiver assim.
- Não foi feito merge em `main`.

## Pendências antes de operar
1. Confirmar que o preview do GitHub Pages concluiu e testar em celular e computador.
2. Criar a conta inicial do administrador usando o e-mail autorizado e definir a própria senha.
3. Cadastrar produtos, preços, fotos e associá-los às categorias.
4. Confirmar telefone/WhatsApp, taxa, pedido mínimo, horário e área atendida.
5. Cadastrar ingredientes e fichas técnicas para ativar a baixa automática de estoque.
6. Concluir testes de pedidos, impressão, caixa, equipe e cancelamento.
7. Configurar a impressora física e validar o modelo disponível.
8. Abrir a loja somente quando o responsável decidir começar a receber pedidos.

## Observações
- Os métodos Pix, dinheiro e cartão estão cadastrados como escolha no pedido, mas não existe integração de pagamento online; a cobrança é combinada/realizada na entrega.
- A impressão atual usa a janela de impressão do navegador; integração direta com impressora térmica/Bluetooth ainda precisa ser feita e testada.
- Não inventar produtos, preços, fotos, endereço, horários ou políticas comerciais.
