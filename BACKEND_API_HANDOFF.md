# Handoff da API Hermex para o agente de front-end

## API disponível localmente

O Docker Desktop já está rodando a API em `http://localhost:8080` e PostgreSQL. Em `.env`, `VITE_API_URL=http://localhost:8080` (sem `/api/v1`, pois `src/services/api.ts` concatena esse prefixo). O CORS já permite `https://locadora-de-veiculos-omega.vercel.app`, `http://localhost:5173` e `http://127.0.0.1:5173`.

## Contrato

- `POST /api/v1/auth/register`: `{name,email,password}`. A senha deve ter 8–72 caracteres.
- `POST /api/v1/auth/login`: `{email,password}`.
- Login/cadastro retornam `{accessToken,tokenType,expiresAt,user:{id,name,email,createdAt}}`.
- `GET /api/v1/vehicles` retorna os 24 veículos com os IDs atuais da interface. `GET /api/v1/vehicles/{id}` consulta um carro.
- Reservas privadas: `GET/POST /api/v1/reservations`, `GET/PUT/DELETE /api/v1/reservations/{uuid}`. Enviar o token no `Authorization: Bearer <accessToken>`.
- O corpo de criação/edição contém somente `vehicleId,pickupLocation,returnLocation,pickupDate,returnDate,pickupTime,returnTime,protection`. Não enviar `days`, usuário, preço nem total; o servidor calcula e retorna `days,vehiclePricePerDay,protectionPricePerDay,total,status`.
- IDs de proteção: `none`, `basic`, `standard`, `advanced`. Sobreposição de períodos retorna `409`; a interface deve mostrar o conflito e não criar uma reserva offline para contornar essa resposta.
- Swagger validado em `http://localhost:8080/swagger-ui.html`.

## Modo offline solicitado pelo usuário

O aviso exato solicitado é: “falha ao conectar a API, os dados estarão sendo salvos no localstorage.” Rascunhos locais de reserva ficam como `pending`. Não sincronizar automaticamente ao reconectar. Senhas não devem ser salvas. Não trate `400`, `401` ou `409` como falha de conexão. O fluxo offline informado ao usuário como local está alinhado com o pedido.

**Segurança aplicada:** em src/services/api.ts, o JWT fica em sessionStorage e é removido após um HTTP 401. Nunca grave o JWT em localStorage; a sessão offline persiste apenas nome e e-mail, nunca a senha.

## Alterações recentes no front-end

- `src/features/reservation/reservation.service.ts` agora envia um JSON allowlist com apenas os campos aceitos pelo DTO. `pickupTime` e `returnTime` são omitidos quando vazios; `days`, status, ID e valores calculados não são enviados.
- `src/features/reservation/components/ReservationForm/index.tsx` impede devolução na mesma data ou antes da retirada, valida os locais e evita cliques repetidos durante o envio.
- `src/services/api.ts` exibe `detail` e os campos de `errors` de respostas `400`. Mantenha as respostas de validação no formato Problem Details com `detail` e, se possível, `errors: {campo: mensagem}` para a interface apontar o ajuste necessário.
- `401` remove o JWT e exige novo login; `409` de conflito é mostrado ao usuário sem salvar reserva local. Só falha de conexão/`5xx` ativa o fluxo offline, que guarda a reserva como `pending` no navegador sem sincronização automática.

Se o `400` continuar, confira o corpo JSON recebido pelo DTO e retorne `detail`/`errors` sem substituir por uma mensagem genérica. O front-end agora monta o payload por allowlist, então mudanças nos nomes ou requisitos dos campos precisam ser alinhadas em `toReservationRequest` e no formulário.


## Produção

`localhost` funciona só no computador do usuário. Para o site Vercel conversar com a API, publicar o contêiner em uma URL HTTPS e configurar essa URL na variável `VITE_API_URL` do build da Vercel; manter o domínio Vercel na variável `CORS_ALLOWED_ORIGINS` da API. A API está validada localmente, ainda não foi publicada em hospedagem externa.

Quando concluir suas alterações, rode `npm run build` e `npm run lint` no front-end e compartilhe o resultado.


## Validação deste handoff

- O campo de diárias agora é somente leitura e deriva das datas, mantendo o resumo coerente com o cálculo do servidor.
- Um HTTP 401 limpa o token e a sessão local e abre o login.
- O front-end passou em npm run build e npm run lint após essas mudanças.
- Validei uma resposta HTTP 400 da API com detail e errors por campo, além dos fluxos REST e do conflito HTTP 409.
