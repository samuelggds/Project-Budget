# Login administrativo da MG

O administrador entra com e-mail e senha pelo Supabase Auth. Mantenha o cadastro público desativado. A senha passa a ser o único fator de acesso. Use uma senha exclusiva e encerre sessões em dispositivos compartilhados.

## Atualização da instalação existente

1. Confira se a conta em `ADMIN_EMAIL` é a única conta administrativa com histórico de validação. A migração interrompe a operação se não identificar exatamente uma conta confirmada e ativa com esse histórico.
2. Aplique `supabase/migrations/20261228124324_admin_password_login.sql` antes do deploy. A migração fixa o UUID do administrador na função `is_budget_admin()`. Sessões válidas iniciadas por senha são aceitas mesmo após expirar a antiga verificação. Para trocar a conta, atualize o UUID por migração e ajuste `ADMIN_EMAIL`.
3. Publique a API e o frontend juntos. Mantenha `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `ADMIN_EMAIL` no servidor. O frontend usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. O desktop usa `VITE_API_URL`. Preserve as credenciais privadas do serviço de e-mail.
4. Verifique a entrada em `/admin`, a recarga, a saída e a rejeição de sessões inválidas. A API confere a conta no Supabase Auth, compara o e-mail e consulta a mesma função das políticas RLS com o token do usuário. As regras de propriedade dos registros continuam em vigor.

A versão 1.1.3 do Windows consulta `POST /api/auth/admin-mfa` antes de abrir o painel e o atualizador. Apenas a consulta de status continua disponível, com a mesma autorização de `GET /api/auth/admin-session`. O prazo da resposta antiga controla a interface instalada. Nenhum código é enviado ou validado. Se a tela anterior já estiver aberta, feche e reabra o aplicativo.

## Recuperação de senha

Em **Authentication → URL Configuration**, use `https://mgrefrigeracoes.com.br/admin/redefinir-senha` em **Site URL** e **Redirect URLs**. O modelo padrão de recuperação do Supabase deve manter o link de confirmação. Assim, o pedido feito pelo painel do Supabase e a opção **Esqueci minha senha** do Budget chegam à mesma página.

Solicite um novo e-mail depois de mudar o endereço. Abra o link mais recente uma vez e conclua a troca na mesma aba. A sessão de recuperação fica apenas na memória dessa página. Recarregar a página ou reutilizar um link consumido exige uma nova solicitação. Depois de salvar, volte a `/admin` e entre com a senha nova.

## Reversão

Para voltar ao fluxo anterior, restaure a versão anterior da API e do frontend junto com a exigência de MFA no banco. Preserve as configurações privadas anteriores durante a transição. Os registros e as funções antigas permanecem no banco. Reaplique `supabase/admin-email-mfa-migration.sql` e depois `supabase/admin-email-mfa-seven-day-session.sql`. Confirme as nove políticas restritivas de MFA antes de remover as políticas `budget_admin_required` em uma transação. Em seguida remova `public.is_budget_admin()` se não houver mais dependências.
