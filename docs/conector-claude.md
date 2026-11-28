# Conector do Claude (clientes, ativos, laudos e checklists)

O endereço `/api/mcp/<chave>` é um conector MCP **só de leitura**. Com ele, o VL Agent.IA e o Claude
consultam os dados do Firestore sem copiar nada.

## Ferramentas

| Ferramenta | O que faz |
| --- | --- |
| `buscar_clientes` | Busca por nome, fantasia, CNPJ/CPF ou cidade |
| `obter_cliente` | Ficha do cliente com contatos e ativos |
| `buscar_ativos` | Ativos por cliente e/ou termo (identificação, placa, fabricante, série) |
| `buscar_laudos` | Laudos por cliente, ativo ou termo |
| `obter_laudo` | Laudo no formato `vl-laudo-pacote` (sem fotos) |
| `buscar_checklists` / `obter_checklist` | Checklists de campo e seus itens (com a contagem de fotos) |
| `obter_fotos_checklist` | Fotos de um checklist, em lotes de até 6, como data URL ligada ao item |
| `listar_servicos` / `obter_subtipo` | Catálogo de serviços e subtipos (o salvo no site ou o padrão do código), com normas, checklist e seções sugeridas |

Nada é gravado. Imagens embutidas são retiradas das respostas.

## Como ativar

1. **Conta de serviço do Firebase.** No console do Firebase: Configurações do projeto → Contas de serviço →
   Gerar nova chave privada. Baixa um arquivo `.json`. Não envie esse arquivo a ninguém.
2. **Variáveis na Vercel** (Project → Settings → Environment Variables, ambiente Production):
   - `FIREBASE_SERVICE_ACCOUNT`: o conteúdo inteiro do `.json` (ou o mesmo conteúdo em base64).
   - `VL_MCP_TOKEN`: uma chave aleatória com pelo menos 32 caracteres. Para gerar:
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - Opcionais: `FIREBASE_PROJECT_ID` e `FIRESTORE_DATABASE_ID`, se mudarem.
   Depois faça um novo deploy para as variáveis valerem.
3. **Conector no claude.ai.** Configurações → Conectores → Adicionar conector personalizado.
   Nome: `VL Engenharia Dados`. URL: o domínio do site seguido de `/api/mcp?chave=` e o `VL_MCP_TOKEN`. Autenticação: **Sem login**.
   (O formato `/api/mcp/<chave>` também funciona, pela reescrita no `vercel.json`.)

Quem tiver a URL completa lê os dados, então trate a URL como senha. Para revogar, troque o
`VL_MCP_TOKEN` na Vercel e atualize a URL do conector.

O conector roda na função da Vercel (`api/[...path].ts`). O `server.ts` de desenvolvimento local não tem essa rota.
